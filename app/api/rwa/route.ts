import { clientIp, fail, json, limited, rateLimit } from "@/lib/guard";
import { getRwa } from "@/lib/rwa";
import { ASSETS } from "@/lib/universe";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!rateLimit(clientIp(req), "rwa", 24)) return limited();
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "";
    const mint = url.searchParams.get("mint") ?? "";
    const asset = ASSETS.find((item) => item.rwaId === id && item.mint === mint);
    if (!asset) return json({ error: "Asset is outside the verified RWA universe." }, 400);
    return json(await getRwa(id, mint));
  } catch (error) {
    return fail(error);
  }
}
