# AgentShield demo video — production notes (2026-12-30)

## Deliverable
- **File:** `demo-video/AgentShield-demo-1080p.mp4`
  - 105.050 s · 1920×1080 · 30 fps · H.264 High (CRF 18, yuv420p, ~0.94 Mbps video) · AAC 48 kHz stereo 192 kbps · 15,274,794 bytes
  - Audio: the user's own voice recording (`attachments/2026-12-30/음악-999576c0bda2447a9959b1035aac26c0.mp3`, 105.045 s) passed through ffmpeg `loudnorm` (I=−16 LUFS, TP=−1.5 dBTP, LRA 11, two-pass measured values). Nothing else was done to the voice; no AI voice, no music.
  - Measured on the final file: **I = −16.0 LUFS, LRA 2.6 LU, true peak −1.5 dBFS**.
  - 0.30 s fade-in from black at 0.00 s, 0.60 s fade-out at 104.45 s → black at 105.05 s.
- **Storyboard:** `qa/demo_preview_grid.jpg` (3×3 grid, 9 scenes, timecodes 00:02 → 01:29).
- **Source capture:** `demo-video/run4/video/page@49c1cd80a1142e1ed25cb93b9edd3c2a.webm` (110.04 s, 25 fps VP9, 1920×1080) + `run4/events.json` (scheduled vs actual action times).

## How it was captured (`record.py`)
- Playwright headless Chromium against the **live site** `https://jackhyunwoo.github.io/agentic-scam-ledger/` (networkidle load before timeline starts).
- Viewport 1920×1080, device scale 1, `document.documentElement.style.zoom = 1.2` applied after load so the 1120 px layout fills the frame the way the 1440 px QA screenshots do. Recording size 1920×1080 (Playwright video is VP9 25 fps).
- Timeline driven by word timestamps of the voice track (faster-whisper `small`): ~70 scheduled cursor/click/scroll/type actions (see `events.json`).
- On-page recording helpers (injected by the script only, not part of the site):
  - a 15 px white/cyan pointer dot (`#__cur`) and mousedown ripple — animated in Python via `window.__setCur`;
  - `window.setTimeout` delays of exactly 320 ms (the simulator terminal log cadence only) are replaced by `SIM_DELAYS = [2040, 2100, 4700, 2330, 800, 400, 400, 1500, 800]` so each log line lands on the narration: 45.44 click → pay 480,000 / 49.50 manifest / 54.20 check_target / 56.53 score 100 BLOCK / 57.33 ledger match / 57.73 +26 / 58.13 +16 / 59.63 BLOCK halted / 60.43 verdict banner.
- Smooth scrolling: Python-eased `window.scrollTo` tweens (0.4–0.75 s), 24–28 steps.
- Flow (all on the live page, real UI):
  - 0:00 hero → cursor across lead/stat cards (24 reports · 8 categories · 0–100)
  - 0:18 scroll to Risk check → toggle **한국어** (19.55) → back to EN (21.80) → paste the Korean smishing text (23.45) → **Check risk** (29.91) → result 100/100 BLOCK, signs, cross-testimony, similar reports AS-2026-0001 (36.7–42.7)
  - 0:43 scroll to Agent trust simulator → **Run simulated checkout** (45.44) → manifest → check_target → 100/100 BLOCK → 480,000 KRW halted + verdict banner (60.43)
  - 1:03 Agent access cards: agent-manifest.json → agentshield.network.json → llms.txt → api/reports.json
  - 1:11 Ask the agent / BYOK (API key required, "this site does not pay for model calls")
  - 1:19 action bridge note → 1:24 Report form: target `courier-fee-check.example`, category Smishing text, summary, indicators → submit (87.81) → ledger search `courier-fee` → LOCAL-0001 row (28 / local)
  - 1:30 back to Ask the agent → 1:32 agentshield.network.json card (agentshield_analyst → scam_pattern_expert) → 1:36 scroll to hero → cursor "10 years" (97.4) → "10 minutes" (100.15) → brand mark (102.3) → fade out
- Alignment: the recorded webm's t=0 sits 2.99 s before the timeline start (offset measured from 11 scroll transitions, median 2.99 s, jitter ±0.03 s), so the final encode trims `trim=start=2.99:duration=105.05` and lays the untouched voice track from 0. Result: e.g. the check result paints at 29.93 s in the final file (click at 29.91), sim line 3 (manifest) at ≈49.5 s, sim banner at ≈60.4 s.

## Final encode command
```
ffmpeg -i run4/video/page@….webm -i "attachments/2026-12-30/음악-999576c0bda2447a9959b1035aac26c0.mp3" \
 -filter_complex "[0:v]trim=start=2.99:duration=105.05,setpts=PTS-STARTPTS,fps=30,fade=t=in:st=0:d=0.30,fade=t=out:st=104.45:d=0.60,format=yuv420p[v];\
[1:a]pan=stereo|c0=c0|c1=c0,loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=-21.33:measured_TP=-5.27:measured_LRA=2.80:measured_thresh=-31.85:offset=0.29:linear=true,aresample=48000,apad=pad_dur=0.2,atrim=0:105.05,asetpts=PTS-STARTPTS[a]" \
 -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 18 -profile:v high -level 4.1 -r 30 -pix_fmt yuv420p \
 -movflags +faststart -c:a aac -b:a 192k -shortest AgentShield-demo-1080p.mp4
```

## Publication
- **YouTube (public, @hwd961 / justcoffee, channel UCJGUUr9eCXMtZvrr12CdQaw):**
  `https://youtu.be/fnpVXRrniA0` — title `AgentShield — AI Scam Report Desk | Open Agentic Web Challenge`, 1:46, uploaded & published 2026-12-30 14:29 KST.
  Description: summary + Live site, Network URL, GitHub, Agent manifest, "Built by HW Dev for the Open Agentic Web Challenge."
  Evidence: `docs/youtube_published.png`.
- **Devpost (Open Agentic Web Challenge, submission 1371981):**
  `https://devpost.com/software/agentshield-ai-scam-report-desk` — submitted 2026-12-30 14:35 KST, 5/5 steps, "Project submitted!" banner; evidence `docs/devpost_submitted.png`.
  - Project name / tagline / About text from `docs/DEVPOST-SUBMISSION.md` (story text identical to the doc, verified by FNV-1a hash after fixing list newlines).
  - Built with: javascript, html, css, json, hocon, mcp, github.
  - Try it out: live site, GitHub repo, network URL, agent-manifest.json.
  - Gallery: qa_home.png, qa_demo.png, qa_report.png, qa_ko.png, qa_agents.png, qa_assistant.png, qa/demo_preview_grid.jpg (each captioned).
  - Video demo link: https://youtu.be/fnpVXRrniA0. Screenshot of website (additional info): qa_home.png. URL: live site. Optional tools: `.well-known/agent-trust.json` + description of agent-trust.json / scoring.js / DEMO-SCRIPT.md.
