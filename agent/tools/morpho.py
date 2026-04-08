import os

MOCK_MODE = os.getenv("MOCK_MODE", "true").lower() == "true"


def morpho_status() -> dict:
    if MOCK_MODE:
        return {"health_factor": 1.72, "ltv": 0.543}
    return {"health_factor": 0.0, "ltv": 0.0}
