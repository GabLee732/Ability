import React, { useEffect, useState } from 'react';
import {
  Home,
  Search,
  Compass,
  Menu,
  X,
  Sparkles,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  CheckSquare,
  Award,
} from 'lucide-react';
import type {
  ActionTask,
  ConnectedAccounts,
  DifficultyLevel,
  KnowledgeItem,
  LearningPlaylist,
  MediaPlatform,
  PlaylistResource,
  PortfolioSettings,
  ScheduleSlot,
  UserAccount,
  UserActivityEvent,
  UserSettings,
} from './types/ability';
import {
  BACKGROUND_KNOWLEDGE_CATALOG,
  DEFAULT_PLAYLISTS,
  DEFAULT_SCHEDULE_SLOTS,
  DEFAULT_USER_SETTINGS,
  KNOWLEDGE_CATEGORIES,
} from './data/knowledgeCatalog';
import { buildActionTaskFromResource, curateAndBlendPlaylist } from './utils/recommendationEngine';
import { fetchLiveKnowledgeBatch, searchLiveKnowledge } from './utils/liveFeedFetcher';
import { verifyResourcePlayable } from './utils/mediaValidator';
import { playUiSound } from './utils/sound';
import { AuthGateModal } from './components/AuthGateModal';
import { Sidebar, type ActiveNav } from './components/Sidebar';
import { HomeExploreView } from './components/HomeExploreView';
import { PlaylistDetailView } from './components/PlaylistDetailView';
import { ActionTrackView } from './components/ActionTrackView';
import { PortfolioView } from './components/PortfolioView';
import { MediaPlayerModal } from './components/MediaPlayerModal';
import { SettingsModal } from './components/SettingsModal';
import { AccountSyncModal } from './components/AccountSyncModal';
import { getItemThumbnailUrl } from './utils/mediaThumbnail';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [accounts, setAccounts] = useState<UserAccount[]>(() =>
    loadJson('ability_accounts', [])
  );
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() =>
    loadJson('ability_current_user', null)
  );
  const [playlists, setPlaylists] = useState<LearningPlaylist[]>(() => {
    const saved = loadJson('ability_playlists', DEFAULT_PLAYLISTS);
    // Migrate any legacy broken sample IDs to verified playable videos
    return saved.map((pl) => ({
      ...pl,
      resources: pl.resources.map((r) => {
        if (r.id === 'k-py-1' && r.url.includes('M6kQTpIkpMA')) {
          return { ...r, ...BACKGROUND_KNOWLEDGE_CATALOG[0] };
        }
        if (r.id === 'k-py-4' && r.url === 'https://www.instagram.com/') {
          return { ...r, ...BACKGROUND_KNOWLEDGE_CATALOG[3] };
        }
        return r;
      }),
    }));
  });
  const [slots, setSlots] = useState<ScheduleSlot[]>(() =>
    loadJson('ability_slots', DEFAULT_SCHEDULE_SLOTS)
  );
  const [tasks, setTasks] = useState<ActionTask[]>(() => loadJson('ability_tasks', []));
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadJson('ability_settings', DEFAULT_USER_SETTINGS)
  );
  const [events, setEvents] = useState<UserActivityEvent[]>(() =>
    loadJson('ability_events', [])
  );
  const [portfolio, setPortfolio] = useState<PortfolioSettings>(() =>
    loadJson('ability_portfolio', {
      headline: '저장한 지식을 매일의 실행과 결과물로 증명하는 학습자',
      bio: '유튜브·아티클·강의 PDF를 커리큘럼 플레이리스트로 엮고, 가용 시간에 맞춘 실행 과제로 역량을 쌓고 있습니다.',
      shareSlug: 'ability-skill-proof',
      isPublicLinkActive: false,
      includedTaskIds: [],
    })
  );

  const [catalog, setCatalog] = useState<KnowledgeItem[]>(BACKGROUND_KNOWLEDGE_CATALOG);
  const [lastFeedUpdatedAt, setLastFeedUpdatedAt] = useState<string>('방금');
  const [isFetchingFeed, setIsFetchingFeed] = useState(false);
  const [liveSearchResults, setLiveSearchResults] = useState<KnowledgeItem[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccounts>(() =>
    loadJson('ability_connected_accounts', {
      youtube: { connected: false, handle: '' },
      instagram: { connected: false, handle: '' },
    })
  );
  const [showAccountSync, setShowAccountSync] = useState(false);

  const [activeNav, setActiveNav] = useState<ActiveNav>('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    playlists[0]?.id ?? null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [playingResource, setPlayingResource] = useState<PlaylistResource | null>(null);
  const [nowPlayingItem, setNowPlayingItem] = useState<PlaylistResource | null>(
    playlists[0]?.resources[0] ?? null
  );
  const [showSettings, setShowSettings] = useState(false);
  const [showNewPlaylistModal, setShowNewPlaylistModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [newPlTitle, setNewPlTitle] = useState('');
  const [newPlDesc, setNewPlDesc] = useState('');
  const [newPlCat, setNewPlCat] = useState<string>(KNOWLEDGE_CATEGORIES[1]);
  const [newPlCustomCat, setNewPlCustomCat] = useState('');

  useEffect(() => {
    localStorage.setItem('ability_accounts', JSON.stringify(accounts));
  }, [accounts]);
  useEffect(() => {
    localStorage.setItem('ability_current_user', JSON.stringify(currentUser));
  }, [currentUser]);
  useEffect(() => {
    localStorage.setItem('ability_playlists', JSON.stringify(playlists));
  }, [playlists]);
  useEffect(() => {
    localStorage.setItem('ability_slots', JSON.stringify(slots));
  }, [slots]);
  useEffect(() => {
    localStorage.setItem('ability_tasks', JSON.stringify(tasks));
  }, [tasks]);
  useEffect(() => {
    localStorage.setItem('ability_settings', JSON.stringify(settings));
  }, [settings]);
  useEffect(() => {
    localStorage.setItem('ability_events', JSON.stringify(events));
  }, [events]);
  useEffect(() => {
    localStorage.setItem('ability_portfolio', JSON.stringify(portfolio));
  }, [portfolio]);
  useEffect(() => {
    localStorage.setItem('ability_connected_accounts', JSON.stringify(connectedAccounts));
  }, [connectedAccounts]);

  const refreshLiveFeed = async (showNotice = false) => {
    setIsFetchingFeed(true);
    try {
      const existingIds = new Set(catalog.map((c) => c.id));
      const newItems = await fetchLiveKnowledgeBatch(existingIds);
      if (newItems.length > 0) {
        setCatalog((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          const uniqueNew = newItems.filter((n) => !seen.has(n.id));
          return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
        });
        if (showNotice) {
          showToast(`새로운 학습 자료 ${newItems.length}건이 피드에 추가되었습니다.`);
        }
      } else if (showNotice) {
        showToast('현재 추천 가능한 최신 자료가 모두 반영되어 있습니다.');
      }
      setLastFeedUpdatedAt(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }));
    } finally {
      setIsFetchingFeed(false);
    }
  };

  // Continuously discover and append new materials in the background while the site is running
  useEffect(() => {
    if (!currentUser) return;
    const initialTimer = setTimeout(() => {
      void refreshLiveFeed(false);
    }, 2500);
    const interval = setInterval(() => {
      void refreshLiveFeed(false);
    }, 45000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const trackEvent = (
    type: UserActivityEvent['type'],
    category: string,
    tags: string[]
  ) => {
    const ev: UserActivityEvent = {
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      category,
      tags,
      timestamp: new Date().toISOString(),
    };
    setEvents((prev) => [ev, ...prev].slice(0, 60));
  };

  // Live search across Wikipedia, HackerNews, and verified YouTube pool on searchQuery
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setLiveSearchResults([]);
      setIsSearchingLive(false);
      return;
    }
    setIsSearchingLive(true);
    let cancelled = false;
    const timer = setTimeout(async () => {
      const results = await searchLiveKnowledge(q);
      if (!cancelled) {
        setLiveSearchResults(results);
        setIsSearchingLive(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const handleAuthSuccess = (account: UserAccount, isNew: boolean) => {
    if (isNew) {
      setAccounts((prev) => [account, ...prev]);
    }
    setCurrentUser(account);
    setSettings((prev) => ({
      ...prev,
      general: { ...prev.general, targetRole: account.targetRole },
    }));
    playUiSound('success', settings.sound.enabled, settings.sound.volume);
    showToast(`${account.name}님, 능력(Ability)에 오신 것을 환영합니다.`);
  };

  const handleImportAccountItems = (playlistId: string, items: KnowledgeItem[]) => {
    playUiSound('success', settings.sound.enabled, settings.sound.volume);
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const existingUrls = new Set(pl.resources.map((r) => r.url));
        const newItems: PlaylistResource[] = items
          .filter((item) => !existingUrls.has(item.url))
          .map((item, idx) => ({
            ...item,
            addedAt: new Date().toLocaleDateString('ko-KR'),
            order: pl.resources.length + idx + 1,
            qaHistory: [],
          }));
        return { ...pl, resources: [...pl.resources, ...newItems] };
      })
    );
    setCatalog((prev) => {
      const seen = new Set(prev.map((p) => p.url));
      const fresh = items.filter((i) => !seen.has(i.url));
      return fresh.length > 0 ? [...fresh, ...prev] : prev;
    });
    setSelectedPlaylistId(playlistId);
    setActiveNav('playlist');
  };

  const openResourcePlayer = (res: PlaylistResource) => {
    setNowPlayingItem(res);
    setPlayingResource(res);
  };

  const stepResource = (direction: -1 | 1) => {
    const current = playingResource ?? nowPlayingItem;
    if (!current || catalog.length === 0) return;
    const idx = catalog.findIndex((c) => c.id === current.id);
    const nextIdx =
      idx === -1 ? 0 : (idx + direction + catalog.length) % catalog.length;
    handleOpenPlayFromCatalog(catalog[nextIdx]);
  };

  const handleOpenPlayFromCatalog = (item: KnowledgeItem) => {
    playUiSound('click', settings.sound.enabled, settings.sound.volume);
    trackEvent('play', item.category, item.tags);
    const existing = playlists
      .flatMap((p) => p.resources)
      .find((r) => r.id === item.id);
    openResourcePlayer(
      existing ?? {
        ...item,
        addedAt: new Date().toLocaleDateString('ko-KR'),
        order: 1,
        qaHistory: [],
      }
    );
  };

  const handleAddToPlaylist = (item: KnowledgeItem, playlistId: string) => {
    playUiSound('click', settings.sound.enabled, settings.sound.volume);
    trackEvent('save', item.category, item.tags);
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        if (pl.resources.some((r) => r.id === item.id)) {
          showToast('이미 해당 플레이리스트에 담긴 자료입니다.');
          return pl;
        }
        const newRes: PlaylistResource = {
          ...item,
          addedAt: new Date().toLocaleDateString('ko-KR'),
          order: pl.resources.length + 1,
          qaHistory: [],
        };
        showToast(`'${pl.title}'에 자료를 담았습니다.`);
        return { ...pl, resources: [...pl.resources, newRes] };
      })
    );
  };

  const handleCurateBlend = (playlistId: string) => {
    playUiSound('blend', settings.sound.enabled, settings.sound.volume);
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const { updatedResources, recommendedItem, gapNotice } = curateAndBlendPlaylist(
          pl,
          BACKGROUND_KNOWLEDGE_CATALOG
        );
        const nextResources = [...updatedResources];
        if (recommendedItem) {
          nextResources.push({
            ...recommendedItem,
            addedAt: new Date().toLocaleDateString('ko-KR'),
            order: nextResources.length + 1,
            isAiRecommended: true,
            qaHistory: [],
          });
        }
        return {
          ...pl,
          resources: nextResources,
          aiCuratedAt: new Date().toLocaleTimeString('ko-KR'),
          aiGapNotice: gapNotice,
        };
      })
    );
    showToast('AI 큐레이션 & 블렌드가 완료되었습니다.');
  };

  const handleAddCustomLink = async (
    playlistId: string,
    data: {
      title: string;
      url: string;
      platform: MediaPlatform;
      difficulty: DifficultyLevel;
      durationMinutes: number;
    }
  ): Promise<{ ok: boolean; reason?: string }> => {
    const check = await verifyResourcePlayable(data.url, data.platform);
    if (!check.playable) {
      showToast(check.reason ?? '재생/열람할 수 없는 자료입니다.');
      return { ok: false, reason: check.reason };
    }

    playUiSound('click', settings.sound.enabled, settings.sound.volume);

    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const newRes: PlaylistResource = {
          id: `custom-${Date.now()}`,
          title: data.title,
          creator: check.verifiedAuthor ?? new URL(data.url).hostname.replace('www.', ''),
          platform: data.platform,
          category: pl.category,
          difficulty: data.difficulty,
          durationMinutes: data.durationMinutes,
          url: data.url,
          embedUrl: check.embedUrl,
          thumbnailColor: 'from-[#2CFF05]/30 to-[#2D2D2D]',
          summary: [
            '실제 재생·열람 가능 여부가 검증된 공개 학습 링크입니다.',
            '원문 열기 또는 임베드 재생을 통해 학습한 뒤 메모와 과제를 기록하세요.',
          ],
          prerequisites: [],
          tags: [pl.category, data.difficulty],
          addedAt: new Date().toLocaleDateString('ko-KR'),
          order: pl.resources.length + 1,
          qaHistory: [],
        };
        trackEvent('save', pl.category, newRes.tags);
        return { ...pl, resources: [...pl.resources, newRes] };
      })
    );
    showToast('재생 가능 여부 확인 후 플레이리스트에 추가되었습니다.');
    return { ok: true };
  };

  const handleSaveNote = (resourceId: string, note: string) => {
    playUiSound('success', settings.sound.enabled, settings.sound.volume);
    setPlaylists((prev) =>
      prev.map((pl) => ({
        ...pl,
        resources: pl.resources.map((r) => (r.id === resourceId ? { ...r, note } : r)),
      }))
    );
    setPlayingResource((prev) => (prev && prev.id === resourceId ? { ...prev, note } : prev));
  };

  const handleAskAi = (resourceId: string, question: string, customAnswer?: string) => {
    playUiSound('click', settings.sound.enabled, settings.sound.volume);
    const answer =
      customAnswer ||
      `'${question}'에 대한 핵심 답변: 먼저 학습 자료의 핵심 개념을 가용 시간 단위 실행 과제로 쪼개 직접 테스트해 보세요. (이 Q&A는 성장 증명서에 자동 기록됩니다.)`;
    const newQa = {
      question,
      answer,
      createdAt: new Date().toLocaleDateString('ko-KR'),
    };
    setPlaylists((prev) =>
      prev.map((pl) => ({
        ...pl,
        resources: pl.resources.map((r) =>
          r.id === resourceId ? { ...r, qaHistory: [...r.qaHistory, newQa] } : r
        ),
      }))
    );
    setPlayingResource((prev) =>
      prev && prev.id === resourceId
        ? { ...prev, qaHistory: [...prev.qaHistory, newQa] }
        : prev
    );
  };

  const handleCreateActionTask = (playlistId: string, resource: PlaylistResource) => {
    playUiSound('success', settings.sound.enabled, settings.sound.volume);
    const enabledSlot =
      slots.find((s) => s.enabled) ?? {
        id: 'slot-default',
        label: '맞춤 학습 시간',
        timeRange: '오늘 가용 시간',
        durationMinutes: settings.general.preferredDurationMinutes,
        enabled: true,
      };
    const newTask = buildActionTaskFromResource(
      playlistId,
      resource,
      enabledSlot,
      settings.general.requireScheduleApproval
    );
    setTasks((prev) => [newTask, ...prev]);
    setActiveNav('action-track');
    setPlayingResource(null);
    showToast(`'${enabledSlot.label}(${enabledSlot.durationMinutes}분)'에 과제가 배정되었습니다.`);
  };

  const handleAutoGenerateTasks = () => {
    playUiSound('blend', settings.sound.enabled, settings.sound.volume);
    const activeSlots = slots.filter((s) => s.enabled);
    if (activeSlots.length === 0) {
      showToast('먼저 활성화된 가용 시간대를 1개 이상 선택해 주세요.');
      return;
    }
    const allResources = playlists.flatMap((pl) =>
      pl.resources.map((r) => ({ playlistId: pl.id, resource: r }))
    );
    if (allResources.length === 0) {
      showToast('플레이리스트에 자료를 먼저 담아주세요.');
      return;
    }

    const existingResourceIds = new Set(tasks.map((t) => t.resourceId));
    const candidates = allResources.filter((item) => !existingResourceIds.has(item.resource.id));
    const targetList = candidates.length > 0 ? candidates : allResources.slice(0, 2);

    const generated = targetList.slice(0, activeSlots.length).map((item, idx) => {
      const slot = activeSlots[idx % activeSlots.length];
      return buildActionTaskFromResource(
        item.playlistId,
        item.resource,
        slot,
        settings.general.requireScheduleApproval
      );
    });

    setTasks((prev) => [...generated, ...prev]);
    showToast(`가용 시간 스케줄에 맞춰 ${generated.length}개의 실행 과제가 생성되었습니다.`);
  };

  const handleUpdateTaskStatus = (
    taskId: string,
    status: ActionTask['status'],
    memo?: string
  ) => {
    if (status === 'done') {
      playUiSound('success', settings.sound.enabled, settings.sound.volume);
    } else {
      playUiSound('click', settings.sound.enabled, settings.sound.volume);
    }
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        if (status === 'done') {
          const pl = playlists.find((p) => p.id === t.playlistId);
          trackEvent('complete_task', pl?.category ?? '기타', [t.resourceTitle]);
        }
        return {
          ...t,
          status,
          resultMemo: memo !== undefined ? memo : t.resultMemo,
          completedAt:
            status === 'done' ? new Date().toLocaleDateString('ko-KR') : t.completedAt,
        };
      })
    );
  };

  const handleCreatePlaylistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlTitle.trim()) return;
    const resolvedCategory =
      newPlCat === '__custom__'
        ? newPlCustomCat.trim() || '기타'
        : newPlCat;
    const gradients = [
      'from-[#2CFF05] via-[#124a05] to-[#000000]',
      'from-[#BF00FF] via-[#3a004d] to-[#000000]',
      'from-[#2CFF05]/70 via-[#BF00FF]/40 to-[#000000]',
    ];
    const newPl: LearningPlaylist = {
      id: `pl-${Date.now()}`,
      title: newPlTitle.trim(),
      description: newPlDesc.trim() || '나만의 맞춤 학습 커리큘럼 플레이리스트',
      category: resolvedCategory,
      coverGradient: gradients[playlists.length % gradients.length],
      isPrivate: settings.privacy.defaultPrivatePlaylist,
      createdAt: new Date().toLocaleDateString('ko-KR'),
      resources: [],
    };
    setPlaylists((prev) => [newPl, ...prev]);
    setSelectedPlaylistId(newPl.id);
    setActiveNav('playlist');
    setNewPlTitle('');
    setNewPlDesc('');
    setNewPlCustomCat('');
    setShowNewPlaylistModal(false);
    playUiSound('success', settings.sound.enabled, settings.sound.volume);
    showToast(`'${newPl.title}' 플레이리스트가 생성되었습니다.`);
  };

  const handleExportData = () => {
    const payload = {
      user: currentUser,
      playlists,
      tasks,
      portfolio,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ability-learning-data.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('학습 데이터가 JSON 파일로 내보내졌습니다.');
  };

  const handleResetAllData = () => {
    setPlaylists(DEFAULT_PLAYLISTS);
    setSlots(DEFAULT_SCHEDULE_SLOTS);
    setTasks([]);
    setEvents([]);
    setShowSettings(false);
    showToast('기본 샘플 데이터로 초기화되었습니다.');
  };

  if (!currentUser) {
    return (
      <AuthGateModal existingAccounts={accounts} onAuthSuccess={handleAuthSuccess} />
    );
  }

  const activePlaylist =
    playlists.find((p) => p.id === selectedPlaylistId) ?? playlists[0] ?? null;

  const fontSizeClass =
    settings.display.fontSize === 'small'
      ? 'text-[13px]'
      : settings.display.fontSize === 'large'
      ? 'text-[16px]'
      : 'text-[14px]';

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden bg-black text-white ${fontSizeClass} ${
        settings.display.reducedMotion ? 'motion-reduce' : ''
      }`}
    >
      {/* Spotify-authentic 64px Top Bar on #000000 */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-4">
        {/* Left Cluster: Brand + Home Circle + Pill Search */}
        <div className="flex flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f1f1f] text-white md:hidden"
            aria-label="메뉴 열기"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setActiveNav('home')}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2CFF05] text-base font-black text-black md:flex"
            title="능력 (Ability)"
          >
            A
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveNav('home');
              setSearchQuery('');
              playUiSound('click', settings.sound.enabled, settings.sound.volume);
            }}
            title="홈"
            className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-full transition md:flex ${
              activeNav === 'home'
                ? 'bg-[#2a2a2a] text-white'
                : 'bg-[#1f1f1f] text-[#b3b3b3] hover:text-white'
            }`}
          >
            <Home className="h-5 w-5" />
          </button>

          {/* Spotify Pill Search Bar */}
          <div className="flex h-12 w-full max-w-[460px] items-center rounded-full bg-[#1f1f1f] px-3.5 transition focus-within:ring-2 focus-within:ring-white/80 hover:bg-[#2a2a2a]">
            <Search className="h-5 w-5 shrink-0 text-[#b3b3b3]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeNav !== 'home') setActiveNav('home');
              }}
              placeholder="어떤 지식을 학습하고 싶으세요?"
              className="mx-3 w-full bg-transparent text-sm text-white placeholder-[#b3b3b3] focus:outline-none"
            />
            <div className="h-5 w-px bg-white/15" />
            <button
              type="button"
              onClick={() => {
                setActiveNav('home');
                setSearchQuery('');
              }}
              title="전체 지식 둘러보기"
              className="ml-2.5 text-[#b3b3b3] hover:text-white"
            >
              <Compass className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Right Cluster: Clean User pill */}
        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="flex h-10 items-center gap-2 rounded-full bg-[#1f1f1f] py-1 pr-3.5 pl-1.5 text-xs font-bold text-white transition hover:bg-[#2a2a2a]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2CFF05] text-xs font-black text-black">
              {currentUser.name.slice(0, 1)}
            </span>
            <span>{currentUser.name}</span>
          </button>
        </div>
      </header>

      {/* Middle Workspace: 8px #000000 gutters between rounded #121212 panels */}
      <div className="flex min-h-0 flex-1 gap-2 px-2">
        {/* Desktop Left Library Panel */}
        <div className="hidden h-full md:block">
          <Sidebar
            activeNav={activeNav}
            selectedPlaylistId={selectedPlaylistId}
            playlists={playlists}
            user={currentUser}
            pendingTaskCount={tasks.filter((t) => t.status !== 'done').length}
            onSelectNav={(nav) => {
              setActiveNav(nav);
              playUiSound('click', settings.sound.enabled, settings.sound.volume);
            }}
            onSelectPlaylist={(id) => {
              setSelectedPlaylistId(id);
              setActiveNav('playlist');
              playUiSound('click', settings.sound.enabled, settings.sound.volume);
            }}
            onCreatePlaylist={() => setShowNewPlaylistModal(true)}
            onOpenAccountSync={() => setShowAccountSync(true)}
            onOpenSettings={() => setShowSettings(true)}
            onLogout={() => setCurrentUser(null)}
          />
        </div>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div className="relative z-10 h-full p-2">
              <Sidebar
                activeNav={activeNav}
                selectedPlaylistId={selectedPlaylistId}
                playlists={playlists}
                user={currentUser}
                pendingTaskCount={tasks.filter((t) => t.status !== 'done').length}
                onSelectNav={(nav) => {
                  setActiveNav(nav);
                  setMobileMenuOpen(false);
                }}
                onSelectPlaylist={(id) => {
                  setSelectedPlaylistId(id);
                  setActiveNav('playlist');
                  setMobileMenuOpen(false);
                }}
                onCreatePlaylist={() => {
                  setMobileMenuOpen(false);
                  setShowNewPlaylistModal(true);
                }}
                onOpenAccountSync={() => {
                  setMobileMenuOpen(false);
                  setShowAccountSync(true);
                }}
                onOpenSettings={() => {
                  setMobileMenuOpen(false);
                  setShowSettings(true);
                }}
                onLogout={() => setCurrentUser(null)}
              />
            </div>
            <div className="flex-1 bg-black/75" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Main Rounded #121212 Panel with subtle top wash */}
        <main className="min-w-0 flex-1 overflow-y-auto rounded-lg bg-gradient-to-b from-[#1f1f1f] via-[#121212] to-[#121212] px-5 py-5 sm:px-7">
            {activeNav === 'home' && (
              <HomeExploreView
                userName={currentUser.name}
                targetRole={settings.general.targetRole}
                catalog={catalog}
                playlists={playlists}
                events={events}
                personalizationEnabled={settings.privacy.personalizationEnabled}
                searchQuery={searchQuery}
                isSearchingLive={isSearchingLive}
                liveSearchResults={liveSearchResults}
                lastFeedUpdatedAt={lastFeedUpdatedAt}
                isFetchingFeed={isFetchingFeed}
                onRefreshFeed={() => void refreshLiveFeed(true)}
                onPlayItem={handleOpenPlayFromCatalog}
                onAddToPlaylist={handleAddToPlaylist}
                onOpenPlaylist={(id) => {
                  setSelectedPlaylistId(id);
                  setActiveNav('playlist');
                }}
              />
            )}

          {activeNav === 'playlist' &&
            (activePlaylist ? (
              <PlaylistDetailView
                playlist={activePlaylist}
                onCurateBlend={handleCurateBlend}
                onAddCustomLink={handleAddCustomLink}
                onTogglePrivacy={(id) =>
                  setPlaylists((prev) =>
                    prev.map((p) => (p.id === id ? { ...p, isPrivate: !p.isPrivate } : p))
                  )
                }
                onRemoveResource={(plId, resId) =>
                  setPlaylists((prev) =>
                    prev.map((p) =>
                      p.id === plId
                        ? { ...p, resources: p.resources.filter((r) => r.id !== resId) }
                        : p
                    )
                  )
                }
                onPlayResource={(res) => {
                  trackEvent('play', res.category, res.tags);
                  openResourcePlayer(res);
                }}
                onCreateActionTask={handleCreateActionTask}
              />
            ) : (
              <div className="py-16 text-center">
                <p className="text-sm font-bold text-white">아직 학습 목록이 없습니다.</p>
                <button
                  type="button"
                  onClick={() => setShowNewPlaylistModal(true)}
                  className="mt-4 h-11 rounded-full bg-[#2CFF05] px-6 text-xs font-bold text-black"
                >
                  첫 학습 목록 만들기
                </button>
              </div>
            ))}

          {activeNav === 'action-track' && (
            <ActionTrackView
              slots={slots}
              tasks={tasks}
              playlists={playlists}
              onToggleSlot={(id) =>
                setSlots((prev) =>
                  prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
                )
              }
              onAddCustomSlot={(label, timeRange, durationMinutes) =>
                setSlots((prev) => [
                  ...prev,
                  {
                    id: `slot-${Date.now()}`,
                    label,
                    timeRange,
                    durationMinutes,
                    enabled: true,
                  },
                ])
              }
              onAutoGenerateTasks={handleAutoGenerateTasks}
              onApproveTask={(id) =>
                setTasks((prev) =>
                  prev.map((t) => (t.id === id ? { ...t, approved: true } : t))
                )
              }
              onUpdateTaskStatus={handleUpdateTaskStatus}
            />
          )}

          {activeNav === 'portfolio' && (
            <PortfolioView
              user={currentUser}
              playlists={playlists}
              tasks={tasks}
              portfolio={portfolio}
              onUpdatePortfolio={setPortfolio}
            />
          )}
        </main>
      </div>

      {/* Spotify-style Bottom Bar (Now Playing / Quick Action Track & Volume) */}
      <footer className="flex h-[72px] shrink-0 items-center justify-between gap-4 bg-black px-4">
        {/* Left: Current / Last Learning Track */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {nowPlayingItem ? (
            <>
              <div
                className={`h-12 w-12 shrink-0 overflow-hidden rounded-[4px] bg-gradient-to-br ${nowPlayingItem.thumbnailColor}`}
              >
                {getItemThumbnailUrl(nowPlayingItem) && (
                  <img
                    src={getItemThumbnailUrl(nowPlayingItem)!}
                    alt={nowPlayingItem.title}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => openResourcePlayer(nowPlayingItem)}
                  className="block max-w-[220px] truncate text-left text-xs font-semibold text-white hover:underline sm:max-w-xs"
                >
                  {nowPlayingItem.title}
                </button>
                <p className="truncate text-[11px] text-[#b3b3b3]">
                  {nowPlayingItem.creator} · {nowPlayingItem.durationMinutes}분
                </p>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#b3b3b3]">재생할 학습 자료를 선택해 주세요</p>
          )}
        </div>

        {/* Center: Prev / Play / Next & Action Track */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => stepResource(-1)}
            className="hidden h-8 w-8 items-center justify-center rounded-full text-[#b3b3b3] hover:text-white sm:flex"
            title="이전 자료"
          >
            <SkipBack className="h-4 w-4 fill-current" />
          </button>
          {nowPlayingItem && (
            <button
              type="button"
              onClick={() => openResourcePlayer(nowPlayingItem)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
              title="임베드 플레이어 열기"
            >
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </button>
          )}
          <button
            type="button"
            onClick={() => stepResource(1)}
            className="hidden h-8 w-8 items-center justify-center rounded-full text-[#b3b3b3] hover:text-white sm:flex"
            title="다음 자료"
          >
            <SkipForward className="h-4 w-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('action-track')}
            className="hidden items-center gap-1.5 rounded-full bg-[#1f1f1f] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2a2a2a] sm:flex"
          >
            <CheckSquare className="h-3.5 w-3.5 text-[#2CFF05]" />
            <span>오늘의 과제 {tasks.filter((t) => t.status !== 'done').length}건</span>
          </button>
        </div>

        {/* Right: Quick Portfolio + Sound Volume */}
        <div className="hidden flex-1 items-center justify-end gap-3 sm:flex">
          <button
            type="button"
            onClick={() => setActiveNav('portfolio')}
            className="flex items-center gap-1 text-xs font-semibold text-[#b3b3b3] hover:text-white"
            title="성장 증명서"
          >
            <Award className="h-4 w-4 text-[#BF00FF]" />
            <span className="hidden lg:inline">성장 증명서</span>
          </button>
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[#b3b3b3]" />
            <input
              type="range"
              min={0}
              max={100}
              value={settings.sound.volume}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  sound: { ...prev.sound, volume: Number(e.target.value) },
                }))
              }
              className="w-20 accent-[#2CFF05]"
            />
          </div>
        </div>
      </footer>

      {/* Media Player & AI Q&A Modal */}
      {playingResource && (
        <MediaPlayerModal
          resource={playingResource}
          relatedItems={catalog.filter((c) => c.id !== playingResource.id).slice(0, 6)}
          muteOnEmbed={settings.sound.muteOnEmbed}
          volume={settings.sound.volume}
          onClose={() => setPlayingResource(null)}
          onSelectItem={handleOpenPlayFromCatalog}
          onPrev={() => stepResource(-1)}
          onNext={() => stepResource(1)}
          onSaveNote={handleSaveNote}
          onAskAi={handleAskAi}
          onCreateTask={(res) =>
            handleCreateActionTask(activePlaylist?.id ?? playlists[0]?.id ?? '', res)
          }
        />
      )}

      {/* User Tab Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={setSettings}
          onExportData={handleExportData}
          onResetAllData={handleResetAllData}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* YouTube / Instagram Account Sync Modal */}
      {showAccountSync && (
        <AccountSyncModal
          connected={connectedAccounts}
          playlists={playlists}
          onUpdateConnected={setConnectedAccounts}
          onImportItems={handleImportAccountItems}
          onClose={() => setShowAccountSync(false)}
        />
      )}

      {/* Create New Playlist Modal */}
      {showNewPlaylistModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleCreatePlaylistSubmit}
            className="w-full max-w-md space-y-4 rounded-lg bg-[#282828] p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#2CFF05]" />
              <h2 className="text-base font-bold text-white">새 커리큘럼 플레이리스트 만들기</h2>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">주제 제목</label>
              <input
                type="text"
                value={newPlTitle}
                onChange={(e) => setNewPlTitle(e.target.value)}
                placeholder="예: 3주 완성 파이썬 기초"
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">설명 (선택)</label>
              <input
                type="text"
                value={newPlDesc}
                onChange={(e) => setNewPlDesc(e.target.value)}
                placeholder="이 커리큘럼으로 달성하고 싶은 목표"
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-xs text-white focus:border-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#b3b3b3]">카테고리</label>
              <select
                value={newPlCat}
                onChange={(e) => setNewPlCat(e.target.value)}
                className="h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-xs text-white focus:border-white focus:outline-none"
              >
                {KNOWLEDGE_CATEGORIES.filter((c) => c !== '전체').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">기타 (직접 입력)</option>
              </select>
              {newPlCat === '__custom__' && (
                <input
                  type="text"
                  value={newPlCustomCat}
                  onChange={(e) => setNewPlCustomCat(e.target.value)}
                  placeholder="카테고리를 직접 입력하세요 (예: 퀀트 투자, 영상 편집)"
                  className="mt-2 h-11 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-xs text-white focus:border-white focus:outline-none"
                />
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewPlaylistModal(false)}
                className="h-10 rounded-full bg-[#1f1f1f] px-4 text-xs font-semibold text-white"
              >
                취소
              </button>
              <button
                type="submit"
                className="h-10 rounded-full bg-[#2CFF05] px-5 text-xs font-bold text-black"
              >
                만들기
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clean Spotify-style Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#2CFF05] px-5 py-2.5 text-xs font-bold text-black shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
