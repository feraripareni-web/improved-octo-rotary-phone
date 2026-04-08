// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "./StrategyParams.sol";

interface IUSYCTeller {
    function deposit(uint256 assets, address receiver) external returns (uint256 shares);
    function redeem(uint256 shares, address recipient, address owner) external returns (uint256 assets);
    function previewDeposit(uint256 assets) external view returns (uint256);
    function previewWithdraw(uint256 assets) external view returns (uint256 shares);
    function previewRedeem(uint256 shares) external view returns (uint256 assets);
    function depositAsset(address asset, uint256 amount, address receiver) external returns (uint256);
}

interface ICCTPBridgeAdapter {
    function bridgeAndSupplyCollateral(uint256 usdcAmount, address rwaToken) external;
    function bridgeBack(uint256 amount) external;
}

interface IMorphoLeverageAdapter {
    function enterPosition(address collateralToken, uint256 collateralAmount) external returns (uint256 borrowed);
    function exitPosition(address collateralToken) external;
    function currentValue() external view returns (uint256 net);
    function healthFactor() external view returns (uint256);
    function currentLTV() external view returns (uint256);
    function collectYield(address collateralToken) external returns (uint256);
    function adjustLeverage(uint256 newLeverageX18) external;
}

interface IRiskManager {
    function checkHealth() external view returns (uint256 hf, uint256 ltv, bool isAtRisk);
    function monitor() external;
}

contract HybridStrategy is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable usdc;
    IERC20 public immutable usyc;
    address public immutable usycTeller;

    ICCTPBridgeAdapter public bridgeAdapter;
    IMorphoLeverageAdapter public morphoAdapter;
    IRiskManager public riskManager;
    address public vault;

    StrategyParams.StrategyType public strategyType;
    StrategyParams.Params public params;

    address[] public rwaTokens;
    mapping(address => bool) public approvedRWA;
    mapping(address => uint256) public rwaAllocations;

    uint256 public lastHarvest;
    uint256 public totalDeposited;

    event StrategyChanged(StrategyParams.StrategyType indexed newType, string name);
    event Allocated(uint256 usycAmount, uint256 rwaAmount, address rwaToken);
    event Harvested(uint256 usycYield, uint256 morphoYield, uint256 totalYield);
    event Rebalanced(uint256 usycBps, uint256 rwaBps, uint256 timestamp);
    event RWATokenAdded(address token);
    event LeverageAdjusted(uint256 oldLeverage, uint256 newLeverage);
    event TellerFallback(uint256 amount, string reason);
    event DeallocateShortfall(uint256 requested, uint256 delivered);

    modifier onlyVault() {
        require(msg.sender == vault, "Only vault");
        _;
    }

    modifier onlyVaultOrOwner() {
        require(msg.sender == vault || msg.sender == owner(), "Auth");
        _;
    }

    constructor(address _usdc, address _usyc, address _usycTeller, address _owner) Ownable(_owner) {
        usdc = IERC20(_usdc);
        usyc = IERC20(_usyc);
        usycTeller = _usycTeller;
        _setStrategy(StrategyParams.StrategyType.YieldMax);
    }

    function allocate(uint256 amount) external onlyVault {
        uint256 usycAmount = (amount * params.usycBps) / 10000;
        uint256 rwaAmount = amount - usycAmount;

        if (usycAmount > 0 && usycTeller != address(0) && usycTeller.code.length > 0) {
            usdc.forceApprove(usycTeller, usycAmount);
            (bool ok,) = usycTeller.call(
                abi.encodeWithSignature("deposit(uint256,address)", usycAmount, address(this))
            );
            if (!ok) {
                (ok,) = usycTeller.call(
                    abi.encodeWithSignature(
                        "depositAsset(address,uint256,address)",
                        address(usdc),
                        usycAmount,
                        address(this)
                    )
                );
                if (!ok) {
                    uint256 fallbackAmount = usycAmount;
                    rwaAmount += fallbackAmount;
                    usycAmount = 0;
                    emit TellerFallback(fallbackAmount, "deposit reverted");
                }
            }
            usdc.forceApprove(usycTeller, 0);
        }

        address rwa = _selectBestRWA();
        if (rwaAmount > 0 && address(bridgeAdapter) != address(0) && rwa != address(0)) {
            usdc.safeTransfer(address(bridgeAdapter), rwaAmount);
            bridgeAdapter.bridgeAndSupplyCollateral(rwaAmount, rwa);
            rwaAllocations[rwa] += rwaAmount;
        }

        totalDeposited += amount;
        emit Allocated(usycAmount, rwaAmount, rwa);
    }

    function deallocate(uint256 amount) external onlyVault {
        uint256 delivered = 0;

        uint256 usycShares = usyc.balanceOf(address(this));
        if (usycShares > 0 && usycTeller != address(0) && usycTeller.code.length > 0) {
            uint256 usdcBefore = usdc.balanceOf(address(this));

            uint256 sharesToRedeem = usycShares;
            (bool previewOk, bytes memory previewData) = usycTeller.staticcall(
                abi.encodeWithSignature("previewRedeem(uint256)", usycShares)
            );
            if (previewOk && previewData.length == 32) {
                uint256 fullValue = abi.decode(previewData, (uint256));
                if (fullValue > amount) {
                    sharesToRedeem = (usycShares * amount) / fullValue;
                }
            }

            (bool ok,) = usycTeller.call(
                abi.encodeWithSignature(
                    "redeem(uint256,address,address)",
                    sharesToRedeem,
                    address(this),
                    address(this)
                )
            );

            if (ok) {
                delivered += usdc.balanceOf(address(this)) - usdcBefore;
            }
        }

        if (delivered < amount && address(bridgeAdapter) != address(0)) {
            uint256 remaining = amount - delivered;
            uint256 usdcBefore = usdc.balanceOf(address(this));
            bridgeAdapter.bridgeBack(remaining);
            delivered += usdc.balanceOf(address(this)) - usdcBefore;
        }

        uint256 bal = usdc.balanceOf(address(this));
        uint256 toSend = bal < amount ? bal : amount;
        if (toSend > 0) {
            usdc.safeTransfer(vault, toSend);
        }

        if (toSend < amount) {
            emit DeallocateShortfall(amount, toSend);
        }

        address rwa = _selectBestRWA();
        if (rwa != address(0) && rwaAllocations[rwa] >= amount) {
            rwaAllocations[rwa] -= amount;
        } else if (rwa != address(0)) {
            rwaAllocations[rwa] = 0;
        }
    }

    function harvest() external onlyVaultOrOwner {
        uint256 usycYield = _harvestUSYC();
        uint256 morphoYield = 0;
        if (address(morphoAdapter) != address(0)) {
            address rwa = _selectBestRWA();
            if (rwa != address(0)) {
                morphoYield = morphoAdapter.collectYield(rwa);
            }
        }
        lastHarvest = block.timestamp;
        emit Harvested(usycYield, morphoYield, usycYield + morphoYield);
    }

    function rebalance() external onlyVaultOrOwner {
        uint256 total = totalValue();
        if (total == 0) return;

        uint256 currentUsycValue = _usycValueInUSDC();
        uint256 currentUsycBps = (currentUsycValue * 10000) / total;

        if (_absDiff(currentUsycBps, params.usycBps) > 200) {
            if (address(morphoAdapter) != address(0)) {
                morphoAdapter.adjustLeverage(params.targetLeverageX18);
            }
            emit Rebalanced(params.usycBps, params.rwaCollateralBps, block.timestamp);
        }
    }

    function setStrategy(StrategyParams.StrategyType _type) external onlyOwner {
        _setStrategy(_type);
    }

    function _setStrategy(StrategyParams.StrategyType _type) internal {
        uint256 oldLev = params.targetLeverageX18;
        strategyType = _type;
        params = StrategyParams.get(_type);
        emit StrategyChanged(_type, params.name);
        emit LeverageAdjusted(oldLev, params.targetLeverageX18);
    }

    function addRWAToken(address token) external onlyOwner {
        require(!approvedRWA[token], "Already added");
        approvedRWA[token] = true;
        rwaTokens.push(token);
        emit RWATokenAdded(token);
    }

    function _selectBestRWA() internal view returns (address best) {
        if (rwaTokens.length == 0) return address(0);
        uint256 bestYield = 0;
        for (uint256 i = 0; i < rwaTokens.length; i++) {
            (bool ok, bytes memory data) = rwaTokens[i].staticcall(abi.encodeWithSignature("annualYieldBps()"));
            if (ok && data.length == 32) {
                uint256 y = abi.decode(data, (uint256));
                if (y > bestYield) {
                    bestYield = y;
                    best = rwaTokens[i];
                }
            }
        }
        if (best == address(0)) best = rwaTokens[0];
    }

    function totalValue() public view returns (uint256) {
        return
            usdc.balanceOf(address(this)) +
            _usycValueInUSDC() +
            (address(morphoAdapter) != address(0) ? morphoAdapter.currentValue() : 0);
    }

    function currentAPYBps() external view returns (uint256) {
        uint256 usycAlloc = params.usycBps;
        uint256 rwaAlloc = 10000 - usycAlloc;
        uint256 rwaYield = _estimateRWAYield();
        uint256 borrowCostBps = 350;
        uint256 leverageE18 = params.targetLeverageX18;

        uint256 grossRwaYield = (rwaYield * leverageE18) / 1e18;
        uint256 leverageCost = (borrowCostBps * (leverageE18 - 1e18)) / 1e18;
        uint256 netRwaYield = grossRwaYield > leverageCost ? grossRwaYield - leverageCost : 0;

        uint256 usycContrib = (usycAlloc * 520) / 10000;
        uint256 rwaContrib = (rwaAlloc * netRwaYield) / 10000;

        return usycContrib + rwaContrib;
    }

    function _usycValueInUSDC() internal view returns (uint256) {
        if (usycTeller == address(0) || usycTeller.code.length == 0) return 0;
        uint256 shares = usyc.balanceOf(address(this));
        if (shares == 0) return 0;
        return IUSYCTeller(usycTeller).previewRedeem(shares);
    }

    function _harvestUSYC() internal returns (uint256 yieldUsdc) {
        if (usycTeller == address(0) || usycTeller.code.length == 0) return 0;

        uint256 shares = usyc.balanceOf(address(this));
        if (shares == 0) return 0;

        uint256 harvestShares = shares / 100;
        if (harvestShares == 0) return 0;

        uint256 usdcBefore = usdc.balanceOf(address(this));

        (bool ok,) = usycTeller.call(
            abi.encodeWithSignature(
                "redeem(uint256,address,address)",
                harvestShares,
                address(this),
                address(this)
            )
        );

        if (ok) {
            yieldUsdc = usdc.balanceOf(address(this)) - usdcBefore;
            if (yieldUsdc > 0) {
                usdc.forceApprove(usycTeller, yieldUsdc);
                (bool reinvestOk,) = usycTeller.call(
                    abi.encodeWithSignature("deposit(uint256,address)", yieldUsdc, address(this))
                );
                if (!reinvestOk) {
                    usdc.forceApprove(usycTeller, 0);
                }
            }
        }
    }

    function _estimateRWAYield() internal view returns (uint256 avgBps) {
        if (rwaTokens.length == 0) return 1200;
        uint256 total = 0;
        uint256 count = 0;
        for (uint256 i = 0; i < rwaTokens.length; i++) {
            (bool ok, bytes memory d) = rwaTokens[i].staticcall(abi.encodeWithSignature("annualYieldBps()"));
            if (ok && d.length == 32) {
                total += abi.decode(d, (uint256));
                count++;
            }
        }
        avgBps = count > 0 ? total / count : 1200;
    }

    function _absDiff(uint256 a, uint256 b) internal pure returns (uint256) {
        return a > b ? a - b : b - a;
    }

    function setAdapters(address _bridge, address _morpho, address _risk) external onlyOwner {
        bridgeAdapter = ICCTPBridgeAdapter(_bridge);
        morphoAdapter = IMorphoLeverageAdapter(_morpho);
        riskManager = IRiskManager(_risk);
    }

    function setVault(address _vault) external onlyOwner {
        vault = _vault;
    }
}
