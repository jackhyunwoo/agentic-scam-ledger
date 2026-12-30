// AgentShield risk engine. Pure functions only: no DOM, no network, no clock.
// The page, the site actions offered to the agent runtime, and the action bridge
// shared with other agent websites all call these same functions, so a visitor
// and an AI agent always get the same answer for the same input.

/**
 * Report categories used across the ledger, the form and the tool schemas.
 */
export const CATEGORIES = [
  { id: "phishing_site", en: "Phishing site", ko: "피싱 사이트" },
  { id: "smishing", en: "Smishing text", ko: "스미싱 문자" },
  { id: "voice_phishing", en: "Voice phishing call", ko: "보이스피싱 전화" },
  { id: "fake_payment", en: "Fake payment request", ko: "가짜 결제·송금 요구" },
  { id: "investment_scam", en: "Investment scam", ko: "투자 사기" },
  { id: "job_scam", en: "Job / side-hustle scam", ko: "구인·부업 사기" },
  { id: "romance_scam", en: "Romance scam", ko: "로맨스 스캠" },
  { id: "impersonation", en: "Impersonation account", ko: "사칭 계정" },
];

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id);

export const STATUSES = [
  { id: "confirmed", en: "confirmed", ko: "확인됨" },
  { id: "probable", en: "probable", ko: "유력" },
  { id: "disputed", en: "disputed", ko: "이의 제기" },
  { id: "local", en: "local", ko: "내 신고" },
];

/**
 * Verdict bands, strongest first. A score is 0-100.
 */
export const VERDICTS = [
  {
    id: "BLOCK",
    min: 80,
    en: "BLOCK",
    ko: "차단",
    enDesc: "Strong scam signals or a ledger match. Do not click, pay or reply.",
    koDesc: "사기 신호가 강하거나 신고 기록과 일치합니다. 클릭·결제·답장하지 마세요.",
  },
  {
    id: "HIGH",
    min: 60,
    en: "HIGH RISK",
    ko: "고위험",
    enDesc: "Several scam signs together. Treat it as a scam until verified another way.",
    koDesc: "사기 신호가 여러 개 겹칩니다. 다른 경로로 확인되기 전까지 사기로 보세요.",
  },
  {
    id: "CAUTION",
    min: 35,
    en: "CAUTION",
    ko: "주의",
    enDesc: "Some scam signs. Slow down and verify through an official channel.",
    koDesc: "사기 신호가 일부 있습니다. 공식 경로로 다시 확인하세요.",
  },
  {
    id: "LOW",
    min: 15,
    en: "LOW SIGNAL",
    ko: "약한 신호",
    enDesc: "A weak sign only. This is not a clean result.",
    koDesc: "약한 신호만 있습니다. 안전하다는 뜻은 아닙니다.",
  },
  {
    id: "NO_MATCH",
    min: 0,
    en: "NO MATCH",
    ko: "기록 없음",
    enDesc: "Nothing matched. That is not proof of safety.",
    koDesc: "일치하는 신호가 없습니다. 안전하다는 뜻은 아닙니다.",
  },
];

/**
 * Domains of real brands that this engine recognizes as official. Any other
 * domain that carries one of the brand tokens below is flagged as a lookalike.
 */
const BRAND_TOKENS = [
  "kb", "shinhan", "hana", "woori", "nonghyup", "kakao", "kakaopay", "naver",
  "coupang", "samsung", "samsungcard", "hyundai", "lotte", "toss", "paypal",
  "apple", "amazon", "microsoft", "google", "hometax", "dhl", "fedex", "ups",
  "chase", "visa", "mastercard", "epost", "customs",
];

const OFFICIAL_DOMAINS = new Set([
  "kb.co.kr", "kbstar.com", "shinhan.com", "shinhancard.com", "hanabank.com",
  "wooribank.com", "nonghyup.com", "kakaobank.com", "kakao.com", "kakaopay.com",
  "naver.com", "coupang.com", "samsung.com", "samsungcard.com", "hyundai.com",
  "hyundaicard.com", "lottecard.co.kr", "toss.im", "tossbank.com", "paypal.com",
  "apple.com", "amazon.com", "microsoft.com", "google.com", "hometax.go.kr",
  "customs.go.kr", "epost.go.kr", "gov.kr", "police.go.kr", "fss.or.kr",
]);

const SENSITIVE_WORDS = [
  "login", "signin", "sign-in", "verify", "verification", "secure", "account",
  "update", "confirm", "refund", "billing", "payment", "pay", "wallet", "unlock",
  "restore", "kyc", "auth", "limit-up", "check", "safe-pay", "event", "support",
  "loan", "invest", "hiring", "parttime", "claims", "trade", "signal", "giveaway",
];

const SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "han.gl", "buly.kr", "url.kr",
  "me2.do", "vo.la", "is.gd", "cutt.ly", "rebrand.ly", "ow.ly",
]);

const RISKY_TLDS = new Set([
  "top", "xyz", "click", "zip", "mov", "loan", "gq", "tk", "cf", "ml", "buzz",
  "icu", "rest", "cam", "cfd", "ltd", "download", "racing", "win", "bid", "party",
  "trade", "stream", "men", "link", "online", "site", "live",
]);

const URGENCY = [
  "지금 바로", "즉시", "오늘 안에", "오늘만", "긴급", "마감 임박", "24시간",
  "48시간", "최종 통보", "최종 경고", "계정이 정지", "정지됩니다", "이용이 정지",
  "곧 삭제", "지금 확인", "바로 확인", "act now", "immediately", "urgent",
  "final notice", "suspended", "within 24 hours", "last chance", "expires today",
  "right now",
];

const CREDENTIAL_REQUEST = [
  "비밀번호", "인증번호", "보안카드", "카드번호", "비밀키", "복구 구문",
  "otp", "password", "verification code", "one-time code", "seed phrase",
  "recovery phrase", "cvv", "pin number", "주민등록번호", "resident number",
];

const REMOTE_ACCESS = [
  "원격 제어", "원격제어", "원격 지원", "원격지원", "팀뷰어", "애니데스크",
  "anydesk", "teamviewer", "quick assist", "화면 공유", "앱 설치", "설치해",
  "install the app", ".apk", "apk",
];

const MONEY_TRANSFER = [
  "계좌로 이체", "계좌 이체", "계좌이체", "입금하세요", "송금하세요", "송금해",
  "안전계좌", "대포통장", "현금 전달", "현금으로", "상품권", "기프트카드",
  "gift card", "wire transfer", "transfer to", "safe account", "usdt", "bitcoin",
  "crypto",
];

const GUARANTEED_RETURN = [
  "수익 보장", "원금 보장", "고수익", "리딩방", "급등", "무조건 수익",
  "확정 수익", "수익률 보장", "guaranteed return", "risk-free",
  "guaranteed profit", "double your", "no-loss", "30% weekly",
];

const ADVANCE_FEE_JOB = [
  "예치금", "보증금", "선입금", "교육비", "부업", "재택 알바", "재택알바",
  "고수익 알바", "일당", "advance fee", "deposit required", "pay to start",
  "training fee", "work from home",
];

const AUTHORITY_CLAIM = [
  "검찰", "경찰", "금융감독원", "금감원", "국세청", "홈택스", "관세청", "법원",
  "우체국", "은행 보안팀", "카드사", "police", "prosecutor", "tax office",
  "customs", "irs", "bank security", "financial supervisory", "국민은행",
  "신한은행", "우리은행", "하나은행", "농협은행", "카카오뱅크", "토스뱅크",
  "기업은행", "은행",
];

const ROMANCE_STORY = [
  "해외 파병", "파병", "해외에서 근무", "유엔", "평화유지", "선물이 막혀",
  "통관비", "stationed overseas", "peacekeeping", "package held at customs",
  "gift parcel",
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "your", "you", "this", "that", "from", "have",
  "will", "are", "was", "not", "but", "can", "all", "any", "our", "has", "had",
  "its", "into", "than", "then", "they", "them", "their", "there", "what",
  "when", "where", "which", "who", "why", "how", "please", "about", "check",
  "stage", "http", "https", "www", "com",
]);

function hasPhrase(text, phrase) {
  return text.includes(phrase);
}

function includesAny(text, phrases) {
  for (const phrase of phrases) {
    if (hasPhrase(text, phrase)) {
      return true;
    }
  }
  return false;
}

function hasWord(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`).test(text);
}

function hostParts(host) {
  return host.toLowerCase().split(/[.\-_]+/).filter(Boolean);
}

function isLookalikeBrand(host) {
  if (OFFICIAL_DOMAINS.has(host)) {
    return false;
  }
  const parts = hostParts(host);
  return BRAND_TOKENS.some((token) => parts.some((part) => part === token || (token.length >= 4 && part.includes(token))));
}

/**
 * Normalize a phone number to digits, with the Korean country code folded to 0.
 *
 * :param value: The phone number as written.
 * :return: Digits only, such as "07000000817".
 */
export function normalizePhone(value) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("82") && !digits.startsWith("820")) {
    digits = `0${digits.slice(2)}`;
  }
  return digits;
}

function normalizeDomain(value) {
  let host = String(value || "").trim().toLowerCase();
  host = host.replace(/^https?:\/\//, "").split(/[/?#]/)[0];
  host = host.replace(/^www\./, "").replace(/\.$/, "");
  return host;
}

/**
 * Pull every recognizable target out of free text: URLs, domains, emails,
 * handles, phone numbers, wallets and bank accounts.
 *
 * :param input: The text to inspect.
 * :return: An object with the cleaned text and the extracted targets.
 */
export function extractTargets(input) {
  const text = String(input ?? "");
  const lower = text.toLowerCase();

  const urls = lower.match(/https?:\/\/[^\s<>"'`]+/g) || [];
  const emails = lower.match(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/g) || [];
  const handles = lower.match(/(?<![a-z0-9._%+-])@[a-z0-9_.]{3,30}/g) || [];
  const wallets = lower.match(/\b(?:bc1[a-z0-9]{8,62}|0x[a-f0-9]{16,64})\b/g) || [];

  const hosts = [];
  for (const url of urls) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname) {
        hosts.push(parsed.hostname.toLowerCase());
      }
    } catch (error) {
      // A malformed URL is still checked through the bare-domain regex below.
    }
  }
  const bareDomains = lower.match(/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}/g) || [];
  for (const domain of bareDomains) {
    hosts.push(normalizeDomain(domain));
  }
  const domains = [...new Set(hosts.map(normalizeDomain).filter((host) => host.includes(".")))];

  const phones = [];
  const phonePattern = /(?:\+82[-.\s]?)?0\d{1,2}[-.\s]\d{3,4}[-.\s]\d{4}/g;
  let match;
  while ((match = phonePattern.exec(lower)) !== null) {
    const normalized = normalizePhone(match[0]);
    if (normalized.length >= 9) {
      phones.push(normalized);
    }
  }

  const accounts = [];
  const accountPattern = /\b\d{2,6}-\d{2,6}-\d{4,8}\b/g;
  while ((match = accountPattern.exec(lower)) !== null) {
    const value = match[0];
    if (!/^0\d{1,3}-\d{3,4}-\d{4}$/.test(value)) {
      accounts.push(value.replace(/\D/g, ""));
    }
  }

  const targets = [];
  const seen = new Set();
  const add = (type, value) => {
    const key = `${type}:${value}`;
    if (value && !seen.has(key)) {
      seen.add(key);
      targets.push({ type, value, normalized: value });
    }
  };

  for (const domain of domains) {
    add("domain", domain);
  }
  for (const email of emails) {
    add("email", email);
  }
  for (const handle of handles) {
    add("handle", handle);
  }
  for (const phone of phones) {
    add("phone", phone);
  }
  for (const wallet of wallets) {
    add("wallet", wallet);
  }
  for (const account of accounts) {
    add("account", account);
  }

  let kind = "text";
  if (urls.length > 0) {
    kind = "url";
  } else if (domains.length > 0) {
    kind = "domain";
  } else if (emails.length > 0) {
    kind = "email";
  } else if (handles.length > 0) {
    kind = "handle";
  } else if (phones.length > 0) {
    kind = "phone";
  } else if (wallets.length > 0) {
    kind = "wallet";
  } else if (accounts.length > 0) {
    kind = "account";
  }

  const urlText = [...urls, ...domains].join(" ");
  return { text, lower, urls, hosts: domains, domains, emails, handles, phones, wallets, accounts, urlText, targets, kind };
}

/**
 * Pattern rules. Each rule is one piece of evidence with a weight. The same
 * weights are shown to visitors, to agents, and in the cross-agent testimony.
 */
export const RULES = [
  {
    id: "lookalike_brand",
    group: "reputation",
    weight: 26,
    en: "Brand name inside an unrelated domain",
    ko: "브랜드 이름을 넣은 가짜 도메인",
    adviceEn: "Open the organization's official app or type its address yourself; do not use this link.",
    adviceKo: "기관의 공식 앱을 열거나 주소를 직접 입력하세요. 이 링크는 쓰지 마세요.",
    test: (ctx) => ctx.domains.some(isLookalikeBrand),
  },
  {
    id: "sensitive_path",
    group: "reputation",
    weight: 16,
    en: "Login, payment or refund words in the address",
    ko: "주소에 로그인·결제·환불 단어",
    adviceEn: "Addresses that mix a brand with login or refund words are a common phishing pattern.",
    adviceKo: "브랜드와 로그인·환불 단어를 섞은 주소는 대표적인 피싱 수법입니다.",
    test: (ctx) => SENSITIVE_WORDS.some((word) => hasWord(ctx.urlText, word)),
  },
  {
    id: "punycode_or_mixed_script",
    group: "reputation",
    weight: 22,
    en: "Domain uses punycode or mixed scripts",
    ko: "도메인이 퓨니코드이거나 문자를 섞음",
    adviceEn: "Lookalike letters can make a fake domain look like the real one.",
    adviceKo: "비슷하게 생긴 문자로 진짜 도메인처럼 보이게 만들 수 있습니다.",
    test: (ctx) => ctx.domains.some((domain) => domain.includes("xn--") || /[^\x00-\x7f]/.test(domain)),
  },
  {
    id: "ip_literal_host",
    group: "reputation",
    weight: 20,
    en: "Link points to a bare IP address",
    ko: "링크가 IP 주소로 바로 연결됨",
    adviceEn: "Legitimate banks and shops use a domain name, not a raw IP address.",
    adviceKo: "정상적인 은행·쇼핑몰은 IP 주소를 그대로 쓰지 않습니다.",
    test: (ctx) => ctx.hosts.some((host) => /^\d{1,3}(\.\d{1,3}){3}$/.test(host)),
  },
  {
    id: "shortener",
    group: "reputation",
    weight: 12,
    en: "Shortened link hides the real destination",
    ko: "단축 링크가 실제 주소를 숨김",
    adviceEn: "Expand the link or ask the sender another way before opening it.",
    adviceKo: "열기 전에 실제 주소를 확인하거나 다른 경로로 발신자에게 확인하세요.",
    test: (ctx) => ctx.hosts.some((host) => SHORTENERS.has(host)),
  },
  {
    id: "risky_tld",
    group: "reputation",
    weight: 14,
    en: "Domain uses a TLD common in abuse",
    ko: "악용에 자주 쓰이는 최상위 도메인",
    adviceEn: "This kind of domain ending is cheap and often used for short-lived scam pages.",
    adviceKo: "이런 도메인 끝자리는 값이 싸서 단기 사기 페이지에 자주 쓰입니다.",
    test: (ctx) => ctx.domains.some((host) => RISKY_TLDS.has(host.split(".").pop())),
  },
  {
    id: "http_only",
    group: "reputation",
    weight: 10,
    en: "Link is not encrypted (http)",
    ko: "링크가 암호화되지 않음(http)",
    adviceEn: "Never enter a password or card number on an http page.",
    adviceKo: "http 페이지에는 비밀번호나 카드번호를 입력하지 마세요.",
    test: (ctx) => ctx.urls.some((url) => url.startsWith("http://")),
  },
  {
    id: "userinfo_trick",
    group: "reputation",
    weight: 18,
    en: "Address hides the real host before an @ sign",
    ko: "@ 기호로 실제 주소를 숨김",
    adviceEn: "The part after the @ is the real site. The brand name before it means nothing.",
    adviceKo: "@ 뒤의 주소가 실제 사이트입니다. 앞의 브랜드 이름은 의미가 없습니다.",
    test: (ctx) => ctx.urls.some((url) => /https?:\/\/[^/\s]*@/.test(url)),
  },
  {
    id: "many_subdomains_or_hyphens",
    group: "reputation",
    weight: 10,
    en: "Unusually long host with many hyphens or subdomains",
    ko: "하이픈·하위 도메인이 많은 긴 주소",
    adviceEn: "Long hyphenated host names are often built to look official at a glance.",
    adviceKo: "하이픈이 많은 긴 주소는 한눈에 공식처럼 보이게 만들어진 경우가 많습니다.",
    test: (ctx) => ctx.hosts.some((host) => host.split(".").length >= 5 || (host.match(/-/g) || []).length >= 3),
  },
  {
    id: "urgency",
    group: "pressure",
    weight: 12,
    en: "Urgent deadline or threat",
    ko: "긴급 기한·위협 표현",
    adviceEn: "Urgency is a pressure tactic. Take a pause; real notices do not expire in minutes.",
    adviceKo: "재촉은 압박 수법입니다. 잠시 멈추세요. 진짜 안내는 몇 분 만에 만료되지 않습니다.",
    test: (ctx) => includesAny(ctx.lower, URGENCY),
  },
  {
    id: "credential_request",
    group: "payment",
    weight: 24,
    en: "Asks for a password, code or ID number",
    ko: "비밀번호·인증번호·주민번호 요구",
    adviceEn: "No bank, agency or shop will ever ask for a one-time code or password by message or call.",
    adviceKo: "은행·기관·쇼핑몰은 문자나 전화로 비밀번호나 인증번호를 절대 묻지 않습니다.",
    test: (ctx) => includesAny(ctx.lower, CREDENTIAL_REQUEST),
  },
  {
    id: "remote_access",
    group: "payment",
    weight: 20,
    en: "Asks to install a remote-control or unknown app",
    ko: "원격 제어·출처 불명 앱 설치 요구",
    adviceEn: "Never install a remote-control app because someone who contacted you asked.",
    adviceKo: "연락해 온 사람이 시켜서 원격 제어 앱을 설치하면 안 됩니다.",
    test: (ctx) => includesAny(ctx.lower, REMOTE_ACCESS),
  },
  {
    id: "money_transfer",
    group: "payment",
    weight: 18,
    en: "Pushes a transfer, gift card or crypto payment",
    ko: "계좌 이체·상품권·코인 결제 유도",
    adviceEn: "Pay only through the official service. Gift cards and crypto are never a safe payment.",
    adviceKo: "공식 서비스로만 결제하세요. 상품권과 코인은 안전한 결제 수단이 아닙니다.",
    test: (ctx) => includesAny(ctx.lower, MONEY_TRANSFER),
  },
  {
    id: "guaranteed_return",
    group: "pressure",
    weight: 22,
    en: "Promises guaranteed or risk-free profit",
    ko: "확정·보장 수익 약속",
    adviceEn: "No lawful investment guarantees a return. A signal room promising one is a scam sign.",
    adviceKo: "합법적인 투자는 수익을 보장하지 않습니다. 수익을 보장하는 리딩방은 사기 신호입니다.",
    test: (ctx) => includesAny(ctx.lower, GUARANTEED_RETURN),
  },
  {
    id: "advance_fee_job",
    group: "pressure",
    weight: 18,
    en: "Job or side hustle asks for money up front",
    ko: "부업·구인이 선입금을 요구",
    adviceEn: "A real employer pays you; it does not ask for a deposit, training fee or ID photo first.",
    adviceKo: "정상적인 일자리는 회사가 돈을 주지, 보증금·교육비·신분증 사진을 먼저 요구하지 않습니다.",
    test: (ctx) => includesAny(ctx.lower, ADVANCE_FEE_JOB),
  },
  {
    id: "authority_claim",
    group: "pressure",
    weight: 12,
    en: "Claims to be a government agency, bank or card company",
    ko: "정부 기관·은행·카드사 사칭",
    adviceEn: "Hang up and call the agency or bank on the number from its official website.",
    adviceKo: "전화를 끊고 기관·은행 공식 홈페이지에 나온 번호로 직접 전화하세요.",
    test: (ctx) => includesAny(ctx.lower, AUTHORITY_CLAIM),
  },
  {
    id: "romance_story",
    group: "pressure",
    weight: 14,
    en: "Overseas romance or parcel story",
    ko: "해외 연인·소포 스토리",
    adviceEn: "A fee to release a gift parcel is one of the most common romance scam endings.",
    adviceKo: "선물 소포를 풀기 위한 수수료 요구는 로맨스 스캠의 대표적인 마무리 수법입니다.",
    test: (ctx) => includesAny(ctx.lower, ROMANCE_STORY),
  },
];

/**
 * Find the verdict band for a 0-100 score.
 *
 * :param score: The risk score.
 * :return: The verdict object.
 */
export function verdictFor(score) {
  for (const verdict of VERDICTS) {
    if (score >= verdict.min) {
      return verdict;
    }
  }
  return VERDICTS[VERDICTS.length - 1];
}

function scoreOfReport(report) {
  const confirmations = Math.min(8, Math.floor((report.confirmations || 0) / 3));
  const disputes = Math.min(20, (report.disputes || 0) * 4);
  return Math.max(0, Math.min(100, (report.severity || 0) + confirmations - disputes));
}

function matchLedger(ctx, reports) {
  const hits = [];
  for (const report of reports || []) {
    const target = report.target || {};
    const normalized = String(target.normalized || "").toLowerCase();
    if (!normalized) {
      continue;
    }
    let via = null;
    for (const found of ctx.targets) {
      if (found.type === target.type && found.normalized === normalized) {
        via = "exact";
        break;
      }
      if (target.type === "domain" && found.type === "domain" && found.normalized.endsWith(`.${normalized}`)) {
        via = "subdomain";
        break;
      }
      if ((target.type === "phone" || target.type === "account") && found.type === target.type && found.normalized === normalized) {
        via = "exact";
        break;
      }
    }
    if (!via && ["domain", "handle", "email", "wallet"].includes(target.type) && normalized.length >= 6 && ctx.lower.includes(normalized)) {
      via = "contains";
    }
    if (!via && target.type === "phone" && ctx.phones.includes(normalized)) {
      via = "exact";
    }
    if (!via && target.type === "account" && ctx.accounts.includes(normalized)) {
      via = "exact";
    }
    if (via) {
      hits.push({ report, via, effective: scoreOfReport(report) });
    }
  }
  hits.sort((a, b) => b.effective - a.effective);
  return hits;
}

function tokenize(lower) {
  const words = lower.replace(/https?:\/\/\S+/g, " ").match(/[a-z0-9가-힣]{2,}/g) || [];
  return [...new Set(words.filter((word) => (word.length >= 3 || /[가-힣]/.test(word)) && !STOPWORDS.has(word)))];
}

function guessCategory(ctx, signalIds) {
  if (signalIds.has("guaranteed_return")) {
    return "investment_scam";
  }
  if (signalIds.has("advance_fee_job")) {
    return "job_scam";
  }
  if (signalIds.has("romance_story")) {
    return "romance_scam";
  }
  if (signalIds.has("remote_access") || signalIds.has("credential_request")) {
    return ctx.kind === "phone" ? "voice_phishing" : "phishing_site";
  }
  if (signalIds.has("authority_claim") || signalIds.has("money_transfer")) {
    return ctx.kind === "phone" ? "voice_phishing" : (/\b(문자|sms|택배|통관|범칙금)\b/.test(ctx.lower) ? "smishing" : "fake_payment");
  }
  if (ctx.kind === "phone") {
    return "voice_phishing";
  }
  if (ctx.kind === "domain" || ctx.kind === "url" || ctx.kind === "email" || ctx.kind === "handle") {
    return "phishing_site";
  }
  return null;
}

function similarReports(ctx, reports, guess, bestReport) {
  const tokens = tokenize(ctx.lower);
  const ranked = [];
  for (const report of reports || []) {
    const blob = `${report.target?.value || ""} ${report.summary || ""} ${(report.indicators || []).join(" ")}`.toLowerCase();
    const overlap = tokens.filter((token) => blob.includes(token)).length;
    let rank = overlap * 10 + (guess && report.category === guess ? 4 : 0);
    if (bestReport && report.id === bestReport.id) {
      rank += 1000;
    }
    if (rank > 0) {
      ranked.push({ report, rank });
    }
  }
  ranked.sort((a, b) => b.rank - a.rank || (b.report.severity || 0) - (a.report.severity || 0));
  return ranked.slice(0, 3).map((entry) => entry.report);
}

function buildTestimony(ctx, signals, bestHit) {
  const review = (group, agent, role, emptyNote) => {
    const own = signals.filter((signal) => signal.group === group);
    const weight = own.reduce((sum, signal) => sum + signal.weight, 0);
    let stance = "clear";
    if (weight >= 18) {
      stance = "flag";
    } else if (weight > 0) {
      stance = "watch";
    }
    const note = own.length === 0
      ? emptyNote
      : `${own.length} sign${own.length > 1 ? "s" : ""}: ${own.map((signal) => `${signal.label} (+${signal.weight})`).join(", ")}.`;
    return {
      agent,
      role,
      stance,
      confidence: weight === 0 ? 0 : Math.min(98, 25 + weight * 2),
      note,
    };
  };

  const testimony = [
    review("reputation", "PhishWatch", "URL reputation", "No domain or link signs matched."),
    review("payment", "PayGuard", "Payment behavior", "No request for codes, remote access or transfers matched."),
    review("pressure", "SocialProof", "Pressure cues", "No urgency, authority or guaranteed-profit cues matched."),
  ];

  if (bestHit) {
    const status = bestHit.report.status;
    const effective = bestHit.effective;
    testimony.push({
      agent: "LedgerKeeper",
      role: "Report match",
      stance: effective >= 60 ? "flag" : "watch",
      confidence: effective,
      note: `${bestHit.via === "exact" ? "Exact match" : "Partial match"} with sample report ${bestHit.report.id} (${bestHit.report.category}, severity ${bestHit.report.severity}, ${status}).`,
    });
  } else {
    testimony.push({
      agent: "LedgerKeeper",
      role: "Report match",
      stance: "no_match",
      confidence: 0,
      note: "No match in the bundled sample ledger.",
    });
  }
  return testimony;
}

function collectAdvice(signals, verdict, bestHit) {
  const advice = [];
  const seen = new Set();
  if (verdict.id === "BLOCK" || verdict.id === "HIGH") {
    advice.push("Stop here: do not click, call back, pay or share any code.");
  } else if (verdict.id === "CAUTION" || verdict.id === "LOW") {
    advice.push("Verify through the organization's official app or a number you looked up yourself.");
  } else {
    advice.push("No match is not proof of safety. Check the sender another way before you pay.");
  }
  seen.add(advice[0]);
  for (const signal of signals) {
    const rule = RULES.find((item) => item.id === signal.id);
    if (rule && !seen.has(rule.adviceEn)) {
      advice.push(rule.adviceEn);
      seen.add(rule.adviceEn);
    }
  }
  if (bestHit && bestHit.report.status === "disputed") {
    advice.push("This ledger entry is disputed, so its score is reduced. Treat it as unverified.");
  }
  if (bestHit) {
    advice.push("The bundled ledger is a sample of synthetic reports modeled on known scam patterns.");
  }
  return advice;
}

/**
 * Score one suspicious URL, message, phone number, handle or payment request.
 *
 * :param rawInput: The text to check.
 * :param reports: The ledger reports to match against.
 * :param now: The clock for checked_at.
 * :return: A refusal {ok:false, reason, field} or the full assessment.
 */
export function scoreInput(rawInput, reports = [], now = new Date()) {
  const input = String(rawInput ?? "").trim();
  if (input.length < 2) {
    return { ok: false, reason: "Enter at least 2 characters to check.", field: "input" };
  }
  if (input.length > 600) {
    return { ok: false, reason: "Keep the text under 600 characters.", field: "input" };
  }

  const ctx = extractTargets(input);
  const hits = matchLedger(ctx, reports);
  const bestHit = hits[0] || null;
  const bestReport = bestHit ? bestHit.report : null;

  const signals = RULES.filter((rule) => rule.test(ctx)).map((rule) => ({
    id: rule.id,
    weight: rule.weight,
    group: rule.group,
    label: rule.en,
  }));

  let ruleScore = Math.min(100, signals.reduce((sum, signal) => sum + signal.weight, 0));
  if (bestHit) {
    ruleScore = Math.min(100, ruleScore + 10);
  }
  const ledgerScore = bestHit ? bestHit.effective : 0;
  let score = Math.max(ledgerScore, ruleScore);
  if (signals.length === 0 && !bestHit) {
    score = 0;
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  const verdict = verdictFor(score);

  const signalIds = new Set(signals.map((signal) => signal.id));
  const guess = guessCategory(ctx, signalIds);
  const similar = similarReports(ctx, reports, guess, bestReport).map((report) => ({
    id: report.id,
    category: report.category,
    status: report.status,
    severity: report.severity,
    target: report.target?.value || "",
    target_type: report.target?.type || "",
    summary: report.summary || "",
  }));

  return {
    ok: true,
    input,
    checked_at: now.toISOString(),
    kind: ctx.kind,
    score,
    verdict: verdict.id,
    ledger_match: bestReport
      ? {
        id: bestReport.id,
        category: bestReport.category,
        status: bestReport.status,
        severity: bestReport.severity,
        target: bestReport.target?.value || "",
        via: bestHit.via,
        effective_score: bestHit.effective,
        summary: bestReport.summary || "",
      }
      : null,
    signals,
    testimony: buildTestimony(ctx, signals, bestHit),
    similar,
    advice: collectAdvice(signals, verdict, bestHit),
    disclaimer: "A low score is not proof that something is safe. The bundled ledger contains synthetic sample reports modeled on known scam patterns, not real victim records.",
  };
}

/**
 * Search the ledger by free text, category and minimum severity.
 *
 * :param reports: The ledger reports.
 * :param options: {query, category, min_severity, limit}.
 * :return: A refusal or {ok:true, total, returned, reports}.
 */
export function searchReports(reports = [], options = {}) {
  const query = String(options.query ?? "").trim().toLowerCase();
  const category = options.category ?? null;
  const minSeverity = options.min_severity === undefined || options.min_severity === null ? 0 : Number(options.min_severity);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 8));

  if (query.length > 200) {
    return { ok: false, reason: "Keep the search query under 200 characters.", field: "query" };
  }
  if (category !== null && !CATEGORY_IDS.includes(category)) {
    return { ok: false, reason: `Unknown category. Use one of: ${CATEGORY_IDS.join(", ")}.`, field: "category" };
  }
  if (!Number.isFinite(minSeverity) || minSeverity < 0 || minSeverity > 100) {
    return { ok: false, reason: "min_severity must be a number from 0 to 100.", field: "min_severity" };
  }

  const tokens = query.length === 0 ? [] : query.split(/\s+/).filter(Boolean);
  const matched = [];
  for (const report of reports) {
    if (category && report.category !== category) {
      continue;
    }
    if ((report.severity || 0) < minSeverity) {
      continue;
    }
    if (tokens.length > 0) {
      const blob = `${report.id} ${report.target?.value || ""} ${report.summary || ""} ${(report.indicators || []).join(" ")} ${report.category}`.toLowerCase();
      if (!tokens.every((token) => blob.includes(token))) {
        continue;
      }
    }
    matched.push(report);
  }
  matched.sort((a, b) => (b.severity || 0) - (a.severity || 0) || String(a.id).localeCompare(String(b.id)));

  return {
    ok: true,
    total: matched.length,
    returned: Math.min(limit, matched.length),
    reports: matched.slice(0, limit).map((report) => ({
      id: report.id,
      category: report.category,
      status: report.status,
      severity: report.severity,
      target: report.target?.value || "",
      target_type: report.target?.type || "",
      reported_at: report.reported_at || "",
      summary: report.summary || "",
    })),
  };
}

/**
 * Merge the bundled sample reports with the visitor's browser-local reports.
 *
 * :param baseReports: Reports from api/reports.json.
 * :param localReports: Reports the visitor added in this tab.
 * :return: One list.
 */
export function mergeReports(baseReports = [], localReports = []) {
  return [...localReports, ...baseReports];
}
