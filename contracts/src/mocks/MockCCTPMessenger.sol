// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Replaces Circle CCTP V2 TokenMessenger on Arc Testnet.
/// @dev Holds USDC locally and emits events for off-chain relay simulation.
contract MockCCTPMessenger is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable usdc;
    uint64 public nonce;
    mapping(address => bool) public authorizedCallers;

    event DepositForBurn(
        uint64 indexed nonce,
        address indexed burnToken,
        uint256 amount,
        uint32 destinationDomain,
        bytes32 mintRecipient
    );
    event MessageReceived(uint64 indexed nonce, uint256 amount);

    constructor(address _usdc, address _owner) Ownable(_owner) {
        usdc = IERC20(_usdc);
    }

    function depositForBurn(
        uint256 amount,
        uint32 destinationDomain,
        bytes32 mintRecipient,
        address burnToken,
        bytes32,
        uint256,
        uint32
    ) external returns (uint64 currentNonce) {
        currentNonce = ++nonce;
        IERC20(burnToken).safeTransferFrom(msg.sender, address(this), amount);
        emit DepositForBurn(currentNonce, burnToken, amount, destinationDomain, mintRecipient);
    }

    function receiveMessage(bytes calldata, bytes calldata) external pure returns (bool) {
        return true;
    }

    function release(address to, uint256 amount) external {
        require(msg.sender == owner() || authorizedCallers[msg.sender], "NotAuthorized");
        usdc.safeTransfer(to, amount);
    }

    function authorize(address caller) external onlyOwner {
        authorizedCallers[caller] = true;
    }

    function getBalance() external view returns (uint256) {
        return usdc.balanceOf(address(this));
    }
}
