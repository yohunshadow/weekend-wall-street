import { clientIp, fail, HttpError, json, limited, rateLimit } from "@/lib/guard";
import { jupiterQuote, jupiterSwap } from "@/lib/jupiter";
import { assertAmount, assertPubkey, assertSlippage, assertTradePair } from "@/lib/universe";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!rateLimit(clientIp(req), "swap", 8)) return limited();
  try {
    const text = await req.text();
    if (text.length > 2_000) throw new HttpError(400, "Request is too large.");
    const body = JSON.parse(text) as unknown;
    if (!body || typeof body !== "object") throw new HttpError(400, "Invalid swap request.");
    const record = body as Record<string, unknown>;
    const inputMint = typeof record.inputMint === "string" ? record.inputMint : "";
    const outputMint = typeof record.outputMint === "string" ? record.outputMint : "";
    const amount = typeof record.amount === "string" ? record.amount : "";
    const userPublicKey = typeof record.userPublicKey === "string" ? record.userPublicKey : "";
    const slippageBps = record.slippageBps;
    if (typeof slippageBps !== "number") throw new HttpError(400, "Slippage must be a number of basis points.");
    try {
      assertTradePair(inputMint, outputMint);
      assertAmount(amount, inputMint);
      assertSlippage(slippageBps);
      assertPubkey(userPublicKey);
    } catch (error) {
      throw new HttpError(400, error instanceof Error ? error.message : "Invalid swap.");
    }
    const quote = await jupiterQuote({ inputMint, outputMint, amount, slippageBps });
    const swap = await jupiterSwap(quote.raw, userPublicKey);
    return json({
      swapTransaction: swap.swapTransaction,
      lastValidBlockHeight: swap.lastValidBlockHeight,
      quote: quote.view,
    });
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: "Invalid swap request." }, 400);
    return fail(error);
  }
}
