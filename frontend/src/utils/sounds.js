const SOUNDS = {
  timerComplete: '/sounds/timer-complete.mp3',
  breakComplete: '/sounds/break-complete.mp3',
  xpEarned: '/sounds/xp-earned.mp3',
  badgeUnlock: '/sounds/badge-unlock.mp3',
  levelUp: '/sounds/level-up.mp3',
}

const audioCache = {}

Object.entries(SOUNDS).forEach(([key, path]) => {
  audioCache[key] = new Audio(path)
})

export function playSound(soundType, enabled) {
  if (!enabled) return

  const audio = audioCache[soundType]
  if (!audio) return

  try {
    audio.currentTime = 0
    audio.volume = 0.5
    audio.play().catch(() => {})
  } catch {
    // Silently handle autoplay restrictions
  }
}

export { SOUNDS }

