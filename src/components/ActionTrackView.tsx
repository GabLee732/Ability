import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  PlayCircle,
  PauseCircle,
  Sparkles,
  Check,
  Plus,
} from 'lucide-react';
import type { ActionTask, LearningPlaylist, ScheduleSlot } from '../types/ability';

interface ActionTrackViewProps {
  slots: ScheduleSlot[];
  tasks: ActionTask[];
  playlists: LearningPlaylist[];
  onToggleSlot: (slotId: string) => void;
  onAddCustomSlot: (label: string, timeRange: string, durationMinutes: number) => void;
  onAutoGenerateTasks: () => void;
  onApproveTask: (taskId: string) => void;
  onUpdateTaskStatus: (taskId: string, status: ActionTask['status'], memo?: string) => void;
}

export const ActionTrackView: React.FC<ActionTrackViewProps> = ({
  slots,
  tasks,
  onToggleSlot,
  onAddCustomSlot,
  onAutoGenerateTasks,
  onApproveTask,
  onUpdateTaskStatus,
}) => {
  const [showSlotForm, setShowSlotForm] = useState(false);
  const [slotLabel, setSlotLabel] = useState('');
  const [slotTime, setSlotTime] = useState('');
  const [slotDuration, setSlotDuration] = useState(60);
  const [memoDrafts, setMemoDrafts] = useState<Record<string, string>>({});

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotLabel.trim() || !slotTime.trim()) return;
    onAddCustomSlot(slotLabel.trim(), slotTime.trim(), Math.max(10, Number(slotDuration) || 30));
    setSlotLabel('');
    setSlotTime('');
    setShowSlotForm(false);
  };

  const completedCount = tasks.filter((t) => t.status === 'done').length;

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-[#2CFF05]">유연한 시간 단위 · 15분~2시간 맞춤 배정</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white">
            액션 트랙 & 마이크로 태스크
          </h1>
          <p className="mt-1 text-xs text-[#b3b3b3]">
            내 캘린더의 빈 시간에 맞춰 실행 과제를 자동 배정하고, 승인 후 수행합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onAutoGenerateTasks}
          className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#2CFF05] px-6 text-xs font-bold text-black transition hover:scale-[1.02]"
        >
          <Sparkles className="h-4 w-4" />
          <span>내 빈 시간에 맞춤 과제 자동 배정</span>
        </button>
      </div>

      {/* User's Available Calendar Slots */}
      <section className="rounded-lg bg-[#181818] p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#2CFF05]" />
            <h2 className="text-sm font-bold text-white">내 가용 시간 스케줄</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowSlotForm((v) => !v)}
            className="flex h-8 items-center gap-1 rounded-full bg-[#2a2a2a] px-3 text-xs font-semibold text-white hover:bg-[#3a3a3a]"
          >
            <Plus className="h-3.5 w-3.5" /> 시간대 추가
          </button>
        </div>

        {showSlotForm && (
          <form
            onSubmit={handleAddSlot}
            className="mb-4 grid grid-cols-1 gap-2.5 rounded-md bg-[#121212] p-3.5 sm:grid-cols-4"
          >
            <input
              type="text"
              value={slotLabel}
              onChange={(e) => setSlotLabel(e.target.value)}
              placeholder="일정 이름 (예: 저녁 집중)"
              className="h-10 rounded-md border border-[#535353] bg-[#181818] px-3 text-xs text-white focus:border-white focus:outline-none"
            />
            <input
              type="text"
              value={slotTime}
              onChange={(e) => setSlotTime(e.target.value)}
              placeholder="시간 (예: 오후 21:00 ~ 22:00)"
              className="h-10 rounded-md border border-[#535353] bg-[#181818] px-3 text-xs text-white focus:border-white focus:outline-none"
            />
            <input
              type="number"
              min={10}
              max={240}
              value={slotDuration}
              onChange={(e) => setSlotDuration(Number(e.target.value))}
              placeholder="분"
              className="h-10 rounded-md border border-[#535353] bg-[#181818] px-3 text-xs text-white focus:border-white focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 rounded-full bg-[#2CFF05] text-xs font-bold text-black"
            >
              추가
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {slots.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => onToggleSlot(slot.id)}
              className={`flex flex-col justify-between rounded-md p-3.5 text-left transition ${
                slot.enabled ? 'bg-[#2a2a2a]' : 'bg-[#1f1f1f] opacity-55 hover:opacity-80'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{slot.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    slot.enabled ? 'bg-[#2CFF05] text-black' : 'bg-[#3a3a3a] text-[#b3b3b3]'
                  }`}
                >
                  {slot.durationMinutes}분
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-[#b3b3b3]">{slot.timeRange}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Action Tasks List */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">
          오늘의 실행 과제 ({completedCount}/{tasks.length} 완료)
        </h2>

        {tasks.length === 0 ? (
          <div className="rounded-lg bg-[#181818] py-12 text-center">
            <p className="text-sm font-semibold text-white">아직 배정된 과제가 없습니다.</p>
            <p className="mt-1 text-xs text-[#b3b3b3]">
              상단의 ‘내 빈 시간에 맞춤 과제 자동 배정’ 버튼을 눌러보세요.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {tasks.map((task) => {
              const memoVal = memoDrafts[task.id] ?? task.resultMemo;
              return (
                <div
                  key={task.id}
                  className={`rounded-lg p-5 transition ${
                    task.status === 'done' ? 'bg-[#1a2417]' : 'bg-[#181818]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#BF00FF]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#e599ff]">
                          <Clock className="h-3 w-3" /> {task.scheduledSlotLabel} · {task.scheduledTimeText}
                        </span>
                        {!task.approved && (
                          <span className="rounded-full bg-[#2a2a2a] px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                            일정 승인 대기
                          </span>
                        )}
                        {task.status === 'done' && (
                          <span className="rounded-full bg-[#2CFF05] px-2.5 py-0.5 text-[11px] font-bold text-black">
                            완료됨
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white">{task.instruction}</h3>
                      <p className="text-xs text-[#b3b3b3]">
                        원본 자료: {task.resourceTitle} · 완료 기준: {task.completionCriteria}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!task.approved && (
                        <button
                          type="button"
                          onClick={() => onApproveTask(task.id)}
                          className="flex h-9 items-center gap-1 rounded-full bg-[#BF00FF] px-4 text-xs font-bold text-white"
                        >
                          <Check className="h-3.5 w-3.5" /> 일정 승인
                        </button>
                      )}
                      {task.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => onUpdateTaskStatus(task.id, 'active')}
                          className="flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-black hover:bg-[#2CFF05]"
                        >
                          <PlayCircle className="h-4 w-4" /> 과제 시작
                        </button>
                      )}
                      {task.status === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateTaskStatus(task.id, 'pending', memoVal)}
                            className="flex h-9 items-center gap-1.5 rounded-full bg-[#2a2a2a] px-4 text-xs font-bold text-white hover:bg-[#3a3a3a]"
                          >
                            <PauseCircle className="h-4 w-4" /> 과제 중지
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateTaskStatus(task.id, 'done', memoVal)}
                            className="flex h-9 items-center gap-1.5 rounded-full bg-[#2CFF05] px-4 text-xs font-bold text-black"
                          >
                            <CheckCircle2 className="h-4 w-4" /> 완료로 표시
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Result Memo */}
                  <div className="mt-3 flex flex-col gap-2 pt-2 sm:flex-row">
                    <input
                      type="text"
                      value={memoVal}
                      onChange={(e) =>
                        setMemoDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      placeholder="수행 결과 메모를 남기면 성장 증명서(Skill Proof)에 자동 반영됩니다..."
                      className="h-10 flex-1 rounded-md border border-[#3a3a3a] bg-[#121212] px-3 text-xs text-white placeholder-[#727272] focus:border-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateTaskStatus(task.id, task.status, memoVal)}
                      className="h-10 rounded-full bg-[#2a2a2a] px-4 text-xs font-semibold text-white hover:bg-[#3a3a3a]"
                    >
                      결과 메모 저장
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
