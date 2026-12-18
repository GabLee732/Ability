import fs from 'node:fs';
import path from 'node:path';

export function getEnvValue(targetKey) {
  if (process.env[targetKey]) {
    return process.env[targetKey].trim();
  }
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (key === targetKey && val) {
        return val;
      }
    }
  }
  return '';
}

function formatSec(sec) {
  const m = Math.floor((sec || 0) / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor((sec || 0) % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

async function callGeminiJson(promptText) {
  const apiKey = getEnvValue('GEMINI_API_KEY');
  if (!apiKey) {
    return { configured: false, data: null };
  }
  const model = getEnvValue('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 200)}`);
  }

  const json = await resp.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return { configured: true, data: JSON.parse(rawText) };
}

async function callGeminiText(promptText) {
  const apiKey = getEnvValue('GEMINI_API_KEY');
  if (!apiKey) {
    return { configured: false, text: null };
  }
  const model = getEnvValue('GEMINI_MODEL') || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 1024,
      },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 200)}`);
  }

  const json = await resp.json();
  const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  const text = raw.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/^\s*[-*]\s+/gm, '• ');
  return { configured: true, text };
}

export async function generateAiStudyGuide({ title, creator, summary, cues }) {
  const apiKey = getEnvValue('GEMINI_API_KEY');
  if (!apiKey) {
    return { configured: false, guide: null };
  }

  const transcriptText = Array.isArray(cues) && cues.length > 0
    ? cues
        .slice(0, 140)
        .map((c) => `[${formatSec(c.start)}] ${c.translated || c.original}`)
        .join('\n')
    : (summary || []).join('\n');

  const prompt = `당신은 최고 수준의 한국어 교육 콘텐츠 정리 전문가입니다.
아래 학습 자료("${title}" / 제작자: ${creator})의 내용을 분석해, 단순 줄거리 요약이 아니라 **실제 공부에 바로 사용할 수 있는 교과서형 학습 정리본**을 반드시 유효한 JSON으로 작성하세요.

[자료 내용]
${transcriptText}

[출력 JSON 스키마 - 반드시 모든 필드를 한국어로 채울 것]
{
  "overview": "이 자료에서 다루는 전체 핵심 논지와 학습 목표 (3~4문장)",
  "concepts": [
    { "term": "핵심 개념/용어명", "definition": "개념의 정확한 정의와 역할 설명", "timestamp": "00:10" }
  ],
  "theories": [
    { "title": "핵심 이론/원리 제목", "explanation": "왜 이렇게 작동하는지 인과관계와 메커니즘 설명", "timestamp": "01:20" }
  ],
  "workflowSteps": [
    { "stepNumber": 1, "title": "단계 제목", "detail": "구체적인 진행 방식 및 처리 절차", "timestamp": "01:32" }
  ],
  "practicalUsages": [
    { "context": "실전 활용 분야/사용법", "detail": "실무 적용 방법 또는 주의사항", "timestamp": "04:10" }
  ],
  "keyTakeaways": ["실무에 바로 적용할 핵심 포인트 3~5개"],
  "practicePrompt": "학습자가 직접 해볼 수 있는 구체적인 15분~1시간 실습 과제",
  "reviewQuestions": [
    { "question": "개념/원리를 확인하는 복습 질문 4~5개", "hint": "핵심 정답 및 해설" }
  ]
}`;

  const { data } = await callGeminiJson(prompt);
  return { configured: true, guide: data };
}

export async function answerAiTutorQuestion({ title, creator, summary, cues, question, history }) {
  const apiKey = getEnvValue('GEMINI_API_KEY');
  if (!apiKey) {
    return { configured: false, answer: null };
  }

  const transcriptExcerpt = Array.isArray(cues) && cues.length > 0
    ? cues
        .slice(0, 80)
        .map((c) => `[${formatSec(c.start)}] ${c.translated || c.original}`)
        .join('\n')
    : (summary || []).join('\n');

  const prevHistory = Array.isArray(history) && history.length > 0
    ? history
        .slice(-4)
        .map((h) => `Q: ${h.question}\nA: ${h.answer}`)
        .join('\n')
    : '없음';

  const prompt = `당신은 친절하고 정확한 한국어 1:1 학습 튜터입니다.
학습 중인 자료: "${title}" (${creator})

[자료 내용 발췌]
${transcriptExcerpt}

[이전 Q&A]
${prevHistory}

[학생의 질문]
${question}

위 자료 내용과 정확한 지식을 바탕으로, 학생이 이해하기 쉽게 핵심 개념·원리·실무 적용 예시를 포함해 3~5문장으로 완전한 문장으로 답변해 주세요. 마크다운 별표(**) 기호는 사용하지 마세요.`;

  const { text } = await callGeminiText(prompt);
  return { configured: true, answer: text };
}
