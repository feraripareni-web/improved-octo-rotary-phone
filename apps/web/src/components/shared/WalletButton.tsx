"use client";

// Phase 2: Circle Developer-Controlled Wallets SDK (MVP: MetaMask injected only).

import { useEffect, useState } from "react";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { Button } from "@/components/ui/button";

export function WalletButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <Button variant="outline" size="sm" disabled>
        Connect
      </Button>
    );
  }

  if (!isConnected) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => connect({ connector: connectors[0] })}
      >
        Connect wallet
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500">{address?.slice(0, 6)}…{address?.slice(-4)}</span>
      <Button variant="outline" size="sm" onClick={() => disconnect()}>
        Disconnect
      </Button>
    </div>
  );
}
