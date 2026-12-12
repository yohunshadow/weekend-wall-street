"use client";

export type Headline = {
  index: string;
  kicker: string;
  symbol: string;
  name: string;
  value: string;
  detail: string;
  tone: "up" | "down" | "gold";
  mint: string;
};

export function Hero({
  headlines,
  loading,
  onOpen,
}: {
  headlines: Headline[];
  loading: boolean;
  onOpen: (mint: string) => void;
}) {
  const lead = headlines[0];
  const rest = headlines.slice(1);

  return (
    <section className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-4 pt-12 lg:grid-cols-12 lg:pt-16 md:px-12">
      <div className="lg:col-span-7">
        <h1 className="font-serif text-[clamp(2.6rem,5.6vw,4.6rem)] leading-[1.02] text-ink">
          Wall Street closes Friday at 4:00 PM. <span className="mark">Solana never does.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
          Tokenized stocks, ETFs, and gold keep a price on Solana after the cash session. Each spread is the live pool against the CNBC Friday close.
        </p>
      </div>
      <div className="flex flex-col gap-6 lg:col-span-5">
        {lead ? (
          <button
            type="button"
            disabled={!lead.mint}
            onClick={() => lead.mint && onOpen(lead.mint)}
            className="bg-white px-5 py-5 text-left transition-colors duration-200 ease-desk hover:bg-paper disabled:cursor-default"
          >
            <p className="font-sans text-base text-muted">{lead.kicker}</p>
            <p className="mt-2 font-serif text-5xl text-ink">{lead.symbol}</p>
            <p className="mt-1 text-muted">{lead.name}</p>
            <p className={`mt-4 font-mono text-3xl tabular-nums ${lead.tone === "down" ? "text-crimson" : "text-emerald"}`}>{lead.value}</p>
            <p className="mt-2 text-sm text-muted">{lead.detail}</p>
          </button>
        ) : (
          <p className="text-muted">{loading ? "Reading the Solana tape." : "Waiting for a print."}</p>
        )}
        {rest.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {rest.map((card) => (
              <button
                key={card.symbol + card.kicker}
                type="button"
                disabled={!card.mint}
                onClick={() => card.mint && onOpen(card.mint)}
                className="bg-white px-4 py-4 text-left transition-colors duration-200 ease-desk hover:bg-paper disabled:cursor-default"
              >
                <p className="text-sm text-muted">{card.kicker}</p>
                <p className="mt-2 font-serif text-2xl text-ink">{card.symbol}</p>
                <p className={`mt-2 font-mono text-xl tabular-nums ${card.tone === "down" ? "text-crimson" : card.tone === "up" ? "text-emerald" : "text-ink"}`}>{card.value}</p>
                <p className="mt-1 text-sm text-muted">{card.detail}</p>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
