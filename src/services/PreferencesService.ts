import { UserPreferences, DEFAULT_PREFERENCES } from '../types/preferences'

class PreferencesService {
  private preferences: UserPreferences = { ...DEFAULT_PREFERENCES }
  private initialized = false

  async initialize(): Promise<void> {
    if (this.initialized) return
    
    try {
      await this.loadPreferences()
      this.initialized = true
    } catch (error) {
      console.error('Failed to initialize preferences:', error)
      this.preferences = { ...DEFAULT_PREFERENCES }
      this.initialized = true
    }
  }

  async loadPreferences(): Promise<UserPreferences> {
    try {
      const stored = localStorage.getItem('ai-browser-preferences')
      if (stored) {
        this.preferences = { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) }
      }
    } catch (error) {
      console.error('Failed to load preferences:', error)
    }
    return this.preferences
  }

  async savePreferences(updates: Partial<UserPreferences>): Promise<void> {
    try {
      this.preferences = { ...this.preferences, ...updates }
      localStorage.setItem('ai-browser-preferences', JSON.stringify(this.preferences))
    } catch (error) {
      console.error('Failed to save preferences:', error)
    }
  }

  getPreferences(): UserPreferences {
    return { ...this.preferences }
  }

  async updatePreference(category: keyof UserPreferences, updates: any): Promise<void> {
    this.preferences = {
      ...this.preferences,
      [category]: { ...this.preferences[category], ...updates }
    }
    await this.savePreferences(this.preferences)
  }

  async resetPreferences(): Promise<void> {
    this.preferences = { ...DEFAULT_PREFERENCES }
    localStorage.removeItem('ai-browser-preferences')
  }

  async resetCategory(category: keyof UserPreferences): Promise<void> {
    this.preferences = {
      ...this.preferences,
      [category]: { ...DEFAULT_PREFERENCES[category] }
    }
    await this.savePreferences(this.preferences)
  }

  async importPreferences(jsonData: string): Promise<void> {
    try {
      const imported = JSON.parse(jsonData)
      this.preferences = { ...DEFAULT_PREFERENCES, ...imported }
      await this.savePreferences(this.preferences)
    } catch (error) {
      throw new Error('Invalid preferences data')
    }
  }

  exportPreferences(): string {
    return JSON.stringify(this.preferences, null, 2)
  }
}

export default new PreferencesService()