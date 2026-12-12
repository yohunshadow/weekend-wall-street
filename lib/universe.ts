import type { Category, Unit } from "./types";

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const SOL_MINT = "So11111111111111111111111111111111111111112";
export const DEPTH_NOTIONAL_USD = 1000;
export const SNAPSHOT_TAKEN_AT = "2026-12-12T15:10:00.000Z";

export type Issuer = "xStocks" | "Backpack" | "Paxos" | "Tether Gold";

export type UniverseAsset = {
  coingeckoId: string;
  rwaId: string;
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
  issuer: Issuer;
  category: Category;
  unit: Unit;
  unitLabel: string;
  referenceSymbol: string;
  poolAddress: string;
  poolName: string;
  snapshot: {
    onchainPrice: number;
    liquidityUsd: number;
    volume24hUsd: number;
    lastClose: number;
    postMarket: number | null;
    referenceTime: string;
  };
};

const equity = "per share";

export const ASSETS: UniverseAsset[] = [
  asset({
    coingeckoId: "nvidia-xstock",
    rwaId: "nvidia",
    symbol: "NVDAx",
    name: "NVIDIA xStock",
    mint: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "NVDA",
    poolAddress: "49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6",
    poolName: "NVDAx / USDC",
    onchainPrice: 128.570271159,
    liquidityUsd: 2362980.6246,
    volume24hUsd: 3817963.05987344,
    lastClose: 127.53,
    postMarket: 128.29,
  }),
  asset({
    coingeckoId: "tesla-xstock",
    rwaId: "tesla",
    symbol: "TSLAx",
    name: "Tesla xStock",
    mint: "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "TSLA",
    poolAddress: "8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF",
    poolName: "TSLAx / USDC",
    onchainPrice: 352.785792902,
    liquidityUsd: 1913330.0044,
    volume24hUsd: 772449.287466426,
    lastClose: 349.17,
    postMarket: 351.54,
  }),
  asset({
    coingeckoId: "apple-xstock",
    rwaId: "apple",
    symbol: "AAPLx",
    name: "Apple xStock",
    mint: "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "AAPL",
    poolAddress: "CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y",
    poolName: "AAPLx / USDC",
    onchainPrice: 342.3044376306,
    liquidityUsd: 283187.7375,
    volume24hUsd: 154259.602461278,
    lastClose: 338.65,
    postMarket: 339.46,
  }),
  asset({
    coingeckoId: "sp500-xstock",
    rwaId: "spdr-s-p-500-etf-trust",
    symbol: "SPYx",
    name: "SP500 xStock",
    mint: "XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W",
    issuer: "xStocks",
    category: "etf",
    referenceSymbol: "SPY",
    poolAddress: "4pCZCVEiYyT4efNdXUdL2tJF8VGMgiMXrZWq6FiNXhRw",
    poolName: "SPYx / USDC",
    onchainPrice: 716.005329719,
    liquidityUsd: 291970.8741,
    volume24hUsd: 2332009.19655337,
    lastClose: 705.29,
    postMarket: 708.11,
  }),
  asset({
    coingeckoId: "nasdaq-xstock",
    rwaId: "invesco-qqq-etf",
    symbol: "QQQx",
    name: "Nasdaq xStock",
    mint: "Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ",
    issuer: "xStocks",
    category: "etf",
    referenceSymbol: "QQQ",
    poolAddress: "GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG",
    poolName: "QQQx / USDC",
    onchainPrice: 644.5974135817,
    liquidityUsd: 2307522.9948,
    volume24hUsd: 686043.641209881,
    lastClose: 640.57,
    postMarket: 642.46,
  }),
  asset({
    coingeckoId: "coinbase-xstock",
    rwaId: "coinbase",
    symbol: "COINx",
    name: "Coinbase xStock",
    mint: "Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "COIN",
    poolAddress: "w7SGmPeXoMCsjvXqgsAmUn56uypyDsjAtsxeVkaiqxa",
    poolName: "COINx / USDC",
    onchainPrice: 100.2079785008,
    liquidityUsd: 815799.538,
    volume24hUsd: 181252.600851419,
    lastClose: 97.53,
    postMarket: 98.51,
  }),
  asset({
    coingeckoId: "microstrategy-xstock",
    rwaId: "microstrategy",
    symbol: "MSTRx",
    name: "MicroStrategy xStock",
    mint: "XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "MSTR",
    poolAddress: "2ngTuP7xA581dqX9uJkGRqxmKuehY3k4SDfPebeoRG2J",
    poolName: "MSTRx / SOL",
    onchainPrice: 62.8276536963,
    liquidityUsd: 739262.5775,
    volume24hUsd: 408839.011445423,
    lastClose: 60.16,
    postMarket: 61.51,
  }),
  asset({
    coingeckoId: "meta-xstock",
    rwaId: "meta-platforms",
    symbol: "METAx",
    name: "Meta xStock",
    mint: "Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "META",
    poolAddress: "3L7KbPVaAQA4UTecaGQYsm6UCq5F3sZM9zAYkxqYt63j",
    poolName: "METAx / USDC",
    onchainPrice: 693.7767437535,
    liquidityUsd: 927657.7475,
    volume24hUsd: 409495.68812073,
    lastClose: 687.34,
    postMarket: 689.78,
  }),
  asset({
    coingeckoId: "alphabet-xstock",
    rwaId: "alphabet-class-a",
    symbol: "GOOGLx",
    name: "Alphabet xStock",
    mint: "XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "GOOGL",
    poolAddress: "B8YAwjGYk6qidWzGBXMAxP7nYfG8g74EZ3Y4gFSsobRw",
    poolName: "GOOGLx / USDC",
    onchainPrice: 272.7281955393,
    liquidityUsd: 1335309.8785,
    volume24hUsd: 2048452.24849578,
    lastClose: 268.85,
    postMarket: 270.2,
  }),
  asset({
    coingeckoId: "amazon-xstock",
    rwaId: "amazon",
    symbol: "AMZNx",
    name: "Amazon.com xStock",
    mint: "Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "AMZN",
    poolAddress: "6m5aXAve4uh6Kt4ytKyCLWNMjd8PYP5vujwNCtycrUiD",
    poolName: "AMZNx / USDC",
    onchainPrice: 252.937142062,
    liquidityUsd: 414929.9436,
    volume24hUsd: 421642.292883147,
    lastClose: 252.39,
    postMarket: 253.2,
  }),
  asset({
    coingeckoId: "gold-xstock",
    rwaId: "spdr-gold-shares",
    symbol: "GLDx",
    name: "Gold xStock",
    mint: "Xsv9hRk1z5ystj9MhnA7Lq4vjSsLwzL2nxrwmwtD3re",
    issuer: "xStocks",
    category: "gold",
    unit: "share",
    unitLabel: "per GLD share",
    referenceSymbol: "GLD",
    poolAddress: "78ReVNMLGRWmjtf2HmBoHUe2pRcsctXTTbxJnbhchyze",
    poolName: "GLDx / USDC",
    onchainPrice: 341.6833269895,
    liquidityUsd: 611847.1438,
    volume24hUsd: 1890161.60815561,
    lastClose: 340.79,
    postMarket: 341.62,
  }),
  asset({
    coingeckoId: "pax-gold",
    rwaId: "gold",
    symbol: "PAXG",
    name: "PAX Gold",
    mint: "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW",
    decimals: 6,
    issuer: "Paxos",
    category: "gold",
    unit: "troy_oz",
    unitLabel: "per troy oz",
    referenceSymbol: "XAU=",
    poolAddress: "2yfN16vb3Fmmj7uFYPbfzyvYNAvSxEtNyd1dtXzzPvEx",
    poolName: "PAXG / USDC",
    onchainPrice: 3710.802562521,
    liquidityUsd: 102054.4879,
    volume24hUsd: 187960.063323634,
    lastClose: 3729.54,
    postMarket: null,
    referenceTime: "1:46 AM EST",
  }),
  asset({
    coingeckoId: "tether-gold-tokens",
    rwaId: "gold",
    symbol: "XAUt0",
    name: "Tether Gold",
    mint: "AymATz4TCL9sWNEEV9Kvyz45CHVhDZ6kUgjTJPzLpU9P",
    decimals: 6,
    issuer: "Tether Gold",
    category: "gold",
    unit: "troy_oz",
    unitLabel: "per troy oz",
    referenceSymbol: "XAU=",
    poolAddress: "7WQcQi2dDgZDnpJKwoY7F9cALk3QEUG4kAyhtjZVkVa1",
    poolName: "XAUt0 / GLDx",
    onchainPrice: 3693.545700384,
    liquidityUsd: 422113.0728,
    volume24hUsd: 298104.109950886,
    lastClose: 3729.54,
    postMarket: null,
    referenceTime: "1:46 AM EST",
  }),
  asset({
    coingeckoId: "nvidia-backpack-securities",
    rwaId: "nvidia",
    symbol: "NVDA",
    name: "Nvidia — Backpack Securities",
    mint: "NVDAVuiB7hwd3m5Wa1JuHNovPaPG6BH1QNztbKFxNjv",
    decimals: 6,
    issuer: "Backpack",
    category: "equities",
    referenceSymbol: "NVDA",
    poolAddress: "39WocYEPr94xTaR7xpc9phndeH7cm1mBzQTkg7aHh1cZ",
    poolName: "NVDA / SOL",
    onchainPrice: 128.2711239203,
    liquidityUsd: 367920.7663,
    volume24hUsd: 605245.85600331,
    lastClose: 127.53,
    postMarket: 128.29,
  }),
  asset({
    coingeckoId: "spacex-xstocks",
    rwaId: "spacex",
    symbol: "SPCXx",
    name: "SpaceX xStock",
    mint: "Xs3oZwbHvqis4NYcf4YKWmEia2eC84wSiVrcYcTqpH8",
    issuer: "xStocks",
    category: "equities",
    referenceSymbol: "SPCX",
    poolAddress: "AHNN6JmvaGG6XUoSg7sEr38gRYDB2jTbUvqXVuqaRHpq",
    poolName: "SPCXx / USDC",
    onchainPrice: 145.4186606491,
    liquidityUsd: 1845283.2199,
    volume24hUsd: 2265515.73410168,
    lastClose: 144.76,
    postMarket: 144.56,
  }),
];

type Draft = {
  coingeckoId: string;
  rwaId: string;
  symbol: string;
  name: string;
  mint: string;
  decimals?: number;
  issuer: Issuer;
  category: Category;
  unit?: Unit;
  unitLabel?: string;
  referenceSymbol: string;
  poolAddress: string;
  poolName: string;
  onchainPrice: number;
  liquidityUsd: number;
  volume24hUsd: number;
  lastClose: number;
  postMarket: number | null;
  referenceTime?: string;
};

function asset(draft: Draft): UniverseAsset {
  return {
    coingeckoId: draft.coingeckoId,
    rwaId: draft.rwaId,
    symbol: draft.symbol,
    name: draft.name,
    mint: draft.mint,
    decimals: draft.decimals ?? 8,
    issuer: draft.issuer,
    category: draft.category,
    unit: draft.unit ?? "share",
    unitLabel: draft.unitLabel ?? equity,
    referenceSymbol: draft.referenceSymbol,
    poolAddress: draft.poolAddress,
    poolName: draft.poolName,
    snapshot: {
      onchainPrice: draft.onchainPrice,
      liquidityUsd: draft.liquidityUsd,
      volume24hUsd: draft.volume24hUsd,
      lastClose: draft.lastClose,
      postMarket: draft.postMarket,
      referenceTime: draft.referenceTime ?? "12/11/26 EST",
    },
  };
}

const byMint = new Map(ASSETS.map((item) => [item.mint, item]));
const byPool = new Map(ASSETS.map((item) => [item.poolAddress, item]));
const byRwa = new Map(ASSETS.map((item) => [item.rwaId, item]));

export function assetByMint(mint: string): UniverseAsset | undefined {
  return byMint.get(mint);
}

export function assetByPool(pool: string): UniverseAsset | undefined {
  return byPool.get(pool);
}

export function assetByRwa(id: string): UniverseAsset | undefined {
  return byRwa.get(id);
}

export function decimalsOf(mint: string): number | null {
  if (mint === USDC_MINT) return 6;
  if (mint === SOL_MINT) return 9;
  return assetByMint(mint)?.decimals ?? null;
}

export function symbolOf(mint: string): string {
  if (mint === USDC_MINT) return "USDC";
  if (mint === SOL_MINT) return "SOL";
  return assetByMint(mint)?.symbol ?? "TOKEN";
}

const BASES = new Set([USDC_MINT, SOL_MINT]);

export function assertTradePair(inputMint: string, outputMint: string): void {
  const inputKnown = BASES.has(inputMint) || byMint.has(inputMint);
  const outputKnown = BASES.has(outputMint) || byMint.has(outputMint);
  if (!inputKnown || !outputKnown) {
    throw new Error("Mint is outside the verified RWA allowlist.");
  }
  if (inputMint === outputMint) {
    throw new Error("Input and output mints must differ.");
  }
  const inputBase = BASES.has(inputMint);
  const outputBase = BASES.has(outputMint);
  if (inputBase === outputBase) {
    throw new Error("Quote one verified RWA against USDC or SOL.");
  }
}

export function assertAmount(amount: string, inputMint: string): void {
  if (!/^[0-9]+$/.test(amount)) {
    throw new Error("Amount must be an integer in base units.");
  }
  const value = BigInt(amount);
  if (value <= 0n) throw new Error("Amount must be positive.");
  if (inputMint === USDC_MINT && value > 1_000_000n * 1_000_000n) {
    throw new Error("USDC size is capped at $1,000,000 on this desk.");
  }
  if (inputMint === SOL_MINT && value > 5_000n * 1_000_000_000n) {
    throw new Error("SOL size is capped at 5,000 SOL on this desk.");
  }
  const assetRow = assetByMint(inputMint);
  if (assetRow) {
    const cap = 100_000n * 10n ** BigInt(assetRow.decimals);
    if (value > cap) throw new Error("Token size is capped on this desk.");
  }
}

export function assertSlippage(bps: number): void {
  if (!Number.isInteger(bps) || bps < 1 || bps > 300) {
    throw new Error("Slippage must be an integer between 1 and 300 bps.");
  }
}

export function assertPubkey(value: string): void {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) {
    throw new Error("Wallet address is not a Solana public key.");
  }
}
