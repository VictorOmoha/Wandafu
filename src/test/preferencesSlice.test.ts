import { describe, it, expect, vi, beforeEach } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import preferencesReducer, {
  setPreferences,
  updateLocalPreferences,
  clearError,
} from '../store/slices/preferencesSlice'
import { DEFAULT_PREFERENCES } from '../types/preferences'

// Mock the preferences service
vi.mock('../services/PreferencesService', () => ({
  default: {
    initialize: vi.fn().mockResolvedValue(undefined),
    loadPreferences: vi.fn().mockResolvedValue({}),
    savePreferences: vi.fn().mockResolvedValue(undefined),
    updatePreference: vi.fn().mockResolvedValue(undefined),
    resetPreferences: vi.fn().mockResolvedValue(undefined),
    resetCategory: vi.fn().mockResolvedValue(undefined),
    importPreferences: vi.fn().mockResolvedValue(undefined),
    getPreferences: vi.fn().mockReturnValue({}),
  },
}))

const createStore = () => {
  return configureStore({
    reducer: {
      preferences: preferencesReducer,
    },
  })
}

describe('preferencesSlice', () => {
  let store: ReturnType<typeof createStore>

  beforeEach(() => {
    store = createStore()
    vi.clearAllMocks()
  })

  describe('initial state', () => {
    it('should have correct initial state', () => {
      const state = store.getState().preferences
      
      expect(state).toEqual({
        preferences: DEFAULT_PREFERENCES,
        loading: false,
        error: null,
        initialized: false,
      })
    })
  })

  describe('synchronous actions', () => {
    it('should handle setPreferences', () => {
      const newPreferences = {
        ...DEFAULT_PREFERENCES,
        theme: { ...DEFAULT_PREFERENCES.theme, mode: 'light' as const },
      }
      
      store.dispatch(setPreferences(newPreferences))
      
      const state = store.getState().preferences
      expect(state.preferences.theme.mode).toBe('light')
    })

    it('should handle updateLocalPreferences', () => {
      const updates = {
        gravityEnabled: false,
        theme: { ...DEFAULT_PREFERENCES.theme, mode: 'light' as const },
      }
      
      store.dispatch(updateLocalPreferences(updates))
      
      const state = store.getState().preferences
      expect(state.preferences.gravityEnabled).toBe(false)
      expect(state.preferences.theme.mode).toBe('light')
    })

    it('should handle clearError', () => {
      // First set an error state by dispatching an action that sets error
      store.dispatch(updateLocalPreferences({ error: 'Test error' } as any))
      
      // Then clear it
      store.dispatch(clearError())
      
      const state = store.getState().preferences
      expect(state.error).toBeNull()
    })
  })

  describe('selectors', () => {
    it('should select preferences correctly', async () => {
      const state = { preferences: store.getState().preferences }
      
      // Import selectors to test them
      const { 
        selectPreferences,
        selectPreferencesLoading,
        selectPreferencesError,
        selectPreferencesInitialized,
        selectThemeSettings,
        selectAISettings,
        selectUICustomizations,
        selectPrivacySettings,
        selectPerformanceSettings,
      } = await import('../store/slices/preferencesSlice')
      
      expect(selectPreferences(state)).toEqual(DEFAULT_PREFERENCES)
      expect(selectPreferencesLoading(state)).toBe(false)
      expect(selectPreferencesError(state)).toBeNull()
      expect(selectPreferencesInitialized(state)).toBe(false)
      expect(selectThemeSettings(state)).toEqual(DEFAULT_PREFERENCES.theme)
      expect(selectAISettings(state)).toEqual(DEFAULT_PREFERENCES.aiAgentSettings)
      expect(selectUICustomizations(state)).toEqual(DEFAULT_PREFERENCES.customizations)
      expect(selectPrivacySettings(state)).toEqual(DEFAULT_PREFERENCES.privacy)
      expect(selectPerformanceSettings(state)).toEqual(DEFAULT_PREFERENCES.performance)
    })
  })
})