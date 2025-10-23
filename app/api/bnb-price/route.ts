import { NextResponse } from "next/server"

export async function GET() {
  try {
    const response = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=binancecoin&vs_currencies=usd", {
      next: { revalidate: 60 }, // Cache for 60 seconds
    })

    if (!response.ok) {
      throw new Error("Failed to fetch BNB price")
    }

    const data = await response.json()
    const bnbPrice = data.binancecoin?.usd || 0

    return NextResponse.json({ price: bnbPrice })
  } catch (error) {
    console.error("Error fetching BNB price:", error)
    return NextResponse.json({ price: 0 }, { status: 500 })
  }
}
