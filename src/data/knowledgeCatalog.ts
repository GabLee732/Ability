import type { KnowledgeItem, LearningPlaylist, ScheduleSlot, UserSettings } from '../types/ability';

export const KNOWLEDGE_CATEGORIES = [
  '전체',
  '파이썬·데이터 분석',
  '재무·비즈니스',
  'UX/UI 디자인',
  'AI·프롬프트',
  '마케팅·그로스',
  '커리어·면접',
] as const;

export const BACKGROUND_KNOWLEDGE_CATALOG: KnowledgeItem[] = [
  {
    id: 'k-py-1',
    title: '파이썬 변수, 리스트, 반복문 핵심 입문 (Python for Beginners)',
    creator: 'Programming with Mosh',
    platform: 'youtube',
    category: '파이썬·데이터 분석',
    difficulty: '입문',
    durationMinutes: 60,
    url: 'https://www.youtube.com/watch?v=kqtD5dpn9C8',
    embedUrl: 'https://www.youtube.com/embed/kqtD5dpn9C8',
    thumbnailColor: 'from-[#2CFF05]/30 to-[#2D2D2D]',
    summary: [
      '변수는 값을 담는 이름표이며, 리스트는 여러 데이터를 순서대로 묶는 기본 자료구조입니다.',
      'for 반복문을 사용하면 리스트 안의 데이터를 하나씩 꺼내 일괄 처리할 수 있습니다.',
      '조건문(if)과 결합하면 데이터 필터링의 기초 패턴이 완성됩니다.',
    ],
    detailedDigest: {
      overview:
        '파이썬 입문자가 가장 먼저 익혀야 하는 변수, 문자열, 리스트, 조건문, 반복문, 함수의 핵심 문법을 1시간 안에 실전 예제 중심으로 정리한 강의입니다. 데이터 분석과 자동화 스크립트 작성의 기초 체력을 다집니다.',
      chapters: [
        {
          time: '00:00 ~ 18:00',
          title: '1. 변수, 자료형, 입력과 형변환',
          content:
            '정수(int), 실수(float), 문자열(str), 불리언(bool)의 차이를 이해하고 input()으로 받은 문자열을 int()/float()로 안전하게 변환해 연산하는 패턴을 익힙니다.',
        },
        {
          time: '18:00 ~ 38:00',
          title: '2. 조건문(if/elif/else)과 리스트(List)',
          content:
            '인덱싱·슬라이싱으로 리스트의 특정 구간을 추출하고 append, insert, remove 메서드로 데이터를 동적으로 관리합니다.',
        },
        {
          time: '38:00 ~ 60:00',
          title: '3. for/while 반복문과 range()',
          content:
            '리스트의 모든 원소를 순회하며 조건에 맞는 값만 필터링해 새 리스트에 담는 데이터 전처리 기초 패턴을 실습합니다.',
        },
      ],
      keyTakeaways: [
        '문자열과 숫자를 +로 연결할 때는 반드시 str() 변환이나 f-string(f"{val}")을 사용하세요.',
        '리스트 슬라이싱 list[start:end]에서 end 인덱스는 포함되지 않습니다.',
        '반복문 + 조건문 조합이 이후 Pandas 필터링 문법의 논리적 기반이 됩니다.',
      ],
      practicePrompt:
        '1부터 50까지의 숫자 중 3의 배수만 리스트에 담아 출력하는 파이썬 코드를 5줄 이내로 작성해 보세요.',
    },
    prerequisites: [],
    tags: ['파이썬', '문법', '입문', '자료구조'],
  },
  {
    id: 'k-py-2',
    title: 'Pandas DataFrame으로 CSV 데이터 10분 만에 다루기',
    creator: '데이터리안',
    platform: 'youtube',
    category: '파이썬·데이터 분석',
    difficulty: '기초',
    durationMinutes: 20,
    url: 'https://www.youtube.com/watch?v=vmEHCJofslg',
    embedUrl: 'https://www.youtube.com/embed/vmEHCJofslg',
    thumbnailColor: 'from-[#BF00FF]/30 to-[#2D2D2D]',
    summary: [
      'pd.read_csv()로 외부 데이터를 불러오고 head(), info()로 구조를 즉시 파악합니다.',
      '결측치(NaN) 확인 및 dropna/fillna로 데이터 정제 기초를 수행합니다.',
      'groupby() 집계로 카테고리별 평균과 합계를 1줄로 계산합니다.',
    ],
    detailedDigest: {
      overview:
        '데이터 분석 실무에서 엑셀을 대체하는 파이썬 Pandas 라이브러리의 핵심 워크플로우(데이터 로드 → 탐색 → 필터링 → 정렬 → 결측치 처리 → 그룹 집계 → CSV 저장)를 실제 포켓몬/판매 데이터셋으로 시연하는 튜토리얼입니다.',
      chapters: [
        {
          time: '00:00 ~ 07:00',
          title: '1. 데이터 불러오기 및 기본 탐색',
          content:
            'pd.read_csv() / read_excel()로 파일을 읽고 df.head(), df.columns, df.describe()로 컬럼 타입과 기초 통계량을 즉시 확인합니다.',
        },
        {
          time: '07:00 ~ 14:00',
          title: '2. 조건 필터링(loc/iloc) 및 정렬',
          content:
            'df.loc[df["Type"] == "Fire"] 형태로 다중 조건(&, |) 필터링을 수행하고 sort_values()로 상위 N개 데이터를 추출합니다.',
        },
        {
          time: '14:00 ~ 20:00',
          title: '3. GroupBy 집계와 전처리 결과 저장',
          content:
            'df.groupby("Category").mean(numeric_only=True)로 그룹별 요약을 만들고 to_csv(..., index=False)로 깔끔하게 내보냅니다.',
        },
      ],
      keyTakeaways: [
        '다중 조건 필터링 시 각 조건을 반드시 소괄호 ()로 묶고 and/or 대신 & / | 연산자를 씁니다.',
        '원본 훼손을 막기 위해 df.copy()로 사본을 만든 뒤 전처리를 진행하는 습관이 중요합니다.',
      ],
      practicePrompt:
        '샘플 CSV 파일을 불러와 특정 조건으로 필터링한 뒤, 카테고리별 평균값을 구해 새 CSV로 저장해 보세요.',
    },
    prerequisites: ['파이썬 문법 기초'],
    tags: ['파이썬', 'Pandas', '데이터분석', 'CSV'],
  },
  {
    id: 'k-py-3',
    title: '실무에서 바로 쓰는 SQL + Python 코호트 리텐션 분석 노트',
    creator: '데이터 분석가 실무 아카이브',
    platform: 'article',
    category: '파이썬·데이터 분석',
    difficulty: '실전',
    durationMinutes: 45,
    url: 'https://towardsdatascience.com/',
    thumbnailColor: 'from-[#2CFF05]/20 to-[#BF00FF]/20',
    summary: [
      '코호트 분석은 가입 시점별 사용자 그룹의 잔존율 변화를 추적하는 핵심 지표입니다.',
      '첫 구매일 기준 경과 주(Week)를 계산해 피벗 테이블로 히트맵을 그립니다.',
      '이탈 구간을 식별해 온보딩 개선 가설을 세우는 데 활용합니다.',
    ],
    prerequisites: ['Pandas 기초', '집계 함수'],
    tags: ['코호트', '리텐션', '데이터분석', '포트폴리오'],
  },
  {
    id: 'k-py-4',
    title: '파이썬 데이터 분석 풀코스 (NumPy · Pandas · Matplotlib)',
    creator: 'freeCodeCamp.org',
    platform: 'youtube',
    category: '파이썬·데이터 분석',
    difficulty: '기초',
    durationMinutes: 45,
    url: 'https://www.youtube.com/watch?v=r-uOLxNrNk8',
    embedUrl: 'https://www.youtube.com/embed/r-uOLxNrNk8',
    thumbnailColor: 'from-[#BF00FF]/40 to-black',
    summary: [
      '단순 시각화 나열보다 "비즈니스 문제 정의 → 가설 → 분석 → 액션 제안" 흐름이 핵심입니다.',
      'NumPy와 Pandas로 데이터를 정제한 뒤 Matplotlib/Seaborn으로 인사이트를 시각화합니다.',
      '결과물 링크와 핵심 인사이트 3줄 요약을 포트폴리오 상단에 배치하세요.',
    ],
    prerequisites: [],
    tags: ['포트폴리오', '취업', 'Pandas', '데이터분석'],
  },
  {
    id: 'k-fin-1',
    title: '스타트업 손익계산서(P&L) & 공헌이익 15분 해부',
    creator: '재무회계 인사이트',
    platform: 'pdf',
    category: '재무·비즈니스',
    difficulty: '입문',
    durationMinutes: 25,
    url: 'https://www.kifs.or.kr/',
    thumbnailColor: 'from-[#2CFF05]/25 to-black',
    summary: [
      '매출에서 변동비를 뺀 공헌이익이 고정비를 넘어야 손익분기점(BEP)에 도달합니다.',
      '스타트업은 단기 순이익보다 공헌이익률과 CAC 회수 기간을 우선 추적합니다.',
      '매출총이익과 영업이익의 차이를 통해 판관비 구조를 읽을 수 있습니다.',
    ],
    prerequisites: [],
    tags: ['재무제표', '손익계산서', '스타트업', 'PDF'],
  },
  {
    id: 'k-fin-2',
    title: '재무·투자 핵심 원리 1시간 압축 (Finance & Investing)',
    creator: 'Big Think',
    platform: 'youtube',
    category: '재무·비즈니스',
    difficulty: '기초',
    durationMinutes: 55,
    url: 'https://www.youtube.com/watch?v=WEDIj9JBTC8',
    embedUrl: 'https://www.youtube.com/embed/WEDIj9JBTC8',
    thumbnailColor: 'from-[#BF00FF]/25 to-[#2D2D2D]',
    summary: [
      '영업활동 현금흐름이 플러스(+)이면서 투자활동이 마이너스(-)인 기업이 성장형 건전 구조입니다.',
      '흑자 도산을 막으려면 매출채권 회전일수와 재고자산 증가 속도를 점검해야 합니다.',
    ],
    prerequisites: ['손익계산서 기초'],
    tags: ['현금흐름표', '재무제표', '비즈니스'],
  },
  {
    id: 'k-ux-1',
    title: '토스·스포티파이에서 배우는 정보 계층(Hierarchy) 설계 원칙',
    creator: '프로덕트 디자인 랩',
    platform: 'article',
    category: 'UX/UI 디자인',
    difficulty: '기초',
    durationMinutes: 20,
    url: 'https://toss.tech/',
    thumbnailColor: 'from-[#2CFF05]/30 to-[#2D2D2D]',
    summary: [
      '한 화면에 하나의 핵심 행동(CTA)만 강조하고 부가 정보는 대비를 낮춥니다.',
      '카드 간 여백(8px 그리드)과 타이포그래피 크기 차이로 시선 흐름을 유도합니다.',
    ],
    prerequisites: [],
    tags: ['UX', 'UI', '정보계층', '디자인'],
  },
  {
    id: 'k-ai-1',
    title: '실무자를 위한 구조화된 프롬프트 엔지니어링 (JSON 출력 제어)',
    creator: 'AI 워크플로우 연구소',
    platform: 'youtube',
    category: 'AI·프롬프트',
    difficulty: '실전',
    durationMinutes: 60,
    url: 'https://www.youtube.com/watch?v=jC4v5AS4RIM',
    embedUrl: 'https://www.youtube.com/embed/jC4v5AS4RIM',
    thumbnailColor: 'from-[#BF00FF]/35 to-black',
    summary: [
      '역할(Role), 제약 조건(Constraints), 출력 스키마(JSON Schema)를 분리해 일관성을 확보합니다.',
      'Few-shot 예시 2~3개를 포함하면 환각을 줄이고 파싱 오류를 방지할 수 있습니다.',
    ],
    prerequisites: ['LLM 기초'],
    tags: ['AI', '프롬프트', 'JSON', '자동화'],
  },
  {
    id: 'k-mkt-1',
    title: '데이터 기반 그로스 & SQL 데이터베이스 입문',
    creator: 'freeCodeCamp.org',
    platform: 'youtube',
    category: '마케팅·그로스',
    difficulty: '입문',
    durationMinutes: 30,
    url: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
    embedUrl: 'https://www.youtube.com/embed/HXV3zeQKqGY',
    thumbnailColor: 'from-[#2CFF05]/25 to-[#BF00FF]/25',
    summary: [
      'Acquisition(획득)보다 Activation(핵심 경험 도달)과 Retention(재방문) 데이터를 SQL로 먼저 추출합니다.',
      '작은 표본(20~100명)에서도 전환율 가설과 중단 기준을 사전에 정해 실험합니다.',
    ],
    prerequisites: [],
    tags: ['마케팅', 'SQL', '그로스', '데이터'],
  },
  {
    id: 'k-car-1',
    title: '직무 전환자 면접에서 "경력 공백/비전공"을 강점으로 바꾸는 STAR 답변법',
    creator: '커리어 브릿지',
    platform: 'article',
    category: '커리어·면접',
    difficulty: '실전',
    durationMinutes: 90,
    url: 'https://brunch.co.kr/',
    thumbnailColor: 'from-[#BF00FF]/30 to-[#2D2D2D]',
    summary: [
      '이전 직무의 도메인 이해도(예: 고객지원 데이터)를 새 직무(데이터 분석)와 연결합니다.',
      '학습 과정에서 직접 만든 작은 과제와 수치화된 개선 가설을 근거로 제시합니다.',
    ],
    prerequisites: ['포트폴리오 초안'],
    tags: ['면접', '직무전환', 'STAR', '취업'],
  },
];

export const DEFAULT_SCHEDULE_SLOTS: ScheduleSlot[] = [
  { id: 'slot-1', label: '출퇴근 이동 시간', timeRange: '오전 08:20 ~ 08:40', durationMinutes: 20, enabled: true },
  { id: 'slot-2', label: '점심시간 자투리', timeRange: '오후 13:15 ~ 13:30', durationMinutes: 15, enabled: true },
  { id: 'slot-3', label: '퇴근 후 집중 학습', timeRange: '오후 20:00 ~ 21:30', durationMinutes: 90, enabled: true },
  { id: 'slot-4', label: '주말 딥워크 세션', timeRange: '토요일 오전 10:00 ~ 12:00', durationMinutes: 120, enabled: false },
];

export const DEFAULT_PLAYLISTS: LearningPlaylist[] = [
  {
    id: 'pl-python-3weeks',
    title: '3주 완성 파이썬 기초 & 데이터 분석',
    description: '직무 전환을 위해 흩어진 유튜브·릴스·아티클을 묶어 매일 15분~1시간씩 실행하는 커리큘럼',
    category: '파이썬·데이터 분석',
    coverGradient: 'from-[#2CFF05] via-[#124a05] to-[#000000]',
    isPrivate: true,
    createdAt: '2026.12.14',
    resources: [
      {
        ...BACKGROUND_KNOWLEDGE_CATALOG[0],
        addedAt: '2026.12.14',
        order: 1,
        note: '리스트 컴프리헨션 문법은 주말 집중 시간에 10문제 더 풀어보기',
        qaHistory: [
          {
            question: '리스트와 튜플의 실무 차이가 뭔가요?',
            answer: '리스트는 데이터 추가/수정이 잦은 분석 전처리에, 튜플은 변경되면 안 되는 설정값이나 좌표 묶음에 주로 사용합니다.',
            createdAt: '2026.12.15',
          },
        ],
      },
      {
        ...BACKGROUND_KNOWLEDGE_CATALOG[1],
        addedAt: '2026.12.15',
        order: 2,
        qaHistory: [],
      },
      {
        ...BACKGROUND_KNOWLEDGE_CATALOG[3],
        addedAt: '2026.12.16',
        order: 3,
        qaHistory: [],
      },
    ],
  },
  {
    id: 'pl-startup-finance',
    title: '스타트업 재무제표 읽기',
    description: '비즈니스 문해력을 높이기 위해 모은 손익계산서 PDF와 현금흐름표 영상 모음',
    category: '재무·비즈니스',
    coverGradient: 'from-[#BF00FF] via-[#3a004d] to-[#000000]',
    isPrivate: true,
    createdAt: '2026.12.15',
    resources: [
      {
        ...BACKGROUND_KNOWLEDGE_CATALOG[4],
        addedAt: '2026.12.15',
        order: 1,
        qaHistory: [],
      },
    ],
  },
];

export const DEFAULT_USER_SETTINGS: UserSettings = {
  sound: {
    enabled: true,
    volume: 65,
    muteOnEmbed: false,
  },
  display: {
    fontSize: 'medium',
    density: 'comfortable',
    reducedMotion: false,
  },
  privacy: {
    defaultPrivatePlaylist: true,
    personalizationEnabled: true,
    portfolioDefaultPublic: false,
  },
  security: {
    twoFactorMock: false,
    lastPasswordChangedAt: '2026.12.01',
  },
  general: {
    preferredDurationMinutes: 20,
    requireScheduleApproval: true,
    targetRole: '데이터 분석가 (직무 전환)',
  },
};
