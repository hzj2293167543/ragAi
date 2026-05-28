import type { AskGrounding } from "../types.js";

const STOPWORDS = new Set([
  "根据",
  "检索",
  "结果",
  "是指",
  "可以",
  "能够",
  "通过",
  "方式",
  "来",
  "完成",
  "需要",
  "具备",
  "以及",
  "等",
  "的",
  "了",
  "在",
  "与",
  "和",
  "为",
  "这",
  "那",
  "一个",
  "进行",
  "保证",
  "其",
  "还",
  "要",
  "所",
  "而",
  "也",
  "都",
  "就",
  "从",
  "对",
  "把",
  "被",
  "让",
  "向",
  "到",
  "上",
  "下",
  "中",
  "时",
  "已",
  "将",
  "会",
  "可",
  "能",
  "很",
  "更",
  "最",
  "主要",
  "通常",
  "例如",
  "比如",
  "如果",
  "因为",
  "所以",
  "但是",
  "同时",
  "此外",
  "其中",
  "包括",
  "具有",
  "作为",
  "这种",
  "什么",
  "如何",
  "怎么",
  "是否",
  "没有",
  "不是",
  "之一",
  "一种",
  "表示",
  "指",
  "用于",
  "使用",
  "提供",
  "实现",
  "帮助",
  "使得",
  "成为",
  "存在",
  "复杂",
  "任务",
  "智能体",
  "可靠性",
  "工作流",
]);

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ");
}

function contentTokens(text: string): string[] {
  const tokens = normalize(text)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));

  return [...new Set(tokens)];
}

function termAppearsInText(term: string, text: string): boolean {
  const normalizedTerm = normalize(term);
  const normalizedText = normalize(text);
  if (!normalizedTerm || normalizedTerm.length < 2) {
    return false;
  }
  return normalizedText.includes(normalizedTerm);
}

export function checkGrounding(
  answer: string,
  evidenceTexts: string[],
  retrievalTerms: string[] = [],
): Pick<AskGrounding, "isGrounded" | "warnings" | "supportedPhrases" | "missingPhrases"> {
  if (evidenceTexts.length === 0) {
    return {
      isGrounded: false,
      warnings: ["未检索到引用片段，回答无法完成支撑校验"],
      supportedPhrases: [],
      missingPhrases: [],
    };
  }

  const evidenceCorpus = normalize(evidenceTexts.join(" "));
  const evidenceTokens = contentTokens(evidenceTexts.join(" "));
  const answerTokens = contentTokens(answer);
  const coreTerms = [
    ...new Set([
      ...retrievalTerms.map((term) => normalize(term).trim()).filter((term) => term.length >= 2),
      ...evidenceTokens,
    ]),
  ];

  const supportedPhrases: string[] = [];
  const missingPhrases: string[] = [];

  for (const token of answerTokens) {
    const matched =
      termAppearsInText(token, evidenceCorpus) ||
      coreTerms.some((core) => termAppearsInText(token, core) || termAppearsInText(core, token));
    if (matched) {
      supportedPhrases.push(token);
    } else {
      missingPhrases.push(token);
    }
  }

  const retrievalHitInAnswer = retrievalTerms.some((term) => termAppearsInText(term, answer));
  const overlapRatio =
    answerTokens.length === 0 ? 1 : supportedPhrases.length / answerTokens.length;

  const isGrounded = retrievalHitInAnswer || supportedPhrases.length >= 1 || overlapRatio >= 0.15;

  const warnings: string[] = [];
  if (!isGrounded) {
    warnings.push("回答与引用内容关联较弱，可能存在离题，建议人工复核");
  }

  return {
    isGrounded,
    warnings,
    supportedPhrases,
    missingPhrases,
  };
}
