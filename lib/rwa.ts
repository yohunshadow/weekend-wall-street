import { cached } from "./cache";
import { rwaGet } from "./coingecko";
import { num } from "./math";
import type { RwaView } from "./types";
import { assetByMint } from "./universe";

export function getRwa(id: string, mint: string): Promise<RwaView> {
  return cached(`rwa:${id}:${mint}`, 600_000, () => loadRwa(id, mint));
}

async function loadRwa(id: string, mint: string): Promise<RwaView> {
  const known = assetByMint(mint);
  const payload = await rwaGet(id);
  if (!payload) {
    return {
      id,
      available: false,
      source: "unavailable",
      name: known?.name ?? null,
      symbol: known?.symbol ?? null,
      assetType: null,
      tokenizedPrice: null,
      tokenizedVolume24h: null,
      tokenizedChange24h: null,
      listingCount: null,
      solanaMintListed: false,
      updatedAt: null,
      note: "CoinGecko RWA reference is momentarily unavailable. The spread still uses the Solana onchain price.",
    };
  }
  const body = payload.json && typeof payload.json === "object" ? (payload.json as Record<string, unknown>) : {};
  const market = body.tokenized_market_data && typeof body.tokenized_market_data === "object"
    ? (body.tokenized_market_data as Record<string, unknown>)
    : {};
  const tokens = Array.isArray(body.tokens) ? body.tokens : [];
  return {
    id,
    available: true,
    source: "coingecko",
    name: typeof body.name === "string" ? body.name : null,
    symbol: typeof body.symbol === "string" ? body.symbol : null,
    assetType: typeof body.asset_type === "string" ? body.asset_type : null,
    tokenizedPrice: num(market.current_price),
    tokenizedVolume24h: num(market.total_volume),
    tokenizedChange24h: num(market.price_change_percentage_24h),
    listingCount: tokens.length,
    solanaMintListed: tokens.some((token) => listsMint(token, mint)),
    updatedAt: typeof body.last_updated === "string" ? body.last_updated : null,
    note: "CoinGecko aggregated tokenized market across listings. This is not the Wall Street print and it is not the Solana pool mid used in the spread.",
  };
}

function listsMint(token: unknown, mint: string): boolean {
  if (!token || typeof token !== "object") return false;
  const platforms = (token as Record<string, unknown>).platforms;
  if (!platforms || typeof platforms !== "object") return false;
  return Object.values(platforms as Record<string, unknown>).some((value) => value === mint);
}
