// BSC Testnet Configuration
export const BSC_TESTNET = {
  chainId: 97,
  name: "BSC Testnet",
  rpcUrl: "https://data-seed-prebsc-1-s1.binance.org:8545/",
  blockExplorer: "https://testnet.bscscan.com",
  nativeCurrency: {
    name: "BNB",
    symbol: "BNB",
    decimals: 18,
  },
}

// PancakeSwap Contract Addresses on BSC Testnet
export const CONTRACTS = {
  ROUTER: "0xD99D1c33F9fC3444f8101754aBC46c52416550D1",
  FACTORY: "0x6725F303b657a9451d8BA641348b6761A6CC7a17",
  WBNB: "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd",
}

// Common tokens on BSC Testnet
export const COMMON_TOKENS = [
  {
    address: "0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd",
    symbol: "WBNB",
    name: "Wrapped BNB",
    decimals: 18,
  },
  {
    address: "0x78867BbEeF44f2326bF8DDd1941a4439382EF2A7",
    symbol: "BUSD",
    name: "Binance USD",
    decimals: 18,
  },
  {
    address: "0x7ef95a0FEE0Dd31b22626fA2e10Ee6A223F8a684",
    symbol: "USDT",
    name: "Tether USD",
    decimals: 18,
  },
]

// Router ABI (essential functions)
export const ROUTER_ABI = [
  "function swapExactTokensForTokensSupportingFeeOnTransferTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline)",
  "function swapExactETHForTokensSupportingFeeOnTransferTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) payable",
  "function swapExactTokensForETHSupportingFeeOnTransferTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline)",
  "function getAmountsOut(uint amountIn, address[] calldata path) view returns (uint[] memory amounts)",
  "function addLiquidity(address tokenA, address tokenB, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) returns (uint amountA, uint amountB, uint liquidity)",
  "function addLiquidityETH(address token, uint amountTokenDesired, uint amountTokenMin, uint amountETHMin, address to, uint deadline) payable returns (uint amountToken, uint amountETH, uint liquidity)",
  "function removeLiquidity(address tokenA, address tokenB, uint liquidity, uint amountAMin, uint amountBMin, address to, uint deadline) returns (uint amountA, uint amountB)",
  "function removeLiquidityETH(address token, uint liquidity, uint amountTokenMin, uint amountETHMin, address to, uint deadline) returns (uint amountToken, uint amountETH)",
  "function removeLiquidityETHSupportingFeeOnTransferTokens(address token, uint liquidity, uint amountTokenMin, uint amountETHMin, address to, uint deadline) returns (uint amountETH)",
]

// Factory ABI
export const FACTORY_ABI = [
  "function getPair(address tokenA, address tokenB) view returns (address pair)",
  "function allPairs(uint) view returns (address pair)",
  "function allPairsLength() view returns (uint)",
]

// Pair ABI
export const PAIR_ABI = [
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function token0() view returns (address)",
  "function token1() view returns (address)",
  "function totalSupply() view returns (uint)",
  "function balanceOf(address owner) view returns (uint)",
  "function approve(address spender, uint value) returns (bool)",
]

// ERC20 ABI
export const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)",
  "function approve(address spender, uint value) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint)",
  "function transfer(address to, uint value) returns (bool)",
  "function totalSupply() view returns (uint256)",
]
