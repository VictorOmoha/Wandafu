// Browser Engine service for managing Chromium integration and tab operations
import { BrowserWindow } from '../utils/electronMock'
import type { WebContents } from 'electron'
import { Tab } from '../types'
import { v4 as uuidv4 } from 'uuid'
import { videoDetectionService } from './VideoDetectionService'
import { performanceMonitor } from './PerformanceMonitor'
import { tabSuspensionService } from './TabSuspensionService'

export class BrowserEngine {
  private tabs: Map<string, WebContents> = new Map()
  private windows: Map<string, any> = new Map()
  private tabMetadata: Map<string, Tab> = new Map()

  /**
   * Creates a new tab with the specified URL
   */
  async createTab(url: string): Promise<Tab> {
    const tabId = uuidv4()
    
    // Create a new BrowserWindow instance for the tab
    const browserWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        webSecurity: true,
        allowRunningInsecureContent: false
      }
    })
    const webContentsInstance = browserWindow.webContents

    // Set up event listeners for the tab
    this.setupTabEventListeners(tabId, webContentsInstance)

    // Store the tab and window
    this.tabs.set(tabId, webContentsInstance)
    this.windows.set(tabId, browserWindow)

    // Create tab metadata
    const tab: Tab = {
      id: tabId,
      url: url,
      title: 'Loading...',
      favicon: '',
      content: '',
      isActive: false,
      usageMetrics: {
        accessCount: 1,
        totalTimeSpent: 0,
        lastAccessed: new Date(),
        gravityWeight: 1
      },
      isSuspended: false,
      memoryUsage: 0
    }

    this.tabMetadata.set(tabId, tab)

    // Navigate to the URL
    await this.navigateTab(tabId, url)

    return tab
  }

  /**
   * Navigates a tab to a new URL
   */
  async navigateTab(tabId: string, url: string): Promise<void> {
    const webContentsInstance = this.tabs.get(tabId)
    const tabData = this.tabMetadata.get(tabId)

    if (!webContentsInstance || !tabData) {
      throw new Error(`Tab ${tabId} not found`)
    }

    try {
      await webContentsInstance.loadURL(url)
      
      // Update tab metadata
      tabData.url = url
      tabData.usageMetrics.lastAccessed = new Date()
      tabData.usageMetrics.accessCount++
      
      this.tabMetadata.set(tabId, tabData)
    } catch (error) {
      console.error(`Failed to navigate tab ${tabId} to ${url}:`, error)
      throw error
    }
  }

  /**
   * Closes a tab and cleans up resources
   */
  async closeTab(tabId: string): Promise<void> {
    const webContentsInstance = this.tabs.get(tabId)

    const browserWindow = this.windows.get(tabId)
    if (browserWindow && !browserWindow.isDestroyed()) {
      browserWindow.close()
    }
    this.windows.delete(tabId)

    this.tabs.delete(tabId)
    this.tabMetadata.delete(tabId)
  }

  /**
   * Gets tab metadata by ID
   */
  getTab(tabId: string): Tab | undefined {
    return this.tabMetadata.get(tabId)
  }

  /**
   * Gets all tabs
   */
  getAllTabs(): Tab[] {
    return Array.from(this.tabMetadata.values())
  }

  /**
   * Gets WebContents instance for a tab
   */
  getTabWebContents(tabId: string): WebContents | undefined {
    return this.tabs.get(tabId)
  }

  /**
   * Sets up event listeners for a tab's WebContents
   */
  private setupTabEventListeners(tabId: string, webContentsInstance: WebContents): void {
    // Update title when page title changes
    webContentsInstance.on('page-title-updated', (event, title) => {
      const tabData = this.tabMetadata.get(tabId)
      if (tabData) {
        tabData.title = title
        this.tabMetadata.set(tabId, tabData)
      }
    })

    // Update favicon when it changes
    webContentsInstance.on('page-favicon-updated', (event, favicons) => {
      const tabData = this.tabMetadata.get(tabId)
      if (tabData && favicons.length > 0) {
        tabData.favicon = favicons[0]
        this.tabMetadata.set(tabId, tabData)
      }
    })

    // Handle navigation events
    webContentsInstance.on('did-navigate', (event, url) => {
      const tabData = this.tabMetadata.get(tabId)
      if (tabData) {
        tabData.url = url
        this.tabMetadata.set(tabId, tabData)
      }
    })

    // Handle loading events
    webContentsInstance.on('did-finish-load', () => {
      // Extract page content for AI analysis
      this.extractPageContent(tabId, webContentsInstance)
      
      // Detect videos on the page
      this.detectVideosInTab(tabId, webContentsInstance)
    })

    // Handle errors
    webContentsInstance.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
      console.error(`Tab ${tabId} failed to load ${validatedURL}: ${errorDescription}`)
    })
  }

  /**
   * Extracts page content for AI analysis
   */
  private async extractPageContent(tabId: string, webContentsInstance: WebContents): Promise<void> {
    try {
      const content = await webContentsInstance.executeJavaScript(`
        document.body.innerText || document.body.textContent || ''
      `)

      const tabData = this.tabMetadata.get(tabId)
      if (tabData) {
        tabData.content = content
        this.tabMetadata.set(tabId, tabData)
      }
    } catch (error) {
      console.error(`Failed to extract content from tab ${tabId}:`, error)
    }
  }

  /**
   * Updates tab usage metrics
   */
  updateTabUsage(tabId: string): void {
    const tabData = this.tabMetadata.get(tabId)
    if (tabData) {
      tabData.usageMetrics.lastAccessed = new Date()
      tabData.usageMetrics.accessCount++
      // Gravity weight calculation will be implemented in task 4.2
      this.tabMetadata.set(tabId, tabData)
    }
  }

  /**
   * Sets a tab as active and deactivates others
   */
  setActiveTab(tabId: string): void {
    // Deactivate all tabs
    for (const [id, tab] of this.tabMetadata) {
      tab.isActive = false
      this.tabMetadata.set(id, tab)
    }

    // Activate the specified tab
    const tabData = this.tabMetadata.get(tabId)
    if (tabData) {
      tabData.isActive = true
      this.tabMetadata.set(tabId, tabData)
      this.updateTabUsage(tabId)
    }
  }

  /**
   * Gets the currently active tab
   */
  getActiveTab(): Tab | undefined {
    for (const tab of this.tabMetadata.values()) {
      if (tab.isActive) {
        return tab
      }
    }
    return undefined
  }

  /**
   * Detect videos in a tab's webpage
   */
  private async detectVideosInTab(tabId: string, webContentsInstance: WebContents): Promise<void> {
    try {
      // Wait a bit for the page to fully load and videos to be initialized
      setTimeout(async () => {
        await videoDetectionService.detectVideosInPage(tabId, webContentsInstance)
      }, 1000)
    } catch (error) {
      console.error(`Failed to detect videos in tab ${tabId}:`, error)
    }
  }

  /**
   * Cleanup all tabs and resources
   */
  cleanup(): void {
    for (const [tabId, webContentsInstance] of this.tabs) {
      const browserWindow = this.windows.get(tabId)
      if (browserWindow && !browserWindow.isDestroyed()) {
        browserWindow.close()
      }
      // Clean up detected videos for this tab
      videoDetectionService.clearVideosForTab(tabId)
    }
    this.tabs.clear()
    this.tabMetadata.clear()
  }
}

// Singleton instance
export const browserEngine = new BrowserEngine()