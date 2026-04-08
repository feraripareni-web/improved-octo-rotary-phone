"use client";

import { useMemo } from "react";
import { formatUnits } from "viem";
import { useAccount, useReadContract } from "wagmi";
import { ADDRESSES, VAULT_ABI } from "@/lib/constants";

function vaultAddr(): `0x${string}` {
  const v = process.env.NEXT_PUBLIC_VAULT_ADDRESS ?? ADDRESSES.SNOWBALL_VAULT;
  return v as `0x${string}`;
}

export function useVaultData() {
  const { address } = useAccount();
  const va = useMemo(() => vaultAddr(), []);
  const isZero = va === "0x0000000000000000000000000000000000000000";

  const totalAssets = useReadContract({
    address: isZero ? undefined : va,
    abi: VAULT_ABI,
    functionName: "totalAssets",
    query: { enabled: !isZero, retry: false },
  });

  const balance = useReadContract({
    address: isZero ? undefined : va,
    abi: VAULT_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !isZero && !!address, retry: false },
  });

  const sharesFormatted =
    balance.data !== undefined ? Number(formatUnits(balance.data as bigint, 18)) : undefined;

  return {
    isDemo: isZero,
    vaultAddress: va,
    totalAssetsRaw: totalAssets.data as bigint | undefined,
    sharesFormatted,
    readError: totalAssets.error ?? balance.error,
    refetch: () => {
      void totalAssets.refetch();
      void balance.refetch();
    },
  };
}
