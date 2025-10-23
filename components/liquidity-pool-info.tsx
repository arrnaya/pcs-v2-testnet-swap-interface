"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useWeb3 } from "@/lib/web3-provider"
import { Contract, formatUnits } from "ethers"
import { CONTRACTS, FACTORY_ABI, PAIR_ABI } from "@/lib/constants"
import { Loader2, Droplets } from "lucide-react"

interface Token {
  address: string
  symbol: string
  name: string
  decimals: number
}

interface PoolInfoProps {
  tokenA: Token | null
  tokenB: Token | null
}

export function LiquidityPoolInfo({ tokenA, tokenB }: PoolInfoProps) {
  const { provider, account } = useWeb3()
  const [loading, setLoading] = useState(false)
  const [poolData, setPoolData] = useState<{
    pairAddress: string | null
    reserve0: string
    reserve1: string
    totalSupply: string
    userBalance: string
    userShare: string
  } | null>(null)

  useEffect(() => {
    if (!provider || !tokenA || !tokenB) {
      setPoolData(null)
      return
    }

    const fetchPoolData = async () => {
      try {
        setLoading(true)
        const factoryContract = new Contract(CONTRACTS.FACTORY, FACTORY_ABI, provider)
        const pairAddress = await factoryContract.getPair(tokenA.address, tokenB.address)

        if (pairAddress === "0x0000000000000000000000000000000000000000") {
          setPoolData(null)
          return
        }

        const pairContract = new Contract(pairAddress, PAIR_ABI, provider)
        const [reserves, totalSupply, token0Address] = await Promise.all([
          pairContract.getReserves(),
          pairContract.totalSupply(),
          pairContract.token0(),
        ])

        const isToken0 = tokenA.address.toLowerCase() === token0Address.toLowerCase()
        const reserve0 = formatUnits(isToken0 ? reserves[0] : reserves[1], tokenA.decimals)
        const reserve1 = formatUnits(isToken0 ? reserves[1] : reserves[0], tokenB.decimals)

        let userBalance = "0"
        let userShare = "0"

        if (account) {
          const balance = await pairContract.balanceOf(account)
          userBalance = formatUnits(balance, 18)
          const totalSupplyNum = Number.parseFloat(formatUnits(totalSupply, 18))
          const userBalanceNum = Number.parseFloat(userBalance)
          if (totalSupplyNum > 0) {
            userShare = ((userBalanceNum / totalSupplyNum) * 100).toFixed(4)
          }
        }

        setPoolData({
          pairAddress,
          reserve0,
          reserve1,
          totalSupply: formatUnits(totalSupply, 18),
          userBalance,
          userShare,
        })
      } catch (error) {
        console.error("Failed to fetch pool data:", error)
        setPoolData(null)
      } finally {
        setLoading(false)
      }
    }

    fetchPoolData()
  }, [provider, tokenA, tokenB, account])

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

        {account && Number.parseFloat(poolData.userBalance) > 0 && (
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
