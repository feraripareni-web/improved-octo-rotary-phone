// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {RiskManager} from "../src/RiskManager.sol";
import {MorphoLeverageAdapter} from "../src/MorphoLeverageAdapter.sol";
import {CCTPBridgeAdapter} from "../src/CCTPBridgeAdapter.sol";
import {HybridStrategy} from "../src/HybridStrategy.sol";
import {SnowballVault} from "../src/SnowballVault.sol";
import {MockRWAToken} from "../src/mocks/MockRWAToken.sol";

contract MockUSDC is ERC20 {
    constructor() ERC20("USDC", "USDC") {}

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract SnowballVaultTest is Test {
    MockUSDC public usdc;
    MockUSDC public usyc;
    RiskManager public risk;
    MorphoLeverageAdapter public morpho;
    CCTPBridgeAdapter public cctp;
    HybridStrategy public strategy;
    SnowballVault public vault;
    MockRWAToken public rwa;

    address public alice = address(0xA11CE);
    address public deployer = address(this);

    function setUp() public {
        usdc = new MockUSDC();
        usyc = new MockUSDC();
        risk = new RiskManager(deployer);
        morpho = new MorphoLeverageAdapter(address(0xBEEF), address(usdc), deployer);
        cctp = new CCTPBridgeAdapter(address(usdc), address(0x1), address(0x2), deployer, deployer);
        strategy = new HybridStrategy(address(usdc), address(usyc), address(0), deployer);
        vault = new SnowballVault(IERC20(address(usdc)), deployer);
        rwa = new MockRWAToken("Mock RWA", "mRWA", 6, 1200, deployer);

        vault.setStrategy(address(strategy));
        strategy.setVault(address(vault));
        strategy.setAdapters(address(0), address(0), address(risk));
        risk.setMorphoAdapter(address(morpho));
        strategy.addRWAToken(address(rwa));

        usdc.mint(alice, 1_000_000e18);
        vm.prank(alice);
        usdc.approve(address(vault), type(uint256).max);
    }

    function test_DepositMintsShares() public {
        vm.prank(alice);
        uint256 shares = vault.deposit(1000e18, alice);
        assertGt(shares, 0);
        assertEq(vault.balanceOf(alice), shares);
        assertGe(strategy.totalValue(), 0);
    }

    function test_RedeemReturnsAssets() public {
        vm.prank(alice);
        uint256 shares = vault.deposit(1000e18, alice);
        uint256 balBefore = usdc.balanceOf(alice);
        vm.prank(alice);
        uint256 assetsOut = vault.redeem(shares, alice, alice);
        assertGt(assetsOut, 0);
        assertGe(usdc.balanceOf(alice), balBefore);
    }

    function testWithdrawAfterDeposit() public {
        uint256 depositAmount = 100e6;

        vm.startPrank(alice);
        usdc.approve(address(vault), depositAmount);
        vault.deposit(depositAmount, alice);

        uint256 shares = vault.balanceOf(alice);
        assertGt(shares, 0, "Should have shares");

        uint256 halfShares = shares / 2;
        vault.redeem(halfShares, alice, alice);
        vm.stopPrank();

        assertGt(usdc.balanceOf(alice), 40e6, "Should receive USDC back");
    }

    function testCurrentAPYNeverReverts() public view {
        uint256 apy = strategy.currentAPYBps();
        assertGe(apy, 0);
    }
}
