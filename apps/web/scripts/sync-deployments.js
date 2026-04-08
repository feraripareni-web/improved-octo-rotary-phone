const fs = require("fs");
const path = require("path");

const depFile = path.join(__dirname, "../../../contracts/deployments/arc-testnet.json");
const envFile = path.join(__dirname, "../.env.local");

if (!fs.existsSync(depFile)) {
  console.log("No deployments/arc-testnet.json found — deploy contracts first");
  process.exit(0);
}

const deps = JSON.parse(fs.readFileSync(depFile, "utf8"));

const newVars = {
  NEXT_PUBLIC_VAULT_ADDRESS: deps.SnowballVault || "",
  NEXT_PUBLIC_STRATEGY_ADDRESS: deps.HybridStrategy || "",
  NEXT_PUBLIC_RISK_ADDRESS: deps.RiskManager || "",
  NEXT_PUBLIC_MFONE_ADDRESS: deps.mFONE || "",
  NEXT_PUBLIC_SSACRED_ADDRESS: deps.sSACRED || "",
  NEXT_PUBLIC_MTBILL_ADDRESS: deps.mTBILL || "",
};

const existing = fs.existsSync(envFile)
  ? Object.fromEntries(
      fs
        .readFileSync(envFile, "utf8")
        .split("\n")
        .filter((l) => l.includes("="))
        .map((l) => {
          const i = l.indexOf("=");
          return [l.slice(0, i), l.slice(i + 1)];
        }),
    )
  : {};

const merged = Object.entries({ ...existing, ...newVars })
  .map(([k, v]) => `${k}=${v}`)
  .join("\n");

fs.writeFileSync(envFile, merged);
console.log("Synced to .env.local:", newVars);
