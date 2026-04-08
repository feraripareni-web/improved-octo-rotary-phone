// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface ITokenMessengerV2 {
    function depositForBurn(
        uint256 amount,
        uint32 destinationDomain,
        bytes32 mintRecipient,
        address burnToken,
        bytes32 destinationCaller,
        uint256 maxFee,
        uint32 minFinalityThreshold
    ) external returns (uint64 nonce);
}

interface IMessageTransmitterV2 {
    function receiveMessage(bytes calldata message, bytes calldata attestation) external returns (bool);
}

contract CCTPBridgeAdapter is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable usdc;
    ITokenMessengerV2 public immutable tokenMessenger;
    IMessageTransmitterV2 public immutable messageTransmitter;

    uint32 public constant ARC_DOMAIN = 9;
    uint32 public constant BASE_SEP_DOMAIN = 6;

    address public morphoPositionHolder;
    address public strategy;

    struct PendingBridge {
        uint256 amount;
        address rwaToken;
        uint256 timestamp;
        bool completed;
        bool isReturn;
    }

    mapping(uint64 => PendingBridge) public pending;

    event BridgeOut(uint64 nonce, uint256 amount, address rwaToken, uint32 dstDomain);
    event BridgeIn(uint64 nonce, uint256 amount);

    modifier onlyStrategy() {
        require(msg.sender == strategy || msg.sender == owner(), "Auth");
        _;
    }

    constructor(
        address _usdc,
        address _tokenMessenger,
        address _messageTransmitter,
        address _morphoPositionHolder,
        address _owner
    ) Ownable(_owner) {
        usdc = IERC20(_usdc);
        tokenMessenger = ITokenMessengerV2(_tokenMessenger);
        messageTransmitter = IMessageTransmitterV2(_messageTransmitter);
        morphoPositionHolder = _morphoPositionHolder;
    }

    function bridgeAndSupplyCollateral(uint256 usdcAmount, address rwaToken) external onlyStrategy {
        usdc.forceApprove(address(tokenMessenger), usdcAmount);
        bytes32 recipient = bytes32(uint256(uint160(morphoPositionHolder)));
        uint64 nonce = tokenMessenger.depositForBurn(
            usdcAmount,
            BASE_SEP_DOMAIN,
            recipient,
            address(usdc),
            bytes32(0),
            0,
            1000
        );
        pending[nonce] = PendingBridge(usdcAmount, rwaToken, block.timestamp, false, false);
        emit BridgeOut(nonce, usdcAmount, rwaToken, BASE_SEP_DOMAIN);
    }

    /// @notice Returns USDC from mock bridge back to strategy
    /// @dev On testnet, MockCCTPMessenger holds USDC and can release directly
    function bridgeBack(uint256 amount) external onlyStrategy {
        uint256 available = usdc.balanceOf(address(tokenMessenger));
        uint256 toReturn = amount < available ? amount : available;

        if (toReturn > 0) {
            (bool ok,) = address(tokenMessenger).call(
                abi.encodeWithSignature("release(address,uint256)", strategy, toReturn)
            );
            if (!ok) {
                emit BridgeOut(0, amount, address(0), ARC_DOMAIN);
                return;
            }
        }

        emit BridgeIn(0, toReturn);
    }

    function receiveMessage(bytes calldata message, bytes calldata attestation) external {
        require(messageTransmitter.receiveMessage(message, attestation), "Receive failed");
        uint64 nonce = _extractNonce(message);
        if (pending[nonce].amount > 0) {
            pending[nonce].completed = true;
            emit BridgeIn(nonce, pending[nonce].amount);
        }
    }

    function _extractNonce(bytes calldata message) internal pure returns (uint64) {
        if (message.length < 20) return 0;
        return uint64(bytes8(message[12:20]));
    }

    function setStrategy(address _s) external onlyOwner {
        strategy = _s;
    }

    function setMorphoHolder(address _h) external onlyOwner {
        morphoPositionHolder = _h;
    }
}
