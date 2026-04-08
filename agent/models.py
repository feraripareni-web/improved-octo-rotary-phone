from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    session_id: str
    message: str


class ChatResponse(BaseModel):
    reply: str
    tool_calls: list[dict] = Field(default_factory=list)


class PortfolioStatus(BaseModel):
    tvl_usd: float
    apy_percent: float
    health_factor: float
    ltv_percent: float
    buffer_percent: float
    usyc_share: float = 55.0
    morpho_share: float = 45.0
    source: str = "mock"


class VaultTxResponse(BaseModel):
    tx_hash: str


class HarvestResponse(BaseModel):
    harvested_usdc: float
    new_apy: float


class HealthResponse(BaseModel):
    status: str = "ok"
