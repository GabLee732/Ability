import React, { useState } from 'react';
import type { UserAccount } from '../types/ability';

interface AuthGateModalProps {
  existingAccounts: UserAccount[];
  onAuthSuccess: (account: UserAccount, isNew: boolean) => void;
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({
  existingAccounts,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetRole, setTargetRole] = useState('데이터 분석가 (직무 전환)');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('올바른 이메일 주소를 입력해 주세요.');
      return;
    }
    if (password.length < 4) {
      setError('비밀번호는 4자 이상 입력해 주세요.');
      return;
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setError('이름 또는 닉네임을 입력해 주세요.');
        return;
      }
      if (existingAccounts.some((acc) => acc.email.toLowerCase() === trimmedEmail)) {
        setError('이미 가입된 이메일입니다. 로그인을 이용해 주세요.');
        return;
      }
      const newAcc: UserAccount = {
        id: `user-${Date.now()}`,
        name: name.trim(),
        email: trimmedEmail,
        passwordHash: password,
        targetRole: targetRole.trim() || '직무 역량 개발',
        createdAt: new Date().toLocaleDateString('ko-KR'),
      };
      onAuthSuccess(newAcc, true);
    } else {
      const found = existingAccounts.find(
        (acc) => acc.email.toLowerCase() === trimmedEmail && acc.passwordHash === password
      );
      if (!found) {
        setError('이메일 또는 비밀번호가 일치하지 않습니다.');
        return;
      }
      onAuthSuccess(found, false);
    }
  };

  const handleQuickDemo = () => {
    const demoAcc: UserAccount = existingAccounts[0] ?? {
      id: 'user-demo-dohyun',
      name: '김도현',
      email: 'dohyun@ability.kr',
      passwordHash: '1234',
      targetRole: '데이터 분석가 (직무 전환)',
      createdAt: '2026.12.16',
    };
    onAuthSuccess(demoAcc, !existingAccounts[0]);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black px-4 py-8">
      <div className="mx-auto flex min-h-full max-w-[420px] flex-col justify-center">
        <div className="rounded-lg bg-[#121212] p-8 sm:p-10">
          {/* Brand Mark */}
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#2CFF05] text-lg font-black text-black">
              A
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              {mode === 'signup' ? '능력에 가입하고 시작하기' : '능력에 로그인하기'}
            </h1>
            <p className="mt-1.5 text-xs text-[#b3b3b3]">
              저장한 학습 자료를 실행 과제와 성장 증명서로 연결하세요.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-white">이름</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="예: 김도현"
                    className="h-12 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-sm text-white placeholder-[#727272] transition hover:border-white focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-white">
                    목표 직무 / 학습 주제
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="예: 데이터 분석가 (직무 전환)"
                    className="h-12 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-sm text-white placeholder-[#727272] transition hover:border-white focus:border-white focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">이메일 주소</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="h-12 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-sm text-white placeholder-[#727272] transition hover:border-white focus:border-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-white">비밀번호</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="4자 이상 입력"
                className="h-12 w-full rounded-md border border-[#535353] bg-[#121212] px-3.5 text-sm text-white placeholder-[#727272] transition hover:border-white focus:border-white focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-500/15 px-3 py-2 text-xs font-medium text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-2 h-12 w-full rounded-full bg-[#2CFF05] text-sm font-bold text-black transition hover:scale-[1.01] hover:brightness-105 active:scale-[0.99]"
            >
              {mode === 'signup' ? '회원가입 완료' : '로그인'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#2D2D2D]" />
            <span className="text-[11px] font-semibold text-[#b3b3b3]">또는</span>
            <div className="h-px flex-1 bg-[#2D2D2D]" />
          </div>

          <button
            type="button"
            onClick={handleQuickDemo}
            className="h-11 w-full rounded-full border border-[#535353] bg-transparent text-xs font-bold text-white transition hover:border-white"
          >
            체험 계정(김도현)으로 바로 둘러보기
          </button>

          <div className="mt-6 text-center text-xs text-[#b3b3b3]">
            {mode === 'signup' ? (
              <>
                이미 계정이 있으신가요?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="font-bold text-white underline underline-offset-4 hover:text-[#2CFF05]"
                >
                  여기에 로그인
                </button>
              </>
            ) : (
              <>
                계정이 없으신가요?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className="font-bold text-white underline underline-offset-4 hover:text-[#2CFF05]"
                >
                  능력에 가입하기
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
