// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IHybridStrategy {
    function allocate(uint256 amount) external;
    function deallocate(uint256 amount) external;
    function totalValue() external view returns (uint256);
    function harvest() external;
}
