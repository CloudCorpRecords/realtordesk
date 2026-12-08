# Changelog

## 0.1.0 (2026-12-08)

- First release: a forwarding client for the hosted com.jacobcampbellrealtor/jacobcampbellrealtor MCP server (v1.0.0). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `get_licensee`, `get_service_area`, `explain_referral`, `search_mls`, `get_page_markdown`, `search_site`, `list_trade_partners`, `get_county_market`, `get_referral_areas` — the full captured surface, 9 of 9 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `realtordesk error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
