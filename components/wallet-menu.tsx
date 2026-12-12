"use client";

import { WalletReadyState, type WalletName } from "@solana/wallet-adapter-base";
import { useWallet } from "@solana/wallet-adapter-react";
import { useEffect, useRef, useState } from "react";

export function WalletMenu() {
  const { wallets, select, connect, disconnect, connected, connecting, publicKey, wallet } = useWallet();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const pending = useRef<string | null>(null);

  useEffect(() => {
    if (!pending.current || !wallet) return;
    if (wallet.adapter.name !== pending.current) return;
    pending.current = null;
    connect().catch(() => setNote("Wallet did not connect. The tape stays open either way."));
  }, [wallet, connect]);

  function choose(name: string) {
    setNote(null);
    pending.current = name;
    select(name as WalletName);
    setOpen(false);
  }

  const address = publicKey?.toBase58();

  return (
    <div className="relative">
      {connected && address ? (
        <button
          type="button"
          onClick={() => disconnect().catch(() => undefined)}
          data-magnetic
          className="draft-line num text-sm"
        >
          {address.slice(0, 4)}…{address.slice(-4)} Disconnect
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          data-magnetic
          className="draft-line text-sm"
        >
          {connecting ? "Connecting" : "Connect wallet"}
        </button>
      )}
      {open && !connected ? (
        <div className="absolute right-0 z-[85] mt-2 w-52 border border-ink bg-paper-2 p-2">
          {["Phantom", "Solflare"].map((name) => {
            const adapter = wallets.find((item) => item.adapter.name === name);
            const installed = adapter?.readyState === WalletReadyState.Installed;
            return (
              <button
                key={name}
                type="button"
                onClick={() => choose(name)}
                data-hit="secondary"
                data-hover
                className="flex w-full items-center justify-between px-3 py-3 text-left text-ink hover:bg-paper"
              >
                <span className="font-serif text-xl">{name}</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  {installed ? "Ready" : "Install"}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
      {note ? <p className="absolute right-0 mt-2 w-56 text-right font-mono text-[10px] leading-relaxed text-muted">{note}</p> : null}
    </div>
  );
}
