"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { TokenSelect } from "./token-select"
import { LiquidityPoolInfo } from "./liquidity-pool-info"
import { useWeb3 } from "@/lib/web3-provider"
import { Contract, parseUnits, formatUnits, MaxUint256 } from "ethers"
import { CONTRACTS, ROUTER_ABI, ERC20_ABI, FACTORY_ABI, PAIR_ABI, COMMON_TOKENS } from "@/lib/constants"
import { Loader2, Plus, Info, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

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

export function LiquidityInterface() {
  const { account, provider } = useWeb3()
  const { toast } = useToast()
  const [tokenA, setTokenA] = useState<Token | null>(COMMON_TOKENS[0])
  const [tokenB, setTokenB] = useState<Token | null>(COMMON_TOKENS[1])
  const [amountA, setAmountA] = useState("")
  const [amountB, setAmountB] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [liquidityPercent, setLiquidityPercent] = useState("")
  const [balanceA, setBalanceA] = useState("0")
  const [balanceB, setBalanceB] = useState("0")
  const [estimatedTokensOut, setEstimatedTokensOut] = useState<{ amountA: string; amountB: string } | null>(null)

  const [poolData, setPoolData] = useState<PoolData | null>(null)
  const [loadingPoolData, setLoadingPoolData] = useState(false)

  useEffect(() => {
    if (!provider || !tokenA || !tokenB) {
      setPoolData(null)
      return
    }

    const fetchPoolData = async () => {
      try {
        setLoadingPoolData(true)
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
        setLoadingPoolData(false)
      }
    }

    fetchPoolData()
  }, [provider, tokenA, tokenB, account])

  // Fetch token balances
  useEffect(() => {
    if (!account || !provider || !tokenA || !tokenB) return

    const fetchBalances = async () => {
      try {
        if (tokenA.address === CONTRACTS.WBNB) {
          const balance = await provider.getBalance(account)
          setBalanceA(formatUnits(balance, 18))
        } else {
          const tokenContract = new Contract(tokenA.address, ERC20_ABI, provider)
          const balance = await tokenContract.balanceOf(account)
          setBalanceA(formatUnits(balance, tokenA.decimals))
        }

        if (tokenB.address === CONTRACTS.WBNB) {
          const balance = await provider.getBalance(account)
          setBalanceB(formatUnits(balance, 18))
        } else {
          const tokenContract = new Contract(tokenB.address, ERC20_ABI, provider)
          const balance = await tokenContract.balanceOf(account)
          setBalanceB(formatUnits(balance, tokenB.decimals))
        }
      } catch (error) {
        console.error("Failed to fetch balances:", error)
      }
    }

    fetchBalances()
  }, [account, provider, tokenA, tokenB])

  useEffect(() => {
    if (!liquidityPercent || !poolData || !provider || !tokenA || !tokenB) {
      setEstimatedTokensOut(null)
      return
    }

    const calculateEstimate = async () => {
      try {
        const pairContract = new Contract(poolData.pairAddress, PAIR_ABI, provider)
        const [reserves, token0] = await Promise.all([pairContract.getReserves(), pairContract.token0()])

        const lpAmount = (Number.parseFloat(poolData.userBalance) * Number.parseFloat(liquidityPercent)) / 100
        const lpAmountWei = parseUnits(lpAmount.toString(), 18)
        const totalSupplyWei = parseUnits(poolData.totalSupply, 18)

        const isToken0 = tokenA.address.toLowerCase() === token0.toLowerCase()
        const reserve0 = isToken0 ? reserves[0] : reserves[1]
        const reserve1 = isToken0 ? reserves[1] : reserves[0]

        const amountAOut = (lpAmountWei * reserve0) / totalSupplyWei
        const amountBOut = (lpAmountWei * reserve1) / totalSupplyWei

        setEstimatedTokensOut({
          amountA: formatUnits(amountAOut, tokenA.decimals),
          amountB: formatUnits(amountBOut, tokenB.decimals),
        })
      } catch (error) {
        console.error("Failed to calculate estimate:", error)
        setEstimatedTokensOut(null)
      }
    }

    calculateEstimate()
  }, [liquidityPercent, poolData, provider, tokenA, tokenB])

  const handleAddLiquidity = async () => {
    if (!account || !provider || !tokenA || !tokenB || !amountA || !amountB) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      })
      return
    }

    try {
      setIsAdding(true)
      const signer = await provider.getSigner()
      const routerContract = new Contract(CONTRACTS.ROUTER, ROUTER_ABI, signer)

      const truncateToDecimals = (value: string, decimals: number) => {
        const parts = value.split(".")
        if (parts.length === 1) return value
        return `${parts[0]}.${parts[1].slice(0, decimals)}`
      }

      const amountATruncated = truncateToDecimals(amountA, tokenA.decimals)
      const amountBTruncated = truncateToDecimals(amountB, tokenB.decimals)

      const amountAWei = parseUnits(amountATruncated, tokenA.decimals)
      const amountBWei = parseUnits(amountBTruncated, tokenB.decimals)
      const amountAMin = parseUnits((Number.parseFloat(amountATruncated) * 0.95).toString(), tokenA.decimals)
      const amountBMin = parseUnits((Number.parseFloat(amountBTruncated) * 0.95).toString(), tokenB.decimals)
      const deadline = Math.floor(Date.now() / 1000) + 60 * 20

      for (const token of [tokenA, tokenB]) {
        if (token.address !== CONTRACTS.WBNB) {
          const tokenContract = new Contract(token.address, ERC20_ABI, signer)
          const allowance = await tokenContract.allowance(account, CONTRACTS.ROUTER)
          const amount = token === tokenA ? amountAWei : amountBWei

          if (allowance < amount) {
            toast({
              title: `Approving ${token.symbol}...`,
              description: "Please confirm the approval transaction",
            })
            const approveTx = await tokenContract.approve(CONTRACTS.ROUTER, MaxUint256)
            await approveTx.wait()
          }
        }
      }

      toast({
        title: "Adding liquidity...",
        description: "Please confirm the transaction",
      })

      let tx
      if (tokenA.address === CONTRACTS.WBNB || tokenB.address === CONTRACTS.WBNB) {
        const token = tokenA.address === CONTRACTS.WBNB ? tokenB : tokenA
        const tokenAmount = tokenA.address === CONTRACTS.WBNB ? amountBWei : amountAWei
        const tokenMin = tokenA.address === CONTRACTS.WBNB ? amountBMin : amountAMin
        const ethAmount = tokenA.address === CONTRACTS.WBNB ? amountAWei : amountBWei
        const ethMin = tokenA.address === CONTRACTS.WBNB ? amountAMin : amountBMin

        tx = await routerContract.addLiquidityETH(token.address, tokenAmount, tokenMin, ethMin, account, deadline, {
          value: ethAmount,
        })
      } else {
        tx = await routerContract.addLiquidity(
          tokenA.address,
          tokenB.address,
          amountAWei,
          amountBWei,
          amountAMin,
          amountBMin,
          account,
          deadline,
        )
      }

      await tx.wait()

      toast({
        title: "Success!",
        description: "Liquidity added successfully",
      })

      setAmountA("")
      setAmountB("")
    } catch (error: any) {
      console.error("Add liquidity failed:", error)
      toast({
        title: "Failed to add liquidity",
        description: error.message || "Transaction failed",
        variant: "destructive",
      })
    } finally {
      setIsAdding(false)
    }
  }

  const handleRemoveLiquidity = async () => {
    if (!account || !provider || !tokenA || !tokenB || !liquidityPercent || !poolData) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      })
      return
    }

    if (Number.parseFloat(poolData.userBalance) === 0) {
      toast({
        title: "Error",
        description: "You don't own any LP tokens for this pair",
        variant: "destructive",
      })
      return
    }

    try {
      setIsRemoving(true)
      const signer = await provider.getSigner()
      const routerContract = new Contract(CONTRACTS.ROUTER, ROUTER_ABI, signer)
      const lpTokenContract = new Contract(poolData.pairAddress, ERC20_ABI, signer)

      const lpAmount = (Number.parseFloat(poolData.userBalance) * Number.parseFloat(liquidityPercent)) / 100
      const liquidityWei = parseUnits(lpAmount.toString(), 18)
      const deadline = Math.floor(Date.now() / 1000) + 60 * 20

      const actualBalance = await lpTokenContract.balanceOf(account)
      console.log("[v0] LP token balance:", formatUnits(actualBalance, 18))
      console.log("[v0] Trying to remove:", formatUnits(liquidityWei, 18))

      if (actualBalance < liquidityWei) {
        toast({
          title: "Error",
          description: "Insufficient LP token balance",
          variant: "destructive",
        })
        setIsRemoving(false)
        return
      }

      const currentAllowance = await lpTokenContract.allowance(account, CONTRACTS.ROUTER)
      console.log("[v0] Current allowance:", formatUnits(currentAllowance, 18))

      if (currentAllowance < liquidityWei) {
        toast({
          title: "Approving LP tokens...",
          description: "Please confirm the approval transaction",
        })
        const approveTx = await lpTokenContract.approve(CONTRACTS.ROUTER, MaxUint256)
        console.log("[v0] Approval tx sent:", approveTx.hash)
        const receipt = await approveTx.wait()
        console.log("[v0] Approval confirmed in block:", receipt.blockNumber)

        await new Promise((resolve) => setTimeout(resolve, 2000))

        const newAllowance = await lpTokenContract.allowance(account, CONTRACTS.ROUTER)
        console.log("[v0] New allowance after approval:", formatUnits(newAllowance, 18))

        if (newAllowance < liquidityWei) {
          toast({
            title: "Error",
            description: "Approval failed. Please try again.",
            variant: "destructive",
          })
          setIsRemoving(false)
          return
        }
      }

      toast({
        title: "Removing liquidity...",
        description: "Please confirm the transaction",
      })

      const pairContract = new Contract(poolData.pairAddress, PAIR_ABI, provider)
      const [reserves, token0] = await Promise.all([pairContract.getReserves(), pairContract.token0()])

      const isToken0 = tokenA.address.toLowerCase() === token0.toLowerCase()
      const reserve0 = isToken0 ? reserves[0] : reserves[1]
      const reserve1 = isToken0 ? reserves[1] : reserves[0]
      const totalSupplyWei = parseUnits(poolData.totalSupply, 18)

      const amountAOut = (liquidityWei * reserve0) / totalSupplyWei
      const amountBOut = (liquidityWei * reserve1) / totalSupplyWei

      const amountAMin = (amountAOut * 95n) / 100n
      const amountBMin = (amountBOut * 95n) / 100n

      console.log(
        "[v0] Minimum amounts - A:",
        formatUnits(amountAMin, tokenA.decimals),
        "B:",
        formatUnits(amountBMin, tokenB.decimals),
      )

      let tx
      if (tokenA.address === CONTRACTS.WBNB || tokenB.address === CONTRACTS.WBNB) {
        const token = tokenA.address === CONTRACTS.WBNB ? tokenB : tokenA
        const tokenMin = tokenA.address === CONTRACTS.WBNB ? amountBMin : amountAMin
        const ethMin = tokenA.address === CONTRACTS.WBNB ? amountAMin : amountBMin

        tx = await routerContract.removeLiquidityETHSupportingFeeOnTransferTokens(
          token.address,
          liquidityWei,
          tokenMin,
          ethMin,
          account,
          deadline,
        )
      } else {
        tx = await routerContract.removeLiquidity(
          tokenA.address,
          tokenB.address,
          liquidityWei,
          amountAMin,
          amountBMin,
          account,
          deadline,
        )
      }

      console.log("[v0] Remove liquidity tx sent:", tx.hash)
      await tx.wait()

      toast({
        title: "Success!",
        description: "Liquidity removed successfully",
      })

      setLiquidityPercent("")
    } catch (error: any) {
      console.error("Remove liquidity failed:", error)
      toast({
        title: "Failed to remove liquidity",
        description: error.message || "Transaction failed",
        variant: "destructive",
      })
    } finally {
      setIsRemoving(false)
    }
  }

  const quickPercentages = [25, 50, 75, 100]

  const hasLpTokens = poolData && Number.parseFloat(poolData.userBalance) > 0

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Liquidity</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="add">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="add">Add Liquidity</TabsTrigger>
              <TabsTrigger value="remove">Remove Liquidity</TabsTrigger>
            </TabsList>

            <TabsContent value="add" className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Token A</span>
                  <span className="text-muted-foreground">Balance: {Number.parseFloat(balanceA).toFixed(4)}</span>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="0.0"
                    value={amountA}
                    onChange={(e) => setAmountA(e.target.value)}
                    className="flex-1"
                  />
                  <TokenSelect selectedToken={tokenA} onSelectToken={setTokenA} />
                </div>
              </div>

              <div className="flex justify-center">
                <Plus className="h-4 w-4 text-muted-foreground" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Token B</span>
                  <span className="text-muted-foreground">Balance: {Number.parseFloat(balanceB).toFixed(4)}</span>
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="0.0"
                    value={amountB}
                    onChange={(e) => setAmountB(e.target.value)}
                    className="flex-1"
                  />
                  <TokenSelect selectedToken={tokenB} onSelectToken={setTokenB} />
                </div>
              </div>

              <div className="flex items-start gap-2 p-3 bg-muted rounded-lg text-sm">
                <Info className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <p className="text-muted-foreground text-xs">
                  By adding liquidity, you'll earn 0.25% of all trades on this pair proportional to your share of the
                  pool.
                </p>
              </div>

              <Button
                onClick={handleAddLiquidity}
                disabled={!account || isAdding || !amountA || !amountB}
                className="w-full"
              >
                {isAdding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding...
                  </>
                ) : !account ? (
                  "Connect Wallet"
                ) : (
                  "Add Liquidity"
                )}
              </Button>
            </TabsContent>

            <TabsContent value="remove" className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">LP Token Pair</span>
                  <span className="text-muted-foreground">
                    Balance: {poolData ? Number.parseFloat(poolData.userBalance).toFixed(6) : "0.000000"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <TokenSelect selectedToken={tokenA} onSelectToken={setTokenA} />
                  <TokenSelect selectedToken={tokenB} onSelectToken={setTokenB} />
                </div>
              </div>

              {poolData && !hasLpTokens && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    You don't own any LP tokens for this pair. Add liquidity first to receive LP tokens.
                  </AlertDescription>
                </Alert>
              )}

              {!poolData && tokenA && tokenB && !loadingPoolData && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>No liquidity pool exists for this pair. Add liquidity first.</AlertDescription>
                </Alert>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Amount to Remove</span>
                  <span className="font-semibold">{liquidityPercent || 0}%</span>
                </div>
                <Input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={liquidityPercent}
                  onChange={(e) => setLiquidityPercent(e.target.value)}
                  className="w-full"
                  disabled={!hasLpTokens}
                />
                <div className="flex gap-2">
                  {quickPercentages.map((percent) => (
                    <Button
                      key={percent}
                      variant="outline"
                      size="sm"
                      onClick={() => setLiquidityPercent(percent.toString())}
                      className="flex-1"
                      disabled={!hasLpTokens}
                    >
                      {percent}%
                    </Button>
                  ))}
                </div>
              </div>

              {estimatedTokensOut && hasLpTokens && (
                <div className="space-y-2 p-3 bg-muted rounded-lg text-sm">
                  <p className="text-muted-foreground text-xs mb-2">You will receive:</p>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{tokenA?.symbol}</span>
                    <span className="font-semibold">{Number.parseFloat(estimatedTokensOut.amountA).toFixed(6)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{tokenB?.symbol}</span>
                    <span className="font-semibold">{Number.parseFloat(estimatedTokensOut.amountB).toFixed(6)}</span>
                  </div>
                </div>
              )}

              <Button
                onClick={handleRemoveLiquidity}
                disabled={!account || isRemoving || !liquidityPercent || !poolData || !hasLpTokens}
                className="w-full"
              >
                {isRemoving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Removing...
                  </>
                ) : !account ? (
                  "Connect Wallet"
                ) : !hasLpTokens ? (
                  "No LP Tokens to Remove"
                ) : (
                  "Remove Liquidity"
                )}
              </Button>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <LiquidityPoolInfo tokenA={tokenA} tokenB={tokenB} poolData={poolData} loading={loadingPoolData} />
    </div>
  )
}
