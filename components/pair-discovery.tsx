"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useWeb3 } from "@/lib/web3-provider"
import { Contract, formatUnits } from "ethers"
import { CONTRACTS, FACTORY_ABI, PAIR_ABI, ERC20_ABI } from "@/lib/constants"
import { Search, TrendingUp, Droplets, Loader2 } from "lucide-react"

interface PairInfo {
  pairAddress: string
  token0: {
    address: string
    symbol: string
    name: string
  }
  token1: {
    address: string
    symbol: string
    name: string
  }
  reserve0: string
  reserve1: string
  totalSupply: string
  price: string
}

export function PairDiscovery() {
  const { provider } = useWeb3()
  const [searchQuery, setSearchQuery] = useState("")
  const [pairs, setPairs] = useState<PairInfo[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [allPairsCount, setAllPairsCount] = useState(0)

  useEffect(() => {
    if (!provider) return

    const fetchPairsCount = async () => {
      try {
        const factoryContract = new Contract(CONTRACTS.FACTORY, FACTORY_ABI, provider)
        const count = await factoryContract.allPairsLength()
        setAllPairsCount(Number(count))
      } catch (error) {
        console.error("Failed to fetch pairs count:", error)
      }
    }

    fetchPairsCount()
  }, [provider])

  const fetchPairInfo = async (pairAddress: string): Promise<PairInfo | null> => {
    if (!provider) return null

    try {
      const pairContract = new Contract(pairAddress, PAIR_ABI, provider)
      const [reserves, token0Address, token1Address, totalSupply] = await Promise.all([
        pairContract.getReserves(),
        pairContract.token0(),
        pairContract.token1(),
        pairContract.totalSupply(),
      ])

      const token0Contract = new Contract(token0Address, ERC20_ABI, provider)
      const token1Contract = new Contract(token1Address, ERC20_ABI, provider)

      const [token0Symbol, token0Name, token1Symbol, token1Name, token0Decimals, token1Decimals] = await Promise.all([
        token0Contract.symbol(),
        token0Contract.name(),
        token1Contract.symbol(),
        token1Contract.name(),
        token0Contract.decimals(),
        token1Contract.decimals(),
      ])

      const reserve0 = formatUnits(reserves[0], token0Decimals)
      const reserve1 = formatUnits(reserves[1], token1Decimals)
      const price = (Number(reserve1) / Number(reserve0)).toFixed(6)

      return {
        pairAddress,
        token0: {
          address: token0Address,
          symbol: token0Symbol,
          name: token0Name,
        },
        token1: {
          address: token1Address,
          symbol: token1Symbol,
          name: token1Name,
        },
        reserve0,
        reserve1,
        totalSupply: formatUnits(totalSupply, 18),
        price,
      }
    } catch (error) {
      console.error("Failed to fetch pair info:", error)
      return null
    }
  }

  const handleSearch = async () => {
    if (!provider || !searchQuery) return

    setIsLoading(true)
    try {
      // Check if search query is a pair address
      if (searchQuery.startsWith("0x") && searchQuery.length === 42) {
        const pairInfo = await fetchPairInfo(searchQuery)
        if (pairInfo) {
          setPairs([pairInfo])
        }
      } else {
        // Search by token symbol - fetch recent pairs
        const factoryContract = new Contract(CONTRACTS.FACTORY, FACTORY_ABI, provider)
        const pairsCount = await factoryContract.allPairsLength()
        const count = Number(pairsCount)
        const maxPairs = Math.min(count, 10)

        const pairPromises: Promise<PairInfo | null>[] = []
        for (let i = Math.max(0, count - maxPairs); i < count; i++) {
          const pairAddress = await factoryContract.allPairs(i)
          pairPromises.push(fetchPairInfo(pairAddress))
        }

        const allPairs = await Promise.all(pairPromises)
        const validPairs = allPairs.filter((p): p is PairInfo => p !== null)

        // Filter by search query
        const filtered = validPairs.filter(
          (pair) =>
            pair.token0.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
            pair.token1.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
            pair.token0.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            pair.token1.name.toLowerCase().includes(searchQuery.toLowerCase()),
        )

        setPairs(filtered)
      }
    } catch (error) {
      console.error("Search failed:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadTopPairs = async () => {
    if (!provider) return

    setIsLoading(true)
    try {
      const factoryContract = new Contract(CONTRACTS.FACTORY, FACTORY_ABI, provider)
      const pairsCount = await factoryContract.allPairsLength()
      const count = Number(pairsCount)
      const maxPairs = Math.min(count, 5)

      const pairPromises: Promise<PairInfo | null>[] = []
      for (let i = Math.max(0, count - maxPairs); i < count; i++) {
        const pairAddress = await factoryContract.allPairs(i)
        pairPromises.push(fetchPairInfo(pairAddress))
      }

      const allPairs = await Promise.all(pairPromises)
      const validPairs = allPairs.filter((p): p is PairInfo => p !== null)
      setPairs(validPairs.reverse())
    } catch (error) {
      console.error("Failed to load top pairs:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadTopPairs()
  }, [provider])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Pair Discovery</span>
          <span className="text-sm font-normal text-muted-foreground">{allPairsCount} Total Pairs</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by token symbol or pair address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="pl-9"
            />
          </div>
          <Button onClick={handleSearch} disabled={isLoading || !searchQuery}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : pairs.length > 0 ? (
          <div className="space-y-2">
            {pairs.map((pair) => (
              <div
                key={pair.pairAddress}
                className="p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {pair.token0.symbol}/{pair.token1.symbol}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {pair.token0.name} / {pair.token1.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-green-600">
                    <TrendingUp className="h-4 w-4" />
                    <span className="font-semibold">{pair.price}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">{pair.token0.symbol} Reserve</p>
                      <p className="text-sm font-semibold">{Number.parseFloat(pair.reserve0).toFixed(2)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">{pair.token1.symbol} Reserve</p>
                      <p className="text-sm font-semibold">{Number.parseFloat(pair.reserve1).toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground">
                    Pair Address: {pair.pairAddress.slice(0, 6)}...{pair.pairAddress.slice(-4)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <p>No pairs found</p>
            <p className="text-sm mt-1">Try searching for a different token or pair address</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
