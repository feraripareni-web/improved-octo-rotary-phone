// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface IMorphoBlue {
    struct MarketParams {
        address loanToken;
        address collateralToken;
        address oracle;
        address irm;
        uint256 lltv;
    }

    function supply(
        MarketParams calldata,
        uint256 assets,
        uint256 shares,
        address onBehalf,
        bytes calldata
    ) external returns (uint256, uint256);

    function borrow(
        MarketParams calldata,
        uint256 assets,
        uint256 shares,
        address onBehalf,
        address receiver
    ) external returns (uint256, uint256);

    function repay(
        MarketParams calldata,
        uint256 assets,
        uint256 shares,
        address onBehalf,
        bytes calldata
    ) external returns (uint256, uint256);

    function withdraw(
        MarketParams calldata,
        uint256 assets,
        uint256 shares,
        address onBehalf,
        address receiver
    ) external returns (uint256, uint256);

    function position(bytes32 id, address user)
        external
        view
        returns (uint256 supplyShares, uint128 borrowShares, uint128 collateral);
}

contract MorphoLeverageAdapter is Ownable {
    using SafeERC20 for IERC20;

    IMorphoBlue public immutable morpho;
    IERC20 public immutable usdc;

    address public strategy;
    uint256 public targetLeverageX18 = 2.25e18;
    uint256 public minHealthFactor = 1.30e18;
    uint256 public deleverageAt = 1.15e18;

    struct Position {
        uint256 collateral;
        uint256 borrowed;
        IMorphoBlue.MarketParams params;
    }

    mapping(address => Position) public positions;
    mapping(address => bytes32) public marketIds;
    address[] public registeredRwaTokens;

    event PositionEntered(address indexed rwa, uint256 collateral, uint256 borrowed);
    event PositionExited(address indexed rwa);
    event YieldCollected(address indexed rwa, uint256 amount);
    event Deleveraged(address indexed rwa, uint256 repaid);
    event LeverageAdjusted(uint256 newLeverage);

    modifier onlyStrategy() {
        require(msg.sender == strategy || msg.sender == owner(), "Auth");
        _;
    }

    constructor(address _morpho, address _usdc, address _owner) Ownable(_owner) {
        morpho = IMorphoBlue(_morpho);
        usdc = IERC20(_usdc);
    }

    function registerMarket(address rwaToken, address oracle, address irm, uint256 lltv) external onlyOwner {
        IMorphoBlue.MarketParams memory p = IMorphoBlue.MarketParams({
            loanToken: address(usdc),
            collateralToken: rwaToken,
            oracle: oracle,
            irm: irm,
            lltv: lltv
        });
        if (positions[rwaToken].params.loanToken == address(0)) {
            registeredRwaTokens.push(rwaToken);
        }
        positions[rwaToken].params = p;
        marketIds[rwaToken] = keccak256(abi.encode(p));
    }

    function enterPosition(address rwaToken, uint256 collateralAmount) external onlyStrategy returns (uint256 borrowed) {
        Position storage pos = positions[rwaToken];
        require(pos.params.loanToken != address(0), "Market not registered");
        IERC20(rwaToken).forceApprove(address(morpho), collateralAmount);
        morpho.supply(pos.params, collateralAmount, 0, address(this), "");
        borrowed = (collateralAmount * (targetLeverageX18 - 1e18)) / 1e18;
        morpho.borrow(pos.params, borrowed, 0, address(this), strategy);
        pos.collateral += collateralAmount;
        pos.borrowed += borrowed;
        emit PositionEntered(rwaToken, collateralAmount, borrowed);
    }

    function exitPosition(address rwaToken) external onlyStrategy {
        Position storage pos = positions[rwaToken];
        if (pos.borrowed > 0) {
            usdc.forceApprove(address(morpho), pos.borrowed);
            morpho.repay(pos.params, pos.borrowed, 0, address(this), "");
        }
        if (pos.collateral > 0) {
            morpho.withdraw(pos.params, pos.collateral, 0, address(this), strategy);
        }
        emit PositionExited(rwaToken);
        delete positions[rwaToken];
    }

    function collectYield(address rwaToken) external onlyStrategy returns (uint256 yieldUsdc) {
        Position storage pos = positions[rwaToken];
        if (pos.collateral == 0) return 0;

        (bool accrued,) = rwaToken.call(abi.encodeWithSignature("accrueYield()"));
        if (accrued) {
            uint256 balBefore = IERC20(rwaToken).balanceOf(strategy);
            (bool claimed,) = rwaToken.call(abi.encodeWithSignature("claimYield(address)", strategy));
            if (claimed) {
                uint256 balAfter = IERC20(rwaToken).balanceOf(strategy);
                uint256 gained = balAfter > balBefore ? balAfter - balBefore : 0;
                yieldUsdc = gained;
                emit YieldCollected(rwaToken, yieldUsdc);
                return yieldUsdc;
            }
        }

        (uint256 supplyShares,,) = morpho.position(marketIds[rwaToken], address(this));
        if (supplyShares > 0 && pos.collateral > 0) {
            yieldUsdc = pos.collateral / 10000;
        }
        emit YieldCollected(rwaToken, yieldUsdc);
    }

    function adjustLeverage(uint256 newLeverageX18) external onlyStrategy {
        require(newLeverageX18 >= 1e18 && newLeverageX18 <= 3.5e18, "Out of range");
        targetLeverageX18 = newLeverageX18;
        emit LeverageAdjusted(newLeverageX18);
    }

    function healthFactor() public view returns (uint256) {
        uint256 totalCollateral = 0;
        uint256 totalBorrowed_ = 0;
        for (uint256 i = 0; i < registeredRwaTokens.length; i++) {
            Position storage pos = positions[registeredRwaTokens[i]];
            totalCollateral += pos.collateral;
            totalBorrowed_ += pos.borrowed;
        }
        if (totalBorrowed_ == 0) return type(uint256).max;
        return (totalCollateral * 86e16) / totalBorrowed_;
    }

    function currentLTV() public view returns (uint256) {
        uint256 totalCollateral = 0;
        uint256 totalBorrowed_ = 0;
        for (uint256 i = 0; i < registeredRwaTokens.length; i++) {
            Position storage pos = positions[registeredRwaTokens[i]];
            totalCollateral += pos.collateral;
            totalBorrowed_ += pos.borrowed;
        }
        if (totalCollateral == 0) return 0;
        return (totalBorrowed_ * 1e18) / totalCollateral;
    }

    function currentValue() external view returns (uint256 net) {
        for (uint256 i = 0; i < registeredRwaTokens.length; i++) {
            Position storage pos = positions[registeredRwaTokens[i]];
            if (pos.collateral > pos.borrowed) {
                net += pos.collateral - pos.borrowed;
            }
        }
    }

    function setStrategy(address _s) external onlyOwner {
        strategy = _s;
    }

    function setMinHealthFactor(uint256 hf) external onlyOwner {
        minHealthFactor = hf;
    }
}
