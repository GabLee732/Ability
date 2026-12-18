import type { DetailedDigest, PlaylistResource } from '../types/ability';
import type { SubtitleCue } from './pdfGenerator';

export interface StudyConcept {
  term: string;
  definition: string;
  timestamp: string;
}

export interface StudyWorkflowStep {
  stepNumber: number;
  title: string;
  detail: string;
  timestamp: string;
}

export interface StructuredStudyGuide {
  concepts: StudyConcept[];
  theories: { title: string; explanation: string; timestamp: string }[];
  workflowSteps: StudyWorkflowStep[];
  practicalUsages: { context: string; detail: string; timestamp: string }[];
  reviewQuestions: { question: string; hint: string }[];
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

function cleanStudySentence(text: string): string {
  return text
    .replace(/^(자,|그럼|이제|그래서|그런데|먼저|사실|네,|어,)\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 영상의 실제 발화 자막(원문 + 한국어 번역)과 심층 챕터를 분석해
 * 단순 줄거리 요약이 아닌, 실제 공부에 바로 쓸 수 있는
 * [개념 정의 / 핵심 이론·원리 / 단계별 진행방식 / 실전 사용법 / 복습 퀴즈]로 구조화합니다.
 */
export function synthesizeStudyGuide(
  resource: PlaylistResource,
  digest: DetailedDigest,
  cues: SubtitleCue[]
): StructuredStudyGuide {
  const concepts: StudyConcept[] = [];
  const theories: { title: string; explanation: string; timestamp: string }[] = [];
  const workflowSteps: StudyWorkflowStep[] = [];
  const practicalUsages: { context: string; detail: string; timestamp: string }[] = [];
  const seenText = new Set<string>();

  for (const cue of cues) {
    const ko = cleanStudySentence(cue.translated || cue.original);
    const en = cue.original.toLowerCase();
    const ts = fmtTime(cue.start);
    if (!ko || ko.length < 10 || seenText.has(ko)) continue;

    // 1) 개념 정의 탐지 (예: "~란", "~이라고 합니다", "~을 의미", "is a", "called", "consists of")
    const defMatch =
      ko.match(/^([가-힣a-zA-Z0-9\s\-]{2,22})(?:은|는|이란|란)\s+(.{12,})$/) ||
      ko.match(/([가-힣a-zA-Z0-9\s\-]{2,20})(?:이라고|라고)\s*(?:합니다|부릅니다|불립니다)/);
    if (
      defMatch ||
      /called |is basically |is a |refers to |consists of |contains /i.test(en)
    ) {
      seenText.add(ko);
      let term = defMatch?.[1]?.trim() || '';
      if (!term) {
        const words = ko.split(' ').slice(0, 3).join(' ');
        term = words.replace(/[은는이가을를]$/, '');
      }
      concepts.push({
        term: term || '핵심 개념',
        definition: ko,
        timestamp: ts,
      });
      continue;
    }

    // 2) 진행 방식 / 단계별 프로세스 탐지
    if (
      /(첫째|둘째|셋째|먼저|그 다음|다음으로|이후|마지막으로|생성|검증|계산|추가|연결|실행|단계|만들|변경|바뀌)/.test(
        ko
      ) ||
      /(first|next|then|step|once|when a|added to|verify|calculate|create)/i.test(en)
    ) {
      if (workflowSteps.length < 10) {
        seenText.add(ko);
        workflowSteps.push({
          stepNumber: workflowSteps.length + 1,
          title: `단계 ${workflowSteps.length + 1}`,
          detail: ko,
          timestamp: ts,
        });
        continue;
      }
    }

    // 3) 실전 사용법 / 적용 사례 탐지
    if (
      /(예를 들어|사용|활용|적용|실제|가능|해결|장점|단점|주의|방지|완화|보안|계약|투표|기록|저장)/.test(
        ko
      ) ||
      /(for example|used for|can be used|mitigate|prevent|solve|smart contract|practice)/i.test(
        en
      )
    ) {
      if (practicalUsages.length < 8) {
        seenText.add(ko);
        practicalUsages.push({
          context: '실전 적용 · 활용 사례',
          detail: ko,
          timestamp: ts,
        });
        continue;
      }
    }

    // 4) 핵심 이론 및 작동 원리 탐지
    if (
      /(때문|원리|구조|방식|메커니즘|이유|작동|의미|합의|분산|네트워크|알고리즘|규칙|조건)/.test(
        ko
      ) ||
      /(because|mechanism|work|network|consensus|hash|rule|how )/i.test(en)
    ) {
      if (theories.length < 8) {
        seenText.add(ko);
        theories.push({
          title: '핵심 원리 및 메커니즘',
          explanation: ko,
          timestamp: ts,
        });
      }
    }
  }

  // Fallback / enrichment from digest chapters if cues are scarce or non-caption video
  if (concepts.length < 3) {
    for (const ch of digest.chapters) {
      concepts.push({
        term: ch.title.replace(/^\d+\.\s*/, ''),
        definition: ch.content,
        timestamp: ch.time,
      });
    }
  }

  if (theories.length < 2) {
    for (const ch of digest.chapters) {
      theories.push({
        title: ch.title,
        explanation: ch.content,
        timestamp: ch.time,
      });
    }
  }

  if (workflowSteps.length < 2) {
    digest.chapters.forEach((ch, idx) => {
      workflowSteps.push({
        stepNumber: idx + 1,
        title: ch.title.replace(/^\d+\.\s*/, ''),
        detail: ch.content,
        timestamp: ch.time,
      });
    });
  }

  if (practicalUsages.length === 0) {
    for (const point of digest.keyTakeaways) {
      practicalUsages.push({
        context: '실무 적용 포인트',
        detail: point,
        timestamp: '핵심',
      });
    }
  }

  // Generate active-recall review questions from extracted concepts & takeaways
  const reviewQuestions: { question: string; hint: string }[] = [];
  for (const c of concepts.slice(0, 3)) {
    reviewQuestions.push({
      question: `[개념 확인] '${c.term}'의 핵심 정의와 역할을 자신의 언어로 설명해 보세요.`,
      hint: c.definition,
    });
  }
  if (workflowSteps.length >= 2) {
    reviewQuestions.push({
      question: `[진행 방식] '${resource.title}'에서 설명한 핵심 동작/처리 순서를 단계별로 나열해 보세요.`,
      hint: workflowSteps
        .slice(0, 3)
        .map((s) => `${s.stepNumber}) ${s.detail}`)
        .join(' → '),
    });
  }
  reviewQuestions.push({
    question: `[실전 적용] ${digest.practicePrompt}`,
    hint: digest.keyTakeaways[0] || digest.overview,
  });

  return {
    concepts: concepts.slice(0, 10),
    theories: theories.slice(0, 8),
    workflowSteps: workflowSteps.slice(0, 10),
    practicalUsages: practicalUsages.slice(0, 8),
    reviewQuestions: reviewQuestions.slice(0, 5),
  };
}
