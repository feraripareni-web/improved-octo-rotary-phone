import os
import random

MOCK_MODE = os.getenv("MOCK_MODE", "true").lower() == "true"


def get_portfolio_status() -> dict:
    if MOCK_MODE:
        return {
            "tvl_usd": 2_850_000.0,
            "apy_percent": 23.4,
            "health_factor": 1.72,
            "ltv_percent": 54.3,
            "buffer_percent": 18.2,
            "usyc_share": 55.0,
            "morpho_share": 45.0,
        }
    return {
        "tvl_usd": 0.0,
        "apy_percent": 0.0,
        "health_factor": 0.0,
        "ltv_percent": 0.0,
        "buffer_percent": 0.0,
        "usyc_share": 55.0,
        "morpho_share": 45.0,
    }


def simulate_snowball(deposit: float, leverage: float, days: int) -> dict:
    if MOCK_MODE:
        apy = 0.05 * leverage
        projected = deposit * (1 + apy) ** (days / 365)
        return {"projected_value": projected, "assumed_apy": apy * 100}
    return {"projected_value": deposit, "assumed_apy": 0.0}


def history_points(days: int = 30) -> list[dict]:
    base = 2_800_000.0
    out: list[dict] = []
    for i in range(days):
        jitter = random.uniform(-0.002, 0.003)
        base *= 1 + jitter
        out.append({"t": f"D-{days - i}", "value": base})
    return out


def harvest_events(limit: int = 5) -> list[dict]:
    ev: list[dict] = []
    for i in range(limit):
        ev.append(
            {
                "id": f"h-{i}",
                "t": f"2026-04-{max(1, 8 - i):02d}T12:00:00Z",
                "amountUsd": random.uniform(38, 45),
            }
        )
    return ev
