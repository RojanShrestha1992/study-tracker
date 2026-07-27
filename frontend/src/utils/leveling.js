const LEVEL_THRESHOLDS = [
  0, 500, 1200, 2000, 3000, 4200, 5600, 7200, 9000, 11000,
  13200, 15600, 18200, 21000, 24000, 27200, 30600, 34200, 38000, 42000,
]

const LEVEL_TITLES = [
  'Beginner',
  'Novice',
  'Apprentice',
  'Student',
  'Learner',
  'Scholar',
  'Intellectual',
  'Thinker',
  'Expert',
  'Master',
  'Grandmaster',
  'Legend',
  'Champion',
  'Hero',
  'Virtuoso',
  'Ace',
  'Sage',
  'Oracle',
  'Architect',
  'Legendary',
]

export function getLevelInfo(totalXP) {
  const safeTotalXP = Number(totalXP || 0)
  let level = 1

  while (level < LEVEL_THRESHOLDS.length && safeTotalXP >= LEVEL_THRESHOLDS[level]) {
    level += 1
  }

  const previousLevelXP = LEVEL_THRESHOLDS[level - 1] || 0
  const nextLevelXP = LEVEL_THRESHOLDS[level] ?? LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1]
  const xpInCurrentLevel = Math.max(safeTotalXP - previousLevelXP, 0)
  const xpRangeForCurrentLevel = Math.max(nextLevelXP - previousLevelXP, 1)
  const progress = nextLevelXP === previousLevelXP
    ? 100
    : Math.min(100, Math.max(0, (xpInCurrentLevel / xpRangeForCurrentLevel) * 100))

  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    currentLevelXP: xpInCurrentLevel,
    nextLevelXP,
    progress,
    xpNeededForNext: Math.max(nextLevelXP - safeTotalXP, 0),
  }
}
