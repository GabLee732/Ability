import React, { useState } from 'react';
import {
  X,
  Volume2,
  Monitor,
  Shield,
  Lock,
  Sliders,
  Download,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import type { UserSettings } from '../types/ability';
import { playUiSound } from '../utils/sound';

type SettingsTab = 'sound' | 'display' | 'privacy' | 'security' | 'general';

interface SettingsModalProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onExportData: () => void;
  onResetAllData: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onExportData,
  onResetAllData,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('sound');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaved, setPwSaved] = useState(false);

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'sound', label: '사운드', icon: <Volume2 className="h-4 w-4" /> },
    { id: 'display', label: '화면', icon: <Monitor className="h-4 w-4" /> },
    { id: 'privacy', label: '개인정보', icon: <Lock className="h-4 w-4" /> },
    { id: 'security', label: '보안', icon: <Shield className="h-4 w-4" /> },
    { id: 'general', label: '일반', icon: <Sliders className="h-4 w-4" /> },
  ];

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 4) return;
    onUpdateSettings({
      ...settings,
      security: {
        ...settings.security,
        lastPasswordChangedAt: new Date().toLocaleDateString('ko-KR'),
      },
    });
    setNewPassword('');
    setPwSaved(true);
    setTimeout(() => setPwSaved(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#2D2D2D] bg-[#0A0A0A] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2D2D2D] px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-white">사용자 설정</h2>
            <p className="text-xs text-neutral-400">
              사운드, 화면, 개인정보, 보안, 일반 환경설정을 실시간으로 변경합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-neutral-400 hover:bg-[#2D2D2D] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col overflow-hidden sm:flex-row">
          {/* Left Tab Menu */}
          <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-[#2D2D2D] bg-black p-3 sm:w-48 sm:flex-col sm:border-b-0 sm:border-r">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-[#2CFF05] text-black'
                    : 'text-neutral-300 hover:bg-[#2D2D2D]/60 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Right Tab Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'sound' && (
              <div className="space-y-5">
                <h3 className="text-sm font-bold text-white">사운드 설정</h3>
                <label className="flex items-center justify-between rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <div>
                    <p className="text-xs font-bold text-white">UI 인터랙션 효과음</p>
                    <p className="text-[11px] text-neutral-400">
                      과제 완료, AI 블렌드, 버튼 클릭 시 부드러운 피드백 사운드를 재생합니다.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.sound.enabled}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        sound: { ...settings.sound, enabled: e.target.checked },
                      })
                    }
                    className="h-5 w-5 accent-[#2CFF05]"
                  />
                </label>

                <div className="rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-white">효과음 볼륨</span>
                    <span className="text-xs font-bold text-[#2CFF05]">
                      {settings.sound.volume}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.sound.volume}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        sound: { ...settings.sound, volume: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-[#2CFF05]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      playUiSound('success', settings.sound.enabled, settings.sound.volume)
                    }
                    className="mt-3 rounded-lg bg-[#2D2D2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#BF00FF]"
                  >
                    테스트 사운드 재생
                  </button>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <div>
                    <p className="text-xs font-bold text-white">임베드 영상 시작 시 자동 음소거</p>
                    <p className="text-[11px] text-neutral-400">
                      공공장소나 출퇴근길 학습 시 유튜브 임베드 소리를 기본 음소거로 엽니다.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.sound.muteOnEmbed}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        sound: { ...settings.sound, muteOnEmbed: e.target.checked },
                      })
                    }
                    className="h-5 w-5 accent-[#2CFF05]"
                  />
                </label>
              </div>
            )}

            {activeTab === 'display' && (
              <div className="space-y-5">
                <h3 className="text-sm font-bold text-white">화면 설정</h3>
                <div className="rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <p className="mb-2.5 text-xs font-bold text-white">글자 크기</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['small', 'medium', 'large'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            display: { ...settings.display, fontSize: sz },
                          })
                        }
                        className={`min-h-[42px] rounded-xl text-xs font-semibold transition ${
                          settings.display.fontSize === sz
                            ? 'bg-[#2CFF05] text-black'
                            : 'bg-black text-neutral-300 border border-[#2D2D2D]'
                        }`}
                      >
                        {sz === 'small' ? '작게' : sz === 'medium' ? '보통' : '크게'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <p className="mb-2.5 text-xs font-bold text-white">카드 및 목록 밀도</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(['compact', 'comfortable'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            ...settings,
                            display: { ...settings.display, density: d },
                          })
                        }
                        className={`min-h-[42px] rounded-xl text-xs font-semibold transition ${
                          settings.display.density === d
                            ? 'bg-[#BF00FF] text-white'
                            : 'bg-black text-neutral-300 border border-[#2D2D2D]'
                        }`}
                      >
                        {d === 'compact' ? '한눈에 보기 (컴팩트)' : '여유롭게 보기'}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <div>
                    <p className="text-xs font-bold text-white">모션 효과 줄이기</p>
                    <p className="text-[11px] text-neutral-400">화면 전환 및 애니메이션을 최소화합니다.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.display.reducedMotion}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        display: { ...settings.display, reducedMotion: e.target.checked },
                      })
                    }
                    className="h-5 w-5 accent-[#2CFF05]"
                  />
                </label>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white">개인정보 설정</h3>
                <label className="flex items-center justify-between rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <div>
                    <p className="text-xs font-bold text-white">새 플레이리스트 기본 비공개</p>
                    <p className="text-[11px] text-neutral-400">
                      내가 만든 커리큘럼과 메모는 기본적으로 나만 볼 수 있습니다.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.privacy.defaultPrivatePlaylist}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        privacy: {
                          ...settings.privacy,
                          defaultPrivatePlaylist: e.target.checked,
                        },
                      })
                    }
                    className="h-5 w-5 accent-[#2CFF05]"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <div>
                    <p className="text-xs font-bold text-white">맞춤 추천 알고리즘 학습 기록 활용</p>
                    <p className="text-[11px] text-neutral-400">
                      자주 보는 주제·자료 유형을 바탕으로 ‘AI 데일리 블렌드’를 개인화합니다.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.privacy.personalizationEnabled}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        privacy: {
                          ...settings.privacy,
                          personalizationEnabled: e.target.checked,
                        },
                      })
                    }
                    className="h-5 w-5 accent-[#2CFF05]"
                  />
                </label>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white">보안 및 데이터 관리</h3>
                <form
                  onSubmit={handlePasswordChange}
                  className="space-y-3 rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-white">비밀번호 변경</p>
                    <span className="text-[11px] text-neutral-400">
                      최근 변경: {settings.security.lastPasswordChangedAt}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="새 비밀번호 (4자 이상)"
                      className="min-h-[40px] flex-1 rounded-lg border border-[#2D2D2D] bg-black px-3 text-xs text-white focus:border-[#2CFF05] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] rounded-lg bg-[#2CFF05] px-4 text-xs font-bold text-black"
                    >
                      변경
                    </button>
                  </div>
                  {pwSaved && (
                    <p className="flex items-center gap-1 text-[11px] text-[#2CFF05]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 비밀번호가 업데이트되었습니다.
                    </p>
                  )}
                </form>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={onExportData}
                    className="flex min-h-[42px] items-center gap-2 rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/50 px-4 text-xs font-semibold text-white hover:border-[#2CFF05]"
                  >
                    <Download className="h-4 w-4 text-[#2CFF05]" /> 내 학습 데이터 내보내기 (JSON)
                  </button>
                  <button
                    type="button"
                    onClick={onResetAllData}
                    className="flex min-h-[42px] items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <RotateCcw className="h-4 w-4" /> 학습 데이터 초기화
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'general' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white">일반 설정</h3>
                <div className="rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <label className="mb-1.5 block text-xs font-bold text-white">
                    목표 직무 / 학습 방향
                  </label>
                  <input
                    type="text"
                    value={settings.general.targetRole}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        general: { ...settings.general, targetRole: e.target.value },
                      })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-[#2D2D2D] bg-black px-3 text-xs text-white focus:border-[#2CFF05] focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <label className="mb-1.5 block text-xs font-bold text-white">
                    선호 실행 과제 단위 (분)
                  </label>
                  <select
                    value={settings.general.preferredDurationMinutes}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        general: {
                          ...settings.general,
                          preferredDurationMinutes: Number(e.target.value),
                        },
                      })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-[#2D2D2D] bg-black px-3 text-xs text-white focus:border-[#2CFF05] focus:outline-none"
                  >
                    <option value={15}>15분 (자투리 마이크로 태스크)</option>
                    <option value={20}>20분 (출퇴근 집중)</option>
                    <option value={60}>60분 (1시간 실습)</option>
                    <option value={90}>90분 (1시간 30분 딥워크)</option>
                    <option value={120}>120분 (2시간 프로젝트 세션)</option>
                  </select>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-[#2D2D2D] bg-[#2D2D2D]/25 p-4">
                  <div>
                    <p className="text-xs font-bold text-white">캘린더 일정 승인제 유지</p>
                    <p className="text-[11px] text-neutral-400">
                      자동 배정된 과제를 내 승인 후 최종 일정으로 확정합니다.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.general.requireScheduleApproval}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        general: {
                          ...settings.general,
                          requireScheduleApproval: e.target.checked,
                        },
                      })
                    }
                    className="h-5 w-5 accent-[#2CFF05]"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
