# Devpost submission — Open Agentic Web Challenge

**SUBMITTED 2026-12-30 14:35 KST** — https://devpost.com/software/agentshield-ai-scam-report-desk (submission 1371981, 5/5 steps, banner "Project submitted!"; screenshot `docs/devpost_submitted.png`).
Video demo: https://youtu.be/fnpVXRrniA0 (public YouTube, 1:45.05, 1920×1080, own voice, −16 LUFS; uploaded 14:29 KST — `docs/youtube_published.png`).

Everything below is what was pasted into the Devpost submission form (editable until the deadline, January 11, 2027 16:00 UTC).


## Form fields at a glance

| Field | Value |
| --- | --- |
| Project name | **AgentShield — AI Scam Report Desk** |
| Tagline | The first page an AI agent reads before it pays. A public scam ledger, a 0–100 risk check, and a two-agent network any agentic website can call. |
| Website URL (public open agentic website) | `https://jackhyunwoo.github.io/agentic-scam-ledger/` |
| Network URL | `https://jackhyunwoo.github.io/agentic-scam-ledger/agentshield` |
| GitHub repository (public, MIT) | `https://github.com/jackhyunwoo/agentic-scam-ledger` |
| Video demo (YouTube, public, < 2 min, own voice) | `https://youtu.be/fnpVXRrniA0` (1:45.05, 1920×1080, 30fps, −16 LUFS; uploaded public 2026-12-30 KST on @hwd961) |
| Screenshots | `qa_home.png` (risk check), `qa_demo.png` (agent trust simulator), `qa_report.png`, `qa_ko.png`, `qa_agents.png`, `qa_assistant.png` |
| Built with | JavaScript, HTML, CSS (ES modules, no framework), JSON Schema, HOCON (Neuro SAN), Open Agentic Web MVP spec, nsdeploy browser runtime (agentify-website skill), MCP discovery descriptor, GitHub Pages |
| Languages | English (default), Korean (toggle) |
| Uses Mozilla Otari? | The manifest's default router is hosted Otari (`https://api.otari.ai/api/v1`, model `alibaba/qwen3.8-flash`), with bring-your-own-key. **No Otari account or Otari credits were used**, so there is no Otari account email to provide. |
| Team | Solo — HW Dev |

## Submission text (paste into the "About the project" box)

### Inspiration

AI agents are starting to click, pay and trust on our behalf — and attackers know it. Voice phishing took people a decade to learn to spot; an agent that has never seen a Korean "your account is suspended" text message can be fooled in one turn. Meanwhile every "trust" signal on today's web — reviews, padlocks, brand logos — was designed for human eyes, not for an agent that is about to send money.

AgentShield asks a simple question: what if there were a public page an agent reads *before* it pays? Not another closed reputation API, but a normal web page — a static JSON ledger, a manifest, and an agent network that runs in the visitor's own browser with the visitor's own model key. The Open Agentic Web Challenge is the first place where that idea can be built with the spec instead of around it, so AgentShield is a conforming agentic website first and a demo second.

### What it does

**For people** — the page has six parts:

1. **Risk check.** Paste a suspicious URL, phone number, `@handle`, bank account, wallet or the entire message. A deterministic engine extracts the targets, matches the public ledger, and applies 17 weighted pattern rules (look-alike brand domains, punycode, IP-literal links, login/refund words in the path, urgency, requests for codes, remote-access apps, transfer or gift-card pushes, guaranteed returns, advance-fee jobs, authority claims, romance-parcel stories, and more). It returns a 0–100 score, a verdict (`BLOCK`, `HIGH`, `CAUTION`, `LOW`, `NO_MATCH`), the exact signs and weights, four cross-testimony lines (PhishWatch, PayGuard, SocialProof, LedgerKeeper), up to three similar ledger reports, and concrete advice. A low score is explicitly labelled as *not* proof of safety.
2. **Agent trust simulator.** One click replays what a payment agent does when it meets a suspicious checkout: read the site's published manifest → load the `agentshield` network → call `website_check_target` → **BLOCK** at 100/100, and the 480,000 KRW payment stops before anything is sent. It runs the same deterministic function the real tool runs; no real payment, browser or model is involved.
3. **File a report.** A visitor can add a scored report to the ledger in the current browser tab. It appears in the table marked `local`, gets its own JSON receipt, and can be withdrawn. Nothing is sent to a server.
4. **Public ledger.** Filter the 24-report sample ledger by text, category and severity. The same data is one public file: `api/reports.json`, with a JSON Schema in `api/schema.json`.
5. **Agent access.** Every public file, the network URL, and a copy-paste snippet for reading the ledger directly or loading the network in a conforming runtime.
6. **Ask the agent.** The embedded browser runtime with the two-agent network and bring-your-own-key model settings.

**For agents** — the same page is an Open Agentic Web site:

- `agent-manifest.json` declares the network `agentshield` (front agent `agentshield_analyst`, definition `agentshield.network.json`), the Otari router with BYOK, a closed peer policy, the action module and the action bridge.
- `agentshield.hocon` → `agentshield.network.json` is a two-agent Neuro SAN network. The front agent `agentshield_analyst` owns ledger reads (`website_get_ledger_state`, `website_search_reports`) and the undoable tab-local writes (`website_add_report`, `website_withdraw_report`); it delegates every scam evaluation to the specialist `scam_pattern_expert`, which owns `website_check_target`.
- `runtime/` is the `agentify-website` skill's reference browser runtime, copied unchanged. Agents run in the visitor's browser; the site pays for no inference and stores no key.
- `bridge/action-bridge.html` shares three **read-only** actions with other agentic websites: `check_target`, `search_reports`, `get_ledger_state`, callable by any origin because they return only public ledger data.
- `.well-known/agent-trust.json`, `llms.txt`, `agent-mcp.json`, `.well-known/nsdeploy.json` and `.well-known/nsdeploy-agent.json` give agents and crawlers a compact machine-readable entry point.
- The page is bilingual: English by default, Korean with one click (all copy, labels and verdict descriptions).

### How we built it

- **Spec first.** We read the Open Agentic Web MVP Profile 0.3 and the `agentify-website` skill from `cognizant-ai-labs/agentic-web`, and built to the official conformance check. The network is authored in HOCON and compiled by the skill's `build_network.mjs`, which validates the manifest, network, action bridge, discovery files and instruction limits.
- **One set of rules for people and agents.** `scoring.js` is a pure ES module (no DOM, no network, no clock). The page, the site actions the runtime exposes as `website_*` tools, and the bridge module all call the same functions, so a visitor and an agent always get the same score for the same text. `app.js` keeps one `App.page` object whose methods (`checkTarget`, `searchLedger`, `addReport`, `withdrawReport`) are what both the page's buttons and the agent tools call.
- **A real ledger format.** `api/reports.json` has 24 synthetic reports modeled on known scam patterns, each with id, date, category, status (`confirmed` / `probable` / `disputed`), severity, normalized target (domain, phone, handle, email, account or wallet), summary, indicators and reporter. Disputed reports carry a lower effective score. A JSON Schema describes the file.
- **Two agents, deliberately split.** The front agent must not be able to fire the scoring tool by accident and the scoring prompt needs the grounding rules, not chat history — so checks go to `scam_pattern_expert`, which returns score, verdict, signs, testimony, ledger match, similar reports and advice as short text. The front agent writes the reply and renders tables or cards with CRUSE when useful.
- **Honest visuals and copy.** Dark security theme, score ring, weight chips, testimony cards, a terminal-style agent log, and a Korean toggle. Every dynamic label, verdict description and validation refusal has a Korean string.
- **QA.** 12 Node tests drive the real runtime with a scripted model (no LLM calls): network validation, manifest/action agreement, bridge read-only guarantees, the front agent calling `website_get_ledger_state` through `runAgent` inside a 16,000-character per-call budget, ledger/pattern scoring cases, every refusal rule, state and page changes, and the assistant mount. A Playwright script renders the page in headless Chromium, runs the check, simulator, report form and Korean toggle, and saves the screenshots. Finally we ran the official `conformance/check_site.mjs` (Stage 1) against the site: **PASS** on all file and page checks.

### Challenges we ran into

- **Keeping the page and the agent in sync.** The naive design has one scoring implementation for the UI and another for the tool schema. We made `scoring.js` pure and had every layer call it; the tests assert the bridge's `check_target` schema is identical to the page tool's.
- **Instruction budget.** The reference runtime sends the system prompt *and every tool definition* on every model call. Our first front-agent prompt was too heavy; we moved tool rules into each tool's `description`, kept shared rules in `commondefs.replacement_strings`, and the test now fails if one call exceeds 16,000 characters. The front agent call currently sends about 5.9k characters of system prompt and 4.7k of tool definitions.
- **"Not a proof of safety."** A risk checker that says "safe" is dangerous. Every verdict below `BLOCK` repeats the caveat, `NO_MATCH` is described as "nothing matched", and the agent's grounding rules forbid calling a low score proof of safety.
- **Sample data discipline.** Real scam reports contain victims' data and real domains. We used only `.example` domains, fictional numbers, accounts and wallets, and labelled every ledger citation as a synthetic sample.
- **Dark theme vs. runtime widgets.** The reference runtime hard-codes light backgrounds on some widgets (agent cards, form widgets, modal). We overrode them through the `--ns-*` variables and targeted rules without touching the runtime copy, then checked the chat and settings in a real browser.
- **A "submit" name that looked irreversible.** `submit_report` tripped the conformance check's heuristic for irreversible-sounding names. The action only writes to the visitor's tab and is undoable, so we renamed it `add_report` and kept `withdraw_report` beside it.

### Accomplishments we're proud of

- A complete, working **open agentic website** — manifest, two-agent network, browser runtime, BYOK settings, five site actions, three bridge-shared reads, discovery files — that **passes the official Stage 1 conformance check**.
- A scam check that is useful on real text: a Korean smishing message scores 100/100 with four matched signs, a ledger hit and three similar reports; an IP-literal `http://…/pay/verify` URL with no ledger entry still scores 46 (CAUTION) from pure pattern rules; a harmless sentence scores 0 with its limits stated.
- `llms.txt` and `.well-known/agent-trust.json` make the site readable by an agent that has never seen it: one fetch gives the network URL, the verdict bands and the dataset notice.
- Everything runs statically with no server, no analytics and no site-owned key.

### What we learned

- The strongest part of the Open Agentic Web spec is the **consent and trust boundary**: a static page can run an agent network without a backend precisely because the graph is data and the key stays with the visitor. Designing for that boundary (closed peer policy, read-only bridge, no private context) made the security story of a *security* product believable.
- Agents need a *contract* for "verify before you pay": a score is only useful if the bands, the evidence and the advice are machine-readable and stable. That is why the verdict bands live in `agent-trust.json`, the schema and the prompt.
- Testability is a feature: making scoring pure and deterministic meant we could test the same claim from Node, from the page and from the conformance check without an LLM key.

### What's next

- **Swap the sample ledger for a real, moderated feed.** The format and schema are ready; community submissions would need a server or an MCP server (today the bundle is static and says so). A hosted MCP facade would let agents query without loading the network.
- **Cross-site calls both ways.** AgentShield already shares its reads through the action bridge; next it can call a merchant site's network to compare what the merchant claims with what the ledger knows, with the runtime's consent card in between.
- **More languages and more rule packs.** The Korean/English toggle and the rule list are data; adding Japanese or Vietnamese smishing phrases and carrier-specific signals is straightforward.
- **Signed reports and reputation.** Let reporter agents sign reports (Web Crypto), so a report carries a verifiable author and the ledger can rank by trust — an identity layer the spec lists as future work.

### Optional: tools shared with the community

- `.well-known/agent-trust.json` — a compact trust-lookup convention any agentic site can publish: homepage, network URL, manifest, ledger, how to check, verdict bands, dataset notice.
- `scoring.js` — an MIT-licensed, dependency-free rule engine for scam-pattern scoring (domain look-alikes, punycode, IP literals, urgency/credential/transfer/guarantee phrases in English and Korean) that other sites can import.
- `docs/DEMO-SCRIPT.md` and `scripts/qa_screenshots.py` — a reproducible way to script and screenshot a 2-minute Open Agentic Web demo.

## Required links block (for the Devpost form)

- **Website URL:** `https://jackhyunwoo.github.io/agentic-scam-ledger/`
- **Public `.json` describing the agent network:** `https://jackhyunwoo.github.io/agentic-scam-ledger/agent-manifest.json` (resolved network: `agentshield.network.json`)
- **Runtime:** `https://jackhyunwoo.github.io/agentic-scam-ledger/runtime/index.js` (booted by `site.js` in the page)
- **LLM configuration interface:** **⚙ AI model settings** on the page
- **GitHub:** `https://github.com/jackhyunwoo/agentic-scam-ledger`
- **Video:** `https://youtu.be/fnpVXRrniA0` (public YouTube; 105.05 s, 1920×1080, own-voice narration, −16 LUFS)
- **Screenshots:** `qa_home.png`, `qa_demo.png`, `qa_report.png`, `qa_ko.png`, `qa_agents.png`, `qa_assistant.png`
