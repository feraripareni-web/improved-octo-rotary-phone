// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/SnowballVault.sol";
import "../src/HybridStrategy.sol";
import "../src/CCTPBridgeAdapter.sol";
import "../src/MorphoLeverageAdapter.sol";
import "../src/RiskManager.sol";
import "../src/StrategyParams.sol";
import "../src/mocks/MockRWAToken.sol";
import "../src/mocks/MockCCTPMessenger.sol";
import "../src/mocks/MockMessageTransmitter.sol";

contract DeployToArcDemo is Script {
    address constant USDC = 0x3600000000000000000000000000000000000000;
    address constant USYC = 0xe9185F0c5F296Ed1797AaE4238D26CCaBEadb86C;
    address constant USYC_TELLER = 0x9fdF14c5B14173D74C08Af27AebFf39240dC105A;
    address constant MORPHO_BASE = 0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb;

    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(key);
        vm.startBroadcast(key);

        MockCCTPMessenger mockMessenger = new MockCCTPMessenger(USDC, deployer);
        MockMessageTransmitter mockTransmitter = new MockMessageTransmitter();
        console2.log("MockCCTPMessenger:    ", address(mockMessenger));
        console2.log("MockMessageTransmitter:", address(mockTransmitter));

        MockRWAToken mFONE = new MockRWAToken("Mock mF-ONE", "mFONE", 6, 1800, deployer);
        MockRWAToken sSACRED = new MockRWAToken("Mock sACRED", "sSACRED", 6, 2200, deployer);
        MockRWAToken mTBILL = new MockRWAToken("Mock mTBILL", "mTBILL", 6, 900, deployer);
        console2.log("mFONE:  ", address(mFONE));
        console2.log("sSACRED:", address(sSACRED));
        console2.log("mTBILL: ", address(mTBILL));

        mFONE.mint(deployer, 10_000_000e6);
        sSACRED.mint(deployer, 10_000_000e6);
        mTBILL.mint(deployer, 10_000_000e6);

        RiskManager risk = new RiskManager(deployer);
        MorphoLeverageAdapter morpho = new MorphoLeverageAdapter(MORPHO_BASE, USDC, deployer);
        risk.setMorphoAdapter(address(morpho));
        CCTPBridgeAdapter bridge = new CCTPBridgeAdapter(
            USDC, address(mockMessenger), address(mockTransmitter), deployer, deployer
        );
        HybridStrategy strategy = new HybridStrategy(USDC, USYC, USYC_TELLER, deployer);
        strategy.setAdapters(address(bridge), address(morpho), address(risk));
        strategy.addRWAToken(address(mFONE));
        strategy.addRWAToken(address(sSACRED));
        strategy.addRWAToken(address(mTBILL));

        SnowballVault vault = new SnowballVault(IERC20(USDC), deployer);
        vault.setStrategy(address(strategy));
        strategy.setVault(address(vault));
        bridge.setStrategy(address(strategy));
        morpho.setStrategy(address(strategy));
        mockMessenger.authorize(address(bridge));
        risk.authorize(address(strategy));
        risk.authorize(deployer);

        address MOCK_ORACLE = address(0);
        address MOCK_IRM = address(0);
        morpho.registerMarket(address(mFONE), MOCK_ORACLE, MOCK_IRM, 0.86e18);
        morpho.registerMarket(address(sSACRED), MOCK_ORACLE, MOCK_IRM, 0.86e18);
        morpho.registerMarket(address(mTBILL), MOCK_ORACLE, MOCK_IRM, 0.86e18);

        vm.stopBroadcast();

        string memory root = "deploy";
        vm.serializeUint(root, "chainId", 5042002);
        vm.serializeAddress(root, "SnowballVault", address(vault));
        vm.serializeAddress(root, "HybridStrategy", address(strategy));
        vm.serializeAddress(root, "CCTPBridgeAdapter", address(bridge));
        vm.serializeAddress(root, "MorphoLeverageAdapter", address(morpho));
        vm.serializeAddress(root, "RiskManager", address(risk));
        vm.serializeAddress(root, "MockCCTPMessenger", address(mockMessenger));
        vm.serializeAddress(root, "MockMessageTransmitter", address(mockTransmitter));
        vm.serializeAddress(root, "mFONE", address(mFONE));
        vm.serializeAddress(root, "sSACRED", address(sSACRED));
        string memory finalJson = vm.serializeAddress(root, "mTBILL", address(mTBILL));
        vm.writeJson(finalJson, "deployments/arc-testnet.json");
        console2.log("Saved to deployments/arc-testnet.json");
    }
}
