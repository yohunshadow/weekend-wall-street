import { HttpError } from "./guard";
import { num } from "./math";
import { decimalsOf, symbolOf, USDC_MINT } from "./universe";
import type { QuoteView } from "./types";

type QuoteRequest = {
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps: number;
};

type RawQuote = Record<string, unknown>;

export async function jupiterQuote(request: QuoteRequest): Promise<{ view: QuoteView; raw: RawQuote }> {
  const url = new URL("https://lite-api.jup.ag/swap/v1/quote");
  url.searchParams.set("inputMint", request.inputMint);
  url.searchParams.set("outputMint", request.outputMint);
  url.searchParams.set("amount", request.amount);
  url.searchParams.set("slippageBps", String(request.slippageBps));

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const body = (await response.json().catch(() => null)) as unknown;
  if (!response.ok || !body || typeof body !== "object") {
    throw new HttpError(response.status === 400 ? 400 : 502, jupiterMessage(body, response.status));
  }
  const raw = body as RawQuote;
  return { view: presentQuote(raw), raw };
}

export async function jupiterSwap(raw: RawQuote, userPublicKey: string): Promise<{
  swapTransaction: string;
  lastValidBlockHeight: number | null;
}> {
  const response = await fetch("https://lite-api.jup.ag/swap/v1/swap", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      quoteResponse: raw,
      userPublicKey,
      dynamicComputeUnitLimit: true,
      wrapAndUnwrapSol: true,
      prioritizationFeeLamports: "auto",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const body = (await response.json().catch(() => null)) as unknown;
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const swapTransaction = record && typeof record.swapTransaction === "string" ? record.swapTransaction : "";
  if (!response.ok || !swapTransaction) {
    throw new HttpError(502, jupiterMessage(body, response.status));
  }
  const height = record ? num(record.lastValidBlockHeight) : null;
  return {
    swapTransaction,
    lastValidBlockHeight: height == null ? null : Math.round(height),
  };
}

export function presentQuote(raw: RawQuote): QuoteView {
  const inputMint = String(raw.inputMint ?? "");
  const outputMint = String(raw.outputMint ?? "");
  const inAmount = String(raw.inAmount ?? "0");
  const outAmount = String(raw.outAmount ?? "0");
  const outDecimals = decimalsOf(outputMint) ?? 0;
  const outputAmount = Number(outAmount) / 10 ** outDecimals;
  return {
    inputMint,
    outputMint,
    inAmount,
    outAmount,
    outputSymbol: symbolOf(outputMint),
    outputAmount: Number.isFinite(outputAmount) ? outputAmount : 0,
    effectivePrice: effectivePrice(raw, inputMint, outputMint, inAmount, outAmount),
    priceImpactPct: impactPercent(raw.priceImpactPct),
    route: routeLabels(raw.routePlan),
    fetchedAt: new Date().toISOString(),
  };
}

function effectivePrice(raw: RawQuote, inputMint: string, outputMint: string, inAmount: string, outAmount: string): number | null {
  const inDecimals = decimalsOf(inputMint);
  const outDecimals = decimalsOf(outputMint);
  if (inDecimals == null || outDecimals == null) return null;
  const input = Number(inAmount) / 10 ** inDecimals;
  const output = Number(outAmount) / 10 ** outDecimals;
  if (inputMint === USDC_MINT && output > 0) return input / output;
  if (outputMint === USDC_MINT && input > 0) return output / input;
  const usd = num(raw.swapUsdValue);
  if (usd == null || usd <= 0) return null;
  if (symbolOf(outputMint) !== "USDC" && symbolOf(outputMint) !== "SOL" && output > 0) return usd / output;
  if (input > 0) return usd / input;
  return null;
}

export function impactPercent(value: unknown): number | null {
  const raw = num(value);
  if (raw == null) return null;
  return raw * 100;
}

function routeLabels(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const labels: string[] = [];
  for (const hop of value) {
    const info = hop && typeof hop === "object" ? (hop as Record<string, unknown>).swapInfo : null;
    const label = info && typeof info === "object" ? (info as Record<string, unknown>).label : null;
    if (typeof label !== "string" || !label.trim()) continue;
    if (labels[labels.length - 1] !== label) labels.push(label);
  }
  return labels;
}

function jupiterMessage(body: unknown, status: number): string {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  const message = record?.error ?? record?.message ?? record?.errorCode;
  if (typeof message === "string") {
    const clean = message.replace(/\s+/g, " ").trim().slice(0, 180);
    if (clean === "NO_ROUTES_FOUND") return "No Solana route for this size.";
    return clean || `Jupiter request failed (${status}).`;
  }
  return `Jupiter request failed (${status}).`;
}
