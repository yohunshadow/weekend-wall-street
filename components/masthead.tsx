"use client";

import { describeSession, formatCountdown } from "@/lib/clock";
import { useEffect, useState } from "react";
import { WalletMenu } from "./wallet-menu";

const STATUS: Record<string, string> = {
  open: "New York is open",
  pre: "Pre-market",
  after: "After hours",
  weekend: "Closed for the weekend",
  holiday: "Market holiday",
  closed: "New York is closed",
};

export function Masthead({ alertCount }: { alertCount: number }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const session = now ? describeSession(now) : null;
  const remain = session && now ? formatCountdown(session.target - now.getTime()) : "—";

  return (
    <header className="sticky top-0 z-30 bg-paper">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-4 px-5 py-4 md:px-12">
        <p className="font-serif text-3xl leading-none text-ink">Weekend Wall Street</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="font-mono text-sm tabular-nums text-ink">
            {session ? `${session.weekday} ${session.day} ${session.month} ${session.time} ${session.tz}` : "New York"}
          </p>
          <p className="text-sm text-muted">
            {session ? STATUS[session.phase] : "Reading the clock"}
            <span className="ml-3 font-mono tabular-nums text-ink">
              {session?.countdownLabel === "CLOSES IN" ? "Closes in" : "Opens in"} {remain}
            </span>
          </p>
          <p className="text-sm text-muted">Solana markets are open</p>
          {alertCount > 0 ? <p className="text-sm text-ink">{alertCount} alert{alertCount === 1 ? "" : "s"}</p> : null}
          <WalletMenu />
        </div>
      </div>
    </header>
  );
}
