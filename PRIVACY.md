# Privacy

AgentShield is a static website. There is no backend, no database, no analytics and no third-party script.

## What stays in your browser

- **Risk checks** run locally in your browser with `scoring.js`. The text you paste is not sent anywhere unless you also send it to the assistant in the chat.
- **Reports you file** are added to an in-memory list in the current tab only. Reloading the page clears them. Nothing is published to a server, and no one else can see them.
- **The ledger** is a static file, `api/reports.json`, downloaded from the same static host.

## What leaves your browser

- If you use the assistant, the messages you type and the page data the assistant reads (ledger facts, scores, report rows) go to the **LLM provider you choose** in **⚙ AI model settings**, using **your own API key**.
- Your API key is stored by the reference runtime in this site's origin-local browser storage and is attached only to requests sent to the router you selected. On `localhost`, `127.0.0.1` and `[::1]` the runtime additionally mirrors the saved setup, key included, to a host cookie so it follows local ports; any local page can read that cookie. Use a low-limit key for local testing, select **Delete setup** when done, and close the tab.
- No request from this site carries your key to any other origin, and this site has no server that could receive it.

## Data in the sample ledger

The bundled ledger contains 24 **synthetic** reports modeled on well-known scam patterns. Domains use the reserved `.example` top-level domain; phone numbers, accounts, wallets and handles are invented placeholders. No real victim, account or organization is described. Brand names appear only to label the scam pattern a fictional report imitates.

## What this site will not ask for

AgentShield never asks for your password, payment card number, one-time code, resident number or ID photo. The assistant's instructions forbid requesting them. If anyone uses the AgentShield name to ask you for those, it is not this site.

## Contact

This is a hackathon project by **HW Dev**, published on GitHub at https://github.com/jackhyunwoo/agentic-scam-ledger. Open an issue there for privacy questions.
