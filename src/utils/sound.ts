// Studio-grade UI sound playback powered by earshot-rendered audio assets,
// with lightweight Web Audio API fallback if audio asset playback is blocked.

const SOUND_PATHS: Record<'click' | 'success' | 'blend', string> = {
  click: './sounds/click.wav',
  success: './sounds/success.wav',
  blend: './sounds/blend.wav',
};

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

function playFallbackTone(type: 'click' | 'success' | 'blend', volumePercent: number): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const vol = Math.min(1, Math.max(0, volumePercent / 100)) * 0.12;
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.connect(gain);

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.05);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.07);
      osc.frequency.setValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  } catch {
    // Ignore audio context errors
  }
}

export function playUiSound(
  type: 'click' | 'success' | 'blend',
  enabled: boolean,
  volumePercent: number
): void {
  if (!enabled || volumePercent <= 0 || typeof window === 'undefined') return;
  try {
    const audio = new Audio(SOUND_PATHS[type]);
    audio.volume = Math.min(1, Math.max(0, volumePercent / 100));
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        playFallbackTone(type, volumePercent);
      });
    }
  } catch {
    playFallbackTone(type, volumePercent);
  }
}
