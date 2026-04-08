from __future__ import annotations

import asyncio
import json
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from db import init_db, log_message
from graph import invoke_agent
from models import ChatRequest, ChatResponse, HarvestResponse, HealthResponse, PortfolioStatus, VaultTxResponse

load_dotenv()

SESSION_TEXT: dict[str, str] = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="Snowball AI Agent", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> HealthResponse:
    return HealthResponse(status="ok")


@app.get("/portfolio/status", response_model=PortfolioStatus)
async def portfolio_status() -> PortfolioStatus:
    from tools.portfolio import get_portfolio_status

    data = get_portfolio_status()
    return PortfolioStatus(
        tvl_usd=float(data["tvl_usd"]),
        apy_percent=float(data["apy_percent"]),
        health_factor=float(data["health_factor"]),
        ltv_percent=float(data["ltv_percent"]),
        buffer_percent=float(data["buffer_percent"]),
        usyc_share=float(data.get("usyc_share", 55)),
        morpho_share=float(data.get("morpho_share", 45)),
        source="on-chain" if os.getenv("VAULT_ADDRESS") else "mock",
    )


@app.get("/portfolio/history")
async def portfolio_history(
    days: int = 30,
    history_type: str = Query("all", alias="type"),
):
    from tools.portfolio import harvest_events, history_points

    if history_type == "harvest":
        return {"harvests": harvest_events(5)}
    points = history_points(min(days, 90))
    if history_type == "all":
        return {"points": points, "harvests": harvest_events(5)}
    return {"points": points}


@app.post("/vault/deposit", response_model=VaultTxResponse)
async def vault_deposit(body: dict) -> VaultTxResponse:
    from tools import vault as vault_tools

    r = await vault_tools.deposit(float(body.get("amount_usdc", 0)), float(body.get("leverage_x", 1)))
    return VaultTxResponse(tx_hash=str(r.get("tx_hash", "0x0")))


@app.post("/vault/withdraw", response_model=VaultTxResponse)
async def vault_withdraw(body: dict) -> VaultTxResponse:
    from tools import vault as vault_tools

    r = await vault_tools.withdraw(float(body.get("shares", 0)))
    return VaultTxResponse(tx_hash=str(r.get("tx_hash", "0x0")))


@app.post("/vault/harvest", response_model=HarvestResponse)
async def vault_harvest() -> HarvestResponse:
    from tools import vault as vault_tools

    r = await vault_tools.harvest()
    return HarvestResponse(harvested_usdc=float(r.get("harvested_usdc", 0)), new_apy=float(r.get("new_apy", 0)))


@app.post("/agent/chat", response_model=ChatResponse)
async def agent_chat(req: ChatRequest) -> ChatResponse:
    reply = await invoke_agent(req.message)
    SESSION_TEXT[req.session_id] = reply
    await log_message(req.session_id, "user", req.message)
    await log_message(req.session_id, "assistant", reply)
    return ChatResponse(reply=reply, tool_calls=[])


@app.get("/agent/stream")
async def agent_stream(session_id: str):
    async def event_generator():
        text = SESSION_TEXT.pop(session_id, "")
        if not text:
            yield f"data: {json.dumps({'chunk': '', 'done': True})}\n\n"
            return
        step = max(1, len(text) // 40)
        for i in range(0, len(text), step):
            chunk = text[i : i + step]
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
            await asyncio.sleep(0.02)
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")), reload=True)
