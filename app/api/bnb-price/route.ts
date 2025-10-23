import { NextResponse } from "next/server"

const STATIC_BNB_PRICE = 650 // Reasonable BNB price for market cap calculations

let cachedPrice: number = STATIC_BNB_PRICE
let cacheTimestamp = 0
const CACHE_DURATION = 86400000 // 24 hours in milliseconds

export async function GET() {
  try {
    const now = Date.now()

    if (now - cacheTimestamp < CACHE_DURATION) {
      console.log("[v0] Returning cached BNB price:", cachedPrice)
      return NextResponse.json({ price: cachedPrice, source: "cache" })
    }

    try {
      const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=binancecoin&vs_currencies=usd", {
        next: { revalidate: 86400 }, // Cache for 24 hours
        signal: AbortSignal.timeout(5000), // 5 second timeout
      })

      if (response.ok) {
        const data = await response.json()
        const bnbPrice = data.binancecoin?.usd

        if (bnbPrice && bnbPrice > 0) {
          cachedPrice = bnbPrice
          cacheTimestamp = now
          console.log("[v0] Fetched fresh BNB price:", bnbPrice)
          return NextResponse.json({ price: bnbPrice, source: "api" })
        }
      }
    } catch (apiError) {
      console.log("[v0] CoinGecko API unavailable, using cached/static price")
    }

    console.log("[v0] Using fallback BNB price:", cachedPrice)
    return NextResponse.json({
      price: cachedPrice,
      source: "fallback",
      note: "Using cached or static price for testnet",
    })
  } catch (error) {
    console.error("[v0] Error in BNB price route:", error)

    return NextResponse.json({
      price: STATIC_BNB_PRICE,
      source: "static",
      note: "Using static price for testnet",
    })
  }
}
