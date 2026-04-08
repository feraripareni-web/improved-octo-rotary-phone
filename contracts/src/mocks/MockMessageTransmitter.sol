// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Replaces Circle CCTP V2 MessageTransmitter on Arc Testnet.
contract MockMessageTransmitter {
    event MessageReceived(bytes message);

    function receiveMessage(bytes calldata message, bytes calldata) external returns (bool) {
        emit MessageReceived(message);
        return true;
    }
}
