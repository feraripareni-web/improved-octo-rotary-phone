from __future__ import annotations

import os
from langchain_anthropic import ChatAnthropic
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.tools import tool
from langgraph.prebuilt import create_react_agent

import tools.bridge as bridge_tools
import tools.portfolio as portfolio_tools
import tools.risk as risk_tools
import tools.vault as vault_tools

MOCK_MODE = os.getenv("MOCK_MODE", "true").lower() == "true"

SYSTEM_PROMPT = """You are Snowball AI, an autonomous DeFi yield management agent on Arc Testnet.

You manage a Hybrid RWA Vault with three available strategies:

• Conservative  — 60% USYC / 40% RWA, 1.65x leverage, 8–14% APY. Safe, set & forget.
• YieldMax      — 35% USYC / 65% RWA, 2.25x leverage, 15–25% APY. Best risk/reward. DEFAULT.
• Aggressive    — 20% USYC / 80% RWA, 3.0x leverage, 22–34% APY. Max yield, higher risk.

RWA collateral tokens: mFONE (18% APY mock), sSACRED (22% APY mock), mTBILL (9% APY mock).
Bridge: Circle CCTP V2, Arc Testnet (domain 9) ↔ Base Sepolia (domain 6).
Lending: Morpho Blue on Base Sepolia (0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb).

Rules:
1. Always check health factor before leveraged operations.
2. Confirm strategy switches with user before executing on-chain.
3. Auto-deleverage is automatic — inform user after the fact.
4. Include tx hashes and APY estimates in responses.
5. Never expose private keys. Never execute unasked operations.
6. When suggesting a strategy, explain the risk/reward tradeoff clearly.
"""


@tool
def deposit(amount_usdc: float, leverage_x: float) -> dict:
    return {"status": "ok", "tx_hash": "0xabababababababababababababababab"}


@tool
def withdraw(shares: float) -> dict:
    return {"status": "ok", "tx_hash": "0xcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"}


@tool
def harvest_and_rebalance() -> dict:
    return vault_tools.harvest_and_rebalance()


@tool
def bridge_to_morpho(amount: float) -> dict:
    return {"status": "ok", "message": f"Bridge initiated for {amount} USDC"}


@tool
def get_portfolio_status() -> dict:
    return portfolio_tools.get_portfolio_status()


@tool
def simulate_snowball(deposit: float, leverage: float, days: int) -> dict:
    return portfolio_tools.simulate_snowball(deposit, leverage, days)


@tool
def check_risk_and_deleverage() -> dict:
    r = risk_tools.check_risk()
    if r.get("is_at_risk"):
        risk_tools.deleverage()
    return r


TOOLS = [
    deposit,
    withdraw,
    harvest_and_rebalance,
    bridge_to_morpho,
    get_portfolio_status,
    simulate_snowball,
    check_risk_and_deleverage,
    vault_tools.set_strategy,
    vault_tools.get_strategy_info,
    vault_tools.simulate_strategy_comparison,
]

_graph = None


def get_graph():
    global _graph
    if _graph is not None:
        return _graph
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    if not api_key:
        return None
    model = ChatAnthropic(
        model=os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-20250514"),
        api_key=api_key,
        temperature=0.2,
    )
    _graph = create_react_agent(model, TOOLS)
    return _graph


async def invoke_agent(message: str) -> str:
    lower = message.lower().strip()
    if lower.startswith("set_strategy "):
        name = message.split(" ", 1)[1].strip()
        return str(vault_tools.set_strategy.invoke({"strategy_name": name}))
    if "get_strategy_info" in lower:
        return str(vault_tools.get_strategy_info.invoke({}))
    if "simulate" in lower and "usdc" in lower:
        return str(vault_tools.simulate_strategy_comparison.invoke({"deposit_usdc": 10000, "days": 365}))
    if MOCK_MODE:
        p = portfolio_tools.get_portfolio_status()
        return (
            f"[MOCK_MODE] Snapshot — TVL ${p['tvl_usd']:,.0f}, APY {p['apy_percent']:.1f}%, "
            f"HF {p['health_factor']:.2f}, LTV {p['ltv_percent']:.1f}%."
        )
    graph = get_graph()
    if graph is None:
        return "Set ANTHROPIC_API_KEY to enable LangGraph agent."
    result = await graph.ainvoke({"messages": [SystemMessage(content=SYSTEM_PROMPT), HumanMessage(content=message)]})
    msgs = result.get("messages", [])
    content = getattr(msgs[-1], "content", "") if msgs else ""
    return str(content) if content else "Done."
