import { NextResponse } from "next/server";

const buckets = new Map<string, number[]>();

export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = (forwarded?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "local").trim();
  return ip.slice(0, 64) || "local";
}

export function rateLimit(ip: string, route: string, limit: number, windowMs = 60_000): boolean {
  const key = `${route}:${ip}`;
  const now = Date.now();
  const stamps = (buckets.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (stamps.length >= limit) {
    buckets.set(key, stamps);
    return false;
  }
  stamps.push(now);
  buckets.set(key, stamps);
  if (buckets.size > 5_000) {
    const oldest = buckets.keys().next().value;
    if (oldest) buckets.delete(oldest);
  }
  return true;
}

export function json(data: unknown, status = 200, headers?: Record<string, string>): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export function limited(): NextResponse {
  return json(
    { error: "Rate limit exceeded. The tape will refresh shortly." },
    429,
    { "Retry-After": "30" },
  );
}

export function fail(error: unknown): NextResponse {
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  return json({ error: "The desk could not complete that request." }, 500);
}

export function env(name: string): string | undefined {
  const value = process.env[name];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}
