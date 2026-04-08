# Snowball AI (MVP)

Autonomous AI-agent platform for hybrid RWA yield management on **Arc Testnet**: Next.js dashboard + FastAPI/LangGraph agent + Foundry contracts.

## Prerequisites

- Node.js 20+
- Python 3.11+
- [Foundry](https://book.getfoundry.sh/) (`forge`, `cast`)

## One-command setup

```bash
chmod +x scripts/setup.sh && ./scripts/setup.sh
```

This installs `apps/web` npm dependencies and creates a Python virtualenv in `agent/.venv` with `requirements.txt`.

## Run the stack

### 1. Smart contracts (optional)

```bash
cd contracts
forge build
forge test
```

Deploy to Arc Testnet (requires `PRIVATE_KEY`):

```bash
export PRIVATE_KEY=0x...
forge script script/DeployToArcDemo.s.sol --rpc-url arc_testnet --broadcast
```

Addresses are written to `contracts/deployments/arc-testnet.json`. Set `NEXT_PUBLIC_SNOWBALL_VAULT` in `apps/web/.env.local` to the deployed vault.

### 2. Agent API

```bash
cd agent
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

- **MOCK_MODE=true** (default): deterministic mock portfolio + mock LLM reply (no Anthropic key required).
- **MOCK_MODE=false** + **ANTHROPIC_API_KEY**: full **LangGraph** + **Claude** tool loop.

### 3. Web dashboard

```bash
cd apps/web
cp .env.local.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → `/dashboard` (home redirects). **Pitch mode**: `/pitch`.

## Switching from mock mode to real contracts

1. Deploy contracts and set `NEXT_PUBLIC_SNOWBALL_VAULT` in `apps/web/.env.local`.
2. Set `MOCK_MODE=false` in `agent/.env` and provide `ANTHROPIC_API_KEY` for the live agent.
3. Fill `PRIVATE_KEY`, `VAULT_ADDRESS`, and `ARC_RPC_URL` for future on-chain tool implementations (MVP tools remain mocked unless extended).

## Arc Testnet faucet

Use the official Arc documentation / Discord for testnet ETH and USDC — links change; search **Arc Network testnet faucet** on [https://www.arc.network](https://www.arc.network).

## Monte Carlo worker

The pitch page loads `src/workers/monte-carlo.worker.ts` via the bundler. A copy under `public/` is not required for Next.js 15.

## Phase 2 (not in MVP)

See `// Phase 2` notes in code (Circle DC Wallets, LangSmith UI, PDF export, auth, Postgres, mobile layout).
