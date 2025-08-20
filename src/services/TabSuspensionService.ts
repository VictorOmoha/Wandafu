// Tab suspension service for managing inactive tabs to optimize memory usage
import { EventEmitter } from '../utils/EventEmitter'
import { Tab } from '../types'
import { performanceMonitor } from './PerformanceMonitor'

export interface SuspendedTabData {
  tabId: string
  url: string
  title: string
  favicon: string
  scrollPosition: number
  formData: Record<string, any>
  suspendedAt: Date
  memoryFreed: number
}

export interface SuspensionSettings {
  enabled: boolean
  suspendAfterMinutes: number
  excludeAudioTabs: boolean
  excludePinnedTabs: boolean
  excludeFormTabs: boolean
  maxSuspendedTabs: number
  autoSuspendOnLowMemory: boolean
  memoryThreshold: number // percentage
}

export class TabSuspensionService extends EventEmitter {
  private suspendedTabs: Map<string, SuspendedTabData> = new Map()
  private suspensionTimer: NodeJS.Timeout | null = null
  private isEnabled = true

  private settings: SuspensionSettings = {
    enabled: true,
    suspendAfterMinutes: 30,
    excludeAudioTabs: true,
    excludePinnedTabs: true,
    excludeFormTabs: true,
    maxSuspendedTabs: 50,
    autoSuspendOnLowMemory: true,
    memoryThreshold: 80
  }

  constructor() {
    super()
    this.setupPerformanceMonitoring()
    this.startSuspensionTimer()
  }

  /**
   * Setup performance monitoring integration
   */
  private setupPerformanceMonitoring(): void {
    performanceMonitor.on('performanceAlert', (alert) => {
      if (alert.type === 'memory' && alert.level === 'critical' && this.settings.autoSuspendOnLowMemory) {
        this.suspendInactiveTabs(5) // Suspend up to 5 tabs immediately
      }
    })
  }

  /**
   * Start the suspension timer
   */
  private startSuspensionTimer(): void {
    if (this.suspensionTimer) {
      clearInterval(this.suspensionTimer)
    }

    // Check for tabs to suspend every minute
    this.suspensionTimer = setInterval(() => {
      if (this.settings.enabled) {
        this.checkTabsForSuspension()
      }
    }, 60000)
  }

  /**
   * Check tabs for suspension based on inactivity
   */
  private async checkTabsForSuspension(): Promise<void> {
    try {
      const tabsToSuspend = performanceMonitor.getTabsForSuspension()
      
      for (const tabId of tabsToSuspend) {
        if (await this.shouldSuspendTab(tabId)) {
          await this.suspendTab(tabId)
        }
      }
    } catch (error) {
      console.error('Error checking tabs for suspension:', error)
    }
  }

  /**
   * Check if a tab should be suspended
   */
  private async shouldSuspendTab(tabId: string): Promise<boolean> {
    try {
      if (!this.settings.enabled) return false
      if (this.suspendedTabs.has(tabId)) return false

      // Get tab information
      const tab = await this.getTabInfo(tabId)
      if (!tab) return false

      // Don't suspend active tabs
      if (tab.isActive) return false

      // Check exclusion rules
      if (this.settings.excludePinnedTabs && this.isTabPinned(tabId)) {
        return false
      }

      if (this.settings.excludeAudioTabs && await this.isTabPlayingAudio(tabId)) {
        return false
      }

      if (this.settings.excludeFormTabs && await this.hasUnsavedFormData(tabId)) {
        return false
      }

      // Check if we've reached the maximum suspended tabs
      if (this.suspendedTabs.size >= this.settings.maxSuspendedTabs) {
        return false
      }

      return true
    } catch (error) {
      console.error(`Error checking if tab ${tabId} should be suspended:`, error)
      return false
    }
  }

  /**
   * Suspend a tab
   */
  async suspendTab(tabId: string): Promise<boolean> {
    try {
      if (this.suspendedTabs.has(tabId)) {
        return false // Already suspended
      }

      const tab = await this.getTabInfo(tabId)
      if (!tab) {
        throw new Error(`Tab ${tabId} not found`)
      }

      // Capture tab state before suspension
      const tabState = await this.captureTabState(tabId)
      
      // Estimate memory usage before suspension
      const memoryBefore = await this.getTabMemoryUsage(tabId)

      // Suspend the tab by replacing its content with a placeholder
      await this.replaceTabWithPlaceholder(tabId, tab)

      // Estimate memory freed
      const memoryAfter = await this.getTabMemoryUsage(tabId)
      const memoryFreed = memoryBefore - memoryAfter

      // Store suspended tab data
      const suspendedData: SuspendedTabData = {
        tabId,
        url: tab.url,
        title: tab.title,
        favicon: tab.favicon,
        scrollPosition: tabState.scrollPosition,
        formData: tabState.formData,
        suspendedAt: new Date(),
        memoryFreed
      }

      this.suspendedTabs.set(tabId, suspendedData)

      // Update performance monitor
      performanceMonitor.updateTabMetrics(tabId, {
        isSuspended: true,
        memoryUsage: memoryAfter
      })

      this.emit('tabSuspended', suspendedData)
      console.log(`Tab ${tabId} suspended, freed ${memoryFreed} bytes`)

      return true
    } catch (error) {
      console.error(`Failed to suspend tab ${tabId}:`, error)
      return false
    }
  }

  /**
   * Resume a suspended tab
   */
  async resumeTab(tabId: string): Promise<boolean> {
    try {
      const suspendedData = this.suspendedTabs.get(tabId)
      if (!suspendedData) {
        return false // Not suspended
      }

      // Navigate back to the original URL
      if (window.electronAPI) {
        await window.electronAPI.navigateTab(tabId, suspendedData.url)
      }

      // Restore tab state after a short delay to allow page load
      setTimeout(async () => {
        await this.restoreTabState(tabId, suspendedData)
      }, 1000)

      // Remove from suspended tabs
      this.suspendedTabs.delete(tabId)

      // Update performance monitor
      performanceMonitor.updateTabMetrics(tabId, {
        isSuspended: false,
        lastActivity: new Date()
      })

      this.emit('tabResumed', { tabId, suspendedData })
      console.log(`Tab ${tabId} resumed`)

      return true
    } catch (error) {
      console.error(`Failed to resume tab ${tabId}:`, error)
      return false
    }
  }

  /**
   * Suspend multiple inactive tabs
   */
  async suspendInactiveTabs(maxTabs: number = 5): Promise<string[]> {
    const suspendedTabs: string[] = []
    const tabsToSuspend = performanceMonitor.getTabsForSuspension()

    for (const tabId of tabsToSuspend.slice(0, maxTabs)) {
      if (await this.suspendTab(tabId)) {
        suspendedTabs.push(tabId)
      }
    }

    return suspendedTabs
  }

  /**
   * Resume all suspended tabs
   */
  async resumeAllTabs(): Promise<string[]> {
    const resumedTabs: string[] = []
    const suspendedTabIds = Array.from(this.suspendedTabs.keys())

    for (const tabId of suspendedTabIds) {
      if (await this.resumeTab(tabId)) {
        resumedTabs.push(tabId)
      }
    }

    return resumedTabs
  }

  /**
   * Get tab information
   */
  private async getTabInfo(tabId: string): Promise<Tab | null> {
    try {
      if (window.electronAPI) {
        return await window.electronAPI.getTab(tabId) || null
      }
      return null
    } catch (error) {
      console.error(`Failed to get tab info for ${tabId}:`, error)
      return null
    }
  }

  /**
   * Capture tab state before suspension
   */
  private async captureTabState(tabId: string): Promise<{
    scrollPosition: number
    formData: Record<string, any>
  }> {
    try {
      // This would typically use Electron's webContents to execute JavaScript
      // For now, return default values
      return {
        scrollPosition: 0,
        formData: {}
      }
    } catch (error) {
      console.error(`Failed to capture state for tab ${tabId}:`, error)
      return {
        scrollPosition: 0,
        formData: {}
      }
    }
  }

  /**
   * Restore tab state after resumption
   */
  private async restoreTabState(tabId: string, suspendedData: SuspendedTabData): Promise<void> {
    try {
      // This would typically use Electron's webContents to execute JavaScript
      // to restore scroll position and form data
      console.log(`Restoring state for tab ${tabId}`)
    } catch (error) {
      console.error(`Failed to restore state for tab ${tabId}:`, error)
    }
  }

  /**
   * Replace tab content with suspension placeholder
   */
  private async replaceTabWithPlaceholder(tabId: string, tab: Tab): Promise<void> {
    const placeholderHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Suspended: ${tab.title}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-align: center;
          }
          .container {
            max-width: 400px;
            padding: 2rem;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            backdrop-filter: blur(10px);
          }
          .favicon {
            width: 48px;
            height: 48px;
            margin-bottom: 1rem;
            border-radius: 8px;
          }
          h1 {
            margin: 0 0 1rem 0;
            font-size: 1.5rem;
            font-weight: 600;
          }
          p {
            margin: 0 0 1.5rem 0;
            opacity: 0.8;
            line-height: 1.5;
          }
          .url {
            font-family: monospace;
            font-size: 0.9rem;
            opacity: 0.7;
            word-break: break-all;
            margin-bottom: 1.5rem;
          }
          button {
            background: rgba(255, 255, 255, 0.2);
            border: 1px solid rgba(255, 255, 255, 0.3);
            color: white;
            padding: 0.75rem 1.5rem;
            border-radius: 6px;
            cursor: pointer;
            font-size: 1rem;
            transition: all 0.2s;
          }
          button:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: translateY(-1px);
          }
          .stats {
            margin-top: 1rem;
            font-size: 0.8rem;
            opacity: 0.6;
          }
        </style>
      </head>
      <body>
        <div class="container">
          ${tab.favicon ? `<img src="${tab.favicon}" alt="Favicon" class="favicon">` : ''}
          <h1>Tab Suspended</h1>
          <p>This tab has been suspended to save memory and improve performance.</p>
          <div class="url">${tab.url}</div>
          <button onclick="window.location.reload()">Reload Tab</button>
          <div class="stats">
            Suspended to optimize browser performance
          </div>
        </div>
      </body>
      </html>
    `

    // This would typically use Electron's webContents to load the placeholder HTML
    console.log(`Replacing tab ${tabId} with suspension placeholder`)
  }

  /**
   * Check if tab is pinned
   */
  private isTabPinned(tabId: string): boolean {
    // This would check if the tab is pinned in the UI
    // For now, return false as we don't have pinning implemented
    return false
  }

  /**
   * Check if tab is playing audio
   */
  private async isTabPlayingAudio(tabId: string): Promise<boolean> {
    try {
      // This would check if the tab's webContents is playing audio
      // For now, return false
      return false
    } catch (error) {
      return false
    }
  }

  /**
   * Check if tab has unsaved form data
   */
  private async hasUnsavedFormData(tabId: string): Promise<boolean> {
    try {
      // This would check if the tab has unsaved form data
      // For now, return false
      return false
    } catch (error) {
      return false
    }
  }

  /**
   * Get tab memory usage
   */
  private async getTabMemoryUsage(tabId: string): Promise<number> {
    try {
      // This would get actual memory usage from Electron
      // For now, return a mock value
      return Math.random() * 50 * 1024 * 1024 // Random value between 0-50MB
    } catch (error) {
      return 0
    }
  }

  /**
   * Get suspended tabs
   */
  getSuspendedTabs(): SuspendedTabData[] {
    return Array.from(this.suspendedTabs.values())
  }

  /**
   * Check if tab is suspended
   */
  isTabSuspended(tabId: string): boolean {
    return this.suspendedTabs.has(tabId)
  }

  /**
   * Get suspension statistics
   */
  getStatistics(): {
    totalSuspended: number
    memoryFreed: number
    oldestSuspension: Date | null
    averageSuspensionTime: number
  } {
    const suspendedTabs = Array.from(this.suspendedTabs.values())
    const totalSuspended = suspendedTabs.length
    const memoryFreed = suspendedTabs.reduce((sum, tab) => sum + tab.memoryFreed, 0)
    
    const oldestSuspension = suspendedTabs.length > 0 
      ? suspendedTabs.reduce((oldest, tab) => 
          tab.suspendedAt < oldest ? tab.suspendedAt : oldest, 
          suspendedTabs[0].suspendedAt
        )
      : null

    const now = new Date()
    const averageSuspensionTime = suspendedTabs.length > 0
      ? suspendedTabs.reduce((sum, tab) => 
          sum + (now.getTime() - tab.suspendedAt.getTime()), 0
        ) / suspendedTabs.length
      : 0

    return {
      totalSuspended,
      memoryFreed,
      oldestSuspension,
      averageSuspensionTime
    }
  }

  /**
   * Update suspension settings
   */
  updateSettings(newSettings: Partial<SuspensionSettings>): void {
    this.settings = { ...this.settings, ...newSettings }
    
    // Update performance monitor thresholds
    performanceMonitor.updateThresholds({
      suspendAfterMinutes: this.settings.suspendAfterMinutes
    })

    // Restart timer with new settings
    this.startSuspensionTimer()

    this.emit('settingsUpdated', this.settings)
  }

  /**
   * Get current settings
   */
  getSettings(): SuspensionSettings {
    return { ...this.settings }
  }

  /**
   * Enable/disable tab suspension
   */
  setEnabled(enabled: boolean): void {
    this.settings.enabled = enabled
    if (!enabled && this.suspensionTimer) {
      clearInterval(this.suspensionTimer)
      this.suspensionTimer = null
    } else if (enabled && !this.suspensionTimer) {
      this.startSuspensionTimer()
    }
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.suspensionTimer) {
      clearInterval(this.suspensionTimer)
      this.suspensionTimer = null
    }
    this.suspendedTabs.clear()
    this.removeAllListeners()
  }
}

// Singleton instance
export const tabSuspensionService = new TabSuspensionService()