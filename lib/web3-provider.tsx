"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { BrowserProvider } from "ethers"
import { BSC_TESTNET } from "./constants"

interface Web3ContextType {
  account: string | null
  provider: BrowserProvider | null
  chainId: number | null
  isConnecting: boolean
  connect: () => Promise<void>
  disconnect: () => void
  switchNetwork: () => Promise<void>
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined)

export function Web3Provider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null)
  const [provider, setProvider] = useState<BrowserProvider | null>(null)
  const [chainId, setChainId] = useState<number | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)

  const connect = async () => {
    if (typeof window.ethereum === "undefined") {
      alert("Please install MetaMask to use this dApp")
      return
    }

    try {
      setIsConnecting(true)
      const browserProvider = new BrowserProvider(window.ethereum)
      const accounts = await browserProvider.send("eth_requestAccounts", [])
      const network = await browserProvider.getNetwork()

      setProvider(browserProvider)
      setAccount(accounts[0])
      setChainId(Number(network.chainId))

      // Switch to BSC Testnet if not already on it
      if (Number(network.chainId) !== BSC_TESTNET.chainId) {
        await switchNetwork()
      }
    } catch (error) {
      console.error("Failed to connect wallet:", error)
    } finally {
      setIsConnecting(false)
    }
  }

  const disconnect = () => {
    setAccount(null)
    setProvider(null)
    setChainId(null)
  }

  const switchNetwork = async () => {
    if (!window.ethereum) return

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${BSC_TESTNET.chainId.toString(16)}` }],
      })
    } catch (error: any) {
      // Chain not added, add it
      if (error.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: `0x${BSC_TESTNET.chainId.toString(16)}`,
                chainName: BSC_TESTNET.name,
                nativeCurrency: BSC_TESTNET.nativeCurrency,
                rpcUrls: [BSC_TESTNET.rpcUrl],
                blockExplorerUrls: [BSC_TESTNET.blockExplorer],
              },
            ],
          })
        } catch (addError) {
          console.error("Failed to add network:", addError)
        }
      }
    }
  }

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", (accounts: string[]) => {
        if (accounts.length > 0) {
          setAccount(accounts[0])
        } else {
          disconnect()
        }
      })

      window.ethereum.on("chainChanged", () => {
        window.location.reload()
      })
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners("accountsChanged")
        window.ethereum.removeAllListeners("chainChanged")
      }
    }
  }, [])

  return (
    <Web3Context.Provider
      value={{
        account,
        provider,
        chainId,
        isConnecting,
        connect,
        disconnect,
        switchNetwork,
      }}
    >
      {children}
    </Web3Context.Provider>
  )
}

export function useWeb3() {
  const context = useContext(Web3Context)
  if (context === undefined) {
    throw new Error("useWeb3 must be used within a Web3Provider")
  }
  return context
}

declare global {
  interface Window {
    ethereum?: any
  }
}
