import useSettingsStore from '../stores/settingsStore.js';

const SOUNDS = {
  timerComplete: '/sounds/timer-complete.mp3',
  breakComplete: '/sounds/break-complete.mp3',
  xpEarned: '/sounds/xp-earned.mp3',
  badgeUnlock: '/sounds/badge-unlock.mp3',
  levelUp: '/sounds/level-up.mp3',
};

const audioCache = {};

Object.entries(SOUNDS).forEach(([key, path]) => {
  audioCache[key] = new Audio(path);
});

let audioContext = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;

  const AudioContextConstructor =
    window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;

  if (!audioContext) {
    audioContext = new AudioContextConstructor();
  }

  return audioContext;
}

const CHIME_THEMES = {
  'zen-bell': {
    oscillator: 'sine',
    notes: [523.25, 659.25, 783.99],
    stagger: 0.025,
    duration: 1.8,
    peak: 0.16,
  },
  'digital-chime': {
    oscillator: 'square',
    notes: [880, 1174.66],
    stagger: 0.13,
    duration: 0.2,
    peak: 0.07,
  },
  'soft-wood': {
    oscillator: 'triangle',
    notes: [220, 196],
    stagger: 0.09,
    duration: 0.14,
    peak: 0.18,
  },
};

function getPlaybackPreferences() {
  const settings = useSettingsStore.getState().settings || {};
  const volume = Number(settings.soundVolume ?? 0.8);

  return {
    volume: Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0.8)),
    theme: CHIME_THEMES[settings.soundTheme]
      ? settings.soundTheme
      : 'zen-bell',
  };
}

function playTone(type, volume) {
  if (volume <= 0) return;

  const context = getAudioContext();
  if (!context) return;

  if (context.state === 'suspended') {
    void context.resume();
  }

  const notes = type === 'timerStart' ? [523.25, 783.99] : [392, 261.63];
  const start = context.currentTime;

  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const noteStart = start + index * 0.09;

    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, 0.12 * volume),
      noteStart + 0.015,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.14);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.16);
  });
}

function playChime(theme, volume) {
  if (volume <= 0) return;

  const context = getAudioContext();
  if (!context) return;

  if (context.state === 'suspended') {
    void context.resume();
  }

  const pattern = CHIME_THEMES[theme] || CHIME_THEMES['zen-bell'];
  const start = context.currentTime;

  pattern.notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const noteStart = start + index * pattern.stagger;
    const peak = Math.max(0.0001, pattern.peak * volume);

    oscillator.type = pattern.oscillator;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(peak, noteStart + 0.012);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      noteStart + pattern.duration,
    );

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + pattern.duration + 0.05);
  });
}

export function playSound(soundType, enabled) {
  if (!enabled) return;

  const { volume, theme } = getPlaybackPreferences();

  if (soundType === 'timerStart' || soundType === 'timerPause') {
    playTone(soundType, volume);
    return;
  }

  if (soundType === 'timerComplete' || soundType === 'breakComplete') {
    playChime(theme, volume);
    return;
  }

  const audio = audioCache[soundType];
  if (!audio) return;

  try {
    audio.currentTime = 0;
    audio.volume = volume;
    audio.play().catch(() => {});
  } catch {
    return;
  }
}

export { SOUNDS };
