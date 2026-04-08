// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {IHybridStrategy} from "./interfaces/IHybridStrategy.sol";

contract SnowballVault is ERC4626, Ownable {
    using SafeERC20 for IERC20;

    IHybridStrategy public strategy;

    event HarvestExecuted();
    event StrategyUpdated(address indexed previousStrategy, address indexed newStrategy);

    constructor(IERC20 _asset, address _owner)
        ERC4626(_asset)
        ERC20("Snowball Vault Share", "sSNOW")
        Ownable(_owner)
    {}

    function setStrategy(address _strategy) external onlyOwner {
        require(_strategy != address(0), "Zero address");
        emit StrategyUpdated(address(strategy), _strategy);
        strategy = IHybridStrategy(_strategy);
    }

    function totalAssets() public view override returns (uint256) {
        if (address(strategy) == address(0)) return 0;
        return strategy.totalValue();
    }

    function _deposit(address caller, address receiver, uint256 assets, uint256 shares) internal override {
        super._deposit(caller, receiver, assets, shares);
        IERC20(asset()).safeTransfer(address(strategy), assets);
        strategy.allocate(assets);
    }

    function _withdraw(
        address caller,
        address receiver,
        address owner,
        uint256 assets,
        uint256 shares
    ) internal override {
        strategy.deallocate(assets);
        super._withdraw(caller, receiver, owner, assets, shares);
    }

    function executeHarvest() external onlyOwner {
        strategy.harvest();
        emit HarvestExecuted();
    }
}
