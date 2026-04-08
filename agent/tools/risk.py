import os

MOCK_MODE = os.getenv("MOCK_MODE", "true").lower() == "true"


def check_risk() -> dict:
    if MOCK_MODE:
        return {"health_factor": 1.72, "ltv_percent": 54.3, "is_at_risk": False}
    return {"health_factor": 0.0, "ltv_percent": 0.0, "is_at_risk": True}


def deleverage() -> dict:
    if MOCK_MODE:
        print("[MOCK] deleverage executed")
        return {"status": "ok", "message": "Deleverage simulated"}
    return {"status": "error"}
