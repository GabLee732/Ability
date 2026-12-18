import type { DetailedDigest, KnowledgeItem } from '../types/ability';
import { verifyResourcePlayable } from './mediaValidator';

/**
 * 실시간 백그라운드 지식 탐색 풀 (모두 YouTube oEmbed 200 OK 검증 완료된 공개 영상)
 */
export const VERIFIED_DISCOVERY_POOL: KnowledgeItem[] = [
  {
    id: 'live-py-dsa',
    title: '파이썬 자료구조 & 알고리즘 핵심 마스터',
    creator: 'freeCodeCamp.org',
    platform: 'youtube',
    category: '파이썬·데이터 분석',
    difficulty: '실전',
    durationMinutes: 60,
    url: 'https://www.youtube.com/watch?v=pkYVOmU3MgA',
    embedUrl: 'https://www.youtube.com/embed/pkYVOmU3MgA',
    thumbnailColor: 'from-[#2CFF05]/30 to-[#121212]',
    summary: [
      '스택, 큐, 이진 탐색, 해시 테이블의 시간복잡도(Big-O)를 실전 파이썬 코드로 구현합니다.',
      '코테와 대용량 데이터 처리에서 메모리와 탐색 속도를 최적화하는 패턴을 익힙니다.',
    ],
    detailedDigest: {
      overview:
        '단순 문법을 넘어 실무 데이터 처리 속도와 코딩 테스트 역량을 결정짓는 파이썬 핵심 자료구조(리스트, 딕셔너리, 트리, 그래프)와 알고리즘(이진 탐색, 정렬, 동적 계획법)을 단계별로 다룹니다.',
      chapters: [
        {
          time: '00:00 ~ 15:00',
          title: '1. 시간복잡도(Big-O)와 이진 탐색',
          content:
            '선형 탐색 O(n)과 이진 탐색 O(log n)의 성능 차이를 실제 100만 건 데이터 기준으로 비교하고, 정렬된 배열에서 경계값 오류 없이 mid 포인터를 갱신하는 공식을 정리합니다.',
        },
        {
          time: '15:00 ~ 35:00',
          title: '2. 해시 테이블(dict/set)과 연결 리스트',
          content:
            '파이썬 딕셔너리가 O(1) 조회를 보장하는 해시 충돌 해결 원리를 이해하고, 중복 제거·빈도수 집계에 set과 collections.Counter를 활용하는 실전 패턴을 봅니다.',
        },
        {
          time: '35:00 ~ 60:00',
          title: '3. 재귀, 트리 순회, 그래프 탐색(BFS/DFS)',
          content:
            '큐(deque)를 이용한 너비 우선 탐색(BFS)으로 최단 경로 문제를 풀고, 깊이 우선 탐색(DFS)과의 메모리 트레이드오프를 비교합니다.',
        },
      ],
      keyTakeaways: [
        '탐색 빈도가 높은 데이터는 list 대신 dict 또는 set으로 변환해 O(1) 조회를 확보하세요.',
        '양방향 삽입/삭제가 필요할 때는 list.pop(0) 대신 collections.deque.popleft()를 사용합니다.',
        '재귀 함수 작성 시 반드시 종료 조건(Base Case)과 상태 변화가 수렴하는지 먼저 검증하세요.',
      ],
      practicePrompt:
        '오늘 배운 dict 해시 구조를 활용해 로그 데이터에서 가장 많이 등장한 상위 3개 키워드를 추출하는 10줄 함수를 작성해 보세요.',
    },
    prerequisites: ['파이썬 문법 기초'],
    tags: ['파이썬', '알고리즘', '자료구조', '코딩테스트'],
  },
  {
    id: 'live-ai-nn',
    title: '딥러닝과 신경망이 학습하는 원리 (신경망 & 경사하강법)',
    creator: '3Blue1Brown',
    platform: 'youtube',
    category: 'AI·프롬프트',
    difficulty: '기초',
    durationMinutes: 20,
    url: 'https://www.youtube.com/watch?v=aircAruvnKk',
    embedUrl: 'https://www.youtube.com/embed/aircAruvnKk',
    thumbnailColor: 'from-[#BF00FF]/35 to-[#121212]',
    summary: [
      '가중치(Weight), 편향(Bias), 활성화 함수가 모여 숫자를 인식하는 과정을 직관적으로 시각화합니다.',
      '역전파와 경사하강법이 손실 함수를 최소화하는 원리를 수식과 함께 이해합니다.',
    ],
    detailedDigest: {
      overview:
        '인공신경망을 블랙박스로 두지 않고, 입력층의 픽셀 값이 은닉층의 가중치 행렬 곱과 시그모이드/ReLU 활성화 함수를 거쳐 출력층 확률로 변환되는 수학적 직관을 시각적으로 풀어냅니다.',
      chapters: [
        {
          time: '00:00 ~ 06:30',
          title: '1. 뉴런과 계층(Layer) 구조의 직관',
          content:
            '28x28 손글씨 이미지(784개 뉴런)가 어떻게 엣지(선분) → 패턴 → 숫자 0~9로 추상화되는지 계층별 역할을 설명합니다.',
        },
        {
          time: '06:30 ~ 13:30',
          title: '2. 가중치·편향과 행렬 연산',
          content:
            '각 연결선의 가중치(w)는 특정 픽셀의 중요도를, 편향(b)은 뉴런이 활성화되기 위한 문턱값을 결정하며 이 전체 계산이 단 하나의 행렬 곱으로 표현됨을 보입니다.',
        },
        {
          time: '13:30 ~ 20:00',
          title: '3. 활성화 함수와 학습의 의미',
          content:
            '선형 결합만으로는 복잡한 경계를 나눌 수 없기에 ReLU나 Sigmoid 같은 비선형 활성화 함수를 도입하며, 학습이란 결국 수만 개의 파라미터를 조정하는 과정임을 정리합니다.',
        },
      ],
      keyTakeaways: [
        '신경망의 학습 = 손실 함수(Cost Function)의 값을 최소로 만드는 가중치/편향 조합 찾기.',
        '현대 딥러닝에서는 기울기 소실 문제를 줄이기 위해 Sigmoid보다 ReLU 계열을 주로 사용합니다.',
      ],
      practicePrompt:
        '오늘 본 신경망 구조에서 입력층-은닉층-출력층의 파라미터(가중치+편향) 개수를 손으로 직접 계산해 보세요.',
    },
    prerequisites: [],
    tags: ['AI', '딥러닝', '신경망', '머신러닝'],
  },
  {
    id: 'live-ux-react',
    title: '100초 만에 이해하는 React 컴포넌트와 상태 관리',
    creator: 'Fireship',
    platform: 'youtube',
    category: 'UX/UI 디자인',
    difficulty: '입문',
    durationMinutes: 15,
    url: 'https://www.youtube.com/watch?v=Tn6-PIqc4UM',
    embedUrl: 'https://www.youtube.com/embed/Tn6-PIqc4UM',
    thumbnailColor: 'from-[#2CFF05]/25 to-[#BF00FF]/25',
    summary: [
      '선언형 UI 패러다임과 Virtual DOM이 화면 갱신을 효율화하는 핵심 원리를 짚어줍니다.',
      'Props와 State의 단방향 데이터 흐름으로 예측 가능한 인터페이스를 설계합니다.',
    ],
    detailedDigest: {
      overview:
        '프론트엔드 UI 개발의 표준이 된 React의 핵심 철학(컴포넌트 재사용성, 단방향 데이터 바인딩, Hooks 기반 상태 관리)을 빠르게 조망하고, 디자이너와 개발자가 협업할 때 UI 상태를 어떻게 나누는지 정리합니다.',
      chapters: [
        {
          time: '00:00 ~ 01:00',
          title: '1. 왜 선언형 UI인가?',
          content:
            'DOM을 직접 명령형으로 수정할 때 생기는 상태 불일치 문제를 해결하기 위해, "상태(State)가 곧 화면(UI)"이라는 선언형 모델을 채택합니다.',
        },
        {
          time: '01:00 ~ 02:30',
          title: '2. Props · State · Hooks 핵심',
          content:
            '부모가 내려주는 읽기 전용 Props와 컴포넌트 내부에서 변하는 State(useState)를 구분해 컴포넌트 결합도를 낮춥니다.',
        },
      ],
      keyTakeaways: [
        'UI를 쪼갤 때는 "변경되는 상태 단위"와 "재사용 가능한 디자인 단위"를 기준으로 분리하세요.',
      ],
      practicePrompt:
        '자주 쓰는 UI 카드 1개를 골라 고정 값(Props)과 사용자 조작으로 변하는 값(State)을 목록으로 나누어 보세요.',
    },
    prerequisites: [],
    tags: ['React', 'UI', '프론트엔드', '컴포넌트'],
  },
  {
    id: 'live-ts-full',
    title: 'TypeScript 실전 타입 시스템 완벽 정리',
    creator: 'freeCodeCamp.org',
    platform: 'youtube',
    category: 'UX/UI 디자인',
    difficulty: '실전',
    durationMinutes: 60,
    url: 'https://www.youtube.com/watch?v=30LWjhZzg50',
    embedUrl: 'https://www.youtube.com/embed/30LWjhZzg50',
    thumbnailColor: 'from-[#2CFF05]/25 to-[#121212]',
    summary: [
      'Union, Narrowing, Generics를 활용해 런타임 버그를 컴파일 단계에서 사전에 차단합니다.',
      '실무 API 응답 타입을 안전하게 모델링하는 패턴을 익힙니다.',
    ],
    detailedDigest: {
      overview:
        '자바스크립트 프로젝트가 커질수록 발생하는 undefined 참조 오류와 API 스펙 불일치 문제를 TypeScript의 정적 타입 추론, 제네릭, 판별 유니온(Discriminated Union)으로 해결하는 실전 가이드입니다.',
      chapters: [
        {
          time: '00:00 ~ 20:00',
          title: '1. 인터페이스 vs 타입 별칭 & 유니온',
          content:
            '객체 확장에는 interface, 조합과 유니온에는 type을 사용하는 실무 기준과 리터럴 타입 활용법을 정리합니다.',
        },
        {
          time: '20:00 ~ 40:00',
          title: '2. 타입 좁히기(Narrowing)와 타입 가드',
          content:
            'typeof, in 연산자, 사용자 정의 타입 가드(is)를 통해 null/undefined를 안전하게 걸러내는 방법을 배웁니다.',
        },
        {
          time: '40:00 ~ 60:00',
          title: '3. 제네릭(Generics)과 유틸리티 타입',
          content:
            'Partial, Pick, Omit, Record 등 내장 유틸리티 타입으로 중복 타입 선언을 제거합니다.',
        },
      ],
      keyTakeaways: [
        'any 사용을 피하고 unknown + 타입 가드 조합으로 외부 API 응답을 검증하세요.',
      ],
      practicePrompt:
        '로딩/성공/실패 3가지 상태를 판별 유니온(status 필드 기준) 타입으로 직접 정의해 보세요.',
    },
    prerequisites: ['JavaScript 기초'],
    tags: ['TypeScript', '프론트엔드', '타입시스템'],
  },
  {
    id: 'live-fin-ted',
    title: '주식 시장과 자본 조달의 작동 원리 (TED-Ed)',
    creator: 'TED-Ed',
    platform: 'youtube',
    category: '재무·비즈니스',
    difficulty: '입문',
    durationMinutes: 15,
    url: 'https://www.youtube.com/watch?v=p7HKvqRI_Bo',
    embedUrl: 'https://www.youtube.com/embed/p7HKvqRI_Bo',
    thumbnailColor: 'from-[#BF00FF]/30 to-[#121212]',
    summary: [
      '기업이 IPO를 통해 자금을 조달하는 이유와 주가 변동이 발생하는 수요·공급 메커니즘을 설명합니다.',
      '금리·실적·시장 심리가 기업 가치 평가에 미치는 영향을 알기 쉽게 풀어냅니다.',
    ],
    detailedDigest: {
      overview:
        '창업 기업이 성장 자금을 마련하기 위해 부채(대출/채권) 대신 지분(주식)을 발행하는 이유부터, 상장 후 투자자들의 기대 심리와 거시경제 변수가 주가를 움직이는 원리까지 한눈에 정리합니다.',
      chapters: [
        {
          time: '00:00 ~ 02:00',
          title: '1. 기업 공개(IPO)와 지분 분산의 이유',
          content:
            '설립자가 회사 지분의 일부를 대중에게 공개 판매함으로써 이자 부담 없이 대규모 설비 투자와 R&D 자금을 확보하는 구조를 봅니다.',
        },
        {
          time: '02:00 ~ 04:30',
          title: '2. 주가 결정과 외부 변수의 영향',
          content:
            '원자재 가격, 경쟁사 등장, 금리 변화가 미래 현금흐름 기대치에 반영되어 매수/매도 균형을 바꾸는 과정을 설명합니다.',
        },
      ],
      keyTakeaways: [
        '주가는 현재의 자산 가치뿐 아니라 미래 이익 성장 기대치가 할인되어 반영된 결과입니다.',
      ],
      practicePrompt:
        '관심 있는 상장사 1곳을 골라 최근 분기 실적 발표 후 주가가 어떻게 반응했는지 3줄로 정리해 보세요.',
    },
    prerequisites: [],
    tags: ['주식', 'IPO', '재무', '경제'],
  },
];

/**
 * 실시간 공개 API(한국어 위키백과 REST API) + 검증된 영상 풀을 결합해
 * 앱이 실행되는 동안 계속해서 새로운 학습 자료를 백그라운드에서 가져옵니다.
 */
export async function fetchLiveKnowledgeBatch(
  existingIds: Set<string>,
  preferredCategory?: string
): Promise<KnowledgeItem[]> {
  const results: KnowledgeItem[] = [];

  // 1) 검증된 영상 풀에서 아직 노출되지 않은 관련 영상 1~2건 가져오기 (재생 가능 여부 재확인)
  const poolCandidates = VERIFIED_DISCOVERY_POOL.filter((item) => !existingIds.has(item.id));
  const prioritized = preferredCategory && preferredCategory !== '전체'
    ? [
        ...poolCandidates.filter((c) => c.category === preferredCategory),
        ...poolCandidates.filter((c) => c.category !== preferredCategory),
      ]
    : poolCandidates;

  for (const candidate of prioritized.slice(0, 2)) {
    const check = await verifyResourcePlayable(candidate.url, candidate.platform);
    if (check.playable) {
      results.push(candidate);
    }
  }

  // 2) 한국어 위키백과 랜덤 추천/주제 요약 API로 실시간 백그라운드 아티클 1건 가져오기 (CORS 지원)
  const wikiTopics = [
    { q: '데이터_분석', cat: '파이썬·데이터 분석' },
    { q: '인공지능', cat: 'AI·프롬프트' },
    { q: '재무제표', cat: '재무·비즈니스' },
    { q: '사용자_경험_디자인', cat: 'UX/UI 디자인' },
    { q: '그로스_해킹', cat: '마케팅·그로스' },
  ];
  const pick =
    wikiTopics.find((t) => t.cat === preferredCategory && !existingIds.has(`wiki-${t.q}`)) ??
    wikiTopics.find((t) => !existingIds.has(`wiki-${t.q}`));

  if (pick) {
    try {
      const resp = await fetch(
        `https://ko.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pick.q)}`
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          title?: string;
          extract?: string;
          content_urls?: { desktop?: { page?: string } };
        };
        if (data.title && data.extract) {
          const id = `wiki-${pick.q}`;
          const sentences = data.extract
            .split('. ')
            .map((s) => s.trim())
            .filter(Boolean);
          results.push({
            id,
            title: `[실시간 백과] ${data.title} 핵심 개념 정리`,
            creator: '위키백과 실시간 피드',
            platform: 'article',
            category: pick.cat,
            difficulty: '입문',
            durationMinutes: 15,
            url: data.content_urls?.desktop?.page ?? `https://ko.wikipedia.org/wiki/${pick.q}`,
            thumbnailColor: 'from-[#2CFF05]/20 to-[#1f1f1f]',
            summary: sentences.slice(0, 3).map((s) => (s.endsWith('.') ? s : `${s}.`)),
            detailedDigest: {
              overview: data.extract,
              chapters: [
                {
                  time: '섹션 1',
                  title: `${data.title} 정의 및 핵심 개념`,
                  content: sentences.slice(0, 2).join('. ') || data.extract,
                },
                {
                  time: '섹션 2',
                  title: '실무 연결 및 확장 학습 포인트',
                  content:
                    sentences.slice(2).join('. ') ||
                    `${data.title} 개념을 바탕으로 관련 유튜브 강의와 실습 과제를 이어서 수행해 보세요.`,
                },
              ],
              keyTakeaways: [
                `${data.title}의 기본 정의를 내 언어로 1문장 요약해 메모에 남겨보세요.`,
                '기초 개념을 익힌 뒤 플레이리스트의 실습 영상과 연결해 복습하세요.',
              ],
              practicePrompt: `${data.title}이 내 목표 직무에서 어떤 문제를 푸는 데 쓰이는지 메모에 2줄 적어보세요.`,
            },
            prerequisites: [],
            tags: [data.title, pick.cat, '실시간피드'],
          });
        }
      }
    } catch {
      // Ignore network errors gracefully if offline
    }
  }

  return results;
}

/**
 * 사용자가 검색란에 원하는 분야를 입력하면 즉시 위키백과(한국어), HackerNews 신뢰 아티클,
 * 그리고 검증 가능한 유튜브 강의 풀에서 관련 자료를 실시간으로 서칭해 반환합니다.
 */
export async function searchLiveKnowledge(query: string): Promise<KnowledgeItem[]> {
  const q = query.trim();
  if (!q) return [];

  const found: KnowledgeItem[] = [];

  // 0. 백엔드 프록시(/api/youtube-search)를 통한 실시간 YouTube Data API v3 검색
  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    try {
      const proxyRes = await fetch(
        `/api/youtube-search?q=${encodeURIComponent(q)}&maxResults=6`
      );
      if (proxyRes.ok) {
        const proxyData = (await proxyRes.json()) as {
          configured?: boolean;
          items?: KnowledgeItem[];
        };
        if (proxyData.configured && Array.isArray(proxyData.items)) {
          for (const ytItem of proxyData.items) {
            found.push(ytItem);
          }
        }
      }
    } catch {
      // Proxy offline or unavailable; fall back to local verified pool + web search
    }
  }

  // 1. 한국어 위키백과 실시간 검색 API (CORS 지원)
  try {
    const wikiRes = await fetch(
      `https://ko.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        q
      )}&srlimit=4&format=json&origin=*`
    );
    if (wikiRes.ok) {
      const data = (await wikiRes.json()) as {
        query?: {
          search?: { pageid: number; title: string; snippet: string }[];
        };
      };
      const items = data.query?.search ?? [];
      for (const s of items) {
        const cleanSnippet = s.snippet.replace(/<[^>]+>/g, '').trim();
        found.push({
          id: `search-wiki-${s.pageid}`,
          title: `[웹 백과] ${s.title}`,
          creator: '위키백과 실시간 검색',
          platform: 'article',
          category: q,
          difficulty: '입문',
          durationMinutes: 15,
          url: `https://ko.wikipedia.org/wiki/${encodeURIComponent(s.title.replace(/ /g, '_'))}`,
          thumbnailColor: 'from-[#2CFF05]/25 to-[#1f1f1f]',
          summary: [
            cleanSnippet || `${s.title}에 대한 신뢰 가능한 기본 개념과 배경 정리입니다.`,
            '원문 열기 또는 AI 정리본을 통해 핵심 정의를 빠르게 파악하세요.',
          ],
          prerequisites: [],
          tags: [q, s.title, '실시간검색'],
        });
      }
    }
  } catch {
    // ignore network error
  }

  // 2. HackerNews Algolia API (글로벌 기술/비즈니스/데이터 신뢰 아티클 실시간 검색)
  try {
    const hnRes = await fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
        q
      )}&tags=story&hitsPerPage=3`
    );
    if (hnRes.ok) {
      const hnData = (await hnRes.json()) as {
        hits?: { objectID: string; title?: string; url?: string; author?: string; points?: number }[];
      };
      for (const hit of hnData.hits ?? []) {
        if (!hit.url || !hit.title) continue;
        found.push({
          id: `search-hn-${hit.objectID}`,
          title: hit.title,
          creator: `${new URL(hit.url).hostname.replace('www.', '')} (추천 ${hit.points ?? 0})`,
          platform: 'article',
          category: q,
          difficulty: '실전',
          durationMinutes: 20,
          url: hit.url,
          thumbnailColor: 'from-[#BF00FF]/25 to-[#1f1f1f]',
          summary: [
            `'${q}' 관련 커뮤니티 검증을 거친 실무 아티클입니다.`,
            '원문 링크를 통해 심화 사례와 레퍼런스를 확인하세요.',
          ],
          prerequisites: [],
          tags: [q, '글로벌아티클', '실시간검색'],
        });
      }
    }
  } catch {
    // ignore network error
  }

  // 3. 유튜브 검증 풀에서 키워드 매칭 후 oEmbed 재생 가능 여부 최종 확인
  const lower = q.toLowerCase();
  const ytMatches = VERIFIED_DISCOVERY_POOL.filter(
    (item) =>
      item.title.toLowerCase().includes(lower) ||
      item.category.toLowerCase().includes(lower) ||
      item.tags.some((t) => t.toLowerCase().includes(lower))
  );
  for (const yt of ytMatches) {
    const check = await verifyResourcePlayable(yt.url, yt.platform);
    if (check.playable) {
      found.unshift(yt);
    }
  }

  return found;
}

/**
 * 사용자가 직접 등록한 링크나 요약이 없는 자료에 대해서도
 * 상세 정리본(DetailedDigest)을 생성해 줍니다.
 */
export function ensureDetailedDigest(item: KnowledgeItem): DetailedDigest {
  if (item.detailedDigest) return item.detailedDigest;
  return {
    overview: `${item.title} (${item.creator}) 자료의 핵심 내용을 학습 목적에 맞게 구조화한 정리본입니다. ${item.summary.join(' ')}`,
    chapters: item.summary.map((line, idx) => ({
      time: `파트 ${idx + 1}`,
      title: `핵심 포인트 ${idx + 1}`,
      content: `${line} — 이 단계에서는 원문 예시를 그대로 따라 해보고 자신의 학습 메모에 핵심 키워드를 남기는 것이 효과적입니다.`,
    })),
    keyTakeaways: [
      ...item.summary,
      '학습 직후 15분~1시간 단위 실행 과제로 전환해 직접 결과물을 남겨보세요.',
    ],
    practicePrompt: `${item.title}에서 배운 내용 중 오늘 바로 적용할 수 있는 1가지를 선택해 메모에 기록해 보세요.`,
  };
}
