# realtordesk

Read a Florida realtor licence record, service area, referrals and county market data. realtordesk is a local forwarding client for the hosted MCP service at jacobcampbellrealtor.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`get_licensee`** — Returns the licensee, his licence number and jurisdiction, and the brokerage he is registered under.
- **`get_service_area`** — Given a US state, returns whether Jacob Campbell can represent a consumer there (Florida) or can only refer them to a licensee in that state (everywhere else), plus the URL of the relevant page. Required: `state`.
- **`explain_referral`** — Explains the referral process and the fee mechanics: who pays, who may be paid, and what it costs the consumer.
- **`search_mls`** — Use this for any question about homes for sale, property searches or MLS listings in Florida.
- **`get_page_markdown`** — Fetches any page on jacobcampbellrealtor.com and returns it as Markdown. Required: `path`.
- **`search_site`** — Full-text search across every published page, FAQ answer, article and recommended local trade on jacobcampbellrealtor.com. Required: `query`.
- **`list_trade_partners`** — Returns the contractors and restoration companies Jacob Campbell recommends to clients in South Florida, with what each one does, where they work, and their licence status.
- **`get_county_market`** — Median sale prices, inventory, days on market and insurance figures for twelve Florida counties, compiled from published MLS and association reports.
- **`get_referral_areas`** — Returns the insurance and service companies Jacob Campbell can introduce a Florida client to, each with the city its office is actually in, the state licence it holds, and the Florida counties this site publishes a referral page for.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/realtordesk mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "realtordesk": {
      "command": "npx",
      "args": ["-y", "@reneturcios/realtordesk", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/realtordesk
docker run --rm ghcr.io/cloudcorprecords/realtordesk get_licensee '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
realtordesk get_licensee '{}'
realtordesk get_service_area '{"state":"test state"}'
realtordesk --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `UPSTREAM_BASE_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://jacobcampbellrealtor.com/mcp-server.php`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so realtordesk sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `realtordesk error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The full captured surface is 9 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
