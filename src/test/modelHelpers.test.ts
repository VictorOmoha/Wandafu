// Unit tests for model helper functions

import { describe, it, expect, beforeEach } from 'vitest'
import {
  createDefaultThemeSettings,
  createDefaultUICustomizations,
  createDefaultUserPreferences,
  createTab,
  createChatMessage,
  createWorkflowStep,
  createCompletedWorkflow,
  createScreenshot,
  createCircularIcon,
  createPoint,
  createWebpageAnalysis,
  updateTabUsage,
  calculateGravityWeight,
  sortTabsByGravity,
  addChatMessage,
  updateCurrentTab,
  addWorkflowToHistory,
  updateUserPreferences,
  findTabById,
  removeTabById,
  updateTabById,
  getRecentChatMessages,
  getActiveWorkflows,
  calculateTotalBrowsingTime,
  getMostAccessedTabs,
  getTabsByDomain,
  serializeTab,
  deserializeTab,
  serializeChatMessage,
  deserializeChatMessage,
  serializeAIContext,
  deserializeAIContext
} from '../utils/modelHelpers'
import { Tab, AIContext, ChatMessage } from '../types'

describe('Default value creators', () => {
  it('should create default theme settings', () => {
    const theme = createDefaultThemeSettings()
    expect(theme.mode).toBe('dark')
    expect(theme.accentColor).toBe('#007acc')
    expect(theme.fontSize).toBe('medium')
  })

  it('should create default UI customizations', () => {
    const customizations = createDefaultUICustomizations()
    expect(customizations.sidebarPosition).toBe('left')
    expect(customizations.tabBarPosition).toBe('right')
    expect(customizations.showFavicons).toBe(true)
    expect(customizations.animationsEnabled).toBe(true)
  })

  it('should create default user preferences', () => {
    const preferences = createDefaultUserPreferences()
    expect(preferences.gravityEnabled).toBe(true)
    expect(preferences.aiAgentSettings.chatEnabled).toBe(true)
    expect(preferences.aiAgentSettings.privacyLevel).toBe('balanced')
  })
})

describe('Factory functions', () => {
  it('should create a tab with default usage metrics', () => {
    const tab = createTab('tab-1', 'https://example.com', 'Example', 'favicon.ico', 'content')
    expect(tab.id).toBe('tab-1')
    expect(tab.url).toBe('https://example.com')
    expect(tab.title).toBe('Example')
    expect(tab.usageMetrics.accessCount).toBe(0)
    expect(tab.usageMetrics.gravityWeight).toBe(0)
  })

  it('should create a chat message', () => {
    const timestamp = new Date()
    const message = createChatMessage('msg-1', 'user', 'Hello', timestamp)
    expect(message.id).toBe('msg-1')
    expect(message.role).toBe('user')
    expect(message.content).toBe('Hello')
    expect(message.timestamp).toBe(timestamp)
  })

  it('should create a workflow step', () => {
    const step = createWorkflowStep('step-1', 'navigate', { url: 'https://example.com' }, true)
    expect(step.id).toBe('step-1')
    expect(step.action).toBe('navigate')
    expect(step.parameters.url).toBe('https://example.com')
    expect(step.completed).toBe(true)
  })

  it('should create a completed workflow', () => {
    const steps = [createWorkflowStep('step-1', 'navigate')]
    const workflow = createCompletedWorkflow('workflow-1', 'Test Workflow', steps, true)
    expect(workflow.id).toBe('workflow-1')
    expect(workflow.name).toBe('Test Workflow')
    expect(workflow.steps).toEqual(steps)
    expect(workflow.success).toBe(true)
  })

  it('should create a screenshot', () => {
    const timestamp = new Date()
    const screenshot = createScreenshot('ss-1', 'https://example.com', 'Example', 'thumb.jpg', 'full.jpg', timestamp)
    expect(screenshot.id).toBe('ss-1')
    expect(screenshot.url).toBe('https://example.com')
    expect(screenshot.thumbnailPath).toBe('thumb.jpg')
    expect(screenshot.timestamp).toBe(timestamp)
  })

  it('should create a circular icon', () => {
    const position = createPoint(100, 200)
    const icon = createCircularIcon('icon-1', 'https://example.com', 'Example', 'favicon.ico', position)
    expect(icon.id).toBe('icon-1')
    expect(icon.position).toEqual(position)
  })

  it('should create a point', () => {
    const point = createPoint(50, 75)
    expect(point.x).toBe(50)
    expect(point.y).toBe(75)
  })

  it('should create webpage analysis', () => {
    const analysis = createWebpageAnalysis('Summary', ['topic1', 'topic2'], 'positive', 5)
    expect(analysis.summary).toBe('Summary')
    expect(analysis.keyTopics).toEqual(['topic1', 'topic2'])
    expect(analysis.sentiment).toBe('positive')
    expect(analysis.readingTime).toBe(5)
  })
})

describe('Tab transformation functions', () => {
  let tab: Tab

  beforeEach(() => {
    tab = createTab('tab-1', 'https://example.com', 'Example')
  })

  it('should update tab usage metrics', () => {
    const updatedTab = updateTabUsage(tab, 300)
    expect(updatedTab.usageMetrics.accessCount).toBe(1)
    expect(updatedTab.usageMetrics.totalTimeSpent).toBe(300)
    expect(updatedTab.usageMetrics.gravityWeight).toBeGreaterThan(0)
  })

  it('should calculate gravity weight correctly', () => {
    const weight = calculateGravityWeight(5, 1000, new Date())
    expect(weight).toBeGreaterThan(0)
    expect(weight).toBeLessThanOrEqual(1)
  })

  it('should sort tabs by gravity weight', () => {
    const tab1 = { ...tab, id: 'tab-1', usageMetrics: { ...tab.usageMetrics, gravityWeight: 0.3 } }
    const tab2 = { ...tab, id: 'tab-2', usageMetrics: { ...tab.usageMetrics, gravityWeight: 0.8 } }
    const tab3 = { ...tab, id: 'tab-3', usageMetrics: { ...tab.usageMetrics, gravityWeight: 0.1 } }
    
    const sorted = sortTabsByGravity([tab1, tab2, tab3])
    expect(sorted[0].id).toBe('tab-2')
    expect(sorted[1].id).toBe('tab-1')
    expect(sorted[2].id).toBe('tab-3')
  })
})

describe('AIContext transformation functions', () => {
  let context: AIContext

  beforeEach(() => {
    context = {
      sessionId: 'session-1',
      currentTab: createTab('tab-1', 'https://example.com'),
      conversationHistory: [],
      userPreferences: createDefaultUserPreferences(),
      workflowHistory: []
    }
  })

  it('should add chat message to context', () => {
    const message = createChatMessage('msg-1', 'user', 'Hello')
    const updatedContext = addChatMessage(context, message)
    expect(updatedContext.conversationHistory).toHaveLength(1)
    expect(updatedContext.conversationHistory[0]).toEqual(message)
  })

  it('should update current tab in context', () => {
    const newTab = createTab('tab-2', 'https://newsite.com')
    const updatedContext = updateCurrentTab(context, newTab)
    expect(updatedContext.currentTab).toEqual(newTab)
  })

  it('should add workflow to history', () => {
    const workflow = createCompletedWorkflow('workflow-1', 'Test')
    const updatedContext = addWorkflowToHistory(context, workflow)
    expect(updatedContext.workflowHistory).toHaveLength(1)
    expect(updatedContext.workflowHistory[0]).toEqual(workflow)
  })

  it('should update user preferences', () => {
    const updatedContext = updateUserPreferences(context, { gravityEnabled: false })
    expect(updatedContext.userPreferences.gravityEnabled).toBe(false)
  })
})

describe('Collection utility functions', () => {
  let tabs: Tab[]

  beforeEach(() => {
    tabs = [
      createTab('tab-1', 'https://example.com', 'Example 1'),
      createTab('tab-2', 'https://test.com', 'Test'),
      createTab('tab-3', 'https://example.com/page', 'Example 2')
    ]
  })

  it('should find tab by ID', () => {
    const found = findTabById(tabs, 'tab-2')
    expect(found?.id).toBe('tab-2')
    expect(found?.title).toBe('Test')
  })

  it('should return undefined for non-existent tab', () => {
    const found = findTabById(tabs, 'non-existent')
    expect(found).toBeUndefined()
  })

  it('should remove tab by ID', () => {
    const filtered = removeTabById(tabs, 'tab-2')
    expect(filtered).toHaveLength(2)
    expect(filtered.find(tab => tab.id === 'tab-2')).toBeUndefined()
  })

  it('should update tab by ID', () => {
    const updated = updateTabById(tabs, 'tab-1', { title: 'Updated Title' })
    const updatedTab = updated.find(tab => tab.id === 'tab-1')
    expect(updatedTab?.title).toBe('Updated Title')
  })

  it('should get recent chat messages', () => {
    const messages = [
      createChatMessage('msg-1', 'user', 'Hello', new Date('2023-01-01')),
      createChatMessage('msg-2', 'assistant', 'Hi', new Date('2023-01-02')),
      createChatMessage('msg-3', 'user', 'How are you?', new Date('2023-01-03'))
    ]
    
    const recent = getRecentChatMessages(messages, 2)
    expect(recent).toHaveLength(2)
    expect(recent[0].id).toBe('msg-3') // Most recent first
    expect(recent[1].id).toBe('msg-2')
  })

  it('should get active workflows', () => {
    const workflows = [
      createCompletedWorkflow('w1', 'Success', [], true),
      createCompletedWorkflow('w2', 'Failed', [], false),
      createCompletedWorkflow('w3', 'Success 2', [], true)
    ]
    
    const active = getActiveWorkflows(workflows)
    expect(active).toHaveLength(2)
    expect(active.every(w => w.success)).toBe(true)
  })

  it('should calculate total browsing time', () => {
    tabs[0].usageMetrics.totalTimeSpent = 100
    tabs[1].usageMetrics.totalTimeSpent = 200
    tabs[2].usageMetrics.totalTimeSpent = 300
    
    const total = calculateTotalBrowsingTime(tabs)
    expect(total).toBe(600)
  })

  it('should get most accessed tabs', () => {
    tabs[0].usageMetrics.accessCount = 5
    tabs[1].usageMetrics.accessCount = 10
    tabs[2].usageMetrics.accessCount = 3
    
    const mostAccessed = getMostAccessedTabs(tabs, 2)
    expect(mostAccessed).toHaveLength(2)
    expect(mostAccessed[0].id).toBe('tab-2') // Highest access count
    expect(mostAccessed[1].id).toBe('tab-1')
  })

  it('should group tabs by domain', () => {
    const grouped = getTabsByDomain(tabs)
    expect(grouped['example.com']).toHaveLength(2)
    expect(grouped['test.com']).toHaveLength(1)
  })
})

describe('Serialization functions', () => {
  it('should serialize and deserialize tab', () => {
    const tab = createTab('tab-1', 'https://example.com', 'Example')
    tab.usageMetrics.lastAccessed = new Date('2023-01-01T12:00:00Z')
    
    const serialized = serializeTab(tab)
    const deserialized = deserializeTab(serialized)
    
    expect(deserialized.id).toBe(tab.id)
    expect(deserialized.usageMetrics.lastAccessed).toEqual(tab.usageMetrics.lastAccessed)
  })

  it('should serialize and deserialize chat message', () => {
    const message = createChatMessage('msg-1', 'user', 'Hello', new Date('2023-01-01T12:00:00Z'))
    
    const serialized = serializeChatMessage(message)
    const deserialized = deserializeChatMessage(serialized)
    
    expect(deserialized.id).toBe(message.id)
    expect(deserialized.timestamp).toEqual(message.timestamp)
  })

  it('should serialize and deserialize AI context', () => {
    const context: AIContext = {
      sessionId: 'session-1',
      currentTab: createTab('tab-1', 'https://example.com'),
      conversationHistory: [createChatMessage('msg-1', 'user', 'Hello')],
      userPreferences: createDefaultUserPreferences(),
      workflowHistory: [createCompletedWorkflow('w1', 'Test')]
    }
    
    const serialized = serializeAIContext(context)
    const deserialized = deserializeAIContext(serialized)
    
    expect(deserialized.sessionId).toBe(context.sessionId)
    expect(deserialized.conversationHistory).toHaveLength(1)
    expect(deserialized.workflowHistory).toHaveLength(1)
    expect(deserialized.currentTab.usageMetrics.lastAccessed).toBeInstanceOf(Date)
  })
})