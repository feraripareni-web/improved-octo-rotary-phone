import json
import os
from pathlib import Path

from dotenv import load_dotenv
from eth_account import Account
from web3 import Web3

load_dotenv()

RPC_URL = os.environ.get("ARC_RPC_URL", "https://rpc.testnet.arc.network")
w3 = Web3(Web3.HTTPProvider(RPC_URL))
account = Account.from_key(os.environ["PRIVATE_KEY"]) if os.environ.get("PRIVATE_KEY") else None


def load_deployments() -> dict:
    path = Path(__file__).parent.parent / "contracts" / "deployments" / "arc-testnet.json"
    if path.exists():
        return json.loads(path.read_text())
    return {}


_deps = load_deployments()
for env_key, dep_key in [
    ("VAULT_ADDRESS", "SnowballVault"),
    ("STRATEGY_ADDRESS", "HybridStrategy"),
    ("RISK_ADDRESS", "RiskManager"),
]:
    if not os.environ.get(env_key) and _deps.get(dep_key):
        os.environ[env_key] = _deps[dep_key]
        print(f"[chain] loaded {env_key} = {_deps[dep_key]}")


MINIMAL_ERC20_ABI = [
    {
        "name": "approve",
        "type": "function",
        "stateMutability": "nonpayable",
        "inputs": [{"name": "spender", "type": "address"}, {"name": "amount", "type": "uint256"}],
        "outputs": [{"type": "bool"}],
    },
    {
        "name": "balanceOf",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "account", "type": "address"}],
        "outputs": [{"type": "uint256"}],
    },
    {
        "name": "decimals",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [{"type": "uint8"}],
    },
]

VAULT_ABI = [
    {"name": "totalAssets", "type": "function", "stateMutability": "view", "inputs": [], "outputs": [{"type": "uint256"}]},
    {
        "name": "balanceOf",
        "type": "function",
        "stateMutability": "view",
        "inputs": [{"name": "account", "type": "address"}],
        "outputs": [{"type": "uint256"}],
    },
    {
        "name": "deposit",
        "type": "function",
        "stateMutability": "nonpayable",
        "inputs": [{"name": "assets", "type": "uint256"}, {"name": "receiver", "type": "address"}],
        "outputs": [{"type": "uint256"}],
    },
    {
        "name": "redeem",
        "type": "function",
        "stateMutability": "nonpayable",
        "inputs": [
            {"name": "shares", "type": "uint256"},
            {"name": "receiver", "type": "address"},
            {"name": "owner", "type": "address"},
        ],
        "outputs": [{"type": "uint256"}],
    },
    {"name": "harvest", "type": "function", "stateMutability": "nonpayable", "inputs": [], "outputs": []},
]

RISK_ABI = [
    {
        "name": "checkHealth",
        "type": "function",
        "stateMutability": "view",
        "inputs": [],
        "outputs": [
            {"name": "hf", "type": "uint256"},
            {"name": "ltv", "type": "uint256"},
            {"name": "isAtRisk", "type": "bool"},
        ],
    }
]


def get_contract(name: str, address: str):
    abi_map = {"ERC20": MINIMAL_ERC20_ABI, "SnowballVault": VAULT_ABI, "RiskManager": RISK_ABI}
    artifact = Path(__file__).parent.parent / "contracts" / "out" / f"{name}.sol" / f"{name}.json"
    if artifact.exists():
        abi = json.loads(artifact.read_text())["abi"]
    else:
        abi = abi_map.get(name, MINIMAL_ERC20_ABI)
    return w3.eth.contract(address=Web3.to_checksum_address(address), abi=abi)


def send_tx(contract_fn, value: int = 0) -> str:
    if not account:
        raise RuntimeError("PRIVATE_KEY not set in .env")
    tx = contract_fn.build_transaction(
        {
            "from": account.address,
            "nonce": w3.eth.get_transaction_count(account.address),
            "gas": 600_000,
            "gasPrice": w3.to_wei("1", "gwei"),
            "value": value,
            "chainId": 5042002,
        }
    )
    signed = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=120)
    if receipt["status"] != 1:
        raise RuntimeError(f"TX reverted: {tx_hash.hex()}")
    return tx_hash.hex()
