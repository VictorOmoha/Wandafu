import { describe, it, expect, vi, beforeEach } from 'vitest'
import { configureStore } from '@reduxjs/toolkit'
import preferencesReducer, {
  initializePreferences,
  savePreferences,
  resetPreferences,
  importPreferences,
} from '../store/slices/preferencesSlice'
import { DEFAULT_PREFERENCES } from '../types/preferences'

// Mock the preferences service
vi.mock('../services/PreferencesService', () => ({
  default: {
    initialize: vi.fn().mockResolvedValue(undefined),
    exportPreferences: vi.fn().mockResolvedValue('{"theme":{"mode":"dark"}}'),
    importPreferences: vi.fn().mockResolvedValue(undefined),
    subscribe: vi.fn().mockReturnValue(() => {}),
    savePreferences: vi.fn().mockResolvedValue(undefined),
    resetPreferences: vi.fn().mockResolvedValue(undefined),
    getPreferences: vi.fn().mockReturnValue({
      theme: { mode: 'dark', accentColor: '#3b82f6', fontSize: 'medium', fontFamily: 'system', borderRadius: 'medium', animations: true },
      wallpaperSource: 'desktop',
      gravityEnabled: true,
      aiAgentSettings: { chatEnabled: true, doAgentEnabled: true, makeAgentEnabled: true, privacyLevel: 'balanced', autoAnalyzePages: true, contextRetention: 'session', cloudServicesEnabled: true },
      customizations: { sidebarPosition: 'left', tabBarPosition: 'right', showFavicons: true, animationsEnabled: true, compactMode: false, showTabPreviews: true, circularTabSize: 'medium' },
      privacy: { dataCollection: false, analyticsEnabled: false, crashReporting: true, localStorageOnly: false, clearDataOnExit: false, incognitoByDefault: false },
      performance: { tabSuspension: true, suspensionTimeout: 30, maxActiveTabs: 10, preloadPages: false, hardwareAcceleration: true, memoryOptimization: true }
    }),
  },
}))

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      preferences: preferencesReducer,
    },
    preloadedState: {
      preferences: {
        preferences: DEFAULT_PREFERENCES,
        loading: false,
        error: null,
        initialized: true,
        ...initialState,
      },
    },
  })
}

describe('SettingsModal Redux Integration', () => {
  let store: ReturnType<typeof createMockStore>

  beforeEach(() => {
    store = createMockStore()
    vi.clearAllMocks()
  })

  it('should initialize preferences successfully', async () => {
    await store.dispatch(initializePreferences())
    
    const state = store.getState().preferences
    expect(state.loading).toBe(false)
    expect(state.initialized).toBe(true)
  })

  it('should save preferences successfully', async () => {
    const updates = { gravityEnabled: false }
    
    await store.dispatch(savePreferences(updates))
    
    const state = store.getState().preferences
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('should reset preferences successfully', async () => {
    await store.dispatch(resetPreferences())
    
    const state = store.getState().preferences
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('should import preferences successfully', async () => {
    const jsonData = '{"theme": {"mode": "light"}}'
    
    await store.dispatch(importPreferences(jsonData))
    
    const state = store.getState().preferences
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('should handle store state correctly', () => {
    const state = store.getState().preferences
    
    expect(state.preferences).toHaveProperty('theme')
    expect(state.preferences).toHaveProperty('aiAgentSettings')
    expect(state.preferences).toHaveProperty('customizations')
    expect(state.preferences).toHaveProperty('privacy')
    expect(state.preferences).toHaveProperty('performance')
    expect(state.loading).toBe(false)
    expect(state.error).toBeNull()
    expect(state.initialized).toBe(true)
  })
})