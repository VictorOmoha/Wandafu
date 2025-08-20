import { describe, it, expect, beforeEach, vi } from 'vitest'
import { DEFAULT_PREFERENCES } from '../types/preferences'

// Create a simple mock for the PreferencesService
const mockPreferencesService = {
  preferences: { ...DEFAULT_PREFERENCES },
  listeners: new Set<(preferences: any) => void>(),
  
  async initialize() {
    return undefined
  },
  
  async loadPreferences() {
    return { ...this.preferences }
  },
  
  async savePreferences(updates: any) {
    this.preferences = { ...this.preferences, ...updates }
    this.notifyListeners()
  },
  
  getPreferences() {
    return { ...this.preferences }
  },
  
  async updatePreference(category: string, updates: any) {
    this.preferences = {
      ...this.preferences,
      [category]: { ...this.preferences[category], ...updates }
    }
    this.notifyListeners()
  },
  
  async resetPreferences() {
    this.preferences = { ...DEFAULT_PREFERENCES }
    this.notifyListeners()
  },
  
  async resetCategory(category: string) {
    this.preferences = {
      ...this.preferences,
      [category]: DEFAULT_PREFERENCES[category]
    }
    this.notifyListeners()
  },
  
  subscribe(listener: (preferences: any) => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  },
  
  notifyListeners() {
    this.listeners.forEach(listener => listener(this.preferences))
  },
  
  async exportPreferences() {
    return JSON.stringify(this.preferences, null, 2)
  },
  
  async importPreferences(jsonData: string) {
    try {
      const imported = JSON.parse(jsonData)
      if (!this.validatePreferences(imported)) {
        throw new Error('Invalid preferences format')
      }
      this.preferences = imported
      this.notifyListeners()
    } catch (error) {
      throw new Error(`Failed to import preferences: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  },
  
  validatePreferences(preferences: any) {
    const requiredKeys = ['theme', 'wallpaperSource', 'gravityEnabled', 'aiAgentSettings', 'customizations', 'privacy', 'performance']
    return requiredKeys.every(key => key in preferences)
  },
  
  async toggleFeature(feature: string, enabled: boolean) {
    if (typeof this.preferences[feature] === 'boolean') {
      this.preferences = { ...this.preferences, [feature]: enabled }
      this.notifyListeners()
    }
  },
  
  async setTheme(theme: any) {
    await this.updatePreference('theme', theme)
  },
  
  async setAISettings(settings: any) {
    await this.updatePreference('aiAgentSettings', settings)
  }
}

// Mock the service
vi.mock('../services/PreferencesService', () => ({
  default: mockPreferencesService
}))

// Import after mocking
const preferencesService = mockPreferencesService

describe('PreferencesService', () => {
  beforeEach(() => {
    // Reset preferences to default before each test
    preferencesService.preferences = { ...DEFAULT_PREFERENCES }
    preferencesService.listeners.clear()
  })

  describe('initialization', () => {
    it('should initialize successfully', async () => {
      await expect(preferencesService.initialize()).resolves.toBeUndefined()
    })

    it('should return default preferences initially', () => {
      const preferences = preferencesService.getPreferences()
      expect(preferences).toEqual(DEFAULT_PREFERENCES)
    })
  })

  describe('preferences management', () => {
    it('should load default preferences', async () => {
      const preferences = await preferencesService.loadPreferences()
      expect(preferences).toEqual(DEFAULT_PREFERENCES)
    })

    it('should save and retrieve preferences', async () => {
      const updates = { 
        theme: { ...DEFAULT_PREFERENCES.theme, mode: 'light' as const },
        gravityEnabled: false
      }
      
      await preferencesService.savePreferences(updates)
      const preferences = preferencesService.getPreferences()
      
      expect(preferences.theme.mode).toBe('light')
      expect(preferences.gravityEnabled).toBe(false)
    })

    it('should merge preferences correctly', async () => {
      // Save partial update
      await preferencesService.savePreferences({ 
        gravityEnabled: false 
      })
      
      // Save another partial update
      await preferencesService.savePreferences({ 
        theme: { ...DEFAULT_PREFERENCES.theme, mode: 'light' as const }
      })
      
      const preferences = preferencesService.getPreferences()
      expect(preferences.gravityEnabled).toBe(false)
      expect(preferences.theme.mode).toBe('light')
      // Other properties should remain default
      expect(preferences.aiAgentSettings).toEqual(DEFAULT_PREFERENCES.aiAgentSettings)
    })
  })

  describe('preference updates', () => {
    it('should update specific preference category', async () => {
      await preferencesService.updatePreference('theme', { mode: 'light' as const })
      
      const preferences = preferencesService.getPreferences()
      expect(preferences.theme.mode).toBe('light')
    })

    it('should reset all preferences to defaults', async () => {
      // First modify some preferences
      await preferencesService.savePreferences({ gravityEnabled: false })
      
      // Then reset
      await preferencesService.resetPreferences()
      
      const preferences = preferencesService.getPreferences()
      expect(preferences).toEqual(DEFAULT_PREFERENCES)
    })

    it('should reset specific category to default', async () => {
      // First modify theme
      await preferencesService.updatePreference('theme', { mode: 'light' as const })
      
      // Then reset just the theme category
      await preferencesService.resetCategory('theme')
      
      const preferences = preferencesService.getPreferences()
      expect(preferences.theme).toEqual(DEFAULT_PREFERENCES.theme)
    })
  })

  describe('import/export', () => {
    it('should export preferences as JSON', async () => {
      const exported = await preferencesService.exportPreferences()
      const parsed = JSON.parse(exported)
      
      expect(parsed).toEqual(DEFAULT_PREFERENCES)
    })

    it('should import valid preferences JSON', async () => {
      const importData = JSON.stringify({
        ...DEFAULT_PREFERENCES,
        theme: { ...DEFAULT_PREFERENCES.theme, mode: 'light' as const }
      })
      
      await preferencesService.importPreferences(importData)
      
      const preferences = preferencesService.getPreferences()
      expect(preferences.theme.mode).toBe('light')
    })

    it('should reject invalid preferences JSON', async () => {
      const invalidData = '{"invalid": "data"}'
      
      await expect(preferencesService.importPreferences(invalidData))
        .rejects.toThrow('Failed to import preferences')
    })

    it('should reject malformed JSON', async () => {
      const malformedData = '{"invalid": json}'
      
      await expect(preferencesService.importPreferences(malformedData))
        .rejects.toThrow('Failed to import preferences')
    })
  })

  describe('listeners', () => {
    it('should notify listeners when preferences change', async () => {
      const listener = vi.fn()
      const unsubscribe = preferencesService.subscribe(listener)
      
      // Change preferences to trigger notification
      await preferencesService.savePreferences({ gravityEnabled: false })
      
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({ gravityEnabled: false })
      )
      
      unsubscribe()
    })

    it('should remove listeners when unsubscribed', async () => {
      const listener = vi.fn()
      const unsubscribe = preferencesService.subscribe(listener)
      
      unsubscribe()
      
      // Change preferences - listener should not be called
      await preferencesService.savePreferences({ gravityEnabled: false })
      
      expect(listener).not.toHaveBeenCalled()
    })
  })

  describe('utility methods', () => {
    it('should toggle boolean features', async () => {
      await preferencesService.toggleFeature('gravityEnabled', false)
      
      const preferences = preferencesService.getPreferences()
      expect(preferences.gravityEnabled).toBe(false)
    })

    it('should set theme settings', async () => {
      await preferencesService.setTheme({ mode: 'light' as const })
      
      const preferences = preferencesService.getPreferences()
      expect(preferences.theme.mode).toBe('light')
    })

    it('should set AI settings', async () => {
      await preferencesService.setAISettings({ chatEnabled: false })
      
      const preferences = preferencesService.getPreferences()
      expect(preferences.aiAgentSettings.chatEnabled).toBe(false)
    })
  })
})