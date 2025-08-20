// Resource optimization service for managing browser resources and performance
import { EventEmitter } from '../utils/EventEmitter'
import { performanceMonitor, PerformanceMetrics } from './PerformanceMonitor'
import { tabSuspensionService } from './TabSuspensionService'

export interface OptimizationAction {
  id: string
  type: 'suspend_tabs' | 'clear_cache' | 'reduce_quality' | 'limit_connections'
  description: string
  impact: 'low' | 'medium' | 'high'
  estimatedSavings: {
    memory: number // bytes
    cpu: number // percentage
  }
  executed: boolean
  executedAt?: Date
}

export interface OptimizationSettings {
  autoOptimize: boolean
  aggressiveMode: boolean
  optimizationInterval: number // minutes
  memoryThreshold: number // percentage
  cpuThreshold: number // percentage
  enabledOptimizations: string[]
}

export interface ResourceUsage {
  memory: {
    used: number
    available: number
    percentage: number
  }
  cpu: {
    usage: number
    cores: number
  }
  network: {
    activeConnections: number
    bandwidth: number
  }
  storage: {
    cacheSize: number
    tempFiles: number
  }
}

export class ResourceOptimizer extends EventEmitter {
  private optimizationTimer: NodeJS.Timeout | null = null
  private executedActions: OptimizationAction[] = []
  private isOptimizing = false

  private settings: OptimizationSettings = {
    autoOptimize: true,
    aggressiveMode: false,
    optimizationInterval: 10, // minutes
    memoryThreshold: 75,
    cpuThreshold: 70,
    enabledOptimizations: [
      'suspend_tabs',
      'clear_cache',
      'reduce_quality',
      'limit_connections'
    ]
  }

  constructor() {
    super()
    this.setupPerformanceMonitoring()
    this.startOptimizationTimer()
  }

  /**
   * Setup performance monitoring integration
   */
  private setupPerformanceMonitoring(): void {
    performanceMonitor.on('performanceAlert', (alert) => {
      if (this.settings.autoOptimize) {
        this.handlePerformanceAlert(alert)
      }
    })
  }

  /**
   * Handle performance alerts
   */
  private async handlePerformanceAlert(alert: any): Promise<void> {
    if (this.isOptimizing) return

    const actions = this.getRecommendedActions(alert)
    if (actions.length > 0) {
      await this.executeOptimizations(actions)
    }
  }

  /**
   * Start optimization timer
   */
  private startOptimizationTimer(): void {
    if (this.optimizationTimer) {
      clearInterval(this.optimizationTimer)
    }

    const intervalMs = this.settings.optimizationInterval * 60 * 1000
    this.optimizationTimer = setInterval(() => {
      if (this.settings.autoOptimize) {
        this.performRoutineOptimization()
      }
    }, intervalMs)
  }

  /**
   * Perform routine optimization
   */
  private async performRoutineOptimization(): Promise<void> {
    try {
      const metrics = performanceMonitor.getCurrentMetrics()
      if (!metrics) return

      const actions = this.analyzeAndRecommend(metrics)
      if (actions.length > 0) {
        await this.executeOptimizations(actions)
      }
    } catch (error) {
      console.error('Error during routine optimization:', error)
    }
  }

  /**
   * Analyze current performance and recommend optimizations
   */
  analyzeAndRecommend(metrics: PerformanceMetrics): OptimizationAction[] {
    const actions: OptimizationAction[] = []

    // Memory-based optimizations
    if (metrics.memoryUsage.percentage > this.settings.memoryThreshold) {
      if (this.settings.enabledOptimizations.includes('suspend_tabs')) {
        actions.push({
          id: `suspend_tabs_${Date.now()}`,
          type: 'suspend_tabs',
          description: 'Suspend inactive tabs to free memory',
          impact: 'high',
          estimatedSavings: {
            memory: this.estimateTabSuspensionSavings(),
            cpu: 5
          },
          executed: false
        })
      }

      if (this.settings.enabledOptimizations.includes('clear_cache')) {
        actions.push({
          id: `clear_cache_${Date.now()}`,
          type: 'clear_cache',
          description: 'Clear browser cache and temporary files',
          impact: 'medium',
          estimatedSavings: {
            memory: 50 * 1024 * 1024, // 50MB
            cpu: 2
          },
          executed: false
        })
      }
    }

    // CPU-based optimizations
    if (metrics.cpuUsage > this.settings.cpuThreshold) {
      if (this.settings.enabledOptimizations.includes('reduce_quality')) {
        actions.push({
          id: `reduce_quality_${Date.now()}`,
          type: 'reduce_quality',
          description: 'Reduce animation quality and visual effects',
          impact: 'low',
          estimatedSavings: {
            memory: 0,
            cpu: 10
          },
          executed: false
        })
      }

      if (this.settings.enabledOptimizations.includes('limit_connections')) {
        actions.push({
          id: `limit_connections_${Date.now()}`,
          type: 'limit_connections',
          description: 'Limit concurrent network connections',
          impact: 'medium',
          estimatedSavings: {
            memory: 10 * 1024 * 1024, // 10MB
            cpu: 8
          },
          executed: false
        })
      }
    }

    return actions
  }

  /**
   * Get recommended actions for performance alert
   */
  private getRecommendedActions(alert: any): OptimizationAction[] {
    const actions: OptimizationAction[] = []

    if (alert.type === 'memory' && alert.level === 'critical') {
      actions.push({
        id: `emergency_suspend_${Date.now()}`,
        type: 'suspend_tabs',
        description: 'Emergency tab suspension due to critical memory usage',
        impact: 'high',
        estimatedSavings: {
          memory: this.estimateTabSuspensionSavings(),
          cpu: 5
        },
        executed: false
      })
    }

    if (alert.type === 'cpu' && alert.level === 'critical') {
      actions.push({
        id: `emergency_reduce_${Date.now()}`,
        type: 'reduce_quality',
        description: 'Emergency quality reduction due to critical CPU usage',
        impact: 'medium',
        estimatedSavings: {
          memory: 0,
          cpu: 15
        },
        executed: false
      })
    }

    return actions
  }

  /**
   * Execute optimization actions
   */
  async executeOptimizations(actions: OptimizationAction[]): Promise<void> {
    if (this.isOptimizing) return

    this.isOptimizing = true
    this.emit('optimizationStarted', actions)

    try {
      for (const action of actions) {
        await this.executeAction(action)
        this.executedActions.push(action)
      }

      this.emit('optimizationCompleted', actions)
    } catch (error) {
      console.error('Error executing optimizations:', error)
      this.emit('optimizationError', error)
    } finally {
      this.isOptimizing = false
    }
  }

  /**
   * Execute a single optimization action
   */
  private async executeAction(action: OptimizationAction): Promise<void> {
    try {
      switch (action.type) {
        case 'suspend_tabs':
          await this.suspendInactiveTabs()
          break
        case 'clear_cache':
          await this.clearCache()
          break
        case 'reduce_quality':
          await this.reduceQuality()
          break
        case 'limit_connections':
          await this.limitConnections()
          break
        default:
          console.warn(`Unknown optimization action: ${action.type}`)
      }

      action.executed = true
      action.executedAt = new Date()
      
      this.emit('actionExecuted', action)
    } catch (error) {
      console.error(`Failed to execute action ${action.type}:`, error)
      throw error
    }
  }

  /**
   * Suspend inactive tabs
   */
  private async suspendInactiveTabs(): Promise<void> {
    const maxTabs = this.settings.aggressiveMode ? 10 : 5
    const suspendedTabs = await tabSuspensionService.suspendInactiveTabs(maxTabs)
    console.log(`Suspended ${suspendedTabs.length} inactive tabs`)
  }

  /**
   * Clear browser cache
   */
  private async clearCache(): Promise<void> {
    try {
      // This would typically use Electron's session API to clear cache
      console.log('Clearing browser cache and temporary files')
      
      // Simulate cache clearing
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      this.emit('cacheCleared', { size: 50 * 1024 * 1024 })
    } catch (error) {
      console.error('Failed to clear cache:', error)
    }
  }

  /**
   * Reduce visual quality and animations
   */
  private async reduceQuality(): Promise<void> {
    try {
      console.log('Reducing animation quality and visual effects')
      
      // This would typically modify CSS animations and visual effects
      document.documentElement.style.setProperty('--animation-duration', '0.1s')
      document.documentElement.style.setProperty('--transition-duration', '0.1s')
      
      this.emit('qualityReduced')
    } catch (error) {
      console.error('Failed to reduce quality:', error)
    }
  }

  /**
   * Limit concurrent network connections
   */
  private async limitConnections(): Promise<void> {
    try {
      console.log('Limiting concurrent network connections')
      
      // This would typically configure network connection limits
      // For now, just emit an event
      this.emit('connectionsLimited', { maxConnections: 6 })
    } catch (error) {
      console.error('Failed to limit connections:', error)
    }
  }

  /**
   * Estimate memory savings from tab suspension
   */
  private estimateTabSuspensionSavings(): number {
    const metrics = performanceMonitor.getCurrentMetrics()
    if (!metrics) return 0

    // Estimate 20MB per tab on average
    const avgMemoryPerTab = 20 * 1024 * 1024
    const inactiveTabs = Math.max(0, metrics.tabCount - metrics.activeTabs)
    const tabsToSuspend = Math.min(inactiveTabs, this.settings.aggressiveMode ? 10 : 5)
    
    return tabsToSuspend * avgMemoryPerTab
  }

  /**
   * Get current resource usage
   */
  async getCurrentResourceUsage(): Promise<ResourceUsage> {
    const metrics = performanceMonitor.getCurrentMetrics()
    
    return {
      memory: {
        used: metrics?.memoryUsage.used || 0,
        available: metrics?.memoryUsage.total || 0,
        percentage: metrics?.memoryUsage.percentage || 0
      },
      cpu: {
        usage: metrics?.cpuUsage || 0,
        cores: navigator.hardwareConcurrency || 4
      },
      network: {
        activeConnections: 0, // Would be implemented with actual network monitoring
        bandwidth: 0
      },
      storage: {
        cacheSize: 0, // Would be implemented with actual storage monitoring
        tempFiles: 0
      }
    }
  }

  /**
   * Get optimization history
   */
  getOptimizationHistory(limit: number = 50): OptimizationAction[] {
    return this.executedActions
      .filter(action => action.executed)
      .sort((a, b) => (b.executedAt?.getTime() || 0) - (a.executedAt?.getTime() || 0))
      .slice(0, limit)
  }

  /**
   * Get optimization statistics
   */
  getOptimizationStats(): {
    totalOptimizations: number
    memorySaved: number
    cpuSaved: number
    lastOptimization: Date | null
  } {
    const executedActions = this.executedActions.filter(action => action.executed)
    
    return {
      totalOptimizations: executedActions.length,
      memorySaved: executedActions.reduce((sum, action) => sum + action.estimatedSavings.memory, 0),
      cpuSaved: executedActions.reduce((sum, action) => sum + action.estimatedSavings.cpu, 0),
      lastOptimization: executedActions.length > 0 
        ? executedActions[executedActions.length - 1].executedAt || null
        : null
    }
  }

  /**
   * Update optimization settings
   */
  updateSettings(newSettings: Partial<OptimizationSettings>): void {
    this.settings = { ...this.settings, ...newSettings }
    this.startOptimizationTimer()
    this.emit('settingsUpdated', this.settings)
  }

  /**
   * Get current settings
   */
  getSettings(): OptimizationSettings {
    return { ...this.settings }
  }

  /**
   * Force optimization
   */
  async forceOptimization(): Promise<void> {
    const metrics = performanceMonitor.getCurrentMetrics()
    if (!metrics) {
      throw new Error('No performance metrics available')
    }

    const actions = this.analyzeAndRecommend(metrics)
    if (actions.length === 0) {
      throw new Error('No optimizations needed')
    }

    await this.executeOptimizations(actions)
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    if (this.optimizationTimer) {
      clearInterval(this.optimizationTimer)
      this.optimizationTimer = null
    }
    this.executedActions = []
    this.removeAllListeners()
  }
}

// Singleton instance
export const resourceOptimizer = new ResourceOptimizer()