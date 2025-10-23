"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { TokenSelect } from "./token-select"
import { SwapSettings } from "./swap-settings"
import { useWeb3 } from "@/lib/web3-provider"
import { Contract, parseUnits, formatUnits, MaxUint256 } from "ethers"
import { CONTRACTS, ROUTER_ABI, ERC20_ABI, COMMON_TOKENS } from "@/lib/constants"
import { ArrowDownUp, Loader2, Info, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Token {
  address: string
  symbol: string
  name: string
  decimals: number
}

interface SwapInterfaceProps {
  onTokenChange?: (tokenIn: Token | null, tokenOut: Token | null) => void
}

function truncateDecimals(value: string, decimals: number): string {
  if (!value || value === "") return value
  const parts = value.split(".")
  if (parts.length === 1) return value
  if (parts[1].length <= decimals) return value
  return `${parts[0]}.${parts[1].slice(0, decimals)}`
}

export function SwapInterface({ onTokenChange }: SwapInterfaceProps) {
  const { account, provider } = useWeb3()
  const { toast } = useToast()
  const [tokenIn, setTokenIn] = useState<Token | null>(COMMON_TOKENS[0])
  const [tokenOut, setTokenOut] = useState<Token | null>(COMMON_TOKENS[1])
  const [amountIn, setAmountIn] = useState("")
  const [amountOut, setAmountOut] = useState("")
  const [isSwapping, setIsSwapping] = useState(false)
  const [isCalculating, setIsCalculating] = useState(false)
  const [balance, setBalance] = useState("0")
  const [slippage, setSlippage] = useState(0.5)
  const [deadline, setDeadline] = useState(20)
  const [priceImpact, setPriceImpact] = useState<number | null>(null)
  const [noLiquidity, setNoLiquidity] = useState(false)

  // Fetch balance
  useEffect(() => {
    if (!account || !provider || !tokenIn) return

    const fetchBalance = async () => {
      try {
        if (tokenIn.address === CONTRACTS.WBNB) {
          const balance = await provider.getBalance(account)
          setBalance(formatUnits(balance, 18))
        } else {
          const tokenContract = new Contract(tokenIn.address, ERC20_ABI, provider)
          const balance = await tokenContract.balanceOf(account)
          setBalance(formatUnits(balance, tokenIn.decimals))
        }
      } catch (error) {
        console.error("Failed to fetch balance:", error)
      }
    }

    fetchBalance()
  }, [account, provider, tokenIn])

  // Calculate output amount
  useEffect(() => {
    if (!amountIn || !tokenIn || !tokenOut || !provider) {
      setAmountOut("")
      setPriceImpact(null)
      setNoLiquidity(false)
      return
    }

    const calculateOutput = async () => {
      try {
        setIsCalculating(true)
        setNoLiquidity(false)
        const routerContract = new Contract(CONTRACTS.ROUTER, ROUTER_ABI, provider)

        const truncatedAmount = truncateDecimals(amountIn, tokenIn.decimals)
        const amountInWei = parseUnits(truncatedAmount, tokenIn.decimals)
        const path = [tokenIn.address, tokenOut.address]

        const amounts = await routerContract.getAmountsOut(amountInWei, path)
        const outputAmount = formatUnits(amounts[1], tokenOut.decimals)
        setAmountOut(outputAmount)

        const inputValue = Number.parseFloat(amountIn)
        const outputValue = Number.parseFloat(outputAmount)
        if (inputValue > 0 && outputValue > 0) {
          const impact = ((inputValue - outputValue) / inputValue) * 100
          setPriceImpact(Math.abs(impact))
        }
      } catch (error: any) {
        console.error("Failed to calculate output:", error)
        setAmountOut("0")
        setPriceImpact(null)
        if (error.message?.includes("INSUFFICIENT_LIQUIDITY") || error.code === "CALL_EXCEPTION") {
          setNoLiquidity(true)
        }
      } finally {
        setIsCalculating(false)
      }
    }

    const debounce = setTimeout(calculateOutput, 500)
    return () => clearTimeout(debounce)
  }, [amountIn, tokenIn, tokenOut, provider])

  useEffect(() => {
    if (onTokenChange) {
      onTokenChange(tokenIn, tokenOut)
    }
  }, [tokenIn, tokenOut, onTokenChange])

  const handleSwap = async () => {
    if (!account || !provider || !tokenIn || !tokenOut || !amountIn) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      })
      return
    }

    if (priceImpact && priceImpact > 15) {
      toast({
        title: "High Price Impact Warning",
        description: `Price impact is ${priceImpact.toFixed(2)}%. Proceeding with swap on testnet.`,
      })
    }

    try {
      setIsSwapping(true)
      const signer = await provider.getSigner()
      const routerContract = new Contract(CONTRACTS.ROUTER, ROUTER_ABI, signer)

      const truncatedAmountIn = truncateDecimals(amountIn, tokenIn.decimals)
      const truncatedAmountOut = truncateDecimals(amountOut, tokenOut.decimals)

      const amountInWei = parseUnits(truncatedAmountIn, tokenIn.decimals)
      const amountOutMin = parseUnits(
        (Number.parseFloat(truncatedAmountOut) * (1 - slippage / 100)).toFixed(tokenOut.decimals),
        tokenOut.decimals,
      )
      const path = [tokenIn.address, tokenOut.address]
      const deadlineTimestamp = Math.floor(Date.now() / 1000) + 60 * deadline

      if (tokenIn.address !== CONTRACTS.WBNB) {
        const tokenContract = new Contract(tokenIn.address, ERC20_ABI, signer)
        const allowance = await tokenContract.allowance(account, CONTRACTS.ROUTER)

        if (allowance < amountInWei) {
          toast({
            title: "Approving token...",
            description: "Please confirm the approval transaction. This is a one-time approval.",
          })
          const approveTx = await tokenContract.approve(CONTRACTS.ROUTER, MaxUint256)
          await approveTx.wait()

          toast({
            title: "Approval successful",
            description: "Token approved. Now proceeding with swap...",
          })
        }
      }

      toast({
        title: "Swapping...",
        description: "Please confirm the swap transaction",
      })

      let tx
      if (tokenIn.address === CONTRACTS.WBNB) {
        tx = await routerContract.swapExactETHForTokensSupportingFeeOnTransferTokens(
          amountOutMin,
          path,
          account,
          deadlineTimestamp,
          { value: amountInWei },
        )
      } else if (tokenOut.address === CONTRACTS.WBNB) {
        tx = await routerContract.swapExactTokensForETHSupportingFeeOnTransferTokens(
          amountInWei,
          amountOutMin,
          path,
          account,
          deadlineTimestamp,
        )
      } else {
        tx = await routerContract.swapExactTokensForTokensSupportingFeeOnTransferTokens(
          amountInWei,
          amountOutMin,
          path,
          account,
          deadlineTimestamp,
        )
      }

      await tx.wait()

      toast({
        title: "Success!",
        description: "Swap completed successfully",
      })

      setAmountIn("")
      setAmountOut("")
      setPriceImpact(null)
    } catch (error: any) {
      console.error("Swap failed:", error)
      toast({
        title: "Swap failed",
        description: error.message || "Transaction failed",
        variant: "destructive",
      })
    } finally {
      setIsSwapping(false)
    }
  }

  const handleFlipTokens = () => {
    setTokenIn(tokenOut)
    setTokenOut(tokenIn)
    setAmountIn(amountOut)
    setAmountOut(amountIn)
  }

  const handleMaxAmount = () => {
    setAmountIn(balance)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Swap Tokens</CardTitle>
          <SwapSettings
            slippage={slippage}
            onSlippageChange={setSlippage}
            deadline={deadline}
            onDeadlineChange={setDeadline}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {noLiquidity && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              No liquidity found for this pair. Please add liquidity first using the Liquidity tab before attempting to
              swap.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">From</span>
            <span className="text-muted-foreground">Balance: {Number.parseFloat(balance).toFixed(4)}</span>
          </div>
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                type="number"
                placeholder="0.0"
                value={amountIn}
                onChange={(e) => setAmountIn(e.target.value)}
                className="pr-16"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMaxAmount}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 text-xs"
              >
                MAX
              </Button>
            </div>
            <TokenSelect selectedToken={tokenIn} onSelectToken={setTokenIn} />
          </div>
        </div>

        <div className="flex justify-center">
          <Button variant="ghost" size="icon" onClick={handleFlipTokens} className="rounded-full">
            <ArrowDownUp className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">To</span>
          </div>
          <div className="flex gap-2">
            <Input type="number" placeholder="0.0" value={amountOut} readOnly className="flex-1" />
            <TokenSelect selectedToken={tokenOut} onSelectToken={setTokenOut} />
          </div>
          {isCalculating && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              Calculating...
            </div>
          )}
        </div>

        {amountIn && amountOut && Number.parseFloat(amountOut) > 0 && (
          <div className="space-y-2 p-3 bg-muted rounded-lg text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Rate</span>
              <span>
                1 {tokenIn?.symbol} ≈ {(Number.parseFloat(amountOut) / Number.parseFloat(amountIn)).toFixed(6)}{" "}
                {tokenOut?.symbol}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Slippage Tolerance</span>
              <span>{slippage}%</span>
            </div>
            {priceImpact !== null && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1">
                  Price Impact
                  {priceImpact > 5 && <Info className="h-3 w-3 text-yellow-600" />}
                </span>
                <span className={priceImpact > 5 ? "text-yellow-600" : ""}>{priceImpact.toFixed(2)}%</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Minimum Received</span>
              <span>
                {(Number.parseFloat(amountOut) * (1 - slippage / 100)).toFixed(6)} {tokenOut?.symbol}
              </span>
            </div>
          </div>
        )}

        <Button
          onClick={handleSwap}
          disabled={!account || isSwapping || !amountIn || !amountOut || Number.parseFloat(amountOut) === 0}
          className="w-full"
        >
          {isSwapping ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Swapping...
            </>
          ) : !account ? (
            "Connect Wallet"
          ) : (
            "Swap"
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
