"use client"

import { WalletButton } from "@/components/wallet-button"
import { SwapInterface } from "@/components/swap-interface"
import { LiquidityInterface } from "@/components/liquidity-interface"
import { PriceChart } from "@/components/price-chart"
import { PairDiscovery } from "@/components/pair-discovery"
import { useWeb3 } from "@/lib/web3-provider"
import { COMMON_TOKENS, CONTRACTS } from "@/lib/constants"
import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Token {
  address: string
  symbol: string
  name: string
  decimals: number
}

export default function Home() {
  const { chainId } = useWeb3()
  const [selectedTokenA, setSelectedTokenA] = useState(COMMON_TOKENS[0].address)
  const [selectedTokenB, setSelectedTokenB] = useState(COMMON_TOKENS[1].address)

  const handleTokenChange = (tokenIn: Token | null, tokenOut: Token | null) => {
    if (tokenIn && tokenOut) {
      // Normalize token order: non-WBNB token as tokenA, WBNB as tokenB
      const wbnbAddress = CONTRACTS.WBNB.toLowerCase()
      const tokenInAddress = tokenIn.address.toLowerCase()
      const tokenOutAddress = tokenOut.address.toLowerCase()

      if (tokenOutAddress === wbnbAddress) {
        // tokenOut is WBNB, so tokenIn/WBNB
        setSelectedTokenA(tokenIn.address)
        setSelectedTokenB(tokenOut.address)
      } else if (tokenInAddress === wbnbAddress) {
        // tokenIn is WBNB, so tokenOut/WBNB
        setSelectedTokenA(tokenOut.address)
        setSelectedTokenB(tokenIn.address)
      } else {
        // Neither is WBNB, keep original order
        setSelectedTokenA(tokenIn.address)
        setSelectedTokenB(tokenOut.address)
      }
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">P</span>
            </div>
            <h1 className="text-xl font-bold">PancakeSwap DEX</h1>
          </div>
          <div className="flex items-center gap-4">
            {chainId && <div className="text-sm text-muted-foreground">BSC Testnet</div>}
            <WalletButton />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="trade" className="max-w-7xl mx-auto">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-3 mb-8">
            <TabsTrigger value="trade">Trade</TabsTrigger>
            <TabsTrigger value="liquidity">Liquidity</TabsTrigger>
            <TabsTrigger value="explore">Explore</TabsTrigger>
          </TabsList>

          <TabsContent value="trade" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <SwapInterface onTokenChange={handleTokenChange} />
              <PriceChart tokenA={selectedTokenA} tokenB={selectedTokenB} />
            </div>
          </TabsContent>

          <TabsContent value="liquidity" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <div>
                <LiquidityInterface />
              </div>
              <PriceChart tokenA={selectedTokenA} tokenB={selectedTokenB} />
            </div>
          </TabsContent>

          <TabsContent value="explore" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <PairDiscovery />
              <PriceChart tokenA={selectedTokenA} tokenB={selectedTokenB} />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
