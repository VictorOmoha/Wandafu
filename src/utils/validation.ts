// Data validation functions for AI Browser application models

import { Tab, AIContext, UserPreferences, ChatMessage, WebpageAnalysis, ThemeSettings, UICustomizations, CompletedWorkflow, WorkflowStep, Screenshot, CircularIcon, Point } from '../types'

// Validation error class
export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

// Helper validation functions
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

export const isValidDate = (date: any): date is Date => {
  return date instanceof Date && !isNaN(date.getTime())
}

export const isValidString = (value: any, minLength = 0): value is string => {
  return typeof value === 'string' && value.length >= minLength
}

export const isValidNumber = (value: any, min?: number, max?: number): value is number => {
  if (typeof value !== 'number' || isNaN(value)) return false
  if (min !== undefined && value < min) return false
  if (max !== undefined && value > max) return false
  return true
}

// Point validation
export const validatePoint = (point: any): Point => {
  if (!point || typeof point !== 'object') {
    throw new ValidationError('Point must be an object')
  }
  
  if (!isValidNumber(point.x)) {
    throw new ValidationError('Point x coordinate must be a valid number', 'x')
  }
  
  if (!isValidNumber(point.y)) {
    throw new ValidationError('Point y coordinate must be a valid number', 'y')
  }
  
  return {
    x: point.x,
    y: point.y
  }
}

// WebpageAnalysis validation
export const validateWebpageAnalysis = (analysis: any): WebpageAnalysis => {
  if (!analysis || typeof analysis !== 'object') {
    throw new ValidationError('WebpageAnalysis must be an object')
  }
  
  if (!isValidString(analysis.summary, 1)) {
    throw new ValidationError('Summary must be a non-empty string', 'summary')
  }
  
  if (!Array.isArray(analysis.keyTopics) || !analysis.keyTopics.every((topic: any) => isValidString(topic))) {
    throw new ValidationError('Key topics must be an array of strings', 'keyTopics')
  }
  
  if (!['positive', 'negative', 'neutral'].includes(analysis.sentiment)) {
    throw new ValidationError('Sentiment must be positive, negative, or neutral', 'sentiment')
  }
  
  if (!isValidNumber(analysis.readingTime, 0)) {
    throw new ValidationError('Reading time must be a non-negative number', 'readingTime')
  }
  
  return {
    summary: analysis.summary,
    keyTopics: analysis.keyTopics,
    sentiment: analysis.sentiment,
    readingTime: analysis.readingTime
  }
}

// Tab validation
export const validateTab = (tab: any): Tab => {
  if (!tab || typeof tab !== 'object') {
    throw new ValidationError('Tab must be an object')
  }
  
  if (!isValidString(tab.id, 1)) {
    throw new ValidationError('Tab ID must be a non-empty string', 'id')
  }
  
  if (!isValidString(tab.url, 1) || !isValidUrl(tab.url)) {
    throw new ValidationError('Tab URL must be a valid URL string', 'url')
  }
  
  if (!isValidString(tab.title)) {
    throw new ValidationError('Tab title must be a string', 'title')
  }
  
  if (!isValidString(tab.favicon)) {
    throw new ValidationError('Tab favicon must be a string', 'favicon')
  }
  
  if (!isValidString(tab.content)) {
    throw new ValidationError('Tab content must be a string', 'content')
  }
  
  // Validate usage metrics
  if (!tab.usageMetrics || typeof tab.usageMetrics !== 'object') {
    throw new ValidationError('Usage metrics must be an object', 'usageMetrics')
  }
  
  if (!isValidNumber(tab.usageMetrics.accessCount, 0)) {
    throw new ValidationError('Access count must be a non-negative number', 'usageMetrics.accessCount')
  }
  
  if (!isValidNumber(tab.usageMetrics.totalTimeSpent, 0)) {
    throw new ValidationError('Total time spent must be a non-negative number', 'usageMetrics.totalTimeSpent')
  }
  
  if (!isValidDate(tab.usageMetrics.lastAccessed)) {
    throw new ValidationError('Last accessed must be a valid Date', 'usageMetrics.lastAccessed')
  }
  
  if (!isValidNumber(tab.usageMetrics.gravityWeight, 0)) {
    throw new ValidationError('Gravity weight must be a non-negative number', 'usageMetrics.gravityWeight')
  }
  
  // Validate optional AI analysis
  let aiAnalysis: WebpageAnalysis | undefined
  if (tab.aiAnalysis !== undefined) {
    aiAnalysis = validateWebpageAnalysis(tab.aiAnalysis)
  }
  
  return {
    id: tab.id,
    url: tab.url,
    title: tab.title,
    favicon: tab.favicon,
    content: tab.content,
    usageMetrics: {
      accessCount: tab.usageMetrics.accessCount,
      totalTimeSpent: tab.usageMetrics.totalTimeSpent,
      lastAccessed: tab.usageMetrics.lastAccessed,
      gravityWeight: tab.usageMetrics.gravityWeight
    },
    aiAnalysis
  }
}

// ChatMessage validation
export const validateChatMessage = (message: any): ChatMessage => {
  if (!message || typeof message !== 'object') {
    throw new ValidationError('ChatMessage must be an object')
  }
  
  if (!isValidString(message.id, 1)) {
    throw new ValidationError('Message ID must be a non-empty string', 'id')
  }
  
  if (!['user', 'assistant'].includes(message.role)) {
    throw new ValidationError('Message role must be user or assistant', 'role')
  }
  
  if (!isValidString(message.content, 1)) {
    throw new ValidationError('Message content must be a non-empty string', 'content')
  }
  
  if (!isValidDate(message.timestamp)) {
    throw new ValidationError('Message timestamp must be a valid Date', 'timestamp')
  }
  
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    timestamp: message.timestamp
  }
}

// ThemeSettings validation
export const validateThemeSettings = (theme: any): ThemeSettings => {
  if (!theme || typeof theme !== 'object') {
    throw new ValidationError('ThemeSettings must be an object')
  }
  
  if (!['light', 'dark'].includes(theme.mode)) {
    throw new ValidationError('Theme mode must be light or dark', 'mode')
  }
  
  if (!isValidString(theme.accentColor, 1)) {
    throw new ValidationError('Accent color must be a non-empty string', 'accentColor')
  }
  
  if (!['small', 'medium', 'large'].includes(theme.fontSize)) {
    throw new ValidationError('Font size must be small, medium, or large', 'fontSize')
  }
  
  return {
    mode: theme.mode,
    accentColor: theme.accentColor,
    fontSize: theme.fontSize
  }
}

// UICustomizations validation
export const validateUICustomizations = (customizations: any): UICustomizations => {
  if (!customizations || typeof customizations !== 'object') {
    throw new ValidationError('UICustomizations must be an object')
  }
  
  if (!['left', 'right'].includes(customizations.sidebarPosition)) {
    throw new ValidationError('Sidebar position must be left or right', 'sidebarPosition')
  }
  
  if (!['left', 'right'].includes(customizations.tabBarPosition)) {
    throw new ValidationError('Tab bar position must be left or right', 'tabBarPosition')
  }
  
  if (typeof customizations.showFavicons !== 'boolean') {
    throw new ValidationError('Show favicons must be a boolean', 'showFavicons')
  }
  
  if (typeof customizations.animationsEnabled !== 'boolean') {
    throw new ValidationError('Animations enabled must be a boolean', 'animationsEnabled')
  }
  
  return {
    sidebarPosition: customizations.sidebarPosition,
    tabBarPosition: customizations.tabBarPosition,
    showFavicons: customizations.showFavicons,
    animationsEnabled: customizations.animationsEnabled
  }
}

// WorkflowStep validation
export const validateWorkflowStep = (step: any): WorkflowStep => {
  if (!step || typeof step !== 'object') {
    throw new ValidationError('WorkflowStep must be an object')
  }
  
  if (!isValidString(step.id, 1)) {
    throw new ValidationError('Step ID must be a non-empty string', 'id')
  }
  
  if (!isValidString(step.action, 1)) {
    throw new ValidationError('Step action must be a non-empty string', 'action')
  }
  
  if (!step.parameters || typeof step.parameters !== 'object') {
    throw new ValidationError('Step parameters must be an object', 'parameters')
  }
  
  if (typeof step.completed !== 'boolean') {
    throw new ValidationError('Step completed must be a boolean', 'completed')
  }
  
  return {
    id: step.id,
    action: step.action,
    parameters: step.parameters,
    completed: step.completed
  }
}

// CompletedWorkflow validation
export const validateCompletedWorkflow = (workflow: any): CompletedWorkflow => {
  if (!workflow || typeof workflow !== 'object') {
    throw new ValidationError('CompletedWorkflow must be an object')
  }
  
  if (!isValidString(workflow.id, 1)) {
    throw new ValidationError('Workflow ID must be a non-empty string', 'id')
  }
  
  if (!isValidString(workflow.name, 1)) {
    throw new ValidationError('Workflow name must be a non-empty string', 'name')
  }
  
  if (!Array.isArray(workflow.steps)) {
    throw new ValidationError('Workflow steps must be an array', 'steps')
  }
  
  const validatedSteps = workflow.steps.map((step: any, index: number) => {
    try {
      return validateWorkflowStep(step)
    } catch (error) {
      throw new ValidationError(`Invalid step at index ${index}: ${error.message}`, `steps[${index}]`)
    }
  })
  
  if (!isValidDate(workflow.completedAt)) {
    throw new ValidationError('Workflow completedAt must be a valid Date', 'completedAt')
  }
  
  if (typeof workflow.success !== 'boolean') {
    throw new ValidationError('Workflow success must be a boolean', 'success')
  }
  
  return {
    id: workflow.id,
    name: workflow.name,
    steps: validatedSteps,
    completedAt: workflow.completedAt,
    success: workflow.success
  }
}

// UserPreferences validation
export const validateUserPreferences = (preferences: any): UserPreferences => {
  if (!preferences || typeof preferences !== 'object') {
    throw new ValidationError('UserPreferences must be an object')
  }
  
  const theme = validateThemeSettings(preferences.theme)
  
  if (!isValidString(preferences.wallpaperSource)) {
    throw new ValidationError('Wallpaper source must be a string', 'wallpaperSource')
  }
  
  if (typeof preferences.gravityEnabled !== 'boolean') {
    throw new ValidationError('Gravity enabled must be a boolean', 'gravityEnabled')
  }
  
  // Validate AI agent settings
  if (!preferences.aiAgentSettings || typeof preferences.aiAgentSettings !== 'object') {
    throw new ValidationError('AI agent settings must be an object', 'aiAgentSettings')
  }
  
  const aiSettings = preferences.aiAgentSettings
  if (typeof aiSettings.chatEnabled !== 'boolean') {
    throw new ValidationError('Chat enabled must be a boolean', 'aiAgentSettings.chatEnabled')
  }
  
  if (typeof aiSettings.doAgentEnabled !== 'boolean') {
    throw new ValidationError('Do agent enabled must be a boolean', 'aiAgentSettings.doAgentEnabled')
  }
  
  if (typeof aiSettings.makeAgentEnabled !== 'boolean') {
    throw new ValidationError('Make agent enabled must be a boolean', 'aiAgentSettings.makeAgentEnabled')
  }
  
  if (!['strict', 'balanced', 'open'].includes(aiSettings.privacyLevel)) {
    throw new ValidationError('Privacy level must be strict, balanced, or open', 'aiAgentSettings.privacyLevel')
  }
  
  const customizations = validateUICustomizations(preferences.customizations)
  
  return {
    theme,
    wallpaperSource: preferences.wallpaperSource,
    gravityEnabled: preferences.gravityEnabled,
    aiAgentSettings: {
      chatEnabled: aiSettings.chatEnabled,
      doAgentEnabled: aiSettings.doAgentEnabled,
      makeAgentEnabled: aiSettings.makeAgentEnabled,
      privacyLevel: aiSettings.privacyLevel
    },
    customizations
  }
}

// AIContext validation
export const validateAIContext = (context: any): AIContext => {
  if (!context || typeof context !== 'object') {
    throw new ValidationError('AIContext must be an object')
  }
  
  if (!isValidString(context.sessionId, 1)) {
    throw new ValidationError('Session ID must be a non-empty string', 'sessionId')
  }
  
  const currentTab = validateTab(context.currentTab)
  
  if (!Array.isArray(context.conversationHistory)) {
    throw new ValidationError('Conversation history must be an array', 'conversationHistory')
  }
  
  const conversationHistory = context.conversationHistory.map((message: any, index: number) => {
    try {
      return validateChatMessage(message)
    } catch (error) {
      throw new ValidationError(`Invalid message at index ${index}: ${error.message}`, `conversationHistory[${index}]`)
    }
  })
  
  const userPreferences = validateUserPreferences(context.userPreferences)
  
  if (!Array.isArray(context.workflowHistory)) {
    throw new ValidationError('Workflow history must be an array', 'workflowHistory')
  }
  
  const workflowHistory = context.workflowHistory.map((workflow: any, index: number) => {
    try {
      return validateCompletedWorkflow(workflow)
    } catch (error) {
      throw new ValidationError(`Invalid workflow at index ${index}: ${error.message}`, `workflowHistory[${index}]`)
    }
  })
  
  return {
    sessionId: context.sessionId,
    currentTab,
    conversationHistory,
    userPreferences,
    workflowHistory
  }
}

// Screenshot validation
export const validateScreenshot = (screenshot: any): Screenshot => {
  if (!screenshot || typeof screenshot !== 'object') {
    throw new ValidationError('Screenshot must be an object')
  }
  
  if (!isValidString(screenshot.id, 1)) {
    throw new ValidationError('Screenshot ID must be a non-empty string', 'id')
  }
  
  if (!isValidString(screenshot.url, 1) || !isValidUrl(screenshot.url)) {
    throw new ValidationError('Screenshot URL must be a valid URL string', 'url')
  }
  
  if (!isValidString(screenshot.title)) {
    throw new ValidationError('Screenshot title must be a string', 'title')
  }
  
  if (!isValidDate(screenshot.timestamp)) {
    throw new ValidationError('Screenshot timestamp must be a valid Date', 'timestamp')
  }
  
  if (!isValidString(screenshot.thumbnailPath, 1)) {
    throw new ValidationError('Screenshot thumbnail path must be a non-empty string', 'thumbnailPath')
  }
  
  if (!isValidString(screenshot.fullPath, 1)) {
    throw new ValidationError('Screenshot full path must be a non-empty string', 'fullPath')
  }
  
  return {
    id: screenshot.id,
    url: screenshot.url,
    title: screenshot.title,
    timestamp: screenshot.timestamp,
    thumbnailPath: screenshot.thumbnailPath,
    fullPath: screenshot.fullPath
  }
}

// CircularIcon validation
export const validateCircularIcon = (icon: any): CircularIcon => {
  if (!icon || typeof icon !== 'object') {
    throw new ValidationError('CircularIcon must be an object')
  }
  
  if (!isValidString(icon.id, 1)) {
    throw new ValidationError('Icon ID must be a non-empty string', 'id')
  }
  
  if (!isValidString(icon.url, 1) || !isValidUrl(icon.url)) {
    throw new ValidationError('Icon URL must be a valid URL string', 'url')
  }
  
  if (!isValidString(icon.title)) {
    throw new ValidationError('Icon title must be a string', 'title')
  }
  
  if (!isValidString(icon.favicon)) {
    throw new ValidationError('Icon favicon must be a string', 'favicon')
  }
  
  const position = validatePoint(icon.position)
  
  return {
    id: icon.id,
    url: icon.url,
    title: icon.title,
    favicon: icon.favicon,
    position
  }
}