export type MediaPlatform = 'youtube' | 'instagram' | 'article' | 'pdf';

export type DifficultyLevel = '입문' | '기초' | '실전' | '심화';

export type TaskStatus = 'pending' | 'active' | 'done';

export interface DetailedDigest {
  overview: string;
  chapters: { time: string; title: string; content: string }[];
  keyTakeaways: string[];
  practicePrompt: string;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  creator: string;
  platform: MediaPlatform;
  category: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  url: string;
  embedUrl?: string;
  thumbnailColor: string;
  summary: string[];
  detailedDigest?: DetailedDigest;
  prerequisites: string[];
  tags: string[];
}

export interface PlaylistResource extends KnowledgeItem {
  addedAt: string;
  order: number;
  isAiRecommended?: boolean;
  note?: string;
  qaHistory: { question: string; answer: string; createdAt: string }[];
}

export interface LearningPlaylist {
  id: string;
  title: string;
  description: string;
  category: string;
  coverGradient: string;
  isPrivate: boolean;
  createdAt: string;
  resources: PlaylistResource[];
  aiCuratedAt?: string;
  aiGapNotice?: string;
}

export interface ScheduleSlot {
  id: string;
  label: string;
  timeRange: string;
  durationMinutes: number;
  enabled: boolean;
}

export interface ActionTask {
  id: string;
  playlistId: string;
  resourceId: string;
  resourceTitle: string;
  title: string;
  instruction: string;
  completionCriteria: string;
  durationMinutes: number;
  scheduledSlotLabel: string;
  scheduledTimeText: string;
  approved: boolean;
  status: TaskStatus;
  resultMemo: string;
  createdAt: string;
  completedAt?: string;
}

export interface PortfolioSettings {
  headline: string;
  bio: string;
  shareSlug: string;
  isPublicLinkActive: boolean;
  includedTaskIds: string[];
}

export interface UserSettings {
  sound: {
    enabled: boolean;
    volume: number; // 0 to 100
    muteOnEmbed: boolean;
  };
  display: {
    fontSize: 'small' | 'medium' | 'large';
    density: 'compact' | 'comfortable';
    reducedMotion: boolean;
  };
  privacy: {
    defaultPrivatePlaylist: boolean;
    personalizationEnabled: boolean;
    portfolioDefaultPublic: boolean;
  };
  security: {
    twoFactorMock: boolean;
    lastPasswordChangedAt: string;
  };
  general: {
    preferredDurationMinutes: number; // e.g., 15, 30, 60, 90, 120
    requireScheduleApproval: boolean;
    targetRole: string;
  };
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  targetRole: string;
  createdAt: string;
}

export interface ConnectedAccounts {
  youtube: {
    connected: boolean;
    handle: string;
    lastSyncedAt?: string;
  };
  instagram: {
    connected: boolean;
    handle: string;
    lastSyncedAt?: string;
  };
}

export interface UserActivityEvent {
  id: string;
  type: 'view' | 'save' | 'complete_task' | 'play';
  category: string;
  tags: string[];
  timestamp: string;
}
