// Registers AgentShield's page operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, so the assistant, the page's own buttons and
// the action bridge all follow one set of rules. Only irreversible actions need a
// confirmation dialog; everything here is a read or a change the visitor can undo on
// the page, so none of them is irreversible.

import { App } from "./app.js";
import { CATEGORY_IDS } from "./scoring.js";

/**
 * Describes the scam ledger's operations as actions the agents can call.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.ledgerStateAction());
    actions.register(SiteActions.checkTargetAction());
    actions.register(SiteActions.searchReportsAction());
    actions.register(SiteActions.addReportAction());
    actions.register(SiteActions.withdrawReportAction());
  }

  /**
   * Read the ledger's dataset facts, categories, verdict bands and the visitor's
   * tab-local reports.
   */
  static ledgerStateAction() {
    return {
      name: "get_ledger_state",
      description: "Read the ledger's dataset facts (name, whether the reports are synthetic samples, report count, update date), the categories, the verdict bands, the visitor's tab-local reports and the public file links. Call it before answering about the ledger itself or what this site can do. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.ledgerState,
    };
  }

  static async ledgerState() {
    await App.page.ready;
    return App.page.getState();
  }

  /**
   * Score a suspicious link, number, handle or message.
   */
  static checkTargetAction() {
    return {
      name: "check_target",
      description: "Check a suspicious URL, domain, phone number, @handle, email, bank account, crypto wallet or the whole message text against the public scam ledger and the built-in pattern rules. Returns {ok, score (0-100), verdict (BLOCK, HIGH, CAUTION, LOW or NO_MATCH), kind, ledger_match, signals with weights, testimony from four reviewer checks, up to 3 similar sample reports, advice}. Read-only; changes nothing. Always call it before answering whether something is a scam or safe. A low score is not proof of safety. The bundled reports are synthetic samples of known scam patterns, not real victims.",
      effect: "read",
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
      execute: SiteActions.checkTarget,
    };
  }

  static async checkTarget(args) {
    await App.page.ready;
    return App.page.checkTarget(args.input);
  }

  /**
   * Search the ledger reports.
   */
  static searchReportsAction() {
    return {
      name: "search_reports",
      description: "Search the scam ledger by free text, category and minimum severity. Returns up to 8 reports (id, category, status, severity, target, summary) sorted by severity, and the total match count. Read-only; changes nothing. Call it when the visitor asks what is reported in the ledger, wants examples of a category or wants a specific report id.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: {
            type: "string",
            maxLength: 200,
            description: "Words to match against report id, target, summary, tags and category. Leave out to match all reports.",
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
      execute: SiteActions.searchReports,
    };
  }

  static async searchReports(args) {
    await App.page.ready;
    const options = {};
    if (args.query !== undefined) {
      options.query = args.query;
    }
    if (args.category !== undefined) {
      options.category = args.category;
    }
    if (args.min_severity !== undefined) {
      options.min_severity = args.min_severity;
    }
    return App.page.searchLedger(options);
  }

  /**
   * Add a report to the visitor's tab-local ledger.
   */
  static addReportAction() {
    return {
      name: "add_report",
      description: "Call it only when the visitor asks to file a scam report. Adds one report to the ledger in this browser tab: the visitor must give the target (URL, domain, phone, @handle, email, bank account or wallet), a category and a short summary of 10-280 characters in their own words; indicators are optional, at most 8. The site scores the report and returns the receipt with its LOCAL- id. It does not publish the report to any server; the visitor can withdraw it in this tab. Ask the visitor for anything missing before calling.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["target", "category", "summary"],
        properties: {
          target: {
            type: "string",
            minLength: 3,
            maxLength: 200,
            description: "The suspicious URL, domain, phone number, @handle, email, bank account or wallet the visitor gave.",
          },
          category: {
            type: "string",
            enum: CATEGORY_IDS,
            description: "The kind of scam that fits best. Ask the visitor if two fit.",
          },
          summary: {
            type: "string",
            minLength: 10,
            maxLength: 280,
            description: "What happened, in the visitor's words: who contacted them, what they asked for, what looked wrong.",
          },
          indicators: {
            type: "array",
            maxItems: 8,
            description: "Optional short tags, such as 'asks for OTP' or 'urgent transfer'.",
            items: {
              type: "string",
              maxLength: 60,
            },
          },
        },
      },
      execute: SiteActions.addReport,
    };
  }

  static async addReport(args) {
    await App.page.ready;
    return App.page.addReport({
      target: args.target,
      category: args.category,
      summary: args.summary,
      indicators: args.indicators || [],
    });
  }

  /**
   * Withdraw one of the visitor's own tab-local reports.
   */
  static withdrawReportAction() {
    return {
      name: "withdraw_report",
      description: "Call it only when the visitor asks to remove one of the reports they added in this browser tab. Takes a LOCAL- id from get_ledger_state or from a add_report receipt. Sample ledger reports (AS-…) cannot be withdrawn. Returns {ok, removed, version} or a refusal; changes the page's ledger right away.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            minLength: 4,
            maxLength: 40,
            description: "The LOCAL- id of the report to withdraw, such as LOCAL-0001.",
          },
        },
      },
      execute: SiteActions.withdrawReport,
    };
  }

  static async withdrawReport(args) {
    await App.page.ready;
    return App.page.withdrawReport(args.id);
  }
}

export const registerActions = SiteActions.registerActions;
