import { num } from "./math";

const CNBC_URL =
  "https://quote.cnbc.com/quote-html-webservice/restQuote/symbolType/symbol?symbols=NVDA|TSLA|AAPL|SPY|QQQ|COIN|MSTR|META|GOOGL|AMZN|GLD|SPCX|XAU=&requestMethod=itv&noform=1&partnerId=2&fund=1&exthrs=1&output=json&events=1";

export type ReferenceQuote = {
  symbol: string;
  last: number | null;
  post: number | null;
  status: string | null;
  time: string | null;
};

export async function fetchCnbcQuotes(): Promise<Map<string, ReferenceQuote>> {
  const response = await fetch(CNBC_URL, {
    headers: {
      Accept: "application/json",
      "User-Agent": "WeekendWallStreet/1.0",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`CNBC ${response.status}`);
  const body = (await response.json()) as unknown;
  return parseCnbc(body);
}

export function parseCnbc(body: unknown): Map<string, ReferenceQuote> {
  const root = asRecord(body);
  const result = asRecord(root?.FormattedQuoteResult);
  const raw = result?.FormattedQuote;
  const rows = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const map = new Map<string, ReferenceQuote>();
  for (const row of rows) {
    const quote = asRecord(row);
    if (!quote) continue;
    const symbol = typeof quote.symbol === "string" ? quote.symbol : "";
    if (!symbol || quote.code === 1) continue;
    const extended = asRecord(quote.ExtendedMktQuote);
    map.set(symbol, {
      symbol,
      last: num(quote.last),
      post: num(extended?.last),
      status: typeof quote.curmktstatus === "string" ? quote.curmktstatus : null,
      time: typeof quote.last_timedate === "string" ? quote.last_timedate : null,
    });
  }
  if (map.size === 0) throw new Error("CNBC returned no quotes");
  return map;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}
