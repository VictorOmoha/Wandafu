export interface UserPreferences {
  theme: ThemeSettings
  aiAgentSettings: AIAgentSettings
  customizations: UICustomizations
  privacy: PrivacySettings
  performance: PerformanceSettings
}

export interface ThemeSettings {
  mode: 'light' | 'dark' | 'auto'
  primaryColor: string
  fontSize: number
  fontFamily: string
}

export interface AIAgentSettings {
  chatEnabled: boolean
  doAgentEnabled: boolean
  makeAgentEnabled: boolean
  apiKey?: string
  model: string
}

export interface UICustomizations {
  sidebarPosition: 'left' | 'right'
  tabStyle: 'circular' | 'traditional'
  showFavicons: boolean
  compactMode: boolean
}

export interface PrivacySettings {
  trackingProtection: boolean
  cookieBlocking: boolean
  dataCollection: boolean
}

export interface PerformanceSettings {
  tabSuspension: boolean
  memoryOptimization: boolean
  preloadPages: boolean
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: {
    mode: 'dark',
    primaryColor: '#007acc',
    fontSize: 14,
    fontFamily: 'Inter'
  },
  aiAgentSettings: {
    chatEnabled: true,
    doAgentEnabled: true,
    makeAgentEnabled: true,
    model: 'gpt-3.5-turbo'
  },
  customizations: {
    sidebarPosition: 'left',
    tabStyle: 'circular',
    showFavicons: true,
    compactMode: false
  },
  privacy: {
    trackingProtection: true,
    cookieBlocking: false,
    dataCollection: false
  },
  performance: {
    tabSuspension: true,
    memoryOptimization: true,
    preloadPages: false
  }
}