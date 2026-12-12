import { cached } from "./cache";
import { onchainGet } from "./coingecko";
import { num } from "./math";
import type { Candle, OhlcvResponse } from "./types";

export function getOhlcv(pool: string, token: string): Promise<OhlcvResponse> {
  return cached(`ohlcv:${pool}:${token}`, 120_000, () => fetchOhlcv(pool, token));
}

async function fetchOhlcv(pool: string, token: string): Promise<OhlcvResponse> {
  const specific = await readCandles(pool, token);
  const candles = specific.candles.length ? specific.candles : (await readCandles(pool, "base")).candles;
  return {
    pool,
    token,
    candles,
    source: candles.length ? (specific.tier === "geckoterminal" ? "geckoterminal" : "coingecko") : "empty",
    fetchedAt: new Date().toISOString(),
  };
}

async function readCandles(pool: string, token: string): Promise<{ candles: Candle[]; tier: string }> {
  const path = `/networks/solana/pools/${pool}/ohlcv/hour?aggregate=1&limit=72&currency=usd&token=${encodeURIComponent(token)}`;
  try {
    const { json, tier } = await onchainGet(path);
    return { candles: parseCandles(json), tier };
  } catch {
    return { candles: [], tier: "empty" };
  }
}

function parseCandles(body: unknown): Candle[] {
  const data = body && typeof body === "object" ? (body as Record<string, unknown>).data : null;
  const attributes = data && typeof data === "object" ? (data as Record<string, unknown>).attributes : null;
  const list = attributes && typeof attributes === "object" ? (attributes as Record<string, unknown>).ohlcv_list : null;
  if (!Array.isArray(list)) return [];
  const candles: Candle[] = [];
  for (const row of list) {
    if (!Array.isArray(row) || row.length < 5) continue;
    const t = num(row[0]);
    const o = num(row[1]);
    const h = num(row[2]);
    const l = num(row[3]);
    const c = num(row[4]);
    const v = num(row[5]) ?? 0;
    if (t == null || o == null || h == null || l == null || c == null) continue;
    candles.push({ t, o, h, l, c, v });
  }
  candles.sort((a, b) => a.t - b.t);
  return candles;
}
