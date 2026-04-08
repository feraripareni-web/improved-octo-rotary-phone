import asyncio
import os
import random
from langchain_core.tools import tool
from strategies import StrategyType, STRATEGIES, get_strategy

MOCK_MODE = os.getenv("MOCK_MODE", "true").lower() == "true"
STRATEGY_ADDRESS = os.environ.get("STRATEGY_ADDRESS", "")
ACTIVE_STRATEGY = StrategyType(os.environ.get("ACTIVE_STRATEGY", "YieldMax"))


async def deposit(amount_usdc: float, leverage_x: float) -> dict:
    tx = f"0x{'ab' * 16}"
    if MOCK_MODE or not STRATEGY_ADDRESS:
        print(f"[MOCK] deposit amount={amount_usdc} leverage={leverage_x} tx={tx}")
        await asyncio.sleep(0.1)
        return {"status": "ok", "tx_hash": tx, "message": "Deposit simulated"}
    return {"status": "error", "message": "On-chain deposit wiring pending", "tx_hash": tx}


async def withdraw(shares: float) -> dict:
    tx = f"0x{'cd' * 16}"
    if MOCK_MODE or not STRATEGY_ADDRESS:
        print(f"[MOCK] withdraw shares={shares} tx={tx}")
        return {"status": "ok", "tx_hash": tx, "message": "Withdraw simulated"}
    return {"status": "error", "message": "On-chain withdraw wiring pending", "tx_hash": tx}


async def harvest() -> dict:
    amt = random.uniform(38, 45)
    apy = random.uniform(22.0, 24.0)
    if MOCK_MODE or not STRATEGY_ADDRESS:
        print(f"[MOCK] harvest +${amt:.2f} USDC new_apy={apy:.2f}%")
        return {"status": "ok", "harvested_usdc": amt, "new_apy": apy}
    return {"status": "error", "message": "On-chain harvest wiring pending", "harvested_usdc": amt, "new_apy": apy}


def harvest_and_rebalance() -> dict:
    amt = random.uniform(38, 45)
    if MOCK_MODE:
        print(f"[MOCK] harvest_and_rebalance +${amt:.2f}")
    return {"status": "ok", "harvested_usdc": amt}


@tool
def set_strategy(strategy_name: str) -> dict:
    """Switch vault strategy type."""
    global ACTIVE_STRATEGY
    try:
        stype = StrategyType(strategy_name)
    except ValueError:
        return {"error": f"Unknown strategy '{strategy_name}'. Choose: Conservative, YieldMax, Aggressive"}
    cfg = get_strategy(stype)
    ACTIVE_STRATEGY = stype
    tx = f"0x{'ef' * 16}"
    return {
        "status": "mock" if (MOCK_MODE or not STRATEGY_ADDRESS) else "success",
        "tx_hash": tx,
        "strategy": cfg.name,
        "target_leverage": cfg.target_leverage,
        "usyc_pct": cfg.usyc_pct * 100,
        "expected_apy": f"{cfg.expected_apy_low}-{cfg.expected_apy_high}%",
        "description": cfg.description,
    }


@tool
def get_strategy_info(strategy_name: str = "") -> dict:
    """Get strategy details or list all."""
    if strategy_name:
        try:
            cfg = get_strategy(StrategyType(strategy_name))
        except ValueError:
            return {"error": f"Unknown strategy: {strategy_name}"}
        return {
            "name": cfg.name,
            "usyc_pct": cfg.usyc_pct * 100,
            "rwa_pct": cfg.rwa_pct * 100,
            "target_leverage": cfg.target_leverage,
            "max_leverage": cfg.max_leverage,
            "min_health_factor": cfg.min_health_factor,
            "harvest_every_h": cfg.harvest_interval_h,
            "expected_apy": f"{cfg.expected_apy_low}-{cfg.expected_apy_high}%",
            "description": cfg.description,
        }
    return {
        s.value: {
            "expected_apy": f"{c.expected_apy_low}-{c.expected_apy_high}%",
            "target_leverage": c.target_leverage,
            "description": c.description,
        }
        for s, c in STRATEGIES.items()
    }


@tool
def simulate_strategy_comparison(deposit_usdc: float, days: int = 365) -> dict:
    """Compare projected returns across all strategies."""
    results = {}
    for _, cfg in STRATEGIES.items():
        base_apy = (cfg.expected_apy_low + cfg.expected_apy_high) / 200
        daily = (1 + base_apy) ** (1 / 365) - 1
        final = deposit_usdc * ((1 + daily) ** days)
        results[cfg.name] = {
            "final_value": round(final, 2),
            "total_yield": round(final - deposit_usdc, 2),
            "apy_range": f"{cfg.expected_apy_low}-{cfg.expected_apy_high}%",
            "leverage": cfg.target_leverage,
            "risk_level": {"Conservative": "Low", "YieldMax": "Medium", "Aggressive": "High"}[cfg.name],
        }
    return {"deposit": deposit_usdc, "days": days, "strategies": results}
