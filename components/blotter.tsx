"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { VersionedTransaction } from "@solana/web3.js";
import { executionDepth, formatPct, formatToken, formatUsd, referencePrice, spreadPct, toneClass } from "@/lib/math";
import type { MarketAsset, QuoteView, ReferenceMode } from "@/lib/types";
import { USDC_MINT } from "@/lib/universe";
import { useEffect, useState } from "react";

const SIZES = [100, 1_000, 10_000, 50_000];

export function Blotter({ asset, mode }: { asset: MarketAsset; mode: ReferenceMode }) {
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [preset, setPreset] = useState(1_000);
  const [custom, setCustom] = useState("");
  const [slippageBps, setSlippageBps] = useState(50);
  const [quote, setQuote] = useState<QuoteView | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const notional = custom.trim() ? Number(custom) : preset;
  const amount = toAtoms(notional, asset, side);
  const inputMint = side === "buy" ? USDC_MINT : asset.mint;
  const outputMint = side === "buy" ? asset.mint : USDC_MINT;

  useEffect(() => {
    setQuote(null);
    setQuoteError(null);
    setSignature(null);
    setStatus(null);
  }, [asset.mint]);

  useEffect(() => {
    if (!amount) {
      setQuote(null);
      setQuoteError(side === "sell" ? "Onchain mid is required to size a sell." : "Enter a USDC notional up to $1,000,000.");
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        setQuoting(true);
        try {
          const params = new URLSearchParams({
            inputMint,
            outputMint,
            amount,
            slippageBps: String(slippageBps),
          });
          const response = await fetch(`/api/quote?${params.toString()}`, { signal: controller.signal, cache: "no-store" });
          const body = (await response.json()) as QuoteView & { error?: string };
          if (!response.ok) throw new Error(body.error || "Quote unavailable");
          setQuote(body);
          setQuoteError(null);
        } catch (error) {
          if (controller.signal.aborted) return;
          setQuote(null);
          setQuoteError(error instanceof Error ? error.message : "Quote unavailable");
        } finally {
          if (!controller.signal.aborted) setQuoting(false);
        }
      })();
    }, 350);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [amount, inputMint, outputMint, slippageBps, side]);

  const ref = referencePrice(asset, mode);
  const mid = spreadPct(asset.onchainPrice, ref);
  const allIn = quote?.effectivePrice != null ? spreadPct(quote.effectivePrice, ref) : null;
  const slip = quote?.effectivePrice != null && asset.onchainPrice ? spreadPct(quote.effectivePrice, asset.onchainPrice) : null;
  const sizedDepth = executionDepth(asset.liquidityUsd, quote?.priceImpactPct ?? asset.standardImpactPct);

  async function execute() {
    if (!amount || !publicKey || !signTransaction) {
      setStatus("Connect Phantom or Solflare to sign. Quotes stay available without a wallet.");
      return;
    }
    setSubmitting(true);
    setSignature(null);
    setStatus("Building a fresh Jupiter route on the server.");
    try {
      const response = await fetch("/api/swap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inputMint,
          outputMint,
          amount,
          slippageBps,
          userPublicKey: publicKey.toBase58(),
        }),
      });
      const body = (await response.json()) as {
        error?: string;
        swapTransaction?: string;
        lastValidBlockHeight?: number | null;
      };
      if (!response.ok || !body.swapTransaction) throw new Error(body.error || "Swap could not be built.");
      const tx = VersionedTransaction.deserialize(decode(body.swapTransaction));
      setStatus("Approve the transaction in your wallet.");
      const signed = await signTransaction(tx);
      const sig = await connection.sendRawTransaction(signed.serialize(), { maxRetries: 3 });
      setSignature(sig);
      setStatus("Submitted. Waiting for confirmation.");
      if (typeof body.lastValidBlockHeight === "number") {
        await connection.confirmTransaction(
          { signature: sig, blockhash: tx.message.recentBlockhash, lastValidBlockHeight: body.lastValidBlockHeight },
          "confirmed",
        );
        setStatus("Confirmed on Solana.");
      } else {
        setStatus("Submitted to Solana.");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "The wallet did not submit.";
      setStatus(message.toLowerCase().includes("reject") || message.toLowerCase().includes("declin") ? "Signature declined." : message.slice(0, 180));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <h3 className="font-serif text-2xl">Jupiter route</h3>
        <p className="text-sm text-muted">{sizedDepth} depth</p>
      </div>
      <div className="mt-3 flex">
        {(["buy", "sell"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setSide(value)}
            data-hover
            className={`draft-tab flex-1 capitalize ${side === value ? "is-on" : ""}`}
          >
            {value}
          </button>
        ))}
      </div>
      <div className="mt-3 flex">
        {SIZES.map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => {
              setPreset(size);
              setCustom("");
            }}
            data-hover
            className={`draft-tab flex-1 ${!custom && preset === size ? "is-on" : ""}`}
          >
            ${size >= 1000 ? `${size / 1000}k` : size}
          </button>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="text-sm text-muted">USDC notional</span>
        <input
          inputMode="decimal"
          value={custom}
          onChange={(event) => setCustom(event.target.value.replace(/[^0-9.]/g, ""))}
          placeholder="Amount in USDC"
          className="num mt-2 w-full px-3 text-sm outline-none"
        />
      </label>
      <div className="mt-3 flex gap-2">
        {[10, 50, 100].map((bps) => (
          <button
            key={bps}
            type="button"
            onClick={() => setSlippageBps(bps)}
            data-hover
            className={`draft-tab ${slippageBps === bps ? "is-on" : ""}`}
          >
            {(bps / 100).toFixed(2)}% slip
          </button>
        ))}
      </div>
      <div className="mt-3 border border-rule-soft">
        <Row label={quoting ? "Asking Jupiter" : "Output"} value={quote ? `${formatToken(quote.outputAmount)} ${quote.outputSymbol}` : "—"} />
        <Row label="Effective fill" value={formatUsd(quote?.effectivePrice ?? null)} />
        <Row label="DEX price impact" value={formatPct(quote?.priceImpactPct ?? null, 3)} tone={toneClass(quote?.priceImpactPct ?? null)} />
        <Row label="Route" value={quote?.route.length ? quote.route.join(" → ") : "—"} />
      </div>
      <div className="mt-2 border border-rule-soft">
        <Row label="Mid spread vs reference" value={formatPct(mid)} tone={toneClass(mid)} />
        <Row label="Slippage vs onchain mid" value={formatPct(slip)} tone={toneClass(slip)} />
        <Row label="All-in vs Wall Street" value={formatPct(allIn)} tone={toneClass(allIn)} />
      </div>
      {quoteError ? <p className="mt-3 font-mono text-[12px] leading-relaxed text-crimson">{quoteError}</p> : null}
      <p className="mt-3 text-[12px] leading-relaxed text-muted">
        Total cost versus the cash reference is the onchain premium or discount plus this route’s slippage. The server re-quotes Jupiter from the validated mints before any signature.
      </p>
      <button
        type="button"
        onClick={() => void execute()}
        disabled={!connected || submitting || !amount}
        data-magnetic
        className="draft-fill mt-5"
      >
        {submitting ? "Submitting" : connected ? "Sign and submit on Solana" : "Connect to execute"}
      </button>
      {!connected ? (
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          Judges can read every quote, chart, and alert without a wallet. Phantom or Solflare can sign the route when you are ready.
        </p>
      ) : null}
      {status ? <p className="mt-3 font-mono text-[12px] leading-relaxed text-ink">{status}</p> : null}
      {signature ? (
        <a
          href={`https://solscan.io/tx/${signature}`}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-accent underline underline-offset-4"
        >
          View signature
        </a>
      ) : null}
    </section>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-rule-soft px-3 py-2 last:border-b-0">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{label}</span>
      <span className={`text-right font-mono text-[13px] tabular-nums ${tone ?? "text-ink"}`}>{value}</span>
    </div>
  );
}

function toAtoms(notional: number, asset: MarketAsset, side: "buy" | "sell"): string | null {
  if (!Number.isFinite(notional) || notional <= 0 || notional > 1_000_000) return null;
  if (side === "buy") return String(Math.round(notional * 1_000_000));
  if (asset.onchainPrice == null || asset.onchainPrice <= 0) return null;
  return String(Math.max(1, Math.round((notional / asset.onchainPrice) * 10 ** asset.decimals)));
}

function decode(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
