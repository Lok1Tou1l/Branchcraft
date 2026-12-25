import { NAVI_HINT_SOUND_SRC, SECRET_SOUND_SRC } from '../git/temples';

let audioCtx: AudioContext | null = null;

// Background music & SFX element state
let musicEl: HTMLAudioElement | null = null;
let musicSrc: string | null = null;
let musicTargetVolume = 0.34;
let musicMuted = false;
let musicFadeTimer: number | null = null;
let musicDuckTimer: number | null = null;
let musicDuckRestoreVolume: number | null = null;
let secretAudioEl: HTMLAudioElement | null = null;
let hintAudioEl: HTMLAudioElement | null = null;
let unlockListenerAttached = false;
let desiredSrc: string | null = null;
let desiredVolume = 0.34;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function clearFadeTimer() {
  if (musicFadeTimer !== null) {
    window.clearInterval(musicFadeTimer);
    musicFadeTimer = null;
  }
}

function clearDuckTimer() {
  if (musicDuckTimer !== null) {
    window.clearTimeout(musicDuckTimer);
    musicDuckTimer = null;
  }
}

function fadeVolume(audio: HTMLAudioElement, target: number, durationMs: number, onDone?: () => void) {
  clearFadeTimer();
  const clampedTarget = Math.max(0, Math.min(1, target));
  if (durationMs <= 0) {
    audio.volume = clampedTarget;
    onDone?.();
    return;
  }
  const start = audio.volume;
  const diff = clampedTarget - start;
  if (Math.abs(diff) < 0.005) {
    audio.volume = clampedTarget;
    onDone?.();
    return;
  }
  const steps = Math.max(1, Math.round(durationMs / 30));
  let step = 0;
  musicFadeTimer = window.setInterval(() => {
    step += 1;
    const progress = Math.min(1, step / steps);
    audio.volume = Math.max(0, Math.min(1, start + diff * progress));
    if (progress >= 1) {
      clearFadeTimer();
      onDone?.();
    }
  }, 30);
}

function attachUnlockListener() {
  if (typeof window === 'undefined' || unlockListenerAttached) return;
  unlockListenerAttached = true;

  const handleGesture = () => {
    unlockMusic();
  };

  window.addEventListener('pointerdown', handleGesture, { passive: true });
  window.addEventListener('keydown', handleGesture, { passive: true });
}

function startTrackNow(src: string, volume: number) {
  if (typeof window === 'undefined') return;
  if (!musicEl) {
    musicEl = new Audio();
    musicEl.preload = 'auto';
  }
  clearFadeTimer();
  clearDuckTimer();
  musicDuckRestoreVolume = null;

  musicSrc = src;
  musicTargetVolume = volume;
  musicEl.loop = true;
  musicEl.src = src;
  musicEl.volume = 0;

  if (musicMuted) return;

  attachUnlockListener();
  const playPromise = musicEl.play();
  if (playPromise) {
    playPromise
      .then(() => {
        if (musicEl && musicSrc === src && !musicMuted) {
          fadeVolume(musicEl, musicTargetVolume, 450);
        }
      })
      .catch(() => {
        // Autoplay blocked until next user gesture; unlockMusic will resume it
      });
  }
}

export function playMusic(src: string, muted: boolean, volume = 0.34) {
  if (typeof window === 'undefined') return;
  desiredSrc = src;
  desiredVolume = volume;
  musicMuted = muted;

  // Already playing or queued for the exact same track: keep playing uninterrupted
  if (musicSrc === src && musicEl) {
    musicTargetVolume = volume;
    if (muted) {
      clearFadeTimer();
      musicEl.pause();
    } else if (musicEl.paused) {
      attachUnlockListener();
      const target = musicDuckRestoreVolume !== null ? Math.min(0.06, volume) : volume;
      const playPromise = musicEl.play();
      if (playPromise) {
        playPromise
          .then(() => {
            if (musicEl && musicSrc === src && !musicMuted) {
              fadeVolume(musicEl, target, 320);
            }
          })
          .catch(() => {});
      }
    } else if (musicDuckRestoreVolume === null) {
      fadeVolume(musicEl, volume, 260);
    }
    return;
  }

  // Switching to a new track: smoothly fade out the old one if audible
  if (musicEl && !musicEl.paused && !muted && musicEl.volume > 0.02) {
    const outgoingSrc = musicSrc;
    fadeVolume(musicEl, 0, 220, () => {
      if (desiredSrc === src && musicSrc === outgoingSrc) {
        startTrackNow(src, desiredVolume);
      }
    });
    return;
  }

  startTrackNow(src, volume);
}

export function setMusicMuted(muted: boolean) {
  musicMuted = muted;
  if (typeof window === 'undefined') return;

  if (muted) {
    clearFadeTimer();
    clearDuckTimer();
    musicDuckRestoreVolume = null;
    if (musicEl && !musicEl.paused) {
      musicEl.pause();
    }
    if (secretAudioEl && !secretAudioEl.paused) {
      secretAudioEl.pause();
    }
    if (hintAudioEl && !hintAudioEl.paused) {
      hintAudioEl.pause();
    }
    return;
  }

  if (desiredSrc) {
    playMusic(desiredSrc, false, desiredVolume);
  }
}

export function unlockMusic() {
  if (typeof window === 'undefined' || musicMuted || !desiredSrc) return;
  if (!musicEl || musicSrc !== desiredSrc) {
    startTrackNow(desiredSrc, desiredVolume);
    return;
  }
  if (musicEl.paused) {
    const target = musicDuckRestoreVolume !== null ? Math.min(0.06, desiredVolume) : desiredVolume;
    const playPromise = musicEl.play();
    if (playPromise) {
      playPromise
        .then(() => {
          if (musicEl && musicSrc === desiredSrc && !musicMuted) {
            fadeVolume(musicEl, target, 350);
          }
        })
        .catch(() => {});
    }
  }
}

export function stopMusic() {
  clearFadeTimer();
  clearDuckTimer();
  musicDuckRestoreVolume = null;
  desiredSrc = null;
  musicSrc = null;
  if (musicEl) {
    musicEl.pause();
    musicEl.currentTime = 0;
  }
}

function restoreMusicAfterDuck() {
  clearDuckTimer();
  if (musicDuckRestoreVolume === null) return;
  const restoreVol = musicDuckRestoreVolume;
  musicDuckRestoreVolume = null;
  if (musicEl && !musicEl.paused && !musicMuted) {
    fadeVolume(musicEl, restoreVol, 420);
  }
}

export function playSecretSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    duckMusicBriefly(2800);

    if (!secretAudioEl) {
      secretAudioEl = new Audio(SECRET_SOUND_SRC);
      secretAudioEl.preload = 'auto';
      secretAudioEl.addEventListener('ended', restoreMusicAfterDuck);
    }
    secretAudioEl.currentTime = 0;
    secretAudioEl.volume = 0.72;
    secretAudioEl.play().catch(() => {
      restoreMusicAfterDuck();
    });
  } catch {
    restoreMusicAfterDuck();
  }
}

function duckMusicBriefly(safetyMs: number) {
  if (musicEl && !musicEl.paused) {
    if (musicDuckRestoreVolume === null) {
      musicDuckRestoreVolume = musicTargetVolume;
    }
    fadeVolume(musicEl, Math.min(0.05, musicTargetVolume * 0.16), 90);
    clearDuckTimer();
    musicDuckTimer = window.setTimeout(() => {
      restoreMusicAfterDuck();
    }, safetyMs);
  }
}

export function playHintSound(muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    duckMusicBriefly(2600);

    if (!hintAudioEl) {
      hintAudioEl = new Audio(NAVI_HINT_SOUND_SRC);
      hintAudioEl.preload = 'auto';
      hintAudioEl.addEventListener('ended', restoreMusicAfterDuck);
    }
    hintAudioEl.currentTime = 0;
    hintAudioEl.volume = 0.75;
    hintAudioEl.play().catch(() => {
      restoreMusicAfterDuck();
    });
  } catch {
    restoreMusicAfterDuck();
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export type SoundEffect =
  | 'commit'
  | 'branch'
  | 'checkout'
  | 'merge'
  | 'rebase'
  | 'error'
  | 'hint'
  | 'victory';

export function playSound(effect: SoundEffect, muted: boolean) {
  if (muted) return;
  try {
    switch (effect) {
      case 'commit':
        // Bright rupee-like double chime
        playTone(587.33, 0.09, 'triangle', 0.06);
        playTone(880, 0.14, 'sine', 0.05, 0.045);
        break;
      case 'branch':
        playTone(523.25, 0.12, 'triangle', 0.06);
        playTone(659.25, 0.12, 'triangle', 0.05, 0.05);
        playTone(783.99, 0.16, 'sine', 0.05, 0.1);
        break;
      case 'checkout':
        playTone(440, 0.08, 'sine', 0.055);
        break;
      case 'merge':
      case 'rebase':
        // Ocarina-style rising harmonic triad
        playTone(440, 0.14, 'triangle', 0.065);
        playTone(587.33, 0.14, 'triangle', 0.06, 0.07);
        playTone(739.99, 0.18, 'sine', 0.06, 0.14);
        break;
      case 'error':
        playTone(185, 0.14, 'sawtooth', 0.032);
        playTone(155.56, 0.18, 'sawtooth', 0.028, 0.07);
        break;
      case 'hint':
        playHintSound(muted);
        break;
      case 'victory':
        playSecretSound(muted);
        break;
    }
  } catch {
    // Ignore audio errors in restricted browser environments
  }
}
