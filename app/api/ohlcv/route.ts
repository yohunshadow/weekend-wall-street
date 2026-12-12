import { clientIp, fail, json, limited, rateLimit } from "@/lib/guard";
import { getOhlcv } from "@/lib/ohlcv";
import { assetByPool } from "@/lib/universe";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!rateLimit(clientIp(req), "ohlcv", 30)) return limited();
  try {
    const url = new URL(req.url);
    const pool = url.searchParams.get("pool") ?? "";
    const token = url.searchParams.get("token") ?? "";
    const asset = assetByPool(pool);
    if (!asset || token !== asset.mint) {
      return json({ error: "Pool is outside the verified RWA universe." }, 400);
    }
    return json(await getOhlcv(pool, token));
  } catch (error) {
    return fail(error);
  }
}
