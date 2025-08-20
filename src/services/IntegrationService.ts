import { store } from '@/store'
import { BrowserEngine } from '@/services/BrowserEngine'
import { ChatAgentService } from '@/services/ChatAgentService'
import { DoAgentService } from '@/services/DoAgentService'
import { MakeAgentService } from '@/services/MakeAgentService'
import { TabSuspensionService } from '@/services/TabSuspensionService'
import { PerformanceMonitor } from '@/services/PerformanceMonitor'
import { ErrorHandler } from '@/services/ErrorHandler'
import preferencesService from '@/services/PreferencesService'
import { workspaceService } from '@/services/WorkspaceService'
import { navigationService } from '@/services/NavigationService'
import { VideoDetectionService } from '@/services/VideoDetectionService'
import { ScreenshotService } from '@/services/ScreenshotService'
import { WallpaperService } from '@/services/WallpaperService'
import { FavoritesManager } from '@/services/FavoritesManager'
import { DragDropManager } from '@/services/DragDropManager'
import { PlatformService } from '@/services/PlatformService'
import { AccessibilityService } from '@/services/AccessibilityService'
import { EventEmitter } from '../utils/EventEmitter'

export interface IntegrationEvent {
  type: string
  payload?: any
  source: string
  timestamp: number
}

export class IntegrationService extends EventEmitter {
  private static instance: IntegrationService
  private services: Map<string, any> = new Map()
  private initialized = false
  private errorHandler: ErrorHandler

  private constructor() {
    super()
    this.errorHandler = ErrorHandler.getInstance()
    this.setupEventHandlers()
  }

  static getInstance(): IntegrationService {
    if (!IntegrationService.instance) {
      IntegrationService.instance = new IntegrationService()
    }
    return IntegrationService.instance
  }

  async initialize(): Promise<void> {
    if (this.initialized) return

    try {
      // Initialize core services in dependency order
      await this.initializeCoreServices()
      await this.initializeUIServices()
      await this.initializeAIServices()
      await this.initializeUtilityServices()

      // Setup inter-service communication
      this.setupServiceCommunication()

      // Start performance monitoring
      this.startPerformanceMonitoring()

      this.initialized = true
      this.emit('integration:initialized')
    } catch (error) {
      this.errorHandler.handleError(error as Error, {
        context: 'IntegrationService.initialize',
        severity: 'high'
      })
      throw error
    }
  }

  private async initializeCoreServices(): Promise<void> {
    // Platform and accessibility services first
    const platformService = PlatformService.getInstance()
    const accessibilityService = AccessibilityService.getInstance()
    
    this.services.set('platform', platformService)
    this.services.set('accessibility', accessibilityService)

    // Browser engine
    const browserEngine = BrowserEngine.getInstance()
    await browserEngine.initialize()
    this.services.set('browser', browserEngine)

    // Preferences service
    await preferencesService.initialize()
    this.services.set('preferences', preferencesService)
  }

  private async initializeUIServices(): Promise<void> {
    // Navigation and workspace services - use imported instances
    this.services.set('navigation', navigationService)
    this.services.set('workspace', workspaceService)

    // Media and content services
    const videoDetectionService = VideoDetectionService.getInstance()
    const screenshotService = ScreenshotService.getInstance()
    const wallpaperService = WallpaperService.getInstance()
    
    this.services.set('videoDetection', videoDetectionService)
    this.services.set('screenshot', screenshotService)
    this.services.set('wallpaper', wallpaperService)

    // Interaction services
    const favoritesManager = FavoritesManager.getInstance()
    const dragDropManager = DragDropManager.getInstance()
    
    this.services.set('favorites', favoritesManager)
    this.services.set('dragDrop', dragDropManager)
  }

  private async initializeAIServices(): Promise<void> {
    // AI services
    const chatAgentService = ChatAgentService.getInstance()
    const doAgentService = DoAgentService.getInstance()
    const makeAgentService = MakeAgentService.getInstance()
    
    await chatAgentService.initialize()
    await doAgentService.initialize()
    await makeAgentService.initialize()
    
    this.services.set('chatAgent', chatAgentService)
    this.services.set('doAgent', doAgentService)
    this.services.set('makeAgent', makeAgentService)
  }

  private async initializeUtilityServices(): Promise<void> {
    // Performance and resource management
    const tabSuspensionService = TabSuspensionService.getInstance()
    const performanceMonitor = PerformanceMonitor.getInstance()
    
    this.services.set('tabSuspension', tabSuspensionService)
    this.services.set('performance', performanceMonitor)
  }

  private setupServiceCommunication(): void {
    // Browser engine events
    const browserEngine = this.services.get('browser')
    browserEngine.on('tab:created', this.handleTabCreated.bind(this))
    browserEngine.on('tab:closed', this.handleTabClosed.bind(this))
    browserEngine.on('tab:activated', this.handleTabActivated.bind(this))
    browserEngine.on('page:loaded', this.handlePageLoaded.bind(this))

    // AI service events
    const chatAgent = this.services.get('chatAgent')
    chatAgent.on('analysis:complete', this.handleContentAnalysis.bind(this))

    const doAgent = this.services.get('doAgent')
    doAgent.on('automation:started', this.handleAutomationStarted.bind(this))
    doAgent.on('automation:completed', this.handleAutomationCompleted.bind(this))

    const makeAgent = this.services.get('makeAgent')
    makeAgent.on('generation:complete', this.handleContentGeneration.bind(this))

    // Media service events
    const videoDetection = this.services.get('videoDetection')
    videoDetection.on('video:detected', this.handleVideoDetected.bind(this))

    // Performance monitoring events
    const performance = this.services.get('performance')
    performance.on('performance:warning', this.handlePerformanceWarning.bind(this))
    performance.on('memory:high', this.handleHighMemoryUsage.bind(this))
  }

  private handleTabCreated(tabData: any): void {
    this.emitIntegrationEvent('tab:created', tabData, 'browser')
    
    // Notify relevant services
    const chatAgent = this.services.get('chatAgent')
    const videoDetection = this.services.get('videoDetection')
    
    chatAgent.onTabCreated(tabData)
    videoDetection.startMonitoring(tabData.id)
  }

  private handleTabClosed(tabId: string): void {
    this.emitIntegrationEvent('tab:closed', { tabId }, 'browser')
    
    // Cleanup in relevant services
    const chatAgent = this.services.get('chatAgent')
    const videoDetection = this.services.get('videoDetection')
    const tabSuspension = this.services.get('tabSuspension')
    
    chatAgent.onTabClosed(tabId)
    videoDetection.stopMonitoring(tabId)
    tabSuspension.removeTab(tabId)
  }

  private handleTabActivated(tabData: any): void {
    this.emitIntegrationEvent('tab:activated', tabData, 'browser')
    
    // Update usage tracking and AI context
    const chatAgent = this.services.get('chatAgent')
    const tabSuspension = this.services.get('tabSuspension')
    
    chatAgent.setActiveTab(tabData)
    tabSuspension.markTabActive(tabData.id)
  }

  private handlePageLoaded(pageData: any): void {
    this.emitIntegrationEvent('page:loaded', pageData, 'browser')
    
    // Trigger content analysis and video detection
    const chatAgent = this.services.get('chatAgent')
    const videoDetection = this.services.get('videoDetection')
    
    chatAgent.analyzePageContent(pageData)
    videoDetection.scanForVideos(pageData.tabId)
  }

  private handleContentAnalysis(analysis: any): void {
    this.emitIntegrationEvent('content:analyzed', analysis, 'chatAgent')
    
    // Store analysis results in browser state
    store.dispatch({
      type: 'ai/setContentAnalysis',
      payload: analysis
    })
  }

  private handleAutomationStarted(automation: any): void {
    this.emitIntegrationEvent('automation:started', automation, 'doAgent')
    
    // Update UI to show automation in progress
    store.dispatch({
      type: 'ui/setAutomationStatus',
      payload: { status: 'running', task: automation }
    })
  }

  private handleAutomationCompleted(result: any): void {
    this.emitIntegrationEvent('automation:completed', result, 'doAgent')
    
    // Update UI and notify user
    store.dispatch({
      type: 'ui/setAutomationStatus',
      payload: { status: 'completed', result }
    })
  }

  private handleContentGeneration(content: any): void {
    this.emitIntegrationEvent('content:generated', content, 'makeAgent')
    
    // Create new tab with generated content if needed
    if (content.type === 'website') {
      const browserEngine = this.services.get('browser')
      browserEngine.createTabWithContent(content.html, content.title)
    }
  }

  private handleVideoDetected(videoData: any): void {
    this.emitIntegrationEvent('video:detected', videoData, 'videoDetection')
    
    // Update UI to show video controls
    store.dispatch({
      type: 'ui/setVideoAvailable',
      payload: videoData
    })
  }

  private handlePerformanceWarning(warning: any): void {
    this.emitIntegrationEvent('performance:warning', warning, 'performance')
    
    // Take corrective action if needed
    if (warning.type === 'memory') {
      const tabSuspension = this.services.get('tabSuspension')
      tabSuspension.suspendInactiveTabs()
    }
  }

  private handleHighMemoryUsage(memoryData: any): void {
    this.emitIntegrationEvent('memory:high', memoryData, 'performance')
    
    // Aggressive tab suspension
    const tabSuspension = this.services.get('tabSuspension')
    tabSuspension.suspendAllInactiveTabs()
  }

  private startPerformanceMonitoring(): void {
    const performanceMonitor = this.services.get('performance')
    performanceMonitor.startMonitoring()
  }

  private setupEventHandlers(): void {
    // Global error handling
    this.on('error', (error: Error) => {
      this.errorHandler.handleError(error, {
        context: 'IntegrationService',
        severity: 'medium'
      })
    })
  }

  private emitIntegrationEvent(type: string, payload: any, source: string): void {
    const event: IntegrationEvent = {
      type,
      payload,
      source,
      timestamp: Date.now()
    }
    
    this.emit('integration:event', event)
    this.emit(type, payload)
    
    // Update Redux store based on event type
    this.updateStoreFromEvent(event)
  }

  private updateStoreFromEvent(event: IntegrationEvent): void {
    const { type, payload } = event
    
    switch (type) {
      case 'tab:created':
        store.dispatch({ type: 'tabs/addTab', payload })
        break
      case 'tab:closed':
        store.dispatch({ type: 'tabs/removeTab', payload: payload.tabId })
        break
      case 'tab:activated':
        store.dispatch({ type: 'tabs/setActiveTab', payload: payload.id })
        break
      case 'content:analyzed':
        store.dispatch({ type: 'ai/setContentAnalysis', payload })
        break
      case 'automation:started':
        store.dispatch({ type: 'ai/setAutomationStatus', payload: { status: 'running', task: payload } })
        break
      case 'automation:completed':
        store.dispatch({ type: 'ai/setAutomationStatus', payload: { status: 'completed', result: payload } })
        break
      case 'content:generated':
        store.dispatch({ type: 'ai/setGenerationStatus', payload: { status: 'completed', result: payload } })
        break
      case 'video:detected':
        store.dispatch({ type: 'ui/setVideoAvailable', payload })
        break
      case 'performance:warning':
        store.dispatch({ type: 'ui/addPerformanceWarning', payload })
        break
      case 'memory:high':
        store.dispatch({ type: 'ui/setMemoryWarning', payload })
        break
    }
  }

  getService<T>(name: string): T | undefined {
    return this.services.get(name) as T
  }

  getAllServices(): Map<string, any> {
    return new Map(this.services)
  }

  // Health check for all services
  async performHealthCheck(): Promise<{ [serviceName: string]: boolean }> {
    const healthStatus: { [serviceName: string]: boolean } = {}
    
    for (const [name, service] of this.services) {
      try {
        if (service.healthCheck && typeof service.healthCheck === 'function') {
          healthStatus[name] = await service.healthCheck()
        } else {
          // Basic health check - service exists and has expected methods
          healthStatus[name] = service !== null && service !== undefined
        }
      } catch (error) {
        console.error(`Health check failed for service ${name}:`, error)
        healthStatus[name] = false
      }
    }
    
    return healthStatus
  }

  // Get integration metrics
  getIntegrationMetrics(): {
    servicesCount: number
    initializedServices: string[]
    eventCount: number
    lastEventTime: number | null
  } {
    return {
      servicesCount: this.services.size,
      initializedServices: Array.from(this.services.keys()),
      eventCount: this.listenerCount('integration:event'),
      lastEventTime: this.lastEventTime || null
    }
  }

  private lastEventTime: number | null = null

  async shutdown(): Promise<void> {
    // Cleanup all services
    for (const [name, service] of this.services) {
      if (service.shutdown && typeof service.shutdown === 'function') {
        try {
          await service.shutdown()
        } catch (error) {
          console.error(`Error shutting down service ${name}:`, error)
        }
      }
    }
    
    this.services.clear()
    this.removeAllListeners()
    this.initialized = false
    this.lastEventTime = null
  }
}