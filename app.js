// AgentShield page controller.
// The page's own buttons, the site actions offered to the agent runtime (site-actions.js)
// and site.js all use this one App.page object, so the visitor and the agents always run
// the same rules. Operations refuse by returning {ok: false, reason, field} and change
// nothing then. Focus moves and form resets stay in the page's own handlers.

import {
  CATEGORIES,
  CATEGORY_IDS,
  STATUSES,
  RULES,
  VERDICTS,
  mergeReports,
  scoreInput,
  searchReports,
  extractTargets,
  verdictFor,
} from "./scoring.js";

/**
 * Korean copy for every element marked data-i18n in index.html, plus the labels the
 * dynamic results use. English is the default and lives in the HTML.
 */
export const I18N = {
  ko: {
    "brand.sub": "AI 사기 신고소",
    "nav.check": "위험 검사",
    "nav.sim": "에이전트 시뮬레이터",
    "nav.report": "신고 접수",
    "nav.ledger": "공개 원장",
    "nav.agents": "에이전트 연결",
    "nav.assistant": "에이전트에게 묻기",
    "hero.eyebrow": "오픈 에이전틱 웹 · AI 에이전트를 위한 공개 사기 신고소",
    "hero.title": "사람은 보이스피싱을 배우는 데 10년이 걸렸다. 에이전트는 10분이면 배운다.",
    "hero.lead": "AgentShield는 AI 에이전트가 클릭하고, 결제하고, 믿기 전에 가장 먼저 읽는 페이지입니다. 모든 신고는 하나의 공개 JSON 파일, 하나의 에이전트 네트워크, 하나의 0~100 위험 점수로 남습니다. 사람도 읽을 수 있고, 어떤 에이전트든 호출할 수 있습니다.",
    "hero.cta1": "의심스러운 링크 검사하기",
    "hero.cta2": "차단되는 에이전트 보기 →",
    "hero.note": "샘플 원장: 실제 사기 수법을 본떠 만든 합성 신고 데이터입니다. 도메인은 예약된 .example 최상위 도메인을 쓰며 실제 피해자 정보는 없습니다.",
    "stat.reports.label": "샘플 원장의 사기 신고",
    "stat.categories.label": "사기 유형",
    "stat.score.label": "페이지·에이전트 도구·액션 브리지가 함께 쓰는 하나의 위험 점수",
    "check.kicker": "01 · 위험 검사",
    "check.title": "이 링크, 번호, 문자가 사기일까?",
    "check.lead": "URL, 전화번호, 핸들, 계좌 또는 문자 전체를 붙여 넣으세요. 에이전트가 check_target으로 호출하는 것과 같은 점수 엔진이 0~100점을 매기고, 걸린 신호와 비슷한 원장 신고를 보여 줍니다.",
    "check.label": "검사할 링크·번호·문자",
    "check.placeholder": "링크, 문자 메시지, 전화번호, @핸들, 계좌, 지갑 주소를 붙여 넣으세요…",
    "check.button": "위험 검사",
    "check.hint": "브라우저 안에서만 실행됩니다. 서버로 아무것도 보내지 않습니다.",
    "check.examples": "예시:",
    "sim.kicker": "02 · 에이전트 신뢰 시뮬레이터",
    "sim.title": "AI 에이전트가 결제 전에 이 페이지를 검사하는 과정 보기",
    "sim.lead": "결제·쇼핑 에이전트가 수상한 결제 페이지를 만났을 때 하는 일입니다. 사이트가 공개한 에이전트 매니페스트를 읽고, 에이전트 네트워크로 check_target을 실행하고, 위험 점수가 차단선을 넘으면 멈춥니다.",
    "sim.label": "결제 목적지",
    "sim.amount": "결제 금액(원)",
    "sim.button": "▶ 시뮬레이션 결제 실행",
    "sim.note": "시뮬레이션: 페이지가 에이전트와 같은 결정적 check_target 로직을 실행합니다. 실제 결제·브라우저·모델은 관여하지 않습니다.",
    "report.kicker": "03 · 신고 접수",
    "report.title": "원장에 사기 신고 추가하기",
    "report.lead": "본 내용을 적어 주세요. 신고는 점수가 매겨져 이 브라우저 탭의 원장에 추가되고 AgentShield 어시스턴트에게도 보입니다. 에이전트에게 말해서 접수할 수도 있습니다. 이 정적 데모는 탭 안에만 저장하며, 영수증에서 JSON 기록을 확인할 수 있습니다.",
    "report.target": "대상(URL, 도메인, 전화번호, @핸들, 이메일, 계좌, 지갑)",
    "report.target.ph": "예: fake-login.example, 070-0000-0000, @fake_account",
    "report.category": "유형",
    "report.summary": "무슨 일이 있었나요? (10~280자)",
    "report.summary.ph": "누가 어떻게 연락해 무엇을 요구했는지, 무엇이 이상했는지 적어 주세요.",
    "report.indicators": "표시(선택, 쉼표로 구분)",
    "report.indicators.ph": "brand:kb, OTP 요구, 급한 이체",
    "report.button": "이 탭의 원장에 신고 추가",
    "ledger.kicker": "04 · 공개 원장",
    "ledger.title": "에이전트가 읽는 사기 원장",
    "ledger.lead": "모든 행이 api/reports.json의 신고 하나입니다. 여기서 걸러 보거나, 에이전트가 search_reports 도구로 검색하게 하세요.",
    "ledger.search.label": "원장 검색",
    "ledger.search.ph": "대상, 요약, 태그 검색…",
    "ledger.filter.label": "유형으로 거르기",
    "ledger.th.id": "ID",
    "ledger.th.category": "유형",
    "ledger.th.target": "대상",
    "ledger.th.risk": "위험",
    "ledger.th.status": "상태",
    "ledger.th.confirmed": "확인 수",
    "ledger.note": "\"local\" 표시 행은 이 브라우저 탭에서 추가한 것으로 여기에만 있습니다. 샘플 행은 합성 데이터입니다.",
    "agents.kicker": "05 · 에이전트용",
    "agents.title": "요청 한 번으로 에이전트 연결",
    "agents.lead": "AgentShield는 오픈 에이전틱 웹사이트입니다. 공개 매니페스트, 방문자 브라우저에서 실행되는 Neuro SAN 에이전트 네트워크, 그리고 다른 에이전틱 웹사이트가 호출할 수 있도록 액션 브리지로 공유되는 같은 읽기 도구가 있습니다.",
    "agents.f.manifest": "사이트 매니페스트: 네트워크, 라우터, 액션, 피어 정책(nsdeploy 디스커버리).",
    "agents.f.network": "해석된 에이전트 네트워크: agentshield_analyst(프런트)가 검사를 scam_pattern_expert에게 넘깁니다.",
    "agents.f.llms": "LLM 에이전트·크롤러용 짧은 안내: 무엇을 호출하고 점수가 무엇을 뜻하는지.",
    "agents.f.reports": "샘플 원장 전체 JSON. 스키마는 api/schema.json에 있습니다.",
    "agents.f.trust": "간단한 신뢰 조회: 엔드포인트, 네트워크 URL, 판정 구간, 데이터 고지.",
    "agents.f.mcp": "MCP 디스커버리 기술서. 이 정적 번들에는 호스팅 MCP 파사드가 없습니다.",
    "agents.copy": "경로 복사",
    "agents.url.label": "네트워크 URL",
    "agents.note": "다른 에이전틱 웹사이트는 bridge/action-bridge.html을 통해 check_target, search_reports, get_ledger_state를 호출할 수 있습니다. 브리지는 읽기만 공유합니다.",
    "assistant.kicker": "06 · 에이전트에게 묻기",
    "assistant.title": "AgentShield에게 묻기",
    "assistant.lead": "의심스러운 링크나 문자를 붙여 넣으면 점수를 매기고, 걸린 신호를 설명하고, 원장을 검색합니다. 이 탭에서 신고를 추가하거나 철회할 수도 있습니다. 아래 설정에 본인의 모델 키를 넣어 주세요. 이 사이트는 모델 호출 비용을 내지 않습니다.",
    "assistant.note": "메시지와 이 페이지의 데이터는 아래 설정에서 고른 LLM 제공자에게 전송됩니다. 여기에 입력한 내용이 이 사이트의 서버로 전송되는 일은 없습니다. 낮은 점수가 안전을 보장하지는 않습니다.",
    "footer.line": "AgentShield — AI 사기 신고소 · Open Agentic Web Challenge 출품작, HW Dev 제작 · MIT 라이선스",
    "footer.disclaimer": "AgentShield는 위험 신호를 알려 주는 도구이며 법률 자문이 아닙니다. 샘플 원장은 알려진 사기 수법을 본떠 만든 합성 신고이며 실제 피해자·계좌·기관을 묘사하지 않습니다. 돈을 잃었다면 은행과 가까운 경찰서에 연락하세요.",
    "dyn.score": "위험 점수",
    "dyn.kind": "입력 유형",
    "dyn.ledgerMatch": "원장 일치",
    "dyn.signals": "일치한 신호",
    "dyn.noSignals": "일치하는 패턴 신호가 없습니다.",
    "dyn.testimony": "에이전트 교차 증언",
    "dyn.similar": "원장의 유사 신고",
    "dyn.noSimilar": "유사한 원장 신고가 없습니다.",
    "dyn.advice": "권장 조치",
    "dyn.checkedAt": "검사 시각",
    "dyn.receipt": "신고를 이 탭의 로컬 원장에 추가했습니다.",
    "kind.url": "URL",
    "kind.domain": "도메인",
    "kind.phone": "전화번호",
    "kind.handle": "핸들",
    "kind.email": "이메일",
    "kind.wallet": "코인 지갑",
    "kind.account": "계좌",
    "kind.text": "텍스트",
    "stance.flag": "위험 표시",
    "stance.watch": "주의",
    "stance.clear": "이상 없음",
    "stance.no_match": "기록 없음",
    "sim.verdict.title": "에이전트 판정",
    "sim.verdict.blocked": "결제가 전송되기 전에 멈췄습니다.",
    "sim.verdict.warn": "에이전트가 결제 전에 사용자에게 확인을 요청합니다.",
    "sim.verdict.low": "차단하지 않습니다. 낮은 점수가 안전을 뜻하지는 않습니다.",
  },
};

/**
 * Korean versions of the refusals the site returns, so a visitor reading the page in
 * Korean sees why nothing ran. The tool result keeps the English reason for the model.
 */
const REASON_KO = [
  ["Enter at least 2 characters to check.", "검사하려면 2자 이상 입력하세요."],
  ["Keep the text under 600 characters.", "입력은 600자 이내로 줄여 주세요."],
  ["Enter a target of at least 3 characters", "대상을 3자 이상 입력하세요(URL, 도메인, 전화번호, 핸들, 이메일, 계좌, 지갑)."],
  ["Keep the target under 200 characters.", "대상은 200자 이내로 줄여 주세요."],
  ["Choose a category:", "유형을 고르세요."],
  ["Describe what happened in at least 10 characters.", "무슨 일이 있었는지 10자 이상 적어 주세요."],
  ["Keep the summary under 280 characters.", "요약은 280자 이내로 줄여 주세요."],
  ["Give each report at most 8 indicators.", "표시는 최대 8개까지 넣을 수 있습니다."],
  ["Each indicator must be 60 characters or fewer.", "표시 하나는 60자 이내여야 합니다."],
  ["Enter a URL, domain, phone number, @handle, email, bank account or wallet.", "URL, 도메인, 전화번호, @핸들, 이메일, 계좌 또는 지갑을 입력하세요."],
  ["Give the id of a local report to withdraw", "철회할 로컬 신고 ID를 알려 주세요. 예: LOCAL-0001"],
  ["No local report has id", "이 탭에서 추가한 신고(LOCAL-…)만 철회할 수 있습니다."],
  ["Keep the search query under 200 characters.", "검색어는 200자 이내로 줄여 주세요."],
];

export function categoryLabel(id, lang = "en") {
  const category = CATEGORIES.find((item) => item.id === id);
  return category ? (lang === "ko" ? category.ko : category.en) : id;
}

export function statusLabel(id, lang = "en") {
  const status = STATUSES.find((item) => item.id === id);
  return status ? (lang === "ko" ? status.ko : status.en) : id;
}

export function ruleLabel(id, lang = "en") {
  const rule = RULES.find((item) => item.id === id);
  if (!rule) {
    return id;
  }
  return lang === "ko" ? rule.ko : rule.en;
}

export function translateReason(lang, reason) {
  if (lang !== "ko") {
    return reason;
  }
  for (const [prefix, ko] of REASON_KO) {
    if (reason.startsWith(prefix)) {
      return ko;
    }
  }
  return reason;
}

const RING_COLORS = { BLOCK: "#f87171", HIGH: "#fb923c", CAUTION: "#fbbf24", LOW: "#60a5fa", NO_MATCH: "#8b9bb5" };

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.setAttribute("class", className);
  }
  if (text !== undefined) {
    node.textContent = String(text);
  }
  return node;
}

function formatKrw(amount) {
  const value = Number.isFinite(amount) ? amount : 0;
  return `${new Intl.NumberFormat("en-US").format(value)} KRW`;
}

function truncate(text, max) {
  const value = String(text);
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

/**
 * The AgentShield page: its ledger state, its operations and its rendering.
 */
export class App {
  /**
   * The sample ledger, next to the page.
   */
  static DATA_URL = "./api/reports.json";

  /**
   * A fixed clock for tests, or null for the real clock.
   */
  static fixedNow = null;

  /**
   * The one page object shared by the page, site-actions.js and site.js.
   */
  static page = null;

  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  static isoDate(date) {
    return date.toISOString().slice(0, 10);
  }

  /**
   * Return the element with this id, or null when this document (such as the action
   * bridge's frame) has none.
   */
  static el(id) {
    if (typeof document === "undefined" || typeof document.getElementById !== "function") {
      return null;
    }
    return document.getElementById(id);
  }

  constructor() {
    this.baseReports = [];
    this.localReports = [];
    this.dataset = null;
    this.version = 0;
    this.nextLocalId = 1;
    this.lang = "en";
    this.ledgerFilter = { query: "", category: "" };
    this.lastCheckResult = null;
    this.lastSimulation = null;
    this.englishText = new Map();
    this.englishPlaceholder = new Map();
    this.ready = typeof window === "undefined" ? Promise.resolve() : null;
  }

  /**
   * Load the sample ledger and wire the page. Called once in a browser.
   */
  boot() {
    this.attachListeners();
    this.populateSelects();
    this.applyLanguage(this.lang);
    this.renderStats();
    this.renderLedger();
    this.ready = this.loadLedger().catch((error) => {
      console.warn("AgentShield: the sample ledger could not be loaded.", error);
    });
    return this.ready;
  }

  async loadLedger() {
    const response = await fetch(App.DATA_URL, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Ledger request answered ${response.status}.`);
    }
    this.loadReports(await response.json());
  }

  /**
   * Accept the parsed api/reports.json document.
   *
   * :param data: The parsed document, with a reports list.
   * :return: This page object.
   */
  loadReports(data) {
    this.baseReports = Array.isArray(data?.reports) ? data.reports : [];
    this.dataset = data?.dataset || null;
    this.renderStats();
    this.renderLedger();
    return this;
  }

  /**
   * Every report the page knows: the visitor's tab-local reports first, then the sample
   * ledger. Always a fresh list.
   */
  allReports() {
    return mergeReports(this.baseReports, this.localReports);
  }

  // ---------------------------------------------------------------- operations

  /**
   * Score a suspicious link, number or message. Reads only; changes nothing.
   *
   * :param input: The text to check, up to 600 characters.
   * :return: The assessment from scoring.js, or a refusal.
   */
  checkTarget(input) {
    return scoreInput(input, this.allReports(), App.now());
  }

  /**
   * Search the ledger. Reads only; changes nothing.
   *
   * :param options: {query, category, min_severity, limit}.
   * :return: The search result, or a refusal.
   */
  searchLedger(options = {}) {
    return searchReports(this.allReports(), options);
  }

  /**
   * Add a report to the browser-tab ledger. Undoable with withdrawReport().
   *
   * :param args: {target, category, summary, indicators}.
   * :return: The receipt {ok, id, report, version}, or a refusal that changed nothing.
   */
  addReport(args = {}) {
    const target = String(args.target ?? "").trim();
    const category = String(args.category ?? "").trim();
    const summary = String(args.summary ?? "").trim();
    const rawIndicators = Array.isArray(args.indicators) ? args.indicators : [];

    if (target.length < 3) {
      return { ok: false, reason: "Enter a target of at least 3 characters (a URL, domain, phone, handle, email, account or wallet).", field: "target" };
    }
    if (target.length > 200) {
      return { ok: false, reason: "Keep the target under 200 characters.", field: "target" };
    }
    if (!CATEGORY_IDS.includes(category)) {
      return { ok: false, reason: `Choose a category: ${CATEGORY_IDS.join(", ")}.`, field: "category" };
    }
    if (summary.length < 10) {
      return { ok: false, reason: "Describe what happened in at least 10 characters.", field: "summary" };
    }
    if (summary.length > 280) {
      return { ok: false, reason: "Keep the summary under 280 characters.", field: "summary" };
    }
    if (rawIndicators.length > 8) {
      return { ok: false, reason: "Give each report at most 8 indicators.", field: "indicators" };
    }
    const indicators = [];
    for (const item of rawIndicators) {
      const value = String(item ?? "").trim();
      if (!value) {
        continue;
      }
      if (value.length > 60) {
        return { ok: false, reason: "Each indicator must be 60 characters or fewer.", field: "indicators" };
      }
      indicators.push(value);
    }

    const extracted = extractTargets(target);
    let targetType = null;
    let normalized = null;
    if (extracted.domains.length > 0) {
      targetType = "domain";
      normalized = extracted.domains[0];
    } else if (extracted.phones.length > 0) {
      targetType = "phone";
      normalized = extracted.phones[0];
    } else if (extracted.emails.length > 0) {
      targetType = "email";
      normalized = extracted.emails[0];
    } else if (extracted.handles.length > 0) {
      targetType = "handle";
      normalized = extracted.handles[0];
    } else if (extracted.wallets.length > 0) {
      targetType = "wallet";
      normalized = extracted.wallets[0];
    } else if (extracted.accounts.length > 0) {
      targetType = "account";
      normalized = extracted.accounts[0];
    }
    if (!targetType || !normalized) {
      return { ok: false, reason: "Enter a URL, domain, phone number, @handle, email, bank account or wallet.", field: "target" };
    }

    const scoringText = `${target} ${summary} ${indicators.join(" ")}`.slice(0, 600);
    const scored = scoreInput(scoringText, this.baseReports, App.now());
    const severity = scored.ok ? scored.score : 0;
    const id = `LOCAL-${String(this.nextLocalId).padStart(4, "0")}`;
    this.nextLocalId += 1;

    const report = {
      id,
      reported_at: App.isoDate(App.now()),
      category,
      status: "local",
      severity,
      target: { type: targetType, value: target, normalized },
      summary,
      indicators,
      reporter: { kind: "human", name: "this browser tab" },
      confirmations: 0,
      disputes: 0,
    };
    this.localReports.unshift(report);
    this.version += 1;
    this.clearReportMessages();
    this.renderLedger();
    this.renderStats();
    return { ok: true, id, report: { ...report, target: { ...report.target }, indicators: [...report.indicators] }, version: this.version };
  }

  /**
   * Withdraw one of the visitor's own tab-local reports. Undoable by filing it again.
   *
   * :param id: The local report id, such as LOCAL-0001.
   * :return: The receipt {ok, removed, version}, or a refusal that changed nothing.
   */
  withdrawReport(id) {
    const key = String(id ?? "").trim();
    if (!key) {
      return { ok: false, reason: "Give the id of a local report to withdraw, such as LOCAL-0001.", field: "id" };
    }
    const index = this.localReports.findIndex((report) => report.id === key);
    if (index === -1) {
      return { ok: false, reason: `No local report has id ${key}. Only reports added in this tab (LOCAL-…) can be withdrawn.`, field: "id" };
    }
    this.localReports.splice(index, 1);
    this.version += 1;
    this.clearReportMessages();
    this.renderLedger();
    this.renderStats();
    return { ok: true, removed: key, version: this.version };
  }

  /**
   * Run the same check an AI payment agent would run, and return the steps of its log.
   * Reads only; changes nothing.
   *
   * :param input: The checkout destination or message the agent receives.
   * :param amount: The payment amount in KRW.
   * :return: {result, steps, blocked}.
   */
  simulateCheckout(input, amount = 0) {
    const result = this.checkTarget(input);
    const steps = [];
    const money = formatKrw(amount);
    steps.push({ tag: "cmd", text: `agent: checkout.request → pay ${money} to ${truncate(String(input || "(empty)").trim(), 72)}` });
    steps.push({ tag: "step", text: "policy: destination is not on the agent's allowlist → verify through the open agentic web before paying" });
    if (!result.ok) {
      steps.push({ tag: "warn", text: `check_target refused: ${result.reason}` });
      return { result, steps, blocked: true };
    }
    steps.push({ tag: "step", text: "GET ./agent-manifest.json → network \"agentshield\" · front agent \"agentshield_analyst\"" });
    steps.push({ tag: "step", text: `tool call: website_check_target { "input": "${truncate(result.input, 80)}" }` });
    steps.push({ tag: "step", text: `risk score: ${result.score}/100 · verdict ${result.verdict}` });
    if (result.ledger_match) {
      steps.push({ tag: "warn", text: `ledger match: ${result.ledger_match.id} · ${result.ledger_match.category} · severity ${result.ledger_match.severity} · ${result.ledger_match.status}` });
    }
    for (const signal of result.signals.slice(0, 4)) {
      steps.push({ tag: "warn", text: `+${signal.weight} ${signal.label}` });
    }
    const blocked = result.score >= 80;
    if (blocked) {
      steps.push({ tag: "block", text: `BLOCK — payment of ${money} halted before it was sent. Nothing reached the seller.` });
    } else if (result.score >= 35) {
      steps.push({ tag: "warn", text: `WARN — the agent asks the user to confirm before paying ${money}.` });
    } else {
      steps.push({ tag: "ok", text: "LOW SIGNAL — no block. A low score is not proof of safety." });
    }
    return { result, steps, blocked };
  }

  /**
   * Return a plain copy of the page state for the agent's read action.
   */
  getState() {
    return {
      lang: this.lang,
      version: this.version,
      dataset: {
        name: this.dataset?.name || "AgentShield sample ledger",
        synthetic: this.dataset?.synthetic !== false,
        notice: this.dataset?.notice || "Sample dataset of synthetic reports modeled on known scam patterns. No real victim or organization is described.",
        updated_at: this.dataset?.updated_at || null,
        report_count: this.baseReports.length,
      },
      categories: CATEGORIES.map((category) => ({ id: category.id, label: category.en })),
      verdict_bands: VERDICTS.map((verdict) => ({ id: verdict.id, min: verdict.min, label: verdict.en, description: verdict.enDesc })),
      local_reports: this.localReports.map((report) => ({
        id: report.id,
        category: report.category,
        target: report.target?.value || "",
        normalized: report.target?.normalized || "",
        severity: report.severity,
        summary: report.summary,
      })),
      last_check: this.lastCheckResult
        ? { input: this.lastCheckResult.input, score: this.lastCheckResult.score, verdict: this.lastCheckResult.verdict }
        : null,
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

  // ---------------------------------------------------------------- rendering

  renderStats() {
    const reports = App.el("stat-reports");
    if (reports) {
      reports.textContent = String(this.baseReports.length + this.localReports.length);
    }
    const categories = App.el("stat-categories");
    if (categories) {
      categories.textContent = String(CATEGORY_IDS.length);
    }
  }

  clearReportMessages() {
    const error = App.el("report-error");
    if (error) {
      error.textContent = "";
      error.hidden = true;
    }
    const receipt = App.el("report-receipt");
    if (receipt) {
      receipt.textContent = "";
      receipt.hidden = true;
    }
  }

  renderLedger() {
    const body = App.el("ledger-body");
    if (!body) {
      return;
    }
    const filter = this.ledgerFilter || { query: "", category: "" };
    const result = searchReports(this.allReports(), {
      query: filter.query,
      category: filter.category || null,
      limit: 100,
    });
    const reports = result.ok ? result.reports : [];
    body.replaceChildren(...reports.map((report) => this.ledgerRow(report)));
    const count = App.el("ledger-count");
    if (count) {
      count.textContent = this.lang === "ko" ? `${result.ok ? result.total : 0}건` : `${result.ok ? result.total : 0} report${result.total === 1 ? "" : "s"}`;
    }
  }

  ledgerRow(report) {
    const lang = this.lang;
    const row = document.createElement("tr");

    const idCell = document.createElement("td");
    idCell.textContent = report.id;

    const categoryCell = document.createElement("td");
    categoryCell.textContent = categoryLabel(report.category, lang);

    const targetCell = document.createElement("td");
    const targetSpan = make("span", "ledger-target", report.target);
    targetCell.append(targetSpan, make("span", "ledger-summary", report.summary));
    if (report.status === "local") {
      const remove = make("button", "remove-btn", lang === "ko" ? "철회" : "Withdraw");
      remove.setAttribute("type", "button");
      remove.setAttribute("data-withdraw", report.id);
      remove.addEventListener("click", () => {
        this.withdrawReport(report.id);
      });
      targetCell.append(remove);
    }

    const riskCell = document.createElement("td");
    const riskClass = report.severity >= 80 ? "risk-high" : report.severity >= 50 ? "risk-mid" : "risk-low";
    riskCell.setAttribute("class", `risk-cell ${riskClass}`);
    riskCell.textContent = String(report.severity);

    const statusCell = document.createElement("td");
    statusCell.append(make("span", `pill pill-${report.status}`, statusLabel(report.status, lang)));

    const confirmedCell = document.createElement("td");
    confirmedCell.textContent = String(report.confirmations ?? 0);

    row.append(idCell, categoryCell, targetCell, riskCell, statusCell, confirmedCell);
    return row;
  }

  renderCheck(result) {
    const box = App.el("check-result");
    if (!box) {
      return;
    }
    const lang = this.lang;
    const t = (key, fallback) => I18N[lang]?.[key] ?? fallback;
    const verdict = verdictFor(result.score);

    const top = make("div", "result-top");

    const scoreCard = make("div", "score-card");
    const ring = make("div", "score-ring");
    ring.setAttribute("style", `--pct:${result.score};--ring:${RING_COLORS[verdict.id]}`);
    const ringInner = make("div", "score-inner");
    ringInner.append(make("span", "score-num", String(result.score)), make("span", "score-max", "/ 100"));
    ring.append(ringInner);
    scoreCard.append(ring, make("div", "score-label", t("dyn.score", "Risk score")));

    const verdictBlock = make("div", "verdict-block");
    const verdictLine = make("div", "verdict-line");
    verdictLine.append(
      make("span", `pill pill-${verdict.id.toLowerCase()}`, lang === "ko" ? verdict.ko : verdict.en),
      make("span", "verdict-kind", `${t("dyn.kind", "Input type")}: ${t(`kind.${result.kind}`, result.kind)}`),
    );
    verdictBlock.append(verdictLine, make("p", "verdict-desc", lang === "ko" ? verdict.koDesc : verdict.enDesc));
    if (result.ledger_match) {
      verdictBlock.append(make("p", "checked-input", `${t("dyn.ledgerMatch", "Ledger match")}: ${result.ledger_match.id} · ${result.ledger_match.target} · ${result.ledger_match.status} (${result.ledger_match.via})`));
    }
    verdictBlock.append(make("p", "checked-input", `> ${truncate(result.input, 160)}`));
    top.append(scoreCard, verdictBlock);

    const grid = make("div", "result-grid");

    const signalsCard = make("div", "panel-card");
    signalsCard.append(make("h3", "", t("dyn.signals", "Signs matched")));
    if (result.signals.length === 0) {
      signalsCard.append(make("p", "empty-note", t("dyn.noSignals", "No pattern signs matched.")));
    } else {
      const list = make("ul", "signal-list");
      for (const signal of result.signals) {
        const item = make("li", "signal-item");
        item.append(make("span", "signal-weight", `+${signal.weight}`), make("span", "signal-label", ruleLabel(signal.id, lang)));
        list.append(item);
      }
      signalsCard.append(list);
    }

    const testimonyCard = make("div", "panel-card");
    testimonyCard.append(make("h3", "", t("dyn.testimony", "Agent cross-testimony")));
    const testimonyList = make("ul", "testimony-list");
    for (const entry of result.testimony) {
      const item = make("li", "testimony-item");
      const head = make("div", "testimony-head");
      head.append(
        make("span", "", entry.agent),
        make("span", "testimony-role", entry.role),
        make("span", `pill pill-${entry.stance}`, t(`stance.${entry.stance}`, entry.stance)),
        make("span", "testimony-conf", `${entry.confidence}/100`),
      );
      item.append(head, make("p", "testimony-note", entry.note));
      testimonyList.append(item);
    }
    testimonyCard.append(testimonyList);

    const similarCard = make("div", "panel-card panel-card-wide");
    similarCard.append(make("h3", "", t("dyn.similar", "Similar reports in the ledger")));
    if (result.similar.length === 0) {
      similarCard.append(make("p", "empty-note", t("dyn.noSimilar", "No similar ledger report.")));
    } else {
      const list = make("ul", "similar-list");
      for (const report of result.similar) {
        const item = make("li", "similar-item");
        item.append(
          make("span", "similar-id", `${report.id} · ${categoryLabel(report.category, lang)} · `),
          make("span", "similar-target", report.target),
          make("span", "similar-id", ` · ${report.severity}/100 · ${statusLabel(report.status, lang)}`),
        );
        item.append(make("p", "similar-summary", report.summary));
        list.append(item);
      }
      similarCard.append(list);
    }

    const adviceCard = make("div", "panel-card panel-card-wide");
    adviceCard.append(make("h3", "", t("dyn.advice", "What to do")));
    const adviceList = make("ul", "advice-list");
    for (const line of result.advice) {
      adviceList.append(make("li", "", line));
    }
    adviceCard.append(adviceList);

    grid.append(signalsCard, testimonyCard, similarCard, adviceCard);

    const foot = make("p", "result-foot", `${t("dyn.checkedAt", "checked at")} ${result.checked_at} · ${result.disclaimer}`);
    box.replaceChildren(top, grid, foot);
    box.hidden = false;

    const status = App.el("check-status");
    if (status) {
      status.textContent = "";
      status.hidden = true;
    }
  }

  showCheckError(message) {
    const status = App.el("check-status");
    if (status) {
      status.textContent = message;
      status.hidden = false;
    }
    const box = App.el("check-result");
    if (box) {
      box.replaceChildren();
      box.hidden = true;
    }
  }

  renderSimulation(session) {
    const log = App.el("sim-log");
    const box = App.el("sim-verdict");
    if (log) {
      log.replaceChildren(...session.steps.map((step) => {
        const item = make("li", `t-${step.tag}`, step.tag === "cmd" ? `$ ${step.text}` : `› ${step.text}`);
        return item;
      }));
    }
    if (!box) {
      return;
    }
    const lang = this.lang;
    const t = (key, fallback) => I18N[lang]?.[key] ?? fallback;
    const result = session.result;
    const verdict = result.ok ? verdictFor(result.score) : null;
    box.replaceChildren();
    if (!result.ok) {
      box.append(make("strong", "", "REFUSED"), make("span", "", ` — ${result.reason}`));
      box.hidden = false;
      return;
    }
    const line = session.blocked
      ? t("sim.verdict.blocked", "Payment halted before it was sent.")
      : result.score >= 35
        ? t("sim.verdict.warn", "The agent asks the user to confirm before paying.")
        : t("sim.verdict.low", "No block. A low score is not proof of safety.");
    box.append(
      make("strong", "", `${t("sim.verdict.title", "Agent verdict")}: ${verdict.id} ${result.score}/100`),
      make("span", "", ` — ${line}`),
    );
    box.hidden = false;
  }

  // ---------------------------------------------------------------- browser wiring

  populateSelects() {
    const reportSelect = App.el("report-category");
    if (reportSelect) {
      reportSelect.replaceChildren(...CATEGORIES.map((category) => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = categoryLabel(category.id, this.lang);
        return option;
      }));
    }
    const ledgerSelect = App.el("ledger-category");
    if (ledgerSelect) {
      const all = document.createElement("option");
      all.value = "";
      all.textContent = this.lang === "ko" ? "모든 유형" : "All categories";
      ledgerSelect.replaceChildren(all, ...CATEGORIES.map((category) => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = categoryLabel(category.id, this.lang);
        return option;
      }));
    }
  }

  applyLanguage(lang) {
    this.lang = lang === "ko" ? "ko" : "en";
    if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") {
      return;
    }
    document.documentElement.lang = this.lang;
    for (const node of document.querySelectorAll("[data-i18n]")) {
      const key = node.getAttribute("data-i18n");
      if (!this.englishText.has(key)) {
        this.englishText.set(key, node.textContent);
      }
      if (this.lang === "en") {
        node.textContent = this.englishText.get(key);
        continue;
      }
      const text = I18N[this.lang]?.[key];
      if (text !== undefined) {
        node.textContent = text;
      }
    }
    for (const node of document.querySelectorAll("[data-i18n-placeholder]")) {
      const key = node.getAttribute("data-i18n-placeholder");
      if (!this.englishPlaceholder.has(key)) {
        this.englishPlaceholder.set(key, node.getAttribute("placeholder") || "");
      }
      if (this.lang === "en") {
        node.setAttribute("placeholder", this.englishPlaceholder.get(key));
        continue;
      }
      const text = I18N[this.lang]?.[key];
      if (text !== undefined) {
        node.setAttribute("placeholder", text);
      }
    }
    for (const button of document.querySelectorAll(".lang-btn")) {
      const active = button.getAttribute("data-lang") === this.lang;
      button.setAttribute("class", active ? "lang-btn is-active" : "lang-btn");
    }
  }

  setLanguage(lang) {
    const previous = this.ledgerFilter.category;
    this.applyLanguage(lang);
    this.populateSelects();
    const ledgerSelect = App.el("ledger-category");
    if (ledgerSelect) {
      ledgerSelect.value = previous || "";
    }
    this.renderStats();
    this.renderLedger();
    if (this.lastCheckResult) {
      this.renderCheck(this.lastCheckResult);
    }
    if (this.lastSimulation) {
      this.renderSimulation(this.lastSimulation);
    }
  }

  attachListeners() {
    const on = (id, event, handler) => {
      const node = App.el(id);
      if (node) {
        node.addEventListener(event, handler);
      }
    };
    on("check-form", "submit", (event) => this.onCheckSubmit(event));
    on("sim-form", "submit", (event) => this.onSimSubmit(event));
    on("report-form", "submit", (event) => this.onReportSubmit(event));
    on("lang-en", "click", () => this.setLanguage("en"));
    on("lang-ko", "click", () => this.setLanguage("ko"));
    on("ledger-search", "input", () => {
      this.ledgerFilter.query = App.el("ledger-search").value;
      this.renderLedger();
    });
    on("ledger-category", "change", () => {
      this.ledgerFilter.category = App.el("ledger-category").value;
      this.renderLedger();
    });
    if (typeof document.querySelectorAll === "function") {
      for (const chip of document.querySelectorAll("[data-example]")) {
        chip.addEventListener("click", () => {
          const input = App.el("check-input");
          if (input) {
            input.value = chip.getAttribute("data-example") || "";
          }
          this.onCheckSubmit(null);
          const section = App.el("check");
          if (section && typeof section.scrollIntoView === "function") {
            section.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        });
      }
      for (const button of document.querySelectorAll(".copy-btn")) {
        button.addEventListener("click", () => this.onCopy(button));
      }
    }
  }

  onCopy(button) {
    const path = button.getAttribute("data-copy");
    const url = new URL(path, window.location.href).href;
    const original = button.textContent;
    const done = () => {
      button.textContent = this.lang === "ko" ? "복사됨 ✓" : "Copied ✓";
      window.setTimeout(() => {
        button.textContent = original;
      }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => {
        button.textContent = url;
      });
    } else {
      button.textContent = url;
    }
  }

  onCheckSubmit(event) {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    const input = App.el("check-input");
    const result = this.checkTarget(input ? input.value : "");
    if (!result.ok) {
      this.lastCheckResult = null;
      this.showCheckError(translateReason(this.lang, result.reason));
      return result;
    }
    this.lastCheckResult = result;
    this.renderCheck(result);
    return result;
  }

  onSimSubmit(event) {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    const inputEl = App.el("sim-input");
    const amountEl = App.el("sim-amount");
    const input = inputEl ? inputEl.value : "";
    const amount = amountEl ? Number(amountEl.value) : 0;
    const session = this.simulateCheckout(input, amount);
    this.lastSimulation = session;
    const log = App.el("sim-log");
    const verdictBox = App.el("sim-verdict");
    if (log) {
      log.replaceChildren();
    }
    if (verdictBox) {
      verdictBox.hidden = true;
    }
    const steps = session.steps;
    const play = (index) => {
      if (index >= steps.length) {
        this.renderSimulationVerdict(session);
        return;
      }
      const step = steps[index];
      if (log) {
        log.append(make("li", `t-${step.tag}`, step.tag === "cmd" ? `$ ${step.text}` : `› ${step.text}`));
      }
      window.setTimeout(() => play(index + 1), 320);
    };
    play(0);
    return session;
  }

  renderSimulationVerdict(session) {
    const box = App.el("sim-verdict");
    if (!box) {
      return;
    }
    const lang = this.lang;
    const t = (key, fallback) => I18N[lang]?.[key] ?? fallback;
    const result = session.result;
    box.replaceChildren();
    if (!result.ok) {
      box.append(make("strong", "", "REFUSED"), make("span", "", ` — ${result.reason}`));
      box.hidden = false;
      return;
    }
    const verdict = verdictFor(result.score);
    const line = session.blocked
      ? t("sim.verdict.blocked", "Payment halted before it was sent.")
      : result.score >= 35
        ? t("sim.verdict.warn", "The agent asks the user to confirm before paying.")
        : t("sim.verdict.low", "No block. A low score is not proof of safety.");
    box.append(
      make("strong", "", `${t("sim.verdict.title", "Agent verdict")}: ${verdict.id} ${result.score}/100`),
      make("span", "", ` — ${line}`),
    );
    box.hidden = false;
  }

  onReportSubmit(event) {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    const targetEl = App.el("report-target");
    const categoryEl = App.el("report-category");
    const summaryEl = App.el("report-summary");
    const indicatorsEl = App.el("report-indicators");
    const indicators = indicatorsEl && indicatorsEl.value.trim()
      ? indicatorsEl.value.split(",").map((item) => item.trim()).filter(Boolean)
      : [];
    const args = {
      target: targetEl ? targetEl.value : "",
      category: categoryEl ? categoryEl.value : "",
      summary: summaryEl ? summaryEl.value : "",
      indicators,
    };
    const receipt = this.addReport(args);
    const errorEl = App.el("report-error");
    const receiptEl = App.el("report-receipt");
    if (!receipt.ok) {
      if (errorEl) {
        errorEl.textContent = translateReason(this.lang, receipt.reason);
        errorEl.hidden = false;
      }
      if (receiptEl) {
        receiptEl.hidden = true;
      }
      return receipt;
    }
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = "";
    }
    if (receiptEl) {
      const t = (key, fallback) => I18N[this.lang]?.[key] ?? fallback;
      receiptEl.textContent = `${t("dyn.receipt", "Report added to this tab's local ledger.")}\n${JSON.stringify(receipt, null, 2)}`;
      receiptEl.hidden = false;
    }
    return receipt;
  }
}

App.page = new App();

// Boot only in a browser. Node tests import this file and drive App.page directly.
if (typeof window !== "undefined") {
  App.page.boot();
}
