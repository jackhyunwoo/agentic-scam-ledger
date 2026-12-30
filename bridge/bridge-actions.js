// The reads AgentShield shares with other agent websites through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no page
// DOM. It therefore fetches the public ledger file directly and runs the same pure
// scoring functions the page uses (scoring.js).
//
// Shared actions are reads only: check_target, search_reports and get_ledger_state.
// They return public ledger data and a deterministic score; nothing on this site
// changes, and no visitor data is read or written.

import { CATEGORIES, CATEGORY_IDS, VERDICTS, scoreInput, searchReports } from "../scoring.js";

class BridgeActions {
  /**
   * Every site on the web may call these reads: they return only the public ledger
   * data and never touch a visitor's tab-local reports.
   */
  static CALLERS = ["*"];

  /**
   * The ledger file, next to the page.
   */
  static LEDGER_URL = new URL("../api/reports.json", import.meta.url).href;

  static cachedLedger = null;

  static registerActions(actions) {
    actions.register(BridgeActions.checkTargetAction());
    actions.register(BridgeActions.searchReportsAction());
    actions.register(BridgeActions.ledgerStateAction());
  }

  /**
   * Fetch and cache the public ledger. The cached copy is reused for the life of the
   * bridge frame.
   */
  static async ledger() {
    if (BridgeActions.cachedLedger === null) {
      const response = await fetch(BridgeActions.LEDGER_URL, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error(`The ledger answered ${response.status}.`);
      }
      BridgeActions.cachedLedger = await response.json();
    }
    return BridgeActions.cachedLedger;
  }

  static checkTargetAction() {
    return {
      name: "check_target",
      description: "Check a suspicious URL, domain, phone number, @handle, email, bank account, crypto wallet or message text against AgentShield's public sample scam ledger and built-in pattern rules. Returns {ok, score (0-100), verdict (BLOCK, HIGH, CAUTION, LOW or NO_MATCH), kind, ledger_match, signals with weights, testimony, similar sample reports and advice}. Read-only; changes nothing on the calling site. A low score is not proof of safety; the bundled reports are synthetic samples of known scam patterns.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["input"],
        properties: {
          input: {
            type: "string",
            minLength: 2,
            maxLength: 600,
            description: "The suspicious text: a URL, phone number, handle, account, wallet, or the full message the visitor received.",
          },
        },
      },
      execute: BridgeActions.checkTarget,
    };
  }

  static async checkTarget(args) {
    const ledger = await BridgeActions.ledger();
    return scoreInput(args.input, ledger.reports || [], new Date());
  }

  static searchReportsAction() {
    return {
      name: "search_reports",
      description: "Search AgentShield's public sample scam ledger by free text, category and minimum severity. Returns up to 8 reports sorted by severity and the total match count. Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: {
            type: "string",
            maxLength: 200,
            description: "Words to match against report id, target, summary, tags and category.",
          },
          category: {
            type: "string",
            enum: CATEGORY_IDS,
            description: "Only reports of this category.",
          },
          min_severity: {
            type: "integer",
            minimum: 0,
            maximum: 100,
            description: "Only reports with at least this severity (0-100).",
          },
        },
      },
      execute: BridgeActions.searchReports,
    };
  }

  static async searchReports(args) {
    const ledger = await BridgeActions.ledger();
    return searchReports(ledger.reports || [], {
      query: args.query,
      category: args.category,
      min_severity: args.min_severity,
      limit: 8,
    });
  }

  static ledgerStateAction() {
    return {
      name: "get_ledger_state",
      description: "Read AgentShield's public dataset facts: name, whether the reports are synthetic samples, report count, update date, categories, verdict bands and the public file links. Read-only; changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.ledgerState,
    };
  }

  static async ledgerState() {
    const ledger = await BridgeActions.ledger();
    const dataset = ledger.dataset || {};
    return {
      dataset: {
        name: dataset.name || "AgentShield sample ledger",
        synthetic: dataset.synthetic !== false,
        notice: dataset.notice || "Sample dataset of synthetic reports modeled on known scam patterns.",
        updated_at: dataset.updated_at || null,
        report_count: Array.isArray(ledger.reports) ? ledger.reports.length : 0,
      },
      categories: CATEGORIES.map((category) => ({ id: category.id, label: category.en })),
      verdict_bands: VERDICTS.map((verdict) => ({ id: verdict.id, min: verdict.min, label: verdict.en, description: verdict.enDesc })),
      page_links: {
        manifest: "agent-manifest.json",
        network: "agentshield.network.json",
        llms: "llms.txt",
        ledger: "api/reports.json",
        schema: "api/schema.json",
        agent_trust: ".well-known/agent-trust.json",
      },
    };
  }
}

export const registerActions = BridgeActions.registerActions;
