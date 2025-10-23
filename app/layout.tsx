import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { Web3Provider } from "@/lib/web3-provider"
import { Toaster } from "@/components/ui/toaster"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "PancakeSwap DEX - Swap & Trade Tokens on BSC Testnet",
  description:
    "Trade and swap tokens on Binance Smart Chain Testnet with PancakeSwap DEX. Add liquidity, view real-time price charts, discover trading pairs, and manage your DeFi portfolio with low fees.",
  keywords: [
    "PancakeSwap",
    "DEX",
    "decentralized exchange",
    "BSC",
    "Binance Smart Chain",
    "testnet",
    "token swap",
    "liquidity pool",
    "DeFi",
    "cryptocurrency trading",
    "Web3",
    "blockchain",
    "crypto exchange",
    "AMM",
    "automated market maker",
  ],
  authors: [{ name: "PancakeSwap DEX" }],
  creator: "PancakeSwap DEX",
  publisher: "PancakeSwap DEX",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://dex.example.com"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "PancakeSwap DEX - Swap & Trade Tokens on BSC Testnet",
    description:
      "Trade and swap tokens on Binance Smart Chain Testnet with PancakeSwap DEX. Add liquidity, view real-time price charts, and discover trading pairs.",
    url: "/",
    siteName: "PancakeSwap DEX",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "PancakeSwap DEX Interface",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PancakeSwap DEX - Swap & Trade Tokens on BSC Testnet",
    description:
      "Trade and swap tokens on Binance Smart Chain Testnet with PancakeSwap DEX. Add liquidity and view real-time price charts.",
    images: ["/og-image.png"],
    creator: "@pancakeswap",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  manifest: "/manifest.json",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`font-sans antialiased`}>
        <Web3Provider>
          {children}
          <Toaster />
        </Web3Provider>
        <Analytics />
      </body>
    </html>
  )
}
