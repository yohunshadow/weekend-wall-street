import { env, HttpError } from "./guard";

export type OnchainTier = "pro" | "demo" | "geckoterminal";

type Attempt = {
  tier: OnchainTier;
  base: string;
  headers: Record<string, string>;
  prefix: string;
};

function attempts(): Attempt[] {
  const pro = env("COINGECKO_PRO_API_KEY");
  const demo = env("COINGECKO_DEMO_API_KEY");
  const list: Attempt[] = [];
  if (pro) {
    list.push({
      tier: "pro",
      base: "https://pro-api.coingecko.com/api/v3",
      headers: { "x-cg-pro-api-key": pro, Accept: "application/json" },
      prefix: "/onchain",
    });
  }
  if (demo) {
    list.push({
      tier: "demo",
      base: "https://api.coingecko.com/api/v3",
      headers: { "x-cg-demo-api-key": demo, Accept: "application/json" },
      prefix: "/onchain",
    });
  }
  list.push({
    tier: "geckoterminal",
    base: "https://api.geckoterminal.com/api/v2",
    headers: { Accept: "application/json;version=20230302" },
    prefix: "",
  });
  return list;
}

export async function onchainGet(path: string): Promise<{ json: unknown; tier: OnchainTier }> {
  let lastStatus = 0;
  for (const attempt of attempts()) {
    const response = await fetch(`${attempt.base}${attempt.prefix}${path}`, {
      headers: { ...attempt.headers, "User-Agent": "WeekendWallStreet/1.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    }).catch(() => null);
    if (!response) {
      lastStatus = 0;
      continue;
    }
    if (response.ok) {
      return { json: await response.json(), tier: attempt.tier };
    }
    lastStatus = response.status;
    if (response.status !== 401 && response.status !== 403 && response.status !== 429 && response.status < 500) {
      continue;
    }
  }
  throw new HttpError(502, `Onchain feed unavailable${lastStatus ? ` (${lastStatus})` : ""}.`);
}

export async function rwaGet(id: string): Promise<{ json: unknown; tier: "pro" | "demo" | "public" } | null> {
  const pro = env("COINGECKO_PRO_API_KEY");
  const demo = env("COINGECKO_DEMO_API_KEY");
  const tries: Array<{ tier: "pro" | "demo" | "public"; url: string; headers: Record<string, string> }> = [];
  if (pro) {
    tries.push({
      tier: "pro",
      url: `https://pro-api.coingecko.com/api/v3/rwas/${encodeURIComponent(id)}?tokens=true&tokenized_market_data=true`,
      headers: { "x-cg-pro-api-key": pro, Accept: "application/json" },
    });
  }
  if (demo) {
    tries.push({
      tier: "demo",
      url: `https://api.coingecko.com/api/v3/rwas/${encodeURIComponent(id)}?tokens=true&tokenized_market_data=true`,
      headers: { "x-cg-demo-api-key": demo, Accept: "application/json" },
    });
  }
  tries.push({
    tier: "public",
    url: `https://api.coingecko.com/api/v3/rwas/${encodeURIComponent(id)}?tokens=true&tokenized_market_data=true`,
    headers: { Accept: "application/json" },
  });

  for (const attempt of tries) {
    const response = await fetch(attempt.url, {
      headers: { ...attempt.headers, "User-Agent": "WeekendWallStreet/1.0" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    }).catch(() => null);
    if (!response) continue;
    if (response.ok) return { json: await response.json(), tier: attempt.tier };
    if (response.status === 404) return null;
  }
  return null;
}
