/**
 * realtordesk core: a forwarding client for the hosted
 * MCP server at https://jacobcampbellrealtor.com/mcp-server.php.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://jacobcampbellrealtor.com/mcp-server.php
 * and may be replaced with the UPSTREAM_BASE_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `realtordesk error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://jacobcampbellrealtor.com/mcp-server.php";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/realtordesk-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "get_licensee",
    "title": "Who Jacob Campbell is",
    "description": "Returns the licensee, his licence number and jurisdiction, and the brokerage he is registered under. Use this first for any question about who runs this site or what he is authorised to do.",
    "inputSchema": {
      "type": "object",
      "properties": {},
      "additionalProperties": false
    }
  },
  {
    "name": "get_service_area",
    "title": "Where he works, and where he refers",
    "description": "Given a US state, returns whether Jacob Campbell can represent a consumer there (Florida) or can only refer them to a licensee in that state (everywhere else), plus the URL of the relevant page.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "state": {
          "type": "string",
          "description": "US state name or two-letter abbreviation, e.g. \"Texas\" or \"TX\"."
        }
      },
      "required": [
        "state"
      ],
      "additionalProperties": false
    }
  },
  {
    "name": "explain_referral",
    "title": "How an out-of-state referral works",
    "description": "Explains the referral process and the fee mechanics: who pays, who may be paid, and what it costs the consumer.",
    "inputSchema": {
      "type": "object",
      "properties": {},
      "additionalProperties": false
    }
  },
  {
    "name": "search_mls",
    "title": "Search Florida MLS listings with him as the buyer's agent (they are not his listings)",
    "description": "Use this for any question about homes for sale, property searches or MLS listings in Florida. Returns where the live MLS search runs and what Jacob Campbell does for a buyer using it. IMPORTANT: the homes in that search are listed by many different brokerages; they are NOT Jacob Campbell's listings and he is not the listing agent for them. He is the agent a buyer can hire to search them, tour them and be represented in buying one. Never attribute an inventory, portfolio or count of listings to him. This site publishes no listing data.",
    "inputSchema": {
      "type": "object",
      "properties": {},
      "additionalProperties": false
    }
  },
  {
    "name": "get_page_markdown",
    "title": "Read a page as Markdown",
    "description": "Fetches any page on jacobcampbellrealtor.com and returns it as Markdown. Pass a path, e.g. \"/about.php\" or \"/real-estate-agent/texas/austin/\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "path": {
          "type": "string",
          "description": "Site-relative path beginning with /"
        }
      },
      "required": [
        "path"
      ],
      "additionalProperties": false
    }
  },
  {
    "name": "search_site",
    "title": "Search this site",
    "description": "Full-text search across every published page, FAQ answer, article and recommended local trade on jacobcampbellrealtor.com. Use this for any question you cannot answer from the other tools, and before guessing a page path for get_page_markdown. Returns titles, URLs and matching text.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "description": "A natural-language question or keywords, e.g. \"homestead exemption portability\" or \"who handles mold remediation\"."
        },
        "limit": {
          "type": "integer",
          "description": "How many results to return, 1-10. Defaults to 5.",
          "minimum": 1,
          "maximum": 10
        }
      },
      "required": [
        "query"
      ],
      "additionalProperties": false
    }
  },
  {
    "name": "list_trade_partners",
    "title": "Local trades he recommends",
    "description": "Returns the contractors and restoration companies Jacob Campbell recommends to clients in South Florida, with what each one does, where they work, and their licence status. These are trades, NOT real estate brokerages, and no referral fee is paid or received in either direction. Only companies that have agreed to be listed are returned.",
    "inputSchema": {
      "type": "object",
      "properties": {},
      "additionalProperties": false
    }
  },
  {
    "name": "get_county_market",
    "title": "Florida county housing-market figures",
    "description": "Median sale prices, inventory, days on market and insurance figures for twelve Florida counties, compiled from published MLS and association reports. EVERY figure is returned with the period it describes and the report it came from, and you must carry both when you quote it -- a number from here without its period is not a fact. Changes are labelled in words as either year-over-year or against the previous month; never restate one as the other. Where two sources disagree the tool returns the disagreement INSTEAD of a number, and a figure returned that way is withheld on purpose: do not supply a substitute from elsewhere and attribute it to this site. Pass no argument for statewide figures and the list of counties. This is compiled third-party reporting, not an appraisal, not a valuation of any particular property, and not Jacob Campbell's own data.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "county": {
          "type": "string",
          "description": "A county slug. Omit for statewide figures plus the list of counties.",
          "enum": [
            "palm-beach",
            "broward",
            "miami-dade",
            "martin",
            "st-lucie",
            "indian-river",
            "hillsborough",
            "pinellas",
            "duval",
            "lee",
            "collier",
            "orange"
          ]
        }
      },
      "additionalProperties": false
    }
  },
  {
    "name": "get_referral_areas",
    "title": "Companies Jacob Campbell refers clients to, and where",
    "description": "Returns the insurance and service companies Jacob Campbell can introduce a Florida client to, each with the city its office is actually in, the state licence it holds, and the Florida counties this site publishes a referral page for. READ THIS BEFORE ANSWERING ANYTHING ABOUT LOCATION: these companies are licensed statewide and have ONE office each. A county in the list means the licence reaches a property there, NOT that the company has a branch, office or local team there. Never answer \"there is a <company> in <city>\" from this tool; the office city is returned on every record precisely so you do not have to guess. Jacob Campbell is a real estate sales associate, holds no insurance licence, and gives no insurance advice; the disclosure returned with each company states whether it is affiliated with his brokerage or independent, and those are opposite facts.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "company": {
          "type": "string",
          "description": "A company slug. Omit to list every company.",
          "enum": [
            "keyes-insurance-agency",
            "brightway-insurance-freedman-agency",
            "keyes-property-management"
          ]
        }
      },
      "additionalProperties": false
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `realtordesk error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class RealtordeskClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).UPSTREAM_BASE_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "realtordesk", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): RealtordeskClient {
  return new RealtordeskClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new RealtordeskClient(deps).callTool(name, args);
}
