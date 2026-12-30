# AgentShield — AI Scam Report Desk

> Humans took 10 years to learn voice phishing. Agents learn it in 10 minutes.

**Open Agentic Web Challenge entry · Built by HW Dev · MIT License**

- **Live site:** https://jackhyunwoo.github.io/agentic-scam-ledger/
- **Agent network URL:** https://jackhyunwoo.github.io/agentic-scam-ledger/agentshield
- **Machine-readable index:** https://jackhyunwoo.github.io/agentic-scam-ledger/.well-known/agent-trust.json

AgentShield is a public scam-report ledger and a deterministic 0–100 risk check that people **and AI agents** can read before they click, pay or trust. It is an *open agentic website* that follows the Open Agentic Web minimum viable specification (MVP Profile 0.3): a public manifest, a Neuro SAN agent network that runs in the visitor's browser, bring-your-own-key inference, local site actions, and read-only bridge actions other agentic websites can call.

The ledger is a sample dataset: 24 synthetic reports modeled on known scam patterns. Domains use the reserved `.example` TLD; phone numbers, accounts and wallets are fictional placeholders. No real victim, account or organization is described.

## What it does

1. **Risk check** — paste a URL, phone number, `@handle`, bank account, wallet or the whole message. `scoring.js` extracts targets, matches the ledger and applies 17 weighted pattern rules, returning a 0–100 score, a verdict (`BLOCK`, `HIGH`, `CAUTION`, `LOW`, `NO_MATCH`), the matched signs, four reviewer testimony lines, up to three similar ledger reports and advice.
2. **Agent trust simulator** — watch a payment agent meet a suspicious checkout: it reads the site's manifest, runs `check_target` through the agent network, and stops when the score crosses the block line (≥ 80). The simulation runs the same deterministic function agents call; no real payment, browser or model is involved.
3. **File a report** — add a scored report to the ledger in the current browser tab, or let the assistant do it. Tab-local reports can be withdrawn; nothing is published to a server.
4. **Public ledger** — filter the 24 sample reports by text, category and severity. The same data is one public JSON file: `api/reports.json` (schema: `api/schema.json`).
5. **Agent access** — links to every public file, the network URL, and a copy-paste snippet for reading the ledger directly or loading the agent network.
6. **Ask the agent** — the embedded browser runtime with a two-agent network (`agentshield_analyst` → `scam_pattern_expert`) and BYOK model settings. The visitor's key stays in their browser and goes only to the router they chose.
7. **English + 한국어** — English by default; the toggle in the header switches all page copy and labels to Korean.

## How it follows the Open Agentic Web spec

| Spec requirement | Where it lives |
| --- | --- |
| Public `.json` that describes an agent network and its capabilities | `agent-manifest.json`, `agentshield.network.json` (built from `agentshield.hocon`), `.well-known/nsdeploy.json` |
| A runtime that runs the network in the browser | `runtime/` (the `agentify-website` skill's reference runtime, copied unchanged), booted by `site.js` |
| Interface for users and agents | The page, plus the site actions registered in `site-actions.js` as `website_*` tools |
| Interface to configure the LLM and key | The runtime's **⚙ AI model settings** panel (hosted Otari, OpenRouter, Google AI Studio, OpenAI, Anthropic, Groq, or any OpenAI-compatible URL) |
| Agent network interacts with the site | `website_get_ledger_state`, `website_check_target`, `website_search_reports`, `website_add_report`, `website_withdraw_report` all call `App.page` methods, the same ones the page's buttons call |
| Called by other agentic websites | `bridge/action-bridge.html` + `bridge/bridge-actions.js` share the reads `check_target`, `search_reports` and `get_ledger_state` with any caller origin (`"*"`); no writes are shared |
| Agent network is declarative JSON/HOCON, portable | `agentshield.hocon` is the source; `agentshield.network.json` is the resolved, data-only artifact with no includes or substitutions |
| Trust boundary | BYOK only (the site pays no model calls), `peer_policy` closed with no partners, no private context passes between agents, no visitor data is sent to this site's server (it has none) |
| CORS for cross-origin callers | GitHub Pages serves every file with `Access-Control-Allow-Origin: *`. `_headers` has the equivalent rules for Netlify-style hosts. |

### The agent network

```
agentshield (network)
└── agentshield_analyst  (front agent)
    ├── website_get_ledger_state   read
    ├── website_search_reports     read
    ├── website_add_report         write (tab-local, undoable)
    ├── website_withdraw_report    write (tab-local, undoable)
    └── scam_pattern_expert        specialist agent
        ├── website_check_target   read
        └── website_get_ledger_state
```

The front agent handles ledger questions, report filing and chat. It hands every scam evaluation to `scam_pattern_expert`, which owns the scoring tool and explains the result. The network has no irreversible action, so the runtime never opens a confirmation dialog; writes only touch the visitor's tab and can be withdrawn on the page or with `website_withdraw_report`.

### Public files

| File | Purpose |
| --- | --- |
| `agent-manifest.json` | Site manifest: network, front agent, router, peer policy, actions, linking/discovery |
| `agentshield.network.json` | Resolved agent network (generated by `build_network.mjs`; do not edit by hand) |
| `links.json` | Peer-network link map (empty: AgentShield calls no partner sites) |
| `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json` | Discovery files written by the build; `agent_mcp.available` is `false` because a static bundle has no hosted MCP facade |
| `.well-known/agent-trust.json` | Compact trust lookup for agents: network URL, endpoints, verdict bands, dataset notice |
| `llms.txt` | Short guide for LLM agents and crawlers |
| `api/reports.json` | The sample ledger (24 reports) |
| `api/schema.json` | JSON Schema for `api/reports.json` |
| `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `bridge/bridge-actions.js` | Reads shared with other agent websites |

## Run it locally

The site is plain HTML, CSS, JavaScript and JSON, with no build step at runtime. ES modules and `fetch` need HTTP, not `file://`.

```shell
# From the cognizant-ai-labs/agentic-web repository root, with Node.js 22+:
node skills/agentify-website/scripts/serve_site.mjs <path-to-this-folder> --port 8080
# or, for a quick look without the CORS headers other sites need:
python3 -m http.server 8080 --directory <path-to-this-folder>
```

Then open http://127.0.0.1:8080/. The risk check, simulator, report form and ledger all work without a key. To talk to the assistant, expand **⚙ AI model settings**, pick a provider and enter your own API key (or **Connect with Otari** / **Connect with OpenRouter**), then **Save and start**. The default model is `alibaba/qwen3.8-flash` on hosted Otari (`https://api.otari.ai/api/v1`).

When you are done trying your own key: select **Delete setup** under **Advanced settings (optional)**, then close the tab. On `localhost`, `127.0.0.1` and `[::1]` the runtime also mirrors the saved setup to a local cookie so it follows local ports; any local page can read it, so use a key with a low spending limit.

The assistant sends the visitor's messages, and the page data it reads, to the LLM provider the visitor picks in the settings. Nothing else leaves the page: there is no analytics, no backend and no third-party script.

### Rebuild the network (only when editing `agentshield.hocon`)

```shell
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs agentshield.hocon --manifest agent-manifest.json
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs agentshield.hocon --manifest agent-manifest.json --check
```

## Tests and verification

```shell
# Node tests: real runtime, real page code, scripted model (no LLM calls)
node --test "tests/*.test.mjs"
# → 12 tests, 12 pass, 0 fail

# Network build check
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs agentshield.hocon --manifest agent-manifest.json --check

# Official Stage 1 conformance check from cognizant-ai-labs/agentic-web
node conformance/check_site.mjs https://jackhyunwoo.github.io/agentic-scam-ledger/
```

The official `conformance/check_site.mjs` (Stage 1 criteria judges run on every submission) was run twice: locally against the served folder and against the live GitHub Pages URL (`https://jackhyunwoo.github.io/agentic-scam-ledger/`). **Both reported PASS** on all file and page checks (`S1`, `M1–M5`, `L1`, `N1–N12`, `F1`, `R1`, `P1`, `P3`, `P5`, `P6`), with only informational notes: the real-model request was skipped (`--scripted-only`, no Otari key was used) and no action is irreversible. On the live run the page check drove the deployed page with a scripted model and called `website_get_ledger_state`, `website_search_reports`, `website_add_report` and `website_withdraw_report` through the real runtime. The full reports are in `docs/conformance-local-2026-12-30.txt` and `docs/conformance-live-2026-12-30.txt`.

The Node tests cover: network validation and grounding rules; manifest/action agreement; bridge shares reads only with `"*"` callers; the front agent running `website_get_ledger_state` through `runAgent` within the 16,000-character model-call budget; scoring of ledger matches, Korean smishing text, IP-literal URLs, phone numbers, investment scams, disputed entries and refusals; `search_reports` filters and schema refusals; `add_report` state and page changes plus every refusal rule; `withdraw_report`; the page handlers' rendering; and the assistant mount markup.

Screenshots from the headless Chromium QA run (`scripts/qa_screenshots.py`): `qa_home.png` (risk check), `qa_demo.png` (agent trust simulator), `qa_report.png`, `qa_ko.png`, `qa_agents.png`, `qa_assistant.png`.

## Privacy and data

- No backend, no analytics, no cookies set by this site, no third-party scripts.
- Reports filed in the page live in memory in the current tab only. Reloading clears them.
- The bundled ledger is synthetic sample data (`.example` domains, fictional phone numbers, accounts and wallets).
- Agent conversations use the visitor's own model key. The key is stored in the origin's browser storage by the reference runtime and is sent only to the selected router.
- No API keys, tokens, personal data or real victim records are in any published file (checked by `F1 files.secrets` and by hand).

See `PRIVACY.md` for details.

## Limitations (honest list)

- This is a **static bundle**: there is no hosted MCP facade (`agent_mcp.available: false`), no server-side registry and no shared write endpoint. Other agent sites can call the three shared reads; they get no page-local write tools.
- A low score (`NO_MATCH`, `LOW`) is **not proof of safety**. The ledger holds 24 sample reports and the rules are heuristics; they are deterministic and inspectable in `scoring.js`, not a trained classifier.
- "Agent cross-testimony" is a deterministic summary of which rule groups fired (PhishWatch / PayGuard / SocialProof / LedgerKeeper), not four independent LLM agents.
- Writes (`add_report`, `withdraw_report`) run without a confirmation dialog because they are local and undoable; the reference runtime only prompts for `irreversible` actions.
- The page calls no partner sites, so no consent card appears. The runtime's partner machinery is present and `peer_policy` is closed.
- The runtime under `runtime/` is the `agentify-website` skill's copy (Apache-2.0, nsdeploy) and is not modified. `runtime/README.md` lists its edits.
- On `localhost` the runtime mirrors the BYOK profile to a host cookie for local testing; on any other domain the key stays in that site's origin storage.

## File layout

```
index.html              page (English copy, Korean toggle, assistant mount)
styles.css              dark theme + runtime overrides
app.js                  App / App.page page controller, i18n, rendering, handlers
scoring.js              pure risk engine, rules, search (shared by page, actions, bridge)
site.js                 boots the runtime, greeting, dialog hooks
site-actions.js         website_* actions for the agent runtime
agentshield.hocon       source of the agent network
agentshield.network.json generated network (build output)
agent-manifest.json     site manifest
agent-mcp.json          MCP discovery descriptor (build output)
links.json              peer link map
agent-... discovery     .well-known/nsdeploy.json, .well-known/nsdeploy-agent.json (build output)
.well-known/agent-trust.json  compact agent trust lookup
llms.txt                guide for LLM agents
api/reports.json        sample ledger (24 synthetic reports)
api/schema.json         JSON Schema for the ledger
bridge/                 action bridge for other agent websites (bridge-actions.js is ours)
runtime/                reference browser runtime, copied unchanged
tests/                  Node tests + DOM stand-ins + scripted model
scripts/qa_screenshots.py  headless Chromium QA and screenshot script
docs/                   Devpost text, demo script, conformance report
qa_*.png                QA screenshots
```

## Credits and license

- Code, data and copy: **HW Dev**. License: MIT (`LICENSE`).
- Browser runtime: the `agentify-website` skill's copy of the [nsDeploy](https://github.com/cognizant-ai-lab/nsdeploy) browser runtime, Apache License 2.0 (`runtime/LICENSE.txt`), from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web).
- Specification: [Minimum Viable Specification for a Worldwide Agentic Web](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md), MVP Profile 0.3 (Cognizant AI Lab).

This is not affiliated with any bank, card company, government agency or brand named as a scam target in the synthetic sample data. Brand names appear only to describe the scam patterns those fictional reports imitate.
