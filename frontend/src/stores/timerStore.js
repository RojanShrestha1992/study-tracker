import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const initialState = {
  mode: 'focus',
  timeLeft: 1500,
  isRunning: false,
  sessionCount: 1,
  selectedSubjectId: null,
  selectedTaskId: null,
}

function getDurationForMode(mode, settings) {
  const dur = settings || { workDuration: 25, shortBreak: 5, longBreak: 15 }
  if (mode === 'focus') return dur.workDuration * 60
  if (mode === 'shortBreak') return dur.shortBreak * 60
  return dur.longBreak * 60
}

const useTimerStore = create(
  persist(
    (set, get) => ({
      ...initialState,

      start: () => set({ isRunning: true }),
      pause: () => set({ isRunning: false }),
      reset: (settings) => set((state) => ({
        isRunning: false,
        timeLeft: getDurationForMode(state.mode, settings),
      })),
      skip: (settings) => set((state) => {
        const dur = settings || { workDuration: 25, shortBreak: 5, longBreak: 15, sessionsBeforeLongBreak: 4 }
        const { mode, sessionCount } = state

        if (mode === 'focus') {
          const nextMode = sessionCount >= dur.sessionsBeforeLongBreak ? 'longBreak' : 'shortBreak'
          return { mode: nextMode, timeLeft: getDurationForMode(nextMode, dur), isRunning: false }
        }

        return { mode: 'focus', timeLeft: getDurationForMode('focus', dur), isRunning: false }
      }),
      tick: () => set((state) => ({ timeLeft: state.timeLeft > 0 ? state.timeLeft - 1 : 0 })),
      setSubject: (id) => set({ selectedSubjectId: id, selectedTaskId: null }),
      setTask: (id) => set({ selectedTaskId: id }),
      switchMode: (newMode, durations) => {
        set({ mode: newMode, timeLeft: getDurationForMode(newMode, durations), isRunning: false })
      },
      initTimer: (settings) => {
        const current = get()
        const target = getDurationForMode(current.mode, settings)

        if (!current.isRunning && current.timeLeft !== target) {
          set({ timeLeft: target })
        }
      },
    }),
    {
      name: 'study-tracker-timer',
      partialize: (state) => ({
        mode: state.mode,
        timeLeft: state.timeLeft,
        isRunning: state.isRunning,
        sessionCount: state.sessionCount,
        selectedSubjectId: state.selectedSubjectId,
        selectedTaskId: state.selectedTaskId,
      }),
    }
  )
)

export default useTimerStore
