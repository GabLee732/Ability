import type {
  ActionTask,
  DifficultyLevel,
  KnowledgeItem,
  LearningPlaylist,
  PlaylistResource,
  ScheduleSlot,
  UserActivityEvent,
} from '../types/ability';

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  입문: 1,
  기초: 2,
  실전: 3,
  심화: 4,
};

/**
 * AI 큐레이션 & 블렌드:
 * 1) 기존 자료를 난이도순(입문 -> 기초 -> 실전 -> 심화)으로 정렬
 * 2) 빠진 난이도/선수 개념을 보완할 외부 무료 링크를 카탈로그에서 추천
 */
export function curateAndBlendPlaylist(
  playlist: LearningPlaylist,
  catalog: KnowledgeItem[]
): {
  updatedResources: PlaylistResource[];
  recommendedItem: KnowledgeItem | null;
  gapNotice: string;
} {
  const sorted = [...playlist.resources]
    .sort((a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty])
    .map((res, idx) => ({ ...res, order: idx + 1 }));

  const existingIds = new Set(sorted.map((r) => r.id));
  const existingDifficulties = new Set(sorted.map((r) => r.difficulty));

  // Find a same-category item from catalog that fills a missing difficulty or next step
  const candidates = catalog.filter(
    (item) => !existingIds.has(item.id) && item.category === playlist.category
  );

  let recommendedItem: KnowledgeItem | null = null;
  if (candidates.length > 0) {
    // Prefer a difficulty not yet in the playlist
    recommendedItem =
      candidates.find((c) => !existingDifficulties.has(c.difficulty)) ?? candidates[0];
  } else {
    // Fallback to any unadded item
    recommendedItem = catalog.find((item) => !existingIds.has(item.id)) ?? null;
  }

  const gapNotice = recommendedItem
    ? `난이도순(입문→심화) 정렬 완료 · 부족한 '${recommendedItem.difficulty}' 단계를 채울 무료 추천 자료 1건을 발견했습니다.`
    : '현재 플레이리스트의 모든 자료가 난이도순으로 최적화되어 있습니다.';

  return { updatedResources: sorted, recommendedItem, gapNotice };
}

/**
 * 개인화 추천 알고리즘:
 * 사용자의 클릭/재생/저장/완료 기록(UserActivityEvent)과 플레이리스트 주제를 바탕으로
 * 백그라운드 지식 카탈로그의 각 항목에 적합도 점수를 부여해 정렬합니다.
 */
export function rankKnowledgeForUser(
  catalog: KnowledgeItem[],
  events: UserActivityEvent[],
  playlists: LearningPlaylist[],
  personalizationEnabled: boolean
): (KnowledgeItem & { matchScore: number; matchReason: string })[] {
  if (!personalizationEnabled) {
    return catalog.map((item) => ({
      ...item,
      matchScore: 70,
      matchReason: '기본 커리큘럼 추천',
    }));
  }

  const categoryWeights: Record<string, number> = {};
  const tagWeights: Record<string, number> = {};

  for (const pl of playlists) {
    categoryWeights[pl.category] = (categoryWeights[pl.category] || 0) + 3;
    for (const res of pl.resources) {
      res.tags.forEach((t) => {
        tagWeights[t] = (tagWeights[t] || 0) + 1.5;
      });
    }
  }

  for (const ev of events) {
    const weight = ev.type === 'complete_task' ? 4 : ev.type === 'save' ? 3 : 1.5;
    categoryWeights[ev.category] = (categoryWeights[ev.category] || 0) + weight;
    ev.tags.forEach((t) => {
      tagWeights[t] = (tagWeights[t] || 0) + weight * 0.7;
    });
  }

  return catalog
    .map((item) => {
      const catScore = categoryWeights[item.category] || 0;
      const tagScore = item.tags.reduce((sum, t) => sum + (tagWeights[t] || 0), 0);
      const raw = Math.min(99, Math.round(62 + catScore * 4 + tagScore * 2.5));
      const matchReason =
        catScore > 0
          ? `자주 학습한 '${item.category}' 주제 기반 추천`
          : '새로운 직무 확장 블렌드';
      return {
        ...item,
        matchScore: raw,
        matchReason,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * 유연한 액션 트랙(Action Track) 생성:
 * 사용자의 가용 시간 슬롯(15분, 20분, 90분, 120분 등)에 맞춰
 * 플레이리스트 자료를 실행 가능한 과제(To-Do)로 변환합니다.
 */
export function buildActionTaskFromResource(
  playlistId: string,
  resource: PlaylistResource,
  slot: ScheduleSlot,
  requireApproval: boolean
): ActionTask {
  const duration = slot.durationMinutes;
  let instruction = '';
  let completionCriteria = '';

  if (duration <= 20) {
    instruction = `${resource.title} 핵심 요약본을 읽고, 실무에 바로 쓸 핵심 개념 1가지를 노트에 적기`;
    completionCriteria = '핵심 개념 1줄 요약 메모 저장 완료';
  } else if (duration <= 45) {
    instruction = `${resource.title}를 시청/열람하며 예제 1개를 직접 따라 해보고 결과 기록하기`;
    completionCriteria = '직접 실행한 예제 결과 또는 배운 점 2줄 기록';
  } else {
    instruction = `${resource.title} 내용을 바탕으로 미니 실습 프로젝트를 구현하고 회고 작성하기`;
    completionCriteria = '미니 실습 결과 요약 및 포트폴리오용 메모 작성';
  }

  return {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    playlistId,
    resourceId: resource.id,
    resourceTitle: resource.title,
    title: `${resource.title} 실행 과제`,
    instruction,
    completionCriteria,
    durationMinutes: duration,
    scheduledSlotLabel: slot.label,
    scheduledTimeText: `${slot.timeRange} (${duration}분)`,
    approved: !requireApproval,
    status: 'pending',
    resultMemo: '',
    createdAt: new Date().toLocaleDateString('ko-KR'),
  };
}
