import React from 'react';
import {
  Library,
  Plus,
  Settings,
  LogOut,
  CheckSquare,
  Award,
  Lock,
  Link2,
} from 'lucide-react';
import type { LearningPlaylist, UserAccount } from '../types/ability';
import { getItemThumbnailUrl } from '../utils/mediaThumbnail';

export type ActiveNav = 'home' | 'playlist' | 'action-track' | 'portfolio';

interface SidebarProps {
  activeNav: ActiveNav;
  selectedPlaylistId: string | null;
  playlists: LearningPlaylist[];
  user: UserAccount;
  pendingTaskCount: number;
  onSelectNav: (nav: ActiveNav) => void;
  onSelectPlaylist: (id: string) => void;
  onCreatePlaylist: () => void;
  onOpenAccountSync: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  selectedPlaylistId,
  playlists,
  user,
  pendingTaskCount,
  onSelectNav,
  onSelectPlaylist,
  onCreatePlaylist,
  onOpenAccountSync,
  onOpenSettings,
  onLogout,
}) => {
  return (
    <aside className="flex h-full w-[300px] shrink-0 flex-col rounded-lg bg-[#121212] overflow-hidden">
      {/* Library Header (Spotify "내 라이브러리" + "+ 만들기") */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={() => onSelectNav('home')}
          className="flex items-center gap-2.5 text-sm font-bold text-[#b3b3b3] transition hover:text-white"
        >
          <Library className="h-5 w-5" />
          <span>내 라이브러리</span>
        </button>
        <button
          type="button"
          onClick={onCreatePlaylist}
          className="flex h-8 items-center gap-1 rounded-full bg-[#1f1f1f] px-3 text-xs font-bold text-white transition hover:bg-[#2D2D2D]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>만들기</span>
        </button>
      </div>

      {/* Quick Workspace Filter Chips */}
      <div className="flex flex-wrap gap-1.5 px-4 pb-3">
        <button
          type="button"
          onClick={() => onSelectNav('action-track')}
          className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
            activeNav === 'action-track'
              ? 'bg-white text-black'
              : 'bg-[#2a2a2a] text-white hover:bg-[#333333]'
          }`}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          <span>액션 트랙</span>
          {pendingTaskCount > 0 && (
            <span className="rounded-full bg-[#BF00FF] px-1.5 text-[10px] font-bold text-white">
              {pendingTaskCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => onSelectNav('portfolio')}
          className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
            activeNav === 'portfolio'
              ? 'bg-white text-black'
              : 'bg-[#2a2a2a] text-white hover:bg-[#333333]'
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>성장 증명서</span>
        </button>
        <button
          type="button"
          onClick={onOpenAccountSync}
          className="flex h-8 items-center gap-1.5 rounded-full bg-[#2a2a2a] px-3 text-xs font-semibold text-[#2CFF05] transition hover:bg-[#333333]"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>계정 연동</span>
        </button>
      </div>

      {/* Playlist List (Clean Spotify rows with real thumbnails) */}
      <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
        {playlists.map((pl) => {
          const isSelected = activeNav === 'playlist' && selectedPlaylistId === pl.id;
          const thumbUrl = getItemThumbnailUrl(pl.resources[0]);
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => onSelectPlaylist(pl.id)}
              className={`flex w-full items-center gap-3 rounded-md p-2 text-left transition ${
                isSelected ? 'bg-[#2a2a2a]' : 'hover:bg-[#1f1f1f]'
              }`}
            >
              <div
                className={`h-12 w-12 shrink-0 overflow-hidden rounded-[4px] bg-gradient-to-br ${pl.coverGradient}`}
              >
                {thumbUrl && (
                  <img src={thumbUrl} alt={pl.title} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm font-semibold ${
                    isSelected ? 'text-[#2CFF05]' : 'text-white'
                  }`}
                >
                  {pl.title}
                </p>
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#b3b3b3]">
                  {pl.isPrivate && <Lock className="h-3 w-3 shrink-0" />}
                  <span>커리큘럼 · 자료 {pl.resources.length}개</span>
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom-Left User Tab (Profile + Settings + Logout) */}
      <div className="mt-auto bg-[#181818] p-2.5">
        <div className="flex items-center gap-2.5 rounded-md p-1.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2CFF05] text-sm font-black text-black">
            {user.name.slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{user.name}</p>
            <p className="truncate text-[11px] text-[#b3b3b3]">{user.targetRole}</p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            title="설정 (사운드 · 화면 · 개인정보 · 보안 · 일반)"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#b3b3b3] transition hover:bg-[#2a2a2a] hover:text-white"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="로그아웃"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#b3b3b3] transition hover:bg-[#2a2a2a] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
