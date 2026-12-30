#!/usr/bin/env python3
"""Render AgentShield in headless Chromium, exercise the page, and save QA screenshots.

Usage:
    python3 scripts/qa_screenshots.py [port]

It starts the skill's serve_site.mjs on 127.0.0.1:<port>, opens the page, runs the
risk check, the agent trust simulator, a report and the Korean toggle, then saves
qa_home.png, qa_demo.png, qa_report.png, qa_ko.png and qa_assistant.png next to the site.
"""
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NODE = os.environ.get("NODE_BIN", "/workspace/tools/node22/bin/node")
SKILL = Path(os.environ.get("AGENTIFY_SKILL_DIR", "/workspace/tmp/agentic-web/skills/agentify-website"))
LIBS = "/workspace/tmp/chromelibs/usr/lib/x86_64-linux-gnu:/workspace/tmp/chromelibs/lib/x86_64-linux-gnu"

os.environ["LD_LIBRARY_PATH"] = LIBS + (":" + os.environ["LD_LIBRARY_PATH"] if os.environ.get("LD_LIBRARY_PATH") else "")

from playwright.sync_api import sync_playwright  # noqa: E402


def main() -> int:
    port = sys.argv[1] if len(sys.argv) > 1 else "8093"
    server = subprocess.Popen(
        [NODE, str(SKILL / "scripts" / "serve_site.mjs"), str(ROOT), "--port", port],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    errors: list[str] = []
    try:
        time.sleep(1.2)
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
            page = context.new_page()
            page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)
            page.on("pageerror", lambda exc: errors.append(f"pageerror: {exc}"))
            page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
            page.wait_for_timeout(800)

            stats = page.inner_text("#stat-reports")
            rows = page.locator("#ledger-body tr").count()
            print("stat-reports:", stats, "| ledger rows:", rows)

            # 1. Risk check on the hero example.
            page.fill("#check-input", "국민은행입니다. 계정이 정지되었습니다. 지금 바로 kb-secure-login.example 에서 확인하세요.")
            page.click("#check-run")
            page.wait_for_selector("#check-result:not([hidden])")
            page.wait_for_timeout(300)
            result_text = page.inner_text("#check-result")
            print("check verdict contains BLOCK:", "BLOCK" in result_text, "| contains AS-2026-0001:", "AS-2026-0001" in result_text)
            page.locator("#check").scroll_into_view_if_needed()
            page.wait_for_timeout(200)
            page.screenshot(path=str(ROOT / "qa_home.png"))

            # 2. Agent trust simulator.
            page.locator("#simulator").scroll_into_view_if_needed()
            page.click("#sim-run")
            page.wait_for_selector("#sim-verdict:not([hidden])", timeout=10000)
            page.wait_for_timeout(300)
            sim_text = page.inner_text("#sim-verdict")
            log_lines = page.locator("#sim-log li").count()
            print("sim verdict:", sim_text.strip(), "| log lines:", log_lines)
            page.screenshot(path=str(ROOT / "qa_demo.png"))

            # 3. File a report in the tab-local ledger.
            page.locator("#report").scroll_into_view_if_needed()
            page.fill("#report-target", "courier-fee-check.example")
            page.select_option("#report-category", "smishing")
            page.fill("#report-summary", "A text said a parcel was held at customs and asked me to pay 12,000 won by card on this page.")
            page.fill("#report-indicators", "customs fee, asks for card details")
            page.click("#report-submit")
            page.wait_for_selector("#report-receipt:not([hidden])")
            receipt = page.inner_text("#report-receipt")
            rows_after = page.locator("#ledger-body tr").count()
            print("report receipt has LOCAL-0001:", "LOCAL-0001" in receipt, "| rows after:", rows_after)
            page.screenshot(path=str(ROOT / "qa_report.png"))

            # Settings panel: switch the page to Korean and check the hero headline.
            page.locator("#check").scroll_into_view_if_needed()
            page.click("#lang-ko")
            page.wait_for_timeout(300)
            hero = page.inner_text("h1")
            print("ko hero:", hero[:40])
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(200)
            page.screenshot(path=str(ROOT / "qa_ko.png"))
            page.click("#lang-en")
            page.wait_for_timeout(200)

            # 4. Assistant mount: the runtime should render the chat and settings without a key.
            page.locator("#assistant").scroll_into_view_if_needed()
            page.wait_for_timeout(800)
            status = page.inner_text("#assistant-status")
            has_input = page.locator("#agent-app textarea, #agent-app input[type=password]").count()
            print("assistant status:", status.strip()[:120], "| runtime inputs:", has_input)
            page.screenshot(path=str(ROOT / "qa_assistant.png"))

            # 5. Agent access section.
            page.locator("#agents").scroll_into_view_if_needed()
            page.wait_for_timeout(200)
            page.screenshot(path=str(ROOT / "qa_agents.png"))

            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()

    if errors:
        print("Browser errors:")
        for line in errors:
            print("  ", line)
    print("done")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
