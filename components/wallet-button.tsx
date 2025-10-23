"use client"

import { useWeb3 } from "@/lib/web3-provider"
import { Button } from "@/components/ui/button"
import { Wallet } from "lucide-react"

export function WalletButton() {
  const { account, isConnecting, connect, disconnect } = useWeb3()

  if (account) {
    return (
      <Button variant="outline" onClick={disconnect} className="gap-2 bg-transparent">
        <Wallet className="h-4 w-4" />
        {account.slice(0, 6)}...{account.slice(-4)}
      </Button>
    )
  }

  return (
    <Button onClick={connect} disabled={isConnecting} className="gap-2">
      <Wallet className="h-4 w-4" />
      {isConnecting ? "Connecting..." : "Connect Wallet"}
    </Button>
  )
}
