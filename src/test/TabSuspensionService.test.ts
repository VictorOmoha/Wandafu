import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { TabSuspensionService } from '../services/TabSuspensionService'

// Mock EventEmitter
vi.mock('events', async () => {
  const actual = await vi.importActual('events')
  return {
    ...actual,
    EventEmitter: class MockEventEmitter {
      private listeners: Map<string, Function[]> = new Map()
      
      on(event: string, listener: Function) {
        if (!this.listeners.has(event)) {
          this.listeners.set(event, [])
        }
        this.listeners.get(event)!.push(listener)
      }
      
      emit(event: string, ...args: any[]) {
        const eventListeners = this.listeners.get(event)
        if (eventListeners) {
          eventListeners.forEach(listener => listener(...args))
        }
      }
      
      removeListener(event: string, listener: Function) {
        const eventListeners = this.listeners.get(event)
        if (eventListeners) {
          const index = eventListeners.indexOf(listener)
          if (index > -1) {
            eventListeners.splice(index, 1)
          }
        }
      }
      
      removeAllListeners() {
        this.listeners.clear()
      }
    }
  }
})

// Mock performance monitor
vi.mock('../services/PerformanceMonitor', () => ({
  performanceMonitor: {
    on: vi.fn(),
    getTabsForSuspension: vi.fn(() => ['inactive-tab-1', 'inactive-tab-2']),
    updateTabMetrics: vi.fn()
  }
}))

// Mock window.electronAPI
Object.defineProperty(window, 'electronAPI', {
  value: {
    getTab: vi.fn(),
    navigateTab: vi.fn()
  },
  writable: true
})

describe('TabSuspensionService', () => {
  let tabSuspensionService: TabSuspensionService

  beforeEach(() => {
    tabSuspensionService = new TabSuspensionService()
    vi.clearAllMocks()
  })

  afterEach(() => {
    tabSuspensionService.cleanup()
  })

  describe('initialization', () => {
    it('should initialize with default settings', () => {
      const settings = tabSuspensionService.getSettings()
      
      expect(settings.enabled).toBe(true)
      expect(settings.suspendAfterMinutes).toBe(30)
      expect(settings.excludeAudioTabs).toBe(true)
      expect(settings.excludePinnedTabs).toBe(true)
      expect(settings.excludeFormTabs).toBe(true)
    })

    it('should start suspension timer on initialization', () => {
      const spy = vi.spyOn(global, 'setInterval')
      
      new TabSuspensionService()
      
      expect(spy).toHaveBeenCalled()
    })
  })

  describe('tab suspension', () => {
    it('should suspend a tab successfully', async () => {
      const tabId = 'test-tab-1'
      const mockTab = {
        id: tabId,
        url: 'https://example.com',
        title: 'Test Page',
        favicon: 'https://example.com/favicon.ico',
        isActive: false
      }

      // Mock getTab to return our test tab
      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)

      const result = await tabSuspensionService.suspendTab(tabId)
      
      expect(result).toBe(true)
      expect(tabSuspensionService.isTabSuspended(tabId)).toBe(true)
    })

    it('should not suspend already suspended tab', async () => {
      const tabId = 'test-tab-1'
      const mockTab = {
        id: tabId,
        url: 'https://example.com',
        title: 'Test Page',
        favicon: 'https://example.com/favicon.ico',
        isActive: false
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)

      // Suspend the tab first
      await tabSuspensionService.suspendTab(tabId)
      
      // Try to suspend again
      const result = await tabSuspensionService.suspendTab(tabId)
      
      expect(result).toBe(false)
    })

    it('should not suspend active tabs', async () => {
      const tabId = 'active-tab'
      const mockTab = {
        id: tabId,
        url: 'https://example.com',
        title: 'Active Page',
        favicon: 'https://example.com/favicon.ico',
        isActive: true
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)

      const shouldSuspend = await tabSuspensionService['shouldSuspendTab'](tabId)
      
      expect(shouldSuspend).toBe(false)
    })

    it('should emit tabSuspended event when tab is suspended', async () => {
      const tabId = 'test-tab-1'
      const mockTab = {
        id: tabId,
        url: 'https://example.com',
        title: 'Test Page',
        favicon: 'https://example.com/favicon.ico',
        isActive: false
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)

      const suspendedSpy = vi.fn()
      tabSuspensionService.on('tabSuspended', suspendedSpy)

      await tabSuspensionService.suspendTab(tabId)
      
      expect(suspendedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          tabId,
          url: mockTab.url,
          title: mockTab.title
        })
      )
    })
  })

  describe('tab resumption', () => {
    it('should resume a suspended tab', async () => {
      const tabId = 'test-tab-1'
      const mockTab = {
        id: tabId,
        url: 'https://example.com',
        title: 'Test Page',
        favicon: 'https://example.com/favicon.ico',
        isActive: false
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)
      window.electronAPI.navigateTab = vi.fn().mockResolvedValue(undefined)

      // Suspend the tab first
      await tabSuspensionService.suspendTab(tabId)
      
      // Resume the tab
      const result = await tabSuspensionService.resumeTab(tabId)
      
      expect(result).toBe(true)
      expect(tabSuspensionService.isTabSuspended(tabId)).toBe(false)
      expect(window.electronAPI.navigateTab).toHaveBeenCalledWith(tabId, mockTab.url)
    })

    it('should not resume non-suspended tab', async () => {
      const tabId = 'not-suspended-tab'
      
      const result = await tabSuspensionService.resumeTab(tabId)
      
      expect(result).toBe(false)
    })

    it('should emit tabResumed event when tab is resumed', async () => {
      const tabId = 'test-tab-1'
      const mockTab = {
        id: tabId,
        url: 'https://example.com',
        title: 'Test Page',
        favicon: 'https://example.com/favicon.ico',
        isActive: false
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)
      window.electronAPI.navigateTab = vi.fn().mockResolvedValue(undefined)

      const resumedSpy = vi.fn()
      tabSuspensionService.on('tabResumed', resumedSpy)

      // Suspend then resume
      await tabSuspensionService.suspendTab(tabId)
      await tabSuspensionService.resumeTab(tabId)
      
      expect(resumedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          tabId
        })
      )
    })
  })

  describe('bulk operations', () => {
    it('should suspend multiple inactive tabs', async () => {
      const mockTabs = [
        { id: 'tab1', url: 'https://example1.com', title: 'Page 1', favicon: '', isActive: false },
        { id: 'tab2', url: 'https://example2.com', title: 'Page 2', favicon: '', isActive: false }
      ]

      window.electronAPI.getTab = vi.fn()
        .mockResolvedValueOnce(mockTabs[0])
        .mockResolvedValueOnce(mockTabs[1])

      const suspendedTabs = await tabSuspensionService.suspendInactiveTabs(2)
      
      expect(suspendedTabs.length).toBe(2)
      expect(suspendedTabs).toContain('inactive-tab-1')
      expect(suspendedTabs).toContain('inactive-tab-2')
    })

    it('should resume all suspended tabs', async () => {
      const mockTabs = [
        { id: 'tab1', url: 'https://example1.com', title: 'Page 1', favicon: '', isActive: false },
        { id: 'tab2', url: 'https://example2.com', title: 'Page 2', favicon: '', isActive: false }
      ]

      window.electronAPI.getTab = vi.fn()
        .mockResolvedValueOnce(mockTabs[0])
        .mockResolvedValueOnce(mockTabs[1])
      window.electronAPI.navigateTab = vi.fn().mockResolvedValue(undefined)

      // Suspend tabs first
      await tabSuspensionService.suspendTab('tab1')
      await tabSuspensionService.suspendTab('tab2')
      
      // Resume all
      const resumedTabs = await tabSuspensionService.resumeAllTabs()
      
      expect(resumedTabs.length).toBe(2)
      expect(resumedTabs).toContain('tab1')
      expect(resumedTabs).toContain('tab2')
    })
  })

  describe('settings management', () => {
    it('should update suspension settings', () => {
      const newSettings = {
        suspendAfterMinutes: 60,
        excludeAudioTabs: false
      }

      tabSuspensionService.updateSettings(newSettings)
      const settings = tabSuspensionService.getSettings()
      
      expect(settings.suspendAfterMinutes).toBe(60)
      expect(settings.excludeAudioTabs).toBe(false)
    })

    it('should emit settingsUpdated event when settings change', () => {
      const settingsUpdatedSpy = vi.fn()
      tabSuspensionService.on('settingsUpdated', settingsUpdatedSpy)

      tabSuspensionService.updateSettings({ suspendAfterMinutes: 45 })
      
      expect(settingsUpdatedSpy).toHaveBeenCalled()
    })

    it('should enable/disable suspension', () => {
      tabSuspensionService.setEnabled(false)
      
      expect(tabSuspensionService.getSettings().enabled).toBe(false)
      
      tabSuspensionService.setEnabled(true)
      
      expect(tabSuspensionService.getSettings().enabled).toBe(true)
    })
  })

  describe('statistics', () => {
    it('should return suspension statistics', async () => {
      const mockTab = {
        id: 'test-tab',
        url: 'https://example.com',
        title: 'Test Page',
        favicon: '',
        isActive: false
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)

      // Suspend a tab
      await tabSuspensionService.suspendTab('test-tab')
      
      const stats = tabSuspensionService.getStatistics()
      
      expect(stats.totalSuspended).toBe(1)
      expect(stats.memoryFreed).toBeGreaterThanOrEqual(0)
      expect(stats.oldestSuspension).toBeInstanceOf(Date)
      expect(stats.averageSuspensionTime).toBeGreaterThanOrEqual(0)
    })

    it('should return empty statistics when no tabs suspended', () => {
      const stats = tabSuspensionService.getStatistics()
      
      expect(stats.totalSuspended).toBe(0)
      expect(stats.memoryFreed).toBe(0)
      expect(stats.oldestSuspension).toBeNull()
      expect(stats.averageSuspensionTime).toBe(0)
    })
  })

  describe('suspended tabs management', () => {
    it('should return list of suspended tabs', async () => {
      const mockTab = {
        id: 'test-tab',
        url: 'https://example.com',
        title: 'Test Page',
        favicon: '',
        isActive: false
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)

      await tabSuspensionService.suspendTab('test-tab')
      
      const suspendedTabs = tabSuspensionService.getSuspendedTabs()
      
      expect(suspendedTabs.length).toBe(1)
      expect(suspendedTabs[0].tabId).toBe('test-tab')
      expect(suspendedTabs[0].url).toBe('https://example.com')
    })

    it('should check if tab is suspended', async () => {
      const mockTab = {
        id: 'test-tab',
        url: 'https://example.com',
        title: 'Test Page',
        favicon: '',
        isActive: false
      }

      window.electronAPI.getTab = vi.fn().mockResolvedValue(mockTab)

      expect(tabSuspensionService.isTabSuspended('test-tab')).toBe(false)
      
      await tabSuspensionService.suspendTab('test-tab')
      
      expect(tabSuspensionService.isTabSuspended('test-tab')).toBe(true)
    })
  })

  describe('cleanup', () => {
    it('should cleanup all resources', () => {
      const clearIntervalSpy = vi.spyOn(global, 'clearInterval')
      
      tabSuspensionService.cleanup()
      
      expect(clearIntervalSpy).toHaveBeenCalled()
      expect(tabSuspensionService.getSuspendedTabs().length).toBe(0)
    })
  })
})