import asyncio
import os

MOCK_MODE = os.getenv("MOCK_MODE", "true").lower() == "true"


async def bridge_to_morpho(amount: float) -> dict:
    if MOCK_MODE:
        print(f"[MOCK] bridge_to_morpho amount={amount} — waiting 3s")
        await asyncio.sleep(3)
        return {"status": "ok", "message": "CCTP bridge simulated"}
    return {"status": "error", "message": "Not implemented without MOCK_MODE"}
