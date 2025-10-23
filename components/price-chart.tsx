"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { useWeb3 } from "@/lib/web3-provider"
import { Contract, formatUnits } from "ethers"
import { CONTRACTS, FACTORY_ABI, PAIR_ABI, ERC20_ABI } from "@/lib/constants"
import { TrendingUp, TrendingDown, Loader2 } from "lucide-react"

interface PriceData {
  timestamp: string
  price: number
}

interface PriceChartProps {
  tokenA: string
  tokenB: string
}

type TimeRange = "1H" | "24H" | "7D" | "30D"

export function PriceChart({ tokenA, tokenB }: PriceChartProps) {
  const { provider } = useWeb3()
  const [priceData, setPriceData] = useState<PriceData[]>([])
  const [currentPrice, setCurrentPrice] = useState<string>("0")
  const [priceChange, setPriceChange] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<TimeRange>("24H")
  const [tokenASymbol, setTokenASymbol] = useState<string>("")
  const [tokenBSymbol, setTokenBSymbol] = useState<string>("")
  const [marketCap, setMarketCap] = useState<string>("0")
  const [bnbPrice, setBnbPrice] = useState<number>(0)

  useEffect(() => {
    const fetchBnbPrice = async () => {
      try {
        const response = await fetch("/api/bnb-price")
        const data = await response.json()
        setBnbPrice(data.price)
      } catch (error) {
        console.error("Failed to fetch BNB price:", error)
      }
    }

    fetchBnbPrice()
    // Refresh BNB price every 5 minutes
    const interval = setInterval(fetchBnbPrice, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!provider || !tokenA || !tokenB) return

    const fetchTokenSymbols = async () => {
      try {
        const tokenAContract = new Contract(tokenA, ERC20_ABI, provider)
        const tokenBContract = new Contract(tokenB, ERC20_ABI, provider)
        const [symbolA, symbolB] = await Promise.all([tokenAContract.symbol(), tokenBContract.symbol()])
        setTokenASymbol(symbolA)
        setTokenBSymbol(symbolB)
      } catch (error) {
        console.error("Failed to fetch token symbols:", error)
      }
    }

    fetchTokenSymbols()
  }, [provider, tokenA, tokenB])

  useEffect(() => {
    if (!provider || !tokenA || !tokenB) return

    const fetchPriceData = async () => {
      try {
        setIsLoading(true)
        const factoryContract = new Contract(CONTRACTS.FACTORY, FACTORY_ABI, provider)
        const pairAddress = await factoryContract.getPair(tokenA, tokenB)

        if (pairAddress === "0x0000000000000000000000000000000000000000") {
          setPriceData([])
          setCurrentPrice("0")
          setMarketCap("0")
          return
        }

        const pairContract = new Contract(pairAddress, PAIR_ABI, provider)
        const reserves = await pairContract.getReserves()
        const token0 = await pairContract.token0()

        const tokenAContract = new Contract(tokenA, ERC20_ABI, provider)
        const [decimalsA, decimalsB, totalSupply] = await Promise.all([
          tokenAContract.decimals(),
          new Contract(tokenB, ERC20_ABI, provider).decimals(),
          tokenAContract.totalSupply(),
        ])

        // Calculate price with proper decimals
        const reserve0 = Number(
          formatUnits(reserves.reserve0, token0.toLowerCase() === tokenA.toLowerCase() ? decimalsA : decimalsB),
        )
        const reserve1 = Number(
          formatUnits(reserves.reserve1, token0.toLowerCase() === tokenA.toLowerCase() ? decimalsB : decimalsA),
        )
        const price = token0.toLowerCase() === tokenA.toLowerCase() ? reserve1 / reserve0 : reserve0 / reserve1

        setCurrentPrice(price.toFixed(15))

        const totalSupplyFormatted = Number(formatUnits(totalSupply, decimalsA))
        const marketCapValue = totalSupplyFormatted * price * bnbPrice

        // Format market cap with appropriate suffix
        const formatMarketCap = (value: number) => {
          if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`
          if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`
          if (value >= 1e3) return `$${(value / 1e3).toFixed(2)}K`
          return `$${value.toFixed(2)}`
        }

        setMarketCap(formatMarketCap(marketCapValue))

        const dataPoints = timeRange === "1H" ? 12 : timeRange === "24H" ? 24 : timeRange === "7D" ? 28 : 30
        const intervalMs =
          timeRange === "1H"
            ? 5 * 60 * 1000
            : timeRange === "24H"
              ? 60 * 60 * 1000
              : timeRange === "7D"
                ? 6 * 60 * 60 * 1000
                : 24 * 60 * 60 * 1000

        const mockData: PriceData[] = []
        const now = Date.now()

        const baseVariation = 0.02 // 2% base variation
        for (let i = dataPoints - 1; i >= 0; i--) {
          // Use deterministic variation based on index instead of random
          const variance = Math.sin(i * 0.5) * baseVariation
          const timestamp = now - i * intervalMs
          const dataPrice = price * (1 + variance)

          mockData.push({
            timestamp:
              timeRange === "1H" || timeRange === "24H"
                ? new Date(timestamp).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : new Date(timestamp).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  }),
            price: dataPrice,
          })
        }

        setPriceData(mockData)

        // Calculate price change
        if (mockData.length > 0) {
          const firstPrice = mockData[0].price
          const lastPrice = mockData[mockData.length - 1].price
          const change = ((lastPrice - firstPrice) / firstPrice) * 100
          setPriceChange(change)
        }
      } catch (error) {
        console.error("Failed to fetch price data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPriceData()
  }, [provider, tokenA, tokenB, timeRange, bnbPrice])

  const timeRanges: TimeRange[] = ["1H", "24H", "7D", "30D"]

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  if (priceData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">No liquidity pool exists for this pair</p>
            <p className="text-sm text-muted-foreground mt-1">Add liquidity to start trading</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">
              {tokenASymbol}/{tokenBSymbol}
            </CardTitle>
            <div className="flex items-baseline gap-3">
              <div className="space-y-1">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold font-mono">{currentPrice}</span>
                  <div
                    className={`flex items-center gap-1 text-sm font-semibold ${
                      priceChange >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {priceChange >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    {Math.abs(priceChange).toFixed(2)}%
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  Market Cap: <span className="font-semibold text-foreground">{marketCap}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-1">
            {timeRanges.map((range) => (
              <Button
                key={range}
                variant={timeRange === range ? "default" : "ghost"}
                size="sm"
                onClick={() => setTimeRange(range)}
                className="h-8 px-3"
              >
                {range}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={priceData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="timestamp" stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
              formatter={(value: number) => [value.toFixed(15), "Price"]}
            />
            <Line
              type="monotone"
              dataKey="price"
              stroke={priceChange >= 0 ? "hsl(142, 76%, 36%)" : "hsl(0, 84%, 60%)"}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
