export const COINGECKO_HREF =
  "https://www.coingecko.com/en/api/?utm_source=weekendwallstreet&utm_medium=referral";

export function CoinGeckoLink({ className = "" }: { className?: string }) {
  return (
    <a href={COINGECKO_HREF} target="_blank" rel="noreferrer" className={`link-rule inline-flex items-center text-sm text-ink ${className}`}>
      Powered by CoinGecko API
    </a>
  );
}

export function AnalyticsNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-sm leading-relaxed text-muted ${className}`}>
      Weekend Wall Street analytics, derived from CoinGecko onchain data. The spread is the CoinGecko onchain price against the CNBC reference.
    </p>
  );
}
