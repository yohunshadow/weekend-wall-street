export type Category = "equities" | "etf" | "gold";
export type Unit = "share" | "troy_oz";
export type Depth = "Deep" | "Moderate" | "Thin";
export type ReferenceMode = "close" | "post";
export type FeedTier = "pro" | "demo" | "geckoterminal" | "snapshot";

export type MarketAsset = {
  coingeckoId: string;
  rwaId: string;
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
  issuer: "xStocks" | "Backpack" | "Paxos" | "Tether Gold";
  category: Category;
  unit: Unit;
  unitLabel: string;
  referenceSymbol: string;
  poolAddress: string;
  poolName: string;
  onchainPrice: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  lastClose: number | null;
  postMarket: number | null;
  referenceStatus: string | null;
  referenceTime: string | null;
  onchainSource: "coingecko" | "geckoterminal" | "snapshot";
  referenceSource: "cnbc" | "snapshot";
  liquiditySource: "pool" | "snapshot";
  standardImpactPct: number | null;
  depth: Depth;
  depthBasis: "pool reserve and Jupiter impact" | "pool reserve";
};

export type MarketsResponse = {
  assets: MarketAsset[];
  fetchedAt: string;
  onchainTier: FeedTier;
  referenceTier: "cnbc" | "snapshot";
  depthNotionalUsd: number;
  notice: string | null;
};

export type Candle = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

export type OhlcvResponse = {
  pool: string;
  token: string;
  candles: Candle[];
  source: "coingecko" | "geckoterminal" | "empty";
  fetchedAt: string;
};

export type QuoteView = {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  outputSymbol: string;
  outputAmount: number;
  effectivePrice: number | null;
  priceImpactPct: number | null;
  route: string[];
  fetchedAt: string;
};

export type RwaView = {
  id: string;
  available: boolean;
  source: "coingecko" | "unavailable";
  name: string | null;
  symbol: string | null;
  assetType: string | null;
  tokenizedPrice: number | null;
  tokenizedVolume24h: number | null;
  tokenizedChange24h: number | null;
  listingCount: number | null;
  solanaMintListed: boolean;
  updatedAt: string | null;
  note: string;
};
