import { clientIp, fail, json, limited, rateLimit } from "@/lib/guard";
import { getMarkets } from "@/lib/markets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!rateLimit(clientIp(req), "markets", 20)) return limited();
  try {
    return json(await getMarkets());
  } catch (error) {
    return fail(error);
  }
}
