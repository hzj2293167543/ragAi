export function normalize(value: string): string {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ");
}

const QUERY_PREFIXES = ["请问", "帮我", "我想知道", "想知道", "介绍一下", "介绍"];

const QUERY_SUFFIXES = [
  "是什么意思",
  "什么意思",
  "是什么",
  "什么是",
  "怎么样",
  "如何做",
  "怎么做",
  "有哪些",
  "有什么",
  "吗",
];

export function stripQuerySuffixes(query: string): string {
  let subject = normalize(query).trim();

  for (const prefix of QUERY_PREFIXES) {
    if (subject.startsWith(prefix)) {
      subject = subject.slice(prefix.length).trim();
    }
  }

  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of QUERY_SUFFIXES) {
      if (subject.endsWith(suffix)) {
        subject = subject.slice(0, -suffix.length).trim();
        changed = true;
        break;
      }
    }
  }

  return subject;
}

function tokenizeByWhitespace(value: string): string[] {
  return normalize(value)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2);
}

export function buildSearchTerms(query: string): string[] {
  const subject = stripQuerySuffixes(query);
  const terms = new Set<string>();

  for (const token of tokenizeByWhitespace(query)) {
    terms.add(token);
  }
  for (const token of tokenizeByWhitespace(subject)) {
    terms.add(token);
  }
  if (subject.length >= 2) {
    terms.add(subject);
  }

  return [...terms];
}

export function containsTerm(haystack: string, needle: string): boolean {
  const left = normalize(haystack);
  const right = normalize(needle);
  if (!right || right.length < 2) {
    return false;
  }
  return left.includes(right);
}
