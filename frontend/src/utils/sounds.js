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

function playTone(type, enabled) {
  if (!enabled) return;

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
    gain.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.14);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.16);
  });
}

export function playSound(soundType, enabled) {
  if (!enabled) return;

  if (soundType === 'timerStart' || soundType === 'timerPause') {
    playTone(soundType, enabled);
    return;
  }

  const audio = audioCache[soundType];
  if (!audio) return;

  try {
    audio.currentTime = 0;
    audio.volume = 0.5;
    audio.play().catch(() => {});
  } catch {
    return;
  }
}

export { SOUNDS };
