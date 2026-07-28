import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../utils/api.js'
import useToastStore from './toastStore.js'

const useSoundStore = create(
  persist(
    (set, get) => ({
      soundEnabled: true,

      setSoundEnabled: (value) => {
        const prev = get().soundEnabled
        set({ soundEnabled: value })

        api.put('/api/user/me/settings', { soundEnabled: value }).catch(() => {
          set({ soundEnabled: prev })
          useToastStore.getState().addToast('Failed to update sound settings', 'error')
        })
      },

      toggleSound: () => {
        const next = !get().soundEnabled
        get().setSoundEnabled(next)
      },

      initFromUser: (user) => {
        if (user?.settings?.soundEnabled !== undefined) {
          set({ soundEnabled: user.settings.soundEnabled })
        }
      },
    }),
    {
      name: 'study-tracker-sound',
      partialize: (state) => ({ soundEnabled: state.soundEnabled }),
    }
  )
)

export default useSoundStore

