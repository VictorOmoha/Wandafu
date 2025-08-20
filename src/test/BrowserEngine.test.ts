import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// Mock uuid first
vi.mock('uuid', () => ({
  v4: vi.fn(() => 'test-tab-id'),
}))

// Mock Electron modules
vi.mock('electron', () => {
  const mockWebContentsInstance = {
    loadURL: vi.fn(),
    destroy: vi.fn(),
    isDestroyed: vi.fn(() => false),
    executeJavaScript: vi.fn(),
    on: vi.fn(),
  }

  return {
    webContents: {
      create: vi.fn(() => mockWebContentsInstance),
    },
    BrowserWindow: vi.fn(),
  }
})

// Import after mocking
import { BrowserEngine } from '@/services/BrowserEngine'

describe('BrowserEngine', () => {
  let browserEngine: BrowserEngine
  let mockWebContents: any
  let mockWebContentsInstance: any

  beforeEach(async () => {
    vi.clearAllMocks()
    
    // Get the mocked modules
    const electronModule = await import('electron')
    mockWebContents = electronModule.webContents
    mockWebContentsInstance = mockWebContents.create()
    
    mockWebContentsInstance.loadURL.mockResolvedValue(undefined)
    mockWebContentsInstance.executeJavaScript.mockResolvedValue('page content')
    
    browserEngine = new BrowserEngine()
  })

  afterEach(() => {
    browserEngine.cleanup()
  })

  describe('createTab', () => {
    it('should create a new tab with correct properties', async () => {
      const url = 'https://example.com'
      
      const tab = await browserEngine.createTab(url)
      
      expect(tab).toMatchObject({
        id: 'test-tab-id',
        url: url,
        title: 'Loading...',
        favicon: '',
        content: '',
        usageMetrics: {
          accessCount: 1,
          totalTimeSpent: 0,
          gravityWeight: 1,
        },
      })
      expect(tab.usageMetrics.lastAccessed).toBeInstanceOf(Date)
    })

    it('should create WebContents with correct security settings', async () => {
      await browserEngine.createTab('https://example.com')
      
      expect(mockWebContents.create).toHaveBeenCalledWith({
        nodeIntegration: false,
        contextIsolation: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
      })
    })

    it('should set up event listeners for the tab', async () => {
      await browserEngine.createTab('https://example.com')
      
      expect(mockWebContentsInstance.on).toHaveBeenCalledWith('page-title-updated', expect.any(Function))
      expect(mockWebContentsInstance.on).toHaveBeenCalledWith('page-favicon-updated', expect.any(Function))
      expect(mockWebContentsInstance.on).toHaveBeenCalledWith('did-navigate', expect.any(Function))
      expect(mockWebContentsInstance.on).toHaveBeenCalledWith('did-finish-load', expect.any(Function))
      expect(mockWebContentsInstance.on).toHaveBeenCalledWith('did-fail-load', expect.any(Function))
    })

    it('should navigate to the provided URL', async () => {
      const url = 'https://example.com'
      
      await browserEngine.createTab(url)
      
      expect(mockWebContentsInstance.loadURL).toHaveBeenCalledWith(url)
    })
  })

  describe('navigateTab', () => {
    it('should navigate existing tab to new URL', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      const newUrl = 'https://newsite.com'
      
      await browserEngine.navigateTab(tab.id, newUrl)
      
      expect(mockWebContentsInstance.loadURL).toHaveBeenCalledWith(newUrl)
      
      const updatedTab = browserEngine.getTab(tab.id)
      expect(updatedTab?.url).toBe(newUrl)
      expect(updatedTab?.usageMetrics.accessCount).toBe(2)
    })

    it('should throw error for non-existent tab', async () => {
      await expect(browserEngine.navigateTab('non-existent', 'https://example.com'))
        .rejects.toThrow('Tab non-existent not found')
    })

    it('should handle navigation errors', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      mockWebContentsInstance.loadURL.mockRejectedValue(new Error('Navigation failed'))
      
      await expect(browserEngine.navigateTab(tab.id, 'invalid-url'))
        .rejects.toThrow('Navigation failed')
    })
  })

  describe('closeTab', () => {
    it('should close tab and clean up resources', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      
      await browserEngine.closeTab(tab.id)
      
      expect(mockWebContentsInstance.destroy).toHaveBeenCalled()
      expect(browserEngine.getTab(tab.id)).toBeUndefined()
    })

    it('should handle closing non-existent tab gracefully', async () => {
      await expect(browserEngine.closeTab('non-existent')).resolves.not.toThrow()
    })

    it('should not destroy already destroyed WebContents', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      mockWebContentsInstance.isDestroyed.mockReturnValue(true)
      
      await browserEngine.closeTab(tab.id)
      
      expect(mockWebContentsInstance.destroy).not.toHaveBeenCalled()
    })
  })

  describe('getTab', () => {
    it('should return tab by ID', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      
      const retrievedTab = browserEngine.getTab(tab.id)
      
      expect(retrievedTab).toEqual(tab)
    })

    it('should return undefined for non-existent tab', () => {
      const retrievedTab = browserEngine.getTab('non-existent')
      
      expect(retrievedTab).toBeUndefined()
    })
  })

  describe('getAllTabs', () => {
    it('should return all tabs', async () => {
      const tab1 = await browserEngine.createTab('https://example1.com')
      const tab2 = await browserEngine.createTab('https://example2.com')
      
      const allTabs = browserEngine.getAllTabs()
      
      expect(allTabs).toHaveLength(2)
      expect(allTabs).toContain(tab1)
      expect(allTabs).toContain(tab2)
    })

    it('should return empty array when no tabs exist', () => {
      const allTabs = browserEngine.getAllTabs()
      
      expect(allTabs).toEqual([])
    })
  })

  describe('updateTabUsage', () => {
    it('should update tab usage metrics', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      const initialAccessCount = tab.usageMetrics.accessCount
      
      browserEngine.updateTabUsage(tab.id)
      
      const updatedTab = browserEngine.getTab(tab.id)
      expect(updatedTab?.usageMetrics.accessCount).toBe(initialAccessCount + 1)
      expect(updatedTab?.usageMetrics.lastAccessed).toBeInstanceOf(Date)
    })

    it('should handle updating non-existent tab gracefully', () => {
      expect(() => browserEngine.updateTabUsage('non-existent')).not.toThrow()
    })
  })

  describe('cleanup', () => {
    it('should destroy all WebContents and clear data', async () => {
      await browserEngine.createTab('https://example1.com')
      await browserEngine.createTab('https://example2.com')
      
      browserEngine.cleanup()
      
      expect(mockWebContentsInstance.destroy).toHaveBeenCalledTimes(2)
      expect(browserEngine.getAllTabs()).toEqual([])
    })

    it('should not destroy already destroyed WebContents during cleanup', async () => {
      await browserEngine.createTab('https://example.com')
      mockWebContentsInstance.isDestroyed.mockReturnValue(true)
      
      browserEngine.cleanup()
      
      expect(mockWebContentsInstance.destroy).not.toHaveBeenCalled()
    })
  })

  describe('event handling', () => {
    it('should update tab title when page-title-updated event fires', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      
      // Simulate the event
      const titleUpdateCallback = mockWebContentsInstance.on.mock.calls
        .find(call => call[0] === 'page-title-updated')?.[1]
      
      expect(titleUpdateCallback).toBeDefined()
      
      titleUpdateCallback({}, 'New Page Title')
      
      const updatedTab = browserEngine.getTab(tab.id)
      expect(updatedTab?.title).toBe('New Page Title')
    })

    it('should update tab favicon when page-favicon-updated event fires', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      
      // Simulate the event
      const faviconUpdateCallback = mockWebContentsInstance.on.mock.calls
        .find(call => call[0] === 'page-favicon-updated')?.[1]
      
      expect(faviconUpdateCallback).toBeDefined()
      
      faviconUpdateCallback({}, ['https://example.com/favicon.ico'])
      
      const updatedTab = browserEngine.getTab(tab.id)
      expect(updatedTab?.favicon).toBe('https://example.com/favicon.ico')
    })

    it('should update tab URL when did-navigate event fires', async () => {
      const tab = await browserEngine.createTab('https://example.com')
      
      // Simulate the event
      const navigateCallback = mockWebContentsInstance.on.mock.calls
        .find(call => call[0] === 'did-navigate')?.[1]
      
      expect(navigateCallback).toBeDefined()
      
      navigateCallback({}, 'https://redirected.com')
      
      const updatedTab = browserEngine.getTab(tab.id)
      expect(updatedTab?.url).toBe('https://redirected.com')
    })
  })
})