// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

library StrategyParams {
    enum StrategyType { Conservative, YieldMax, Aggressive }

    struct Params {
        uint256 usycBps;
        uint256 rwaCollateralBps;
        uint256 targetLeverageX18;
        uint256 maxLeverageX18;
        uint256 minHealthFactor;
        uint256 harvestIntervalMin;
        uint256 harvestIntervalMax;
        string name;
    }

    function get(StrategyType t) internal pure returns (Params memory p) {
        if (t == StrategyType.Conservative) {
            p.usycBps = 6000;
            p.rwaCollateralBps = 4000;
            p.targetLeverageX18 = 1.65e18;
            p.maxLeverageX18 = 1.8e18;
            p.minHealthFactor = 1.35e18;
            p.harvestIntervalMin = 6 hours;
            p.harvestIntervalMax = 12 hours;
            p.name = "Conservative";
        } else if (t == StrategyType.YieldMax) {
            p.usycBps = 3500;
            p.rwaCollateralBps = 6500;
            p.targetLeverageX18 = 2.25e18;
            p.maxLeverageX18 = 2.5e18;
            p.minHealthFactor = 1.30e18;
            p.harvestIntervalMin = 4 hours;
            p.harvestIntervalMax = 6 hours;
            p.name = "YieldMax";
        } else {
            p.usycBps = 2000;
            p.rwaCollateralBps = 8000;
            p.targetLeverageX18 = 3.0e18;
            p.maxLeverageX18 = 3.3e18;
            p.minHealthFactor = 1.25e18;
            p.harvestIntervalMin = 2 hours;
            p.harvestIntervalMax = 4 hours;
            p.name = "Aggressive";
        }
    }
}
