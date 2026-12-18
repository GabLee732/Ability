import React, { useState } from 'react';
import {
  Award,
  Share2,
  Copy,
  Check,
  Lock,
  Unlock,
  CheckCircle2,
  MessageSquare,
  FileText,
  ExternalLink,
} from 'lucide-react';
import type {
  ActionTask,
  LearningPlaylist,
  PortfolioSettings,
  UserAccount,
} from '../types/ability';

interface PortfolioViewProps {
  user: UserAccount;
  playlists: LearningPlaylist[];
  tasks: ActionTask[];
  portfolio: PortfolioSettings;
  onUpdatePortfolio: (next: PortfolioSettings) => void;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  user,
  playlists,
  tasks,
  portfolio,
  onUpdatePortfolio,
}) => {
  const [copied, setCopied] = useState(false);

  const completedTasks = tasks.filter((t) => t.status === 'done');
  const notesAndQaResources = playlists.flatMap((pl) =>
    pl.resources
      .filter((r) => Boolean(r.note?.trim()) || r.qaHistory.length > 0)
      .map((r) => ({ playlistTitle: pl.title, resource: r }))
  );

  const shareUrl = `${window.location.origin}/?proof=${portfolio.shareSlug}`;

  const handleCopyLink = () => {
    void navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header & Share Bar */}
      <div className="flex flex-col gap-4 rounded-lg bg-gradient-to-r from-[#2D2D2D]/80 to-[#181818] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#2CFF05]" />
            <span className="text-xs font-bold text-[#2CFF05]">다이나믹 포트폴리오 · Skill Proof</span>
          </div>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white">
            {user.name}님의 성장 증명서
          </h1>
          <p className="mt-1 text-xs text-[#b3b3b3]">
            학습 메모, AI Q&A, 완료한 실행 과제 결과물을 엮어 링크 하나로 공유합니다.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <button
            type="button"
            onClick={() =>
              onUpdatePortfolio({
                ...portfolio,
                isPublicLinkActive: !portfolio.isPublicLinkActive,
              })
            }
            className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-bold transition ${
              portfolio.isPublicLinkActive
                ? 'bg-[#2CFF05] text-black'
                : 'bg-white text-black hover:scale-[1.02]'
            }`}
          >
            {portfolio.isPublicLinkActive ? (
              <>
                <Unlock className="h-3.5 w-3.5" /> 공유 링크 활성화됨
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> 비공개 (공유 활성화하기)
              </>
            )}
          </button>

          {portfolio.isPublicLinkActive && (
            <div className="flex items-center gap-2 rounded-full bg-[#121212] px-3.5 py-1.5">
              <Share2 className="h-3.5 w-3.5 text-[#BF00FF]" />
              <span className="max-w-[200px] truncate text-[11px] text-[#b3b3b3]">
                {shareUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-1 rounded-full bg-[#2a2a2a] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2CFF05] hover:text-black"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? '복사됨' : '복사'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Notion/LinkedIn-style Skill Proof Canvas */}
      <div className="space-y-6 rounded-lg bg-[#181818] p-6">
        <div className="border-b border-white/10 pb-5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-[#b3b3b3]">
            프로필 헤드라인
          </label>
          <input
            type="text"
            value={portfolio.headline}
            onChange={(e) => onUpdatePortfolio({ ...portfolio, headline: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#3a3a3a] bg-[#121212] px-3.5 py-2.5 text-base font-bold text-white focus:border-white focus:outline-none"
          />
          <textarea
            rows={2}
            value={portfolio.bio}
            onChange={(e) => onUpdatePortfolio({ ...portfolio, bio: e.target.value })}
            className="mt-2.5 w-full rounded-md border border-[#3a3a3a] bg-[#121212] px-3.5 py-2 text-xs text-[#b3b3b3] focus:border-white focus:outline-none"
          />
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-md bg-[#242424] p-4">
            <p className="text-xs text-[#b3b3b3]">누적 커리큘럼</p>
            <p className="mt-1 text-2xl font-extrabold text-white">{playlists.length}개</p>
          </div>
          <div className="rounded-md bg-[#242424] p-4">
            <p className="text-xs text-[#b3b3b3]">완료한 실행 과제</p>
            <p className="mt-1 text-2xl font-extrabold text-[#2CFF05]">{completedTasks.length}건</p>
          </div>
          <div className="rounded-md bg-[#242424] p-4">
            <p className="text-xs text-[#b3b3b3]">메모 & AI Q&A 기록</p>
            <p className="mt-1 text-2xl font-extrabold text-[#e599ff]">
              {notesAndQaResources.length}건
            </p>
          </div>
        </div>

        {/* Completed Task Proofs */}
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <CheckCircle2 className="h-4 w-4 text-[#2CFF05]" />
            <span>직접 수행한 학습 과제 & 결과물</span>
          </h2>
          {completedTasks.length === 0 ? (
            <p className="rounded-md bg-[#121212] p-5 text-center text-xs text-[#b3b3b3]">
              아직 완료된 과제가 없습니다. ‘액션 트랙’에서 과제를 완료하고 결과 메모를 남겨보세요.
            </p>
          ) : (
            <div className="space-y-2">
              {completedTasks.map((t) => (
                <div key={t.id} className="rounded-md bg-[#121212] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{t.instruction}</span>
                    <span className="rounded-full bg-[#2CFF05]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#2CFF05]">
                      {t.durationMinutes}분 완료 · {t.completedAt ?? t.createdAt}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#d4d4d4]">
                    <strong className="text-[#e599ff]">수행 결과:</strong>{' '}
                    {t.resultMemo || '완료 체크됨'}
                  </p>
                  <p className="mt-1 text-[11px] text-[#727272]">근거 자료: {t.resourceTitle}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notes & AI Q&A Evidence */}
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <FileText className="h-4 w-4 text-[#BF00FF]" />
            <span>학습 메모 & AI 튜터 Q&A 아카이브</span>
          </h2>
          {notesAndQaResources.length === 0 ? (
            <p className="rounded-md bg-[#121212] p-5 text-center text-xs text-[#b3b3b3]">
              자료 재생 창에서 메모나 AI 질문을 남기면 이곳에 자동으로 엮입니다.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {notesAndQaResources.map(({ playlistTitle, resource }) => (
                <div key={resource.id} className="rounded-md bg-[#121212] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-semibold text-[#2CFF05]">
                        {playlistTitle}
                      </span>
                      <h3 className="text-xs font-bold text-white">{resource.title}</h3>
                    </div>
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#b3b3b3] hover:text-white"
                      title="원문 출처"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  {resource.note && (
                    <p className="mt-2 rounded-md bg-[#1f1f1f] p-2.5 text-xs text-white">
                      {resource.note}
                    </p>
                  )}
                  {resource.qaHistory.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {resource.qaHistory.map((qa, i) => (
                        <div key={i} className="rounded-md bg-[#BF00FF]/10 p-2.5 text-[11px]">
                          <p className="flex items-center gap-1 font-semibold text-[#e599ff]">
                            <MessageSquare className="h-3 w-3" /> {qa.question}
                          </p>
                          <p className="mt-0.5 text-[#d4d4d4]">{qa.answer}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
