// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MockRWAToken is ERC20, Ownable {
    uint8 private _decimals;
    uint256 public annualYieldBps;
    uint256 public lastAccrual;

    event YieldAccrued(uint256 amount, uint256 timestamp);

    constructor(
        string memory name,
        string memory symbol,
        uint8 decimals_,
        uint256 _annualYieldBps,
        address owner
    ) ERC20(name, symbol) Ownable(owner) {
        _decimals = decimals_;
        annualYieldBps = _annualYieldBps;
        lastAccrual = block.timestamp;
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    function accrueYield() external {
        uint256 elapsed = block.timestamp - lastAccrual;
        if (elapsed == 0 || totalSupply() == 0) return;
        uint256 y = (totalSupply() * annualYieldBps * elapsed) / (10000 * 365 days);
        lastAccrual = block.timestamp;
        _mint(address(this), y);
        emit YieldAccrued(y, block.timestamp);
    }

    function claimYield(address recipient) external onlyOwner returns (uint256 amount) {
        amount = balanceOf(address(this));
        if (amount > 0) _transfer(address(this), recipient, amount);
    }

    function setAnnualYield(uint256 _bps) external onlyOwner {
        annualYieldBps = _bps;
    }
}
