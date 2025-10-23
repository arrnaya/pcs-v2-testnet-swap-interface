"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Droplets } from "lucide-react"

interface Token {
  address: string
  symbol: string
  name: string
  decimals: number
}

interface PoolData {
  pairAddress: string
  reserve0: string
  reserve1: string
  totalSupply: string
  userBalance: string
  userShare: string
}

interface PoolInfoProps {
  tokenA: Token | null
  tokenB: Token | null
  poolData: PoolData | null
  loading: boolean
}

export function LiquidityPoolInfo({ tokenA, tokenB, poolData, loading }: PoolInfoProps) {
  if (!tokenA || !tokenB) {
    return null
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  if (!poolData) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Droplets className="h-12 w-12 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">
            No liquidity pool exists for {tokenA.symbol}/{tokenB.symbol}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Be the first to add liquidity!</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Pool Info: {tokenA.symbol}/{tokenB.symbol}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Pooled {tokenA.symbol}</p>
            <p className="text-sm font-semibold">{Number.parseFloat(poolData.reserve0).toFixed(4)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Pooled {tokenB.symbol}</p>
            <p className="text-sm font-semibold">{Number.parseFloat(poolData.reserve1).toFixed(4)}</p>
          </div>
        </div>

        {Number.parseFloat(poolData.userBalance) > 0 && (
          <>
            <div className="border-t pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Your LP Tokens</span>
                <span className="text-sm font-semibold">{Number.parseFloat(poolData.userBalance).toFixed(6)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Your Pool Share</span>
                <span className="text-sm font-semibold">{poolData.userShare}%</span>
              </div>
            </div>
          </>
        )}

        <div className="border-t pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Exchange Rate</span>
            <span className="text-xs">
              1 {tokenA.symbol} ={" "}
              {(Number.parseFloat(poolData.reserve1) / Number.parseFloat(poolData.reserve0)).toFixed(6)} {tokenB.symbol}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
