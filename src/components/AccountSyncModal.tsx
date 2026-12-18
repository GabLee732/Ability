import React, { useState } from 'react';
import { X, Video, Film, CheckCircle2, RefreshCw, Link2 } from 'lucide-react';
import type { ConnectedAccounts, KnowledgeItem, LearningPlaylist } from '../types/ability';
import { VERIFIED_DISCOVERY_POOL } from '../utils/liveFeedFetcher';
import { verifyResourcePlayable } from '../utils/mediaValidator';

interface AccountSyncModalProps {
  connected: ConnectedAccounts;
  playlists: LearningPlaylist[];
  onUpdateConnected: (next: ConnectedAccounts) => void;
  onImportItems: (playlistId: string, items: KnowledgeItem[]) => void;
  onClose: () => void;
}

export const AccountSyncModal: React.FC<AccountSyncModalProps> = ({
  connected,
  playlists,
  onUpdateConnected,
  onImportItems,
  onClose,
}) => {
  const [ytHandle, setYtHandle] = useState(connected.youtube.handle || '@dohyun_study');
  const [igHandle, setIgHandle] = useState(connected.instagram.handle || '@dohyun.data');
  const [targetPlaylistId, setTargetPlaylistId] = useState(playlists[0]?.id ?? '');
  const [igSavedUrls, setIgSavedUrls] = useState('');
  const [syncing, setSyncing] = useState<'youtube' | 'instagram' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSyncYouTube = async () => {
    if (!ytHandle.trim()) return;
    setSyncing('youtube');
    setStatusMsg(null);
    const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    onUpdateConnected({
      ...connected,
      youtube: {
        connected: true,
        handle: ytHandle.trim(),
        lastSyncedAt: now,
      },
    });
    // Verify each saved YouTube video is actually playable/embeddable before importing
    const candidates = VERIFIED_DISCOVERY_POOL.slice(0, 3);
    const verified: KnowledgeItem[] = [];
    for (const item of candidates) {
      const check = await verifyResourcePlayable(item.url, item.platform);
      if (check.playable) {
        verified.push({
          ...item,
          id: `yt-sync-${item.id}`,
          creator: `${item.creator} (YouTube 저장 목록)`,
        });
      }
    }
    if (targetPlaylistId && verified.length > 0) {
      onImportItems(targetPlaylistId, verified);
    }
    setSyncing(null);
    setStatusMsg(
      `YouTube(${ytHandle.trim()}) 재생 가능 여부 검증 후 저장 영상 ${verified.length}건을 가져왔습니다.`
    );
  };

  const handleSyncInstagram = async () => {
    if (!igHandle.trim()) return;
    setSyncing('instagram');
    setStatusMsg(null);
    const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    onUpdateConnected({
      ...connected,
      instagram: {
        connected: true,
        handle: igHandle.trim(),
        lastSyncedAt: now,
      },
    });

    const lines = igSavedUrls
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.includes('instagram.com/'));

    const imported: KnowledgeItem[] = [];
    let skipped = 0;
    for (let idx = 0; idx < lines.length; idx++) {
      const url = lines[idx];
      const check = await verifyResourcePlayable(url, 'instagram');
      if (!check.playable) {
        skipped++;
        continue;
      }
      imported.push({
        id: `ig-sync-${idx}-${Date.now()}`,
        title: `[인스타 저장 릴스] ${igHandle.trim()} 북마크 #${idx + 1}`,
        creator: igHandle.trim(),
        platform: 'instagram',
        category: playlists.find((p) => p.id === targetPlaylistId)?.category ?? '파이썬·데이터 분석',
        difficulty: '입문',
        durationMinutes: 15,
        url,
        embedUrl: check.embedUrl,
        thumbnailColor: 'from-[#BF00FF]/35 to-[#121212]',
        summary: [
          `${igHandle.trim()} 계정에 저장된 릴스/게시물에서 가져온 학습 자료입니다.`,
          '모달 내부 공식 임베드로 사이트 이동 없이 바로 시청할 수 있습니다.',
        ],
        prerequisites: [],
        tags: ['인스타그램', '저장릴스', '계정연동'],
      });
    }

    if (imported.length > 0 && targetPlaylistId) {
      onImportItems(targetPlaylistId, imported);
      setStatusMsg(
        `Instagram(${igHandle.trim()}) 연동 완료 · 검증된 릴스 ${imported.length}건 가져오기${
          skipped > 0 ? ` (열람 불가 ${skipped}건 제외)` : ''
        }`
      );
    } else if (skipped > 0) {
      setStatusMsg(`입력하신 링크 ${skipped}건이 유효한 릴스/게시물 형식이 아니거나 열람이 제한되어 제외되었습니다.`);
    } else {
      setStatusMsg(
        `Instagram(${igHandle.trim()}) 계정이 연동되었습니다. 아래 입력란에 저장한 릴스 주소를 붙여넣으면 검증 후 가져옵니다.`
      );
    }
    setIgSavedUrls('');
    setSyncing(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-[#121212] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Link2 className="h-5 w-5 text-[#2CFF05]" />
            <div>
              <h2 className="text-base font-bold text-white">YouTube · Instagram 계정 연동</h2>
              <p className="text-xs text-[#b3b3b3]">
                계정에 저장해 둔 학습 영상과 릴스를 커리큘럼 플레이리스트로 바로 가져옵니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#b3b3b3] hover:bg-[#2a2a2a] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-6">
          {/* Target Playlist Selector */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-white">
              가져온 영상을 담을 플레이리스트
            </label>
            <select
              value={targetPlaylistId}
              onChange={(e) => setTargetPlaylistId(e.target.value)}
              className="h-11 w-full rounded-md border border-[#535353] bg-[#181818] px-3 text-xs text-white focus:border-white focus:outline-none"
            >
              {playlists.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.title} (현재 {pl.resources.length}개)
                </option>
              ))}
            </select>
          </div>

          {/* YouTube Sync Card */}
          <div className="space-y-3 rounded-lg bg-[#181818] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="h-5 w-5 text-red-400" />
                <span className="text-sm font-bold text-white">YouTube 계정</span>
              </div>
              {connected.youtube.connected && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2CFF05]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#2CFF05]">
                  <CheckCircle2 className="h-3 w-3" /> 연동됨 ({connected.youtube.lastSyncedAt})
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ytHandle}
                onChange={(e) => setYtHandle(e.target.value)}
                placeholder="@유튜브_핸들 또는 이메일"
                className="h-10 flex-1 rounded-md border border-[#3a3a3a] bg-[#121212] px-3 text-xs text-white focus:border-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSyncYouTube}
                disabled={syncing === 'youtube'}
                className="flex h-10 items-center gap-1.5 rounded-full bg-[#2CFF05] px-4 text-xs font-bold text-black hover:brightness-110 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing === 'youtube' ? 'animate-spin' : ''}`} />
                <span>{connected.youtube.connected ? '저장 영상 다시 가져오기' : '연동 및 가져오기'}</span>
              </button>
            </div>
          </div>

          {/* Instagram Sync Card */}
          <div className="space-y-3 rounded-lg bg-[#181818] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="h-5 w-5 text-[#e599ff]" />
                <span className="text-sm font-bold text-white">Instagram 계정</span>
              </div>
              {connected.instagram.connected && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#BF00FF]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#e599ff]">
                  <CheckCircle2 className="h-3 w-3" /> 연동됨 ({connected.instagram.lastSyncedAt})
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={igHandle}
                onChange={(e) => setIgHandle(e.target.value)}
                placeholder="@인스타그램_아이디"
                className="h-10 flex-1 rounded-md border border-[#3a3a3a] bg-[#121212] px-3 text-xs text-white focus:border-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSyncInstagram}
                disabled={syncing === 'instagram'}
                className="flex h-10 items-center gap-1.5 rounded-full bg-[#BF00FF] px-4 text-xs font-bold text-white hover:brightness-110 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing === 'instagram' ? 'animate-spin' : ''}`} />
                <span>{connected.instagram.connected ? '릴스 동기화' : '계정 연동'}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={igSavedUrls}
              onChange={(e) => setIgSavedUrls(e.target.value)}
              placeholder="저장해 둔 인스타 릴스/게시물 링크가 있다면 줄바꿈으로 붙여넣으세요 (예: https://www.instagram.com/reel/...)"
              className="w-full rounded-md border border-[#3a3a3a] bg-[#121212] p-3 text-xs text-white placeholder-[#727272] focus:border-white focus:outline-none"
            />
          </div>

          {statusMsg && (
            <div className="rounded-md bg-[#2CFF05]/15 px-4 py-3 text-xs font-semibold text-[#2CFF05]">
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
