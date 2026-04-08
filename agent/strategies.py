from dataclasses import dataclass
from enum import Enum


class StrategyType(str, Enum):
    Conservative = "Conservative"
    YieldMax = "YieldMax"
    Aggressive = "Aggressive"


@dataclass
class StrategyConfig:
    name: str
    usyc_pct: float
    rwa_pct: float
    target_leverage: float
    max_leverage: float
    min_health_factor: float
    harvest_interval_h: float
    harvest_max_h: float
    expected_apy_low: float
    expected_apy_high: float
    description: str


STRATEGIES: dict[StrategyType, StrategyConfig] = {
    StrategyType.Conservative: StrategyConfig(
        name="Conservative",
        usyc_pct=0.60,
        rwa_pct=0.40,
        target_leverage=1.65,
        max_leverage=1.80,
        min_health_factor=1.35,
        harvest_interval_h=6.0,
        harvest_max_h=12.0,
        expected_apy_low=8.0,
        expected_apy_high=14.0,
        description="Max safety, set & forget. USYC-heavy, low leverage.",
    ),
    StrategyType.YieldMax: StrategyConfig(
        name="YieldMax",
        usyc_pct=0.35,
        rwa_pct=0.65,
        target_leverage=2.25,
        max_leverage=2.50,
        min_health_factor=1.30,
        harvest_interval_h=4.0,
        harvest_max_h=6.0,
        expected_apy_low=15.0,
        expected_apy_high=25.0,
        description="Best risk/reward. AI-optimised spread. Default strategy.",
    ),
    StrategyType.Aggressive: StrategyConfig(
        name="Aggressive",
        usyc_pct=0.20,
        rwa_pct=0.80,
        target_leverage=3.00,
        max_leverage=3.30,
        min_health_factor=1.25,
        harvest_interval_h=2.0,
        harvest_max_h=4.0,
        expected_apy_low=22.0,
        expected_apy_high=34.0,
        description="Max yield, higher risk. For experienced DeFi users.",
    ),
}


def get_strategy(t: StrategyType) -> StrategyConfig:
    return STRATEGIES[t]
