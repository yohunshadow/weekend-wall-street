import { cached } from "@/lib/cache";
import { clientIp, fail, HttpError, json, limited, rateLimit } from "@/lib/guard";
import { jupiterQuote } from "@/lib/jupiter";
import { assertAmount, assertSlippage, assertTradePair } from "@/lib/universe";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!rateLimit(clientIp(req), "quote", 30)) return limited();
  try {
    const url = new URL(req.url);
    const inputMint = url.searchParams.get("inputMint") ?? "";
    const outputMint = url.searchParams.get("outputMint") ?? "";
    const amount = url.searchParams.get("amount") ?? "";
    const slippageBps = Number(url.searchParams.get("slippageBps") ?? "50");
    validate(inputMint, outputMint, amount, slippageBps);
    const view = await cached(
      `quote:${inputMint}:${outputMint}:${amount}:${slippageBps}`,
      15_000,
      async () => (await jupiterQuote({ inputMint, outputMint, amount, slippageBps })).view,
    );
    return json(view);
  } catch (error) {
    return fail(error);
  }
}

function validate(inputMint: string, outputMint: string, amount: string, slippageBps: number): void {
  try {
    assertTradePair(inputMint, outputMint);
    assertAmount(amount, inputMint);
    assertSlippage(slippageBps);
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : "Invalid quote.");
  }
}
