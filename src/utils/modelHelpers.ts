// Helper functions for creating and transforming data models

import { Tab, AIContext, UserPreferences, ChatMessage, WebpageAnalysis, ThemeSettings, UICustomizations, CompletedWorkflow, WorkflowStep, Screenshot, CircularIcon, Point } from '../types'

// Default values for models
export const createDefaultThemeSettings = (): ThemeSettings => ({
  mode: 'dark',
  accentColor: '#007acc',
  fontSize: 'medium'
})

export const createDefaultUICustomizations = (): UICustomizations => ({
  sidebarPosition: 'left',
  tabBarPosition: 'right',
  showFavicons: true,
  animationsEnabled: true
})

export const createDefaultUserPreferences = (): UserPreferences => ({
  theme: createDefaultThemeSettings(),
  wallpaperSource: '',
  gravityEnabled: true,
  aiAgentSettings: {
    chatEnabled: true,
    doAgentEnabled: true,
    makeAgentEnabled: true,
    privacyLevel: 'balanced'
  },
  customizations: createDefaultUICustomizations()
})

// Factory functions for creating model instances
export const createTab = (
  id: string,
  url: string,
  title: string = '',
  favicon: string = '',
  content: string = ''
): Tab => ({
  id,
  url,
  title,
  favicon,
  content,
  usageMetrics: {
    accessCount: 0,
    totalTimeSpent: 0,
    lastAccessed: new Date(),
    gravityWeight: 0
  }
})

export const createChatMessage = (
  id: string,
  role: 'user' | 'assistant',
  content: string,
  timestamp: Date = new Date()
): ChatMessage => ({
  id,
  role,
  content,
  timestamp
})

export const createWorkflowStep = (
  id: string,
  action: string,
  parameters: Record<string, any> = {},
  completed: boolean = false
): WorkflowStep => ({
  id,
  action,
  parameters,
  completed
})

export const createCompletedWorkflow = (
  id: string,
  name: string,
  steps: WorkflowStep[] = [],
  success: boolean = true,
  completedAt: Date = new Date()
): CompletedWorkflow => ({
  id,
  name,
  steps,
  completedAt,
  success
})

export const createScreenshot = (
  id: string,
  url: string,
  title: string,
  thumbnailPath: string,
  fullPath: string,
  timestamp: Date = new Date()
): Screenshot => ({
  id,
  url,
  title,
  timestamp,
  thumbnailPath,
  fullPath
})

export const createCircularIcon = (
  id: string,
  url: string,
  title: string,
  favicon: string,
  position: Point
): CircularIcon => ({
  id,
  url,
  title,
  favicon,
  position
})

export const createPoint = (x: number, y: number): Point => ({ x, y })

export const createWebpageAnalysis = (
  summary: string,
  keyTopics: string[] = [],
  sentiment: 'positive' | 'negative' | 'neutral' = 'neutral',
  readingTime: number = 0
): WebpageAnalysis => ({
  summary,
  keyTopics,
  sentiment,
  readingTime
})

// Transformation functions
export const updateTabUsage = (tab: Tab, timeSpent: number = 0): Tab => {
  const updatedMetrics = {
    ...tab.usageMetrics,
    accessCount: tab.usageMetrics.accessCount + 1,
    totalTimeSpent: tab.usageMetrics.totalTimeSpent + timeSpent,
    lastAccessed: new Date(),
    gravityWeight: calculateGravityWeight(
      tab.usageMetrics.accessCount + 1,
      tab.usageMetrics.totalTimeSpent + timeSpent,
      new Date()
    )
  }

  return {
    ...tab,
    usageMetrics: updatedMetrics
  }
}

export const calculateGravityWeight = (
  accessCount: number,
  totalTimeSpent: number,
  lastAccessed: Date
): number => {
  const now = new Date()
  const hoursSinceAccess = (now.getTime() - lastAccessed.getTime()) / (1000 * 60 * 60)
  
  // Base weight from access count and time spent
  const baseWeight = Math.log(accessCount + 1) * 0.3 + Math.log(totalTimeSpent + 1) * 0.2
  
  // Decay factor based on time since last access
  const decayFactor = Math.exp(-hoursSinceAccess / 24) // Decay over 24 hours
  
  return Math.min(1, baseWeight * decayFactor)
}

export const sortTabsByGravity = (tabs: Tab[]): Tab[] => {
  return [...tabs].sort((a, b) => b.usageMetrics.gravityWeight - a.usageMetrics.gravityWeight)
}

export const addChatMessage = (
  context: AIContext,
  message: ChatMessage
): AIContext => ({
  ...context,
  conversationHistory: [...context.conversationHistory, message]
})

export const updateCurrentTab = (
  context: AIContext,
  tab: Tab
): AIContext => ({
  ...context,
  currentTab: tab
})

export const addWorkflowToHistory = (
  context: AIContext,
  workflow: CompletedWorkflow
): AIContext => ({
  ...context,
  workflowHistory: [...context.workflowHistory, workflow]
})

export const updateUserPreferences = (
  context: AIContext,
  preferences: Partial<UserPreferences>
): AIContext => ({
  ...context,
  userPreferences: {
    ...context.userPreferences,
    ...preferences
  }
})

// Utility functions for working with collections
export const findTabById = (tabs: Tab[], id: string): Tab | undefined => {
  return tabs.find(tab => tab.id === id)
}

export const removeTabById = (tabs: Tab[], id: string): Tab[] => {
  return tabs.filter(tab => tab.id !== id)
}

export const updateTabById = (tabs: Tab[], id: string, updates: Partial<Tab>): Tab[] => {
  return tabs.map(tab => 
    tab.id === id ? { ...tab, ...updates } : tab
  )
}

export const getRecentChatMessages = (
  messages: ChatMessage[],
  limit: number = 10
): ChatMessage[] => {
  return messages
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, limit)
}

export const getActiveWorkflows = (workflows: CompletedWorkflow[]): CompletedWorkflow[] => {
  return workflows.filter(workflow => workflow.success)
}

export const calculateTotalBrowsingTime = (tabs: Tab[]): number => {
  return tabs.reduce((total, tab) => total + tab.usageMetrics.totalTimeSpent, 0)
}

export const getMostAccessedTabs = (tabs: Tab[], limit: number = 5): Tab[] => {
  return [...tabs]
    .sort((a, b) => b.usageMetrics.accessCount - a.usageMetrics.accessCount)
    .slice(0, limit)
}

export const getTabsByDomain = (tabs: Tab[]): Record<string, Tab[]> => {
  return tabs.reduce((domains, tab) => {
    try {
      const domain = new URL(tab.url).hostname
      if (!domains[domain]) {
        domains[domain] = []
      }
      domains[domain].push(tab)
      return domains
    } catch {
      // Invalid URL, skip
      return domains
    }
  }, {} as Record<string, Tab[]>)
}

// Serialization helpers for storage
export const serializeTab = (tab: Tab): string => {
  return JSON.stringify({
    ...tab,
    usageMetrics: {
      ...tab.usageMetrics,
      lastAccessed: tab.usageMetrics.lastAccessed.toISOString()
    }
  })
}

export const deserializeTab = (serialized: string): Tab => {
  const parsed = JSON.parse(serialized)
  return {
    ...parsed,
    usageMetrics: {
      ...parsed.usageMetrics,
      lastAccessed: new Date(parsed.usageMetrics.lastAccessed)
    }
  }
}

export const serializeChatMessage = (message: ChatMessage): string => {
  return JSON.stringify({
    ...message,
    timestamp: message.timestamp.toISOString()
  })
}

export const deserializeChatMessage = (serialized: string): ChatMessage => {
  const parsed = JSON.parse(serialized)
  return {
    ...parsed,
    timestamp: new Date(parsed.timestamp)
  }
}

export const serializeAIContext = (context: AIContext): string => {
  return JSON.stringify({
    ...context,
    currentTab: {
      ...context.currentTab,
      usageMetrics: {
        ...context.currentTab.usageMetrics,
        lastAccessed: context.currentTab.usageMetrics.lastAccessed.toISOString()
      }
    },
    conversationHistory: context.conversationHistory.map(msg => ({
      ...msg,
      timestamp: msg.timestamp.toISOString()
    })),
    workflowHistory: context.workflowHistory.map(workflow => ({
      ...workflow,
      completedAt: workflow.completedAt.toISOString()
    }))
  })
}

export const deserializeAIContext = (serialized: string): AIContext => {
  const parsed = JSON.parse(serialized)
  return {
    ...parsed,
    currentTab: {
      ...parsed.currentTab,
      usageMetrics: {
        ...parsed.currentTab.usageMetrics,
        lastAccessed: new Date(parsed.currentTab.usageMetrics.lastAccessed)
      }
    },
    conversationHistory: parsed.conversationHistory.map((msg: any) => ({
      ...msg,
      timestamp: new Date(msg.timestamp)
    })),
    workflowHistory: parsed.workflowHistory.map((workflow: any) => ({
      ...workflow,
      completedAt: new Date(workflow.completedAt)
    }))
  }
}