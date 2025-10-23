"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ChevronDown, Search, Plus, Loader2 } from "lucide-react"
import { COMMON_TOKENS, ERC20_ABI, BSC_TESTNET } from "@/lib/constants"
import { ethers } from "ethers"

interface Token {
  address: string
  symbol: string
  name: string
  decimals: number
}

interface TokenSelectProps {
  selectedToken: Token | null
  onSelectToken: (token: Token) => void
}

export function TokenSelect({ selectedToken, onSelectToken }: TokenSelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [customTokens, setCustomTokens] = useState<Token[]>([])
  const [isLoadingToken, setIsLoadingToken] = useState(false)
  const [tokenError, setTokenError] = useState("")

  useEffect(() => {
    const saved = localStorage.getItem("customTokens")
    if (saved) {
      try {
        setCustomTokens(JSON.parse(saved))
      } catch (e) {
        console.error("Failed to load custom tokens:", e)
      }
    }
  }, [])

  useEffect(() => {
    if (customTokens.length > 0) {
      localStorage.setItem("customTokens", JSON.stringify(customTokens))
    }
  }, [customTokens])

  const fetchTokenInfo = async (address: string): Promise<Token | null> => {
    try {
      setIsLoadingToken(true)
      setTokenError("")

      // Validate address format
      if (!ethers.isAddress(address)) {
        setTokenError("Invalid token address")
        return null
      }

      // Check if token already exists
      const allTokens = [...COMMON_TOKENS, ...customTokens]
      const existing = allTokens.find((t) => t.address.toLowerCase() === address.toLowerCase())
      if (existing) {
        setTokenError("Token already in list")
        return existing
      }

      // Fetch token info from blockchain
      const provider = new ethers.JsonRpcProvider(BSC_TESTNET.rpcUrl)
      const tokenContract = new ethers.Contract(address, ERC20_ABI, provider)

      const [symbol, name, decimals] = await Promise.all([
        tokenContract.symbol(),
        tokenContract.name(),
        tokenContract.decimals(),
      ])

      const token: Token = {
        address: ethers.getAddress(address), // Checksum address
        symbol,
        name,
        decimals: Number(decimals),
      }

      return token
    } catch (error) {
      console.error("Error fetching token info:", error)
      setTokenError("Failed to fetch token info. Make sure it's a valid ERC20 token.")
      return null
    } finally {
      setIsLoadingToken(false)
    }
  }

  const handleSearchChange = async (value: string) => {
    setSearch(value)
    setTokenError("")

    // If input looks like an address (starts with 0x and is long enough)
    if (value.startsWith("0x") && value.length === 42) {
      const token = await fetchTokenInfo(value)
      if (token) {
        // Add to custom tokens if not already there
        const exists = customTokens.find((t) => t.address.toLowerCase() === token.address.toLowerCase())
        if (!exists) {
          setCustomTokens((prev) => [...prev, token])
        }
      }
    }
  }

  const allTokens = [...COMMON_TOKENS, ...customTokens]

  const filteredTokens = allTokens.filter(
    (token) =>
      token.symbol.toLowerCase().includes(search.toLowerCase()) ||
      token.name.toLowerCase().includes(search.toLowerCase()) ||
      token.address.toLowerCase().includes(search.toLowerCase()),
  )

  const handleSelect = (token: Token) => {
    onSelectToken(token)
    setOpen(false)
    setSearch("")
    setTokenError("")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 bg-transparent">
          {selectedToken ? (
            <>
              <span className="font-semibold">{selectedToken.symbol}</span>
              <ChevronDown className="h-4 w-4" />
            </>
          ) : (
            <>
              <span>Select Token</span>
              <ChevronDown className="h-4 w-4" />
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select a token</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name, symbol or paste address (0x...)"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-9"
              />
              {isLoadingToken && (
                <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              )}
            </div>
            {tokenError && <p className="text-sm text-destructive">{tokenError}</p>}
          </div>

          {!search && (
            <div>
              <p className="text-sm text-muted-foreground mb-2">Common tokens</p>
              <div className="space-y-1">
                {COMMON_TOKENS.map((token) => (
                  <button
                    key={token.address}
                    onClick={() => handleSelect(token)}
                    className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-sm font-semibold text-primary">{token.symbol.slice(0, 1)}</span>
                      </div>
                      <div className="text-left">
                        <div className="font-semibold">{token.symbol}</div>
                        <div className="text-sm text-muted-foreground">{token.name}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!search && customTokens.length > 0 && (
            <div>
              <p className="text-sm text-muted-foreground mb-2">Custom tokens</p>
              <div className="space-y-1">
                {customTokens.map((token) => (
                  <button
                    key={token.address}
                    onClick={() => handleSelect(token)}
                    className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                        <span className="text-sm font-semibold text-accent">{token.symbol.slice(0, 1)}</span>
                      </div>
                      <div className="text-left">
                        <div className="font-semibold">{token.symbol}</div>
                        <div className="text-sm text-muted-foreground">{token.name}</div>
                      </div>
                    </div>
                    <Plus className="h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {search && filteredTokens.length > 0 && (
            <div className="space-y-1 max-h-[400px] overflow-y-auto">
              {filteredTokens.map((token) => (
                <button
                  key={token.address}
                  onClick={() => handleSelect(token)}
                  className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-semibold text-primary">{token.symbol.slice(0, 1)}</span>
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">{token.symbol}</div>
                      <div className="text-sm text-muted-foreground">{token.name}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {search && filteredTokens.length === 0 && !isLoadingToken && !tokenError && (
            <div className="text-center py-8 text-muted-foreground">
              <p>No tokens found</p>
              <p className="text-sm mt-1">Try pasting a token address (0x...)</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
