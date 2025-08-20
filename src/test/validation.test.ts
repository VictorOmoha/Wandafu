// Unit tests for data model validation functions

import { describe, it, expect } from 'vitest'
import {
  ValidationError,
  isValidUrl,
  isValidDate,
  isValidString,
  isValidNumber,
  validatePoint,
  validateWebpageAnalysis,
  validateTab,
  validateChatMessage,
  validateThemeSettings,
  validateUICustomizations,
  validateWorkflowStep,
  validateCompletedWorkflow,
  validateUserPreferences,
  validateAIContext,
  validateScreenshot,
  validateCircularIcon
} from '../utils/validation'

describe('Helper validation functions', () => {
  describe('isValidUrl', () => {
    it('should return true for valid URLs', () => {
      expect(isValidUrl('https://example.com')).toBe(true)
      expect(isValidUrl('http://localhost:3000')).toBe(true)
      expect(isValidUrl('ftp://files.example.com')).toBe(true)
    })

    it('should return false for invalid URLs', () => {
      expect(isValidUrl('not-a-url')).toBe(false)
      expect(isValidUrl('')).toBe(false)
      expect(isValidUrl('://invalid')).toBe(false)
    })
  })

  describe('isValidDate', () => {
    it('should return true for valid dates', () => {
      expect(isValidDate(new Date())).toBe(true)
      expect(isValidDate(new Date('2023-01-01'))).toBe(true)
    })

    it('should return false for invalid dates', () => {
      expect(isValidDate('2023-01-01')).toBe(false)
      expect(isValidDate(new Date('invalid'))).toBe(false)
      expect(isValidDate(null)).toBe(false)
      expect(isValidDate(undefined)).toBe(false)
    })
  })

  describe('isValidString', () => {
    it('should return true for valid strings', () => {
      expect(isValidString('hello')).toBe(true)
      expect(isValidString('', 0)).toBe(true)
      expect(isValidString('test', 3)).toBe(true)
    })

    it('should return false for invalid strings', () => {
      expect(isValidString(123)).toBe(false)
      expect(isValidString(null)).toBe(false)
      expect(isValidString('hi', 5)).toBe(false)
    })
  })

  describe('isValidNumber', () => {
    it('should return true for valid numbers', () => {
      expect(isValidNumber(42)).toBe(true)
      expect(isValidNumber(0)).toBe(true)
      expect(isValidNumber(3.14)).toBe(true)
      expect(isValidNumber(10, 5, 15)).toBe(true)
    })

    it('should return false for invalid numbers', () => {
      expect(isValidNumber('42')).toBe(false)
      expect(isValidNumber(NaN)).toBe(false)
      expect(isValidNumber(10, 15)).toBe(false)
      expect(isValidNumber(20, 5, 15)).toBe(false)
    })
  })
})

describe('Point validation', () => {
  it('should validate correct point objects', () => {
    const validPoint = { x: 10, y: 20 }
    expect(validatePoint(validPoint)).toEqual(validPoint)
  })

  it('should throw error for invalid point objects', () => {
    expect(() => validatePoint(null)).toThrow('Point must be an object')
    expect(() => validatePoint({ x: 'invalid', y: 20 })).toThrow('Point x coordinate must be a valid number')
    expect(() => validatePoint({ x: 10, y: 'invalid' })).toThrow('Point y coordinate must be a valid number')
  })
})

describe('WebpageAnalysis validation', () => {
  const validAnalysis = {
    summary: 'Test summary',
    keyTopics: ['topic1', 'topic2'],
    sentiment: 'positive' as const,
    readingTime: 5
  }

  it('should validate correct webpage analysis', () => {
    expect(validateWebpageAnalysis(validAnalysis)).toEqual(validAnalysis)
  })

  it('should throw error for invalid analysis', () => {
    expect(() => validateWebpageAnalysis(null)).toThrow('WebpageAnalysis must be an object')
    expect(() => validateWebpageAnalysis({ ...validAnalysis, summary: '' })).toThrow('Summary must be a non-empty string')
    expect(() => validateWebpageAnalysis({ ...validAnalysis, keyTopics: 'invalid' })).toThrow('Key topics must be an array of strings')
    expect(() => validateWebpageAnalysis({ ...validAnalysis, sentiment: 'invalid' })).toThrow('Sentiment must be positive, negative, or neutral')
    expect(() => validateWebpageAnalysis({ ...validAnalysis, readingTime: -1 })).toThrow('Reading time must be a non-negative number')
  })
})

describe('Tab validation', () => {
  const validTab = {
    id: 'tab-1',
    url: 'https://example.com',
    title: 'Example Site',
    favicon: 'https://example.com/favicon.ico',
    content: 'Page content',
    usageMetrics: {
      accessCount: 5,
      totalTimeSpent: 300,
      lastAccessed: new Date(),
      gravityWeight: 0.8
    }
  }

  it('should validate correct tab objects', () => {
    expect(validateTab(validTab)).toEqual(validTab)
  })

  it('should validate tab with AI analysis', () => {
    const tabWithAnalysis = {
      ...validTab,
      aiAnalysis: {
        summary: 'Test summary',
        keyTopics: ['topic1'],
        sentiment: 'neutral' as const,
        readingTime: 3
      }
    }
    expect(validateTab(tabWithAnalysis)).toEqual(tabWithAnalysis)
  })

  it('should throw error for invalid tab objects', () => {
    expect(() => validateTab(null)).toThrow('Tab must be an object')
    expect(() => validateTab({ ...validTab, id: '' })).toThrow('Tab ID must be a non-empty string')
    expect(() => validateTab({ ...validTab, url: 'invalid-url' })).toThrow('Tab URL must be a valid URL string')
    expect(() => validateTab({ ...validTab, usageMetrics: null })).toThrow('Usage metrics must be an object')
    expect(() => validateTab({ ...validTab, usageMetrics: { ...validTab.usageMetrics, accessCount: -1 } })).toThrow('Access count must be a non-negative number')
  })
})

describe('ChatMessage validation', () => {
  const validMessage = {
    id: 'msg-1',
    role: 'user' as const,
    content: 'Hello AI',
    timestamp: new Date()
  }

  it('should validate correct chat messages', () => {
    expect(validateChatMessage(validMessage)).toEqual(validMessage)
  })

  it('should throw error for invalid messages', () => {
    expect(() => validateChatMessage(null)).toThrow('ChatMessage must be an object')
    expect(() => validateChatMessage({ ...validMessage, id: '' })).toThrow('Message ID must be a non-empty string')
    expect(() => validateChatMessage({ ...validMessage, role: 'invalid' })).toThrow('Message role must be user or assistant')
    expect(() => validateChatMessage({ ...validMessage, content: '' })).toThrow('Message content must be a non-empty string')
    expect(() => validateChatMessage({ ...validMessage, timestamp: 'invalid' })).toThrow('Message timestamp must be a valid Date')
  })
})

describe('ThemeSettings validation', () => {
  const validTheme = {
    mode: 'dark' as const,
    accentColor: '#007acc',
    fontSize: 'medium' as const
  }

  it('should validate correct theme settings', () => {
    expect(validateThemeSettings(validTheme)).toEqual(validTheme)
  })

  it('should throw error for invalid theme settings', () => {
    expect(() => validateThemeSettings(null)).toThrow('ThemeSettings must be an object')
    expect(() => validateThemeSettings({ ...validTheme, mode: 'invalid' })).toThrow('Theme mode must be light or dark')
    expect(() => validateThemeSettings({ ...validTheme, accentColor: '' })).toThrow('Accent color must be a non-empty string')
    expect(() => validateThemeSettings({ ...validTheme, fontSize: 'invalid' })).toThrow('Font size must be small, medium, or large')
  })
})

describe('UICustomizations validation', () => {
  const validCustomizations = {
    sidebarPosition: 'left' as const,
    tabBarPosition: 'right' as const,
    showFavicons: true,
    animationsEnabled: true
  }

  it('should validate correct UI customizations', () => {
    expect(validateUICustomizations(validCustomizations)).toEqual(validCustomizations)
  })

  it('should throw error for invalid customizations', () => {
    expect(() => validateUICustomizations(null)).toThrow('UICustomizations must be an object')
    expect(() => validateUICustomizations({ ...validCustomizations, sidebarPosition: 'invalid' })).toThrow('Sidebar position must be left or right')
    expect(() => validateUICustomizations({ ...validCustomizations, showFavicons: 'invalid' })).toThrow('Show favicons must be a boolean')
  })
})

describe('WorkflowStep validation', () => {
  const validStep = {
    id: 'step-1',
    action: 'navigate',
    parameters: { url: 'https://example.com' },
    completed: false
  }

  it('should validate correct workflow steps', () => {
    expect(validateWorkflowStep(validStep)).toEqual(validStep)
  })

  it('should throw error for invalid steps', () => {
    expect(() => validateWorkflowStep(null)).toThrow('WorkflowStep must be an object')
    expect(() => validateWorkflowStep({ ...validStep, id: '' })).toThrow('Step ID must be a non-empty string')
    expect(() => validateWorkflowStep({ ...validStep, action: '' })).toThrow('Step action must be a non-empty string')
    expect(() => validateWorkflowStep({ ...validStep, parameters: null })).toThrow('Step parameters must be an object')
    expect(() => validateWorkflowStep({ ...validStep, completed: 'invalid' })).toThrow('Step completed must be a boolean')
  })
})

describe('CompletedWorkflow validation', () => {
  const validWorkflow = {
    id: 'workflow-1',
    name: 'Test Workflow',
    steps: [{
      id: 'step-1',
      action: 'navigate',
      parameters: { url: 'https://example.com' },
      completed: true
    }],
    completedAt: new Date(),
    success: true
  }

  it('should validate correct workflows', () => {
    expect(validateCompletedWorkflow(validWorkflow)).toEqual(validWorkflow)
  })

  it('should throw error for invalid workflows', () => {
    expect(() => validateCompletedWorkflow(null)).toThrow('CompletedWorkflow must be an object')
    expect(() => validateCompletedWorkflow({ ...validWorkflow, id: '' })).toThrow('Workflow ID must be a non-empty string')
    expect(() => validateCompletedWorkflow({ ...validWorkflow, steps: 'invalid' })).toThrow('Workflow steps must be an array')
    expect(() => validateCompletedWorkflow({ ...validWorkflow, success: 'invalid' })).toThrow('Workflow success must be a boolean')
  })
})

describe('UserPreferences validation', () => {
  const validPreferences = {
    theme: {
      mode: 'dark' as const,
      accentColor: '#007acc',
      fontSize: 'medium' as const
    },
    wallpaperSource: '/path/to/wallpaper.jpg',
    gravityEnabled: true,
    aiAgentSettings: {
      chatEnabled: true,
      doAgentEnabled: true,
      makeAgentEnabled: false,
      privacyLevel: 'balanced' as const
    },
    customizations: {
      sidebarPosition: 'left' as const,
      tabBarPosition: 'right' as const,
      showFavicons: true,
      animationsEnabled: true
    }
  }

  it('should validate correct user preferences', () => {
    expect(validateUserPreferences(validPreferences)).toEqual(validPreferences)
  })

  it('should throw error for invalid preferences', () => {
    expect(() => validateUserPreferences(null)).toThrow('UserPreferences must be an object')
    expect(() => validateUserPreferences({ ...validPreferences, gravityEnabled: 'invalid' })).toThrow('Gravity enabled must be a boolean')
    expect(() => validateUserPreferences({ ...validPreferences, aiAgentSettings: null })).toThrow('AI agent settings must be an object')
  })
})

describe('AIContext validation', () => {
  const validContext = {
    sessionId: 'session-123',
    currentTab: {
      id: 'tab-1',
      url: 'https://example.com',
      title: 'Example',
      favicon: 'favicon.ico',
      content: 'content',
      usageMetrics: {
        accessCount: 1,
        totalTimeSpent: 100,
        lastAccessed: new Date(),
        gravityWeight: 0.5
      }
    },
    conversationHistory: [{
      id: 'msg-1',
      role: 'user' as const,
      content: 'Hello',
      timestamp: new Date()
    }],
    userPreferences: {
      theme: {
        mode: 'light' as const,
        accentColor: '#007acc',
        fontSize: 'medium' as const
      },
      wallpaperSource: 'wallpaper.jpg',
      gravityEnabled: true,
      aiAgentSettings: {
        chatEnabled: true,
        doAgentEnabled: true,
        makeAgentEnabled: true,
        privacyLevel: 'balanced' as const
      },
      customizations: {
        sidebarPosition: 'left' as const,
        tabBarPosition: 'right' as const,
        showFavicons: true,
        animationsEnabled: true
      }
    },
    workflowHistory: []
  }

  it('should validate correct AI context', () => {
    expect(validateAIContext(validContext)).toEqual(validContext)
  })

  it('should throw error for invalid context', () => {
    expect(() => validateAIContext(null)).toThrow('AIContext must be an object')
    expect(() => validateAIContext({ ...validContext, sessionId: '' })).toThrow('Session ID must be a non-empty string')
    expect(() => validateAIContext({ ...validContext, conversationHistory: 'invalid' })).toThrow('Conversation history must be an array')
  })
})

describe('Screenshot validation', () => {
  const validScreenshot = {
    id: 'screenshot-1',
    url: 'https://example.com',
    title: 'Example Screenshot',
    timestamp: new Date(),
    thumbnailPath: '/path/to/thumb.jpg',
    fullPath: '/path/to/full.jpg'
  }

  it('should validate correct screenshots', () => {
    expect(validateScreenshot(validScreenshot)).toEqual(validScreenshot)
  })

  it('should throw error for invalid screenshots', () => {
    expect(() => validateScreenshot(null)).toThrow('Screenshot must be an object')
    expect(() => validateScreenshot({ ...validScreenshot, url: 'invalid-url' })).toThrow('Screenshot URL must be a valid URL string')
    expect(() => validateScreenshot({ ...validScreenshot, thumbnailPath: '' })).toThrow('Screenshot thumbnail path must be a non-empty string')
  })
})

describe('CircularIcon validation', () => {
  const validIcon = {
    id: 'icon-1',
    url: 'https://example.com',
    title: 'Example Icon',
    favicon: 'favicon.ico',
    position: { x: 100, y: 200 }
  }

  it('should validate correct circular icons', () => {
    expect(validateCircularIcon(validIcon)).toEqual(validIcon)
  })

  it('should throw error for invalid icons', () => {
    expect(() => validateCircularIcon(null)).toThrow('CircularIcon must be an object')
    expect(() => validateCircularIcon({ ...validIcon, url: 'invalid-url' })).toThrow('Icon URL must be a valid URL string')
    expect(() => validateCircularIcon({ ...validIcon, position: { x: 'invalid', y: 200 } })).toThrow('Point x coordinate must be a valid number')
  })
})

describe('ValidationError', () => {
  it('should create validation errors with field information', () => {
    const error = new ValidationError('Test error', 'testField')
    expect(error.message).toBe('Test error')
    expect(error.field).toBe('testField')
    expect(error.name).toBe('ValidationError')
  })
})