# Weekend Wall Street — 24/7 Solana RWA Spread Desk

Wall Street closes Friday at 4:00 PM. Solana keeps pricing.

A cyanotype survey desk for tokenized stocks, ETFs, and gold on Solana. It marks fifteen liquid RWA pools against Friday’s cash close, draws the weekend divergence, and sizes a Jupiter route you can sign in Phantom or Solflare.

Live demo: [https://weekend-wall-street.apps.grok.bot](https://weekend-wall-street.apps.grok.bot)

Built for the **Long Tail: CoinGecko API Hackathon on Solana**, Trading & Financial Markets track.

![Hero and Plate 1, desktop](docs/screenshots/plate-1-desktop.png)

![Weekend divergence chart with a live scrub](docs/screenshots/chart-scrub.png)

![Plate 2, the 15-asset live spread desk](docs/screenshots/plate-2-desk.png)

![Mobile layout](docs/screenshots/mobile.png)

## How CoinGecko API is Used

Every CoinGecko call stays on the server. The browser only talks to this app.

With `COINGECKO_PRO_API_KEY` set, requests go to `https://pro-api.coingecko.com/api/v3` and send the key in the `x-cg-pro-api-key` header. If only a Demo key is set, the same paths are called on `https://api.coingecko.com/api/v3` with `x-cg-demo-api-key`. If neither key is present, the onchain paths fall through to the public GeckoTerminal API (`https://api.geckoterminal.com/api/v2`), which is CoinGecko’s onchain API. No code change is required to move between those tiers.

| Need | Endpoint |
| --- | --- |
| Live Solana price and 24h volume for the verified mints | `GET /onchain/networks/solana/tokens/multi/{mints}?include=top_pools` |
| Pool reserves (USD liquidity) for each verified top pool | `GET /onchain/networks/solana/pools/multi/{pools}` |
| Hourly OHLCV for the weekend divergence chart | `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour?aggregate=1&limit=72&currency=usd&token={mint}` |
| Aggregated tokenized-market context | `GET /rwas/{id}?tokens=true&tokenized_market_data=true` |

The spread on the desk is a Weekend Wall Street analytic: the CoinGecko onchain pool price minus the CNBC cash reference. The RWA endpoint is context only. It is not the Solana mid and it is not the Wall Street print.

The footer and the register carry the attribution link **Powered by CoinGecko API**, pointing at [https://www.coingecko.com/en/api/](https://www.coingecko.com/en/api/?utm_source=weekendwallstreet&utm_medium=referral).

## How Solana is Used

The register is fifteen verified Solana mints and the top pool for each. Issuers are xStocks, Backpack, Paxos, and Tether Gold. The names are NVDAx, TSLAx, AAPLx, SPYx, QQQx, COINx, MSTRx, METAx, GOOGLx, AMZNx, GLDx, SPCXx, Backpack NVDA, PAXG, and XAUt0. They trade on Solana DEXs after the New York cash session is closed.

Unit parity is enforced. A share is never compared with an ounce.

| Token | Tracks | Cash reference |
| --- | --- | --- |
| GLDx | SPDR Gold Shares, one share | `GLD` |
| PAXG, XAUt0 | Spot gold, one troy ounce | `XAU=` |
| Equity and index xStocks, Backpack NVDA | The named share or ETF | The matching cash ticker |

Quotes come from Jupiter Lite (`https://lite-api.jup.ag/swap/v1/quote` and `/swap`). The server allowlists the verified RWA mints plus USDC and SOL, re-quotes before any transaction is built, and refuses a client-supplied route. A $1,000 quote’s price impact steps the depth badge: Deep at $1M+ reserves, Moderate from $250k, Thin below that or when impact is 1% or more.

Phantom and Solflare connect through `@solana/wallet-adapter-react` and `@solana/web3.js` `^1.99.0`. The wallet signs the freshly built swap. The book, the chart, and the quotes can be read with no wallet connected.

## Architecture

Next.js 15 App Router. The page is a client desk. Market data is fetched from server routes so the CoinGecko key never reaches the browser.

| Route | What it does |
| --- | --- |
| `GET /api/markets` | CoinGecko onchain book, CNBC Friday close and post-market, and a $1,000 Jupiter impact used for depth |
| `GET /api/ohlcv` | Hourly candles for an allowlisted pool and mint |
| `GET /api/quote` | Jupiter quote for an allowlisted pair |
| `POST /api/swap` | Re-quotes, then asks Jupiter for a transaction the wallet can sign |
| `GET /api/rwa` | CoinGecko RWA detail for an allowlisted id |

CNBC is the cash reference (`NVDA`, `TSLA`, `AAPL`, `SPY`, `QQQ`, `COIN`, `MSTR`, `META`, `GOOGL`, `AMZN`, `GLD`, `SPCX`, `XAU=`). If CNBC or the onchain feed fails, the route says so and serves the last verified snapshot, including the quote time.

This is not a broker and not an offer. You sign every execution.

## Local setup

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The desk runs with no keys by using the public GeckoTerminal onchain routes. Add a CoinGecko Pro or Demo key to `.env.local` and the same routes use the authenticated API.

```bash
npm run build
npm start
```

| Variable | Required | Role |
| --- | --- | --- |
| `COINGECKO_PRO_API_KEY` | No | Preferred server key. Header `x-cg-pro-api-key`. |
| `COINGECKO_DEMO_API_KEY` | No | Used only when the Pro key is unset. |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | No | Browser RPC for a signed swap. Defaults to public mainnet. Do not put a secret in this variable. |

`.env`, `.env.local`, and `.env.*.local` are gitignored. `.env.example` holds placeholders only.

## License

MIT. See [LICENSE](LICENSE).
