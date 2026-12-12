import { cached } from "./cache";
import { fetchCnbcQuotes, type ReferenceQuote } from "./cnbc";
import { onchainGet, type OnchainTier } from "./coingecko";
import { jupiterQuote } from "./jupiter";
import { executionDepth, num } from "./math";
import type { FeedTier, MarketAsset, MarketsResponse } from "./types";
import { ASSETS, DEPTH_NOTIONAL_USD, SNAPSHOT_TAKEN_AT, USDC_MINT, type UniverseAsset } from "./universe";

const MARKET_TTL = 50_000;
const IMPACT_TTL = 60_000;

export function getMarkets(): Promise<MarketsResponse> {
  return cached("markets:v1", MARKET_TTL, buildMarkets);
}

async function buildMarkets(): Promise<MarketsResponse> {
  const [onchain, references, impacts] = await Promise.all([
    loadOnchain().catch(() => null),
    fetchCnbcQuotes().catch(() => null),
    loadImpacts().catch(() => new Map<string, number | null>()),
  ]);

  const assets = ASSETS.map((asset) => toRow(asset, onchain, references, impacts.get(asset.mint) ?? null));
  const onchainTier: FeedTier = onchain?.tier ?? "snapshot";
  const referenceTier = references ? "cnbc" : "snapshot";
  const snapshotPrices = assets.some((asset) => asset.onchainSource === "snapshot");
  const snapshotRefs = referenceTier === "snapshot";
  const notices: string[] = [];
  if (snapshotPrices) notices.push("Onchain prices include the last verified snapshot.");
  if (snapshotRefs) notices.push(`CNBC was unreachable. References are the verified snapshot from ${SNAPSHOT_TAKEN_AT}.`);

  return {
    assets,
    fetchedAt: new Date().toISOString(),
    onchainTier,
    referenceTier,
    depthNotionalUsd: DEPTH_NOTIONAL_USD,
    notice: notices.length ? notices.join(" ") : null,
  };
}

type OnchainBook = {
  tier: OnchainTier;
  prices: Map<string, { price: number | null; volume: number | null }>;
  reserves: Map<string, number | null>;
};

async function loadOnchain(): Promise<OnchainBook> {
  const mints = ASSETS.map((asset) => asset.mint).join(",");
  const pools = ASSETS.map((asset) => asset.poolAddress).join(",");
  const [tokens, poolBook] = await Promise.all([
    onchainGet(`/networks/solana/tokens/multi/${mints}?include=top_pools`),
    onchainGet(`/networks/solana/pools/multi/${pools}`),
  ]);
  return {
    tier: tokens.tier,
    prices: readTokens(tokens.json),
    reserves: readPools(poolBook.json, tokens.json),
  };
}

function readTokens(body: unknown): Map<string, { price: number | null; volume: number | null }> {
  const map = new Map<string, { price: number | null; volume: number | null }>();
  const rows = arrayAt(body, "data");
  for (const row of rows) {
    const attr = recordAt(row, "attributes");
    const address = stringAt(attr, "address");
    if (!address) continue;
    const volume = recordAt(attr, "volume_usd");
    map.set(address, {
      price: num(attr?.price_usd),
      volume: num(volume?.h24),
    });
  }
  return map;
}

function readPools(poolBody: unknown, tokenBody: unknown): Map<string, number | null> {
  const map = new Map<string, number | null>();
  for (const row of [...arrayAt(poolBody, "data"), ...arrayAt(tokenBody, "included")]) {
    if (stringAt(row, "type") !== "pool" && !recordAt(row, "attributes")?.reserve_in_usd) continue;
    const attr = recordAt(row, "attributes");
    const address = stringAt(attr, "address");
    if (!address || map.has(address)) continue;
    map.set(address, num(attr?.reserve_in_usd));
  }
  return map;
}

async function loadImpacts(): Promise<Map<string, number | null>> {
  return cached("impacts:v1", IMPACT_TTL, async () => {
    const amount = String(DEPTH_NOTIONAL_USD * 1_000_000);
    const impacts = new Map<string, number | null>();
    await mapPool(ASSETS, 5, async (asset) => {
      try {
        const quote = await Promise.race([
          jupiterQuote({
            inputMint: USDC_MINT,
            outputMint: asset.mint,
            amount,
            slippageBps: 50,
          }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 4_500)),
        ]);
        impacts.set(asset.mint, quote?.view.priceImpactPct ?? null);
      } catch {
        impacts.set(asset.mint, null);
      }
    });
    return impacts;
  });
}

function toRow(
  asset: UniverseAsset,
  onchain: OnchainBook | null,
  references: Map<string, ReferenceQuote> | null,
  impact: number | null,
): MarketAsset {
  const live = onchain?.prices.get(asset.mint);
  const livePrice = live?.price ?? null;
  const liveVolume = live?.volume ?? null;
  const liveReserve = onchain?.reserves.get(asset.poolAddress) ?? null;
  const quote = references?.get(asset.referenceSymbol) ?? null;
  const onchainSource = livePrice != null ? (onchain?.tier === "geckoterminal" ? "geckoterminal" : "coingecko") : "snapshot";
  const liquidity = liveReserve ?? (onchain ? null : asset.snapshot.liquidityUsd);
  const liquiditySource = liveReserve != null ? "pool" : "snapshot";
  const depth = executionDepth(liquidity ?? asset.snapshot.liquidityUsd, impact);

  return {
    coingeckoId: asset.coingeckoId,
    rwaId: asset.rwaId,
    symbol: asset.symbol,
    name: asset.name,
    mint: asset.mint,
    decimals: asset.decimals,
    issuer: asset.issuer,
    category: asset.category,
    unit: asset.unit,
    unitLabel: asset.unitLabel,
    referenceSymbol: asset.referenceSymbol,
    poolAddress: asset.poolAddress,
    poolName: asset.poolName,
    onchainPrice: livePrice ?? asset.snapshot.onchainPrice,
    liquidityUsd: liquidity ?? asset.snapshot.liquidityUsd,
    volume24hUsd: liveVolume ?? asset.snapshot.volume24hUsd,
    lastClose: quote?.last ?? asset.snapshot.lastClose,
    postMarket: quote?.post ?? asset.snapshot.postMarket,
    referenceStatus: quote?.status ?? (quote ? null : "SNAPSHOT"),
    referenceTime: quote?.time ?? asset.snapshot.referenceTime,
    onchainSource,
    referenceSource: quote ? "cnbc" : "snapshot",
    liquiditySource,
    standardImpactPct: impact,
    depth,
    depthBasis: impact == null ? "pool reserve" : "pool reserve and Jupiter impact",
  };
}

async function mapPool<T>(items: T[], limit: number, task: (item: T) => Promise<void>): Promise<void> {
  let index = 0;
  async function worker(): Promise<void> {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      if (current !== undefined) await task(current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
}

function arrayAt(body: unknown, key: string): Record<string, unknown>[] {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const value = record?.[key];
  if (!Array.isArray(value)) return [];
  return value.filter((row): row is Record<string, unknown> => !!row && typeof row === "object");
}

function recordAt(body: unknown, key: string): Record<string, unknown> | null {
  if (!body || typeof body !== "object") return null;
  const value = (body as Record<string, unknown>)[key];
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function stringAt(body: Record<string, unknown> | null, key: string): string {
  const value = body?.[key];
  return typeof value === "string" ? value : "";
}
