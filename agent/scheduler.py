import asyncio
import logging
import os
import httpx
from strategies import StrategyType, get_strategy

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("scheduler")

AGENT_URL = os.environ.get("AGENT_URL", "http://localhost:8000")
ACTIVE_STRATEGY = StrategyType(os.environ.get("ACTIVE_STRATEGY", "YieldMax"))


async def call_agent(message: str) -> dict:
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(f"{AGENT_URL}/agent/chat", json={"session_id": "scheduler", "message": message})
        return r.json()


async def run_harvest():
    log.info("[harvest] triggering...")
    result = await call_agent("harvest_and_rebalance")
    log.info("[harvest] %s", result.get("reply", result))


async def run_risk_check():
    result = await call_agent("check_risk_and_deleverage")
    reply = result.get("reply", "")
    if "deleverage" in reply.lower() or "at_risk" in reply.lower():
        log.warning("[risk] ACTION TAKEN: %s", reply)
    else:
        log.info("[risk] ok")


async def main():
    cfg = get_strategy(ACTIVE_STRATEGY)
    risk_interval_s = 10
    harvest_interval_s = int(cfg.harvest_interval_h * 3600)
    harvest_max_s = int(cfg.harvest_max_h * 3600)
    log.info(
        "[scheduler] strategy=%s | harvest every %sh (max %sh) | risk check every 10s",
        cfg.name,
        cfg.harvest_interval_h,
        cfg.harvest_max_h,
    )
    last_harvest = 0.0
    while True:
        now = asyncio.get_event_loop().time()
        await run_risk_check()
        time_since = now - last_harvest
        if time_since >= harvest_interval_s:
            await run_harvest()
            last_harvest = now
        elif time_since >= harvest_max_s:
            log.info("[harvest] forcing due to max interval")
            await run_harvest()
            last_harvest = now
        await asyncio.sleep(risk_interval_s)


if __name__ == "__main__":
    asyncio.run(main())
