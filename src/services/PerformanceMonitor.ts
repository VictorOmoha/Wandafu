// Performance monitoring service for tracking system resources and browser performance
import { EventEmitter } from '../utils/EventEmitter'

export interface PerformanceMetrics {
  memoryUsage: {
    used: number
    total: number
    percentage: number
  }
  cpuUsage: number
  tabCount: number
  activeTabs: number
  suspendedTabs: number
  timestamp: Date
}

export interface TabPerformanceData {
  tabId: string
  memoryUsage: number
  cpuUsage: number
  networkActivity: number
  lastActivity: Date
  isActive: boolean
  isSuspended: boolean
}

export interface PerformanceThresholds {
  memoryWarning: number // percentage
  memoryCritical: number // percentage
  cpuWarning: number // percentage
  cpuCritical: number // percentage
  maxInactiveTabs: number
  suspendAfterMinutes: number
}

export class PerformanceMonitor extends EventEmitter {
  private metrics: PerformanceMetrics[] = []
  private tabMetrics: Map<string, TabPerformanceData> = new Map()
  private monitoringInterval: NodeJS.Timeout | null = null
  private isMonitoring = false

  private thresholds: PerformanceThresholds = {
    memoryWarning: 70,
    memoryCritical: 85,
    cpuWarning: 60,
    cpuCritical: 80,
    maxInactiveTabs: 10,
    suspendAfterMinutes: 30
  }

  /**
   * Start performance monitoring
   */
  startMonitoring(intervalMs: number = 5000): void {
    if (this.isMonitoring) {
      return
    }

    this.isMonitoring = true
    this.monitoringInterval = setInterval(() => {
      this.collectMetrics()
    }, intervalMs)

    console.log('Performance monitoring started')
  }

  /**
   * Stop performance monitoring
   */
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval)
      this.monitoringInterval = null
    }
    this.isMonitoring = false
    console.log('Performance monitoring stopped')
  }

  /**
   * Collect current performance metrics
   */
  private async collectMetrics(): Promise<void> {
    try {
      const memoryInfo = await this.getMemoryInfo()
      const cpuUsage = await this.getCPUUsage()
      const tabStats = this.getTabStatistics()

      const metrics: PerformanceMetrics = {
        memoryUsage: memoryInfo,
        cpuUsage,
        tabCount: tabStats.total,
        activeTabs: tabStats.active,
        suspendedTabs: tabStats.suspended,
        timestamp: new Date()
      }

      this.metrics.push(metrics)
      
      // Keep only last 100 metrics entries
      if (this.metrics.length > 100) {
        this.metrics = this.metrics.slice(-100)
      }

      // Check thresholds and emit warnings
      this.checkThresholds(metrics)

      // Emit metrics update
      this.emit('metricsUpdate', metrics)

    } catch (error) {
      console.error('Failed to collect performance metrics:', error)
    }
  }

  /**
   * Get memory usage information
   */
  private async getMemoryInfo(): Promise<PerformanceMetrics['memoryUsage']> {
    if (typeof window !== 'undefined' && 'performance' in window && 'memory' in window.performance) {
      const memory = (window.performance as any).memory
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        percentage: (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100
      }
    }

    // Fallback for environments without memory API
    return {
      used: 0,
      total: 0,
      percentage: 0
    }
  }

  /**
   * Get CPU usage (approximation based on timing)
   */
  private async getCPUUsage(): Promise<number> {
    return new Promise((resolve) => {
      const start = performance.now()
      const iterations = 100000
      
      // Perform some CPU-intensive work to measure performance
      let sum = 0
      for (let i = 0; i < iterations; i++) {
        sum += Math.random()
      }
      
      const end = performance.now()
      const duration = end - start
      
      // Normalize to percentage (this is an approximation)
      const cpuUsage = Math.min(100, (duration / 10) * 100)
      resolve(cpuUsage)
    })
  }

  /**
   * Get tab statistics
   */
  private getTabStatistics(): { total: number; active: number; suspended: number } {
    const total = this.tabMetrics.size
    let active = 0
    let suspended = 0

    for (const tabData of this.tabMetrics.values()) {
      if (tabData.isActive) {
        active++
      } else if (tabData.isSuspended) {
        suspended++
      }
    }

    return { total, active, suspended }
  }

  /**
   * Update tab performance data
   */
  updateTabMetrics(tabId: string, data: Partial<TabPerformanceData>): void {
    const existing = this.tabMetrics.get(tabId) || {
      tabId,
      memoryUsage: 0,
      cpuUsage: 0,
      networkActivity: 0,
      lastActivity: new Date(),
      isActive: false,
      isSuspended: false
    }

    const updated = { ...existing, ...data }
    this.tabMetrics.set(tabId, updated)
  }

  /**
   * Remove tab metrics
   */
  removeTabMetrics(tabId: string): void {
    this.tabMetrics.delete(tabId)
  }

  /**
   * Check performance thresholds and emit warnings
   */
  private checkThresholds(metrics: PerformanceMetrics): void {
    // Memory warnings
    if (metrics.memoryUsage.percentage >= this.thresholds.memoryCritical) {
      this.emit('performanceAlert', {
        type: 'memory',
        level: 'critical',
        value: metrics.memoryUsage.percentage,
        threshold: this.thresholds.memoryCritical,
        message: 'Critical memory usage detected'
      })
    } else if (metrics.memoryUsage.percentage >= this.thresholds.memoryWarning) {
      this.emit('performanceAlert', {
        type: 'memory',
        level: 'warning',
        value: metrics.memoryUsage.percentage,
        threshold: this.thresholds.memoryWarning,
        message: 'High memory usage detected'
      })
    }

    // CPU warnings
    if (metrics.cpuUsage >= this.thresholds.cpuCritical) {
      this.emit('performanceAlert', {
        type: 'cpu',
        level: 'critical',
        value: metrics.cpuUsage,
        threshold: this.thresholds.cpuCritical,
        message: 'Critical CPU usage detected'
      })
    } else if (metrics.cpuUsage >= this.thresholds.cpuWarning) {
      this.emit('performanceAlert', {
        type: 'cpu',
        level: 'warning',
        value: metrics.cpuUsage,
        threshold: this.thresholds.cpuWarning,
        message: 'High CPU usage detected'
      })
    }

    // Tab count warnings
    if (metrics.tabCount > this.thresholds.maxInactiveTabs) {
      this.emit('performanceAlert', {
        type: 'tabs',
        level: 'warning',
        value: metrics.tabCount,
        threshold: this.thresholds.maxInactiveTabs,
        message: 'Too many tabs open'
      })
    }
  }

  /**
   * Get current performance metrics
   */
  getCurrentMetrics(): PerformanceMetrics | null {
    return this.metrics.length > 0 ? this.metrics[this.metrics.length - 1] : null
  }

  /**
   * Get historical metrics
   */
  getHistoricalMetrics(count: number = 50): PerformanceMetrics[] {
    return this.metrics.slice(-count)
  }

  /**
   * Get tab metrics
   */
  getTabMetrics(tabId?: string): TabPerformanceData | TabPerformanceData[] {
    if (tabId) {
      return this.tabMetrics.get(tabId) || null
    }
    return Array.from(this.tabMetrics.values())
  }

  /**
   * Update performance thresholds
   */
  updateThresholds(newThresholds: Partial<PerformanceThresholds>): void {
    this.thresholds = { ...this.thresholds, ...newThresholds }
    this.emit('thresholdsUpdated', this.thresholds)
  }

  /**
   * Get current thresholds
   */
  getThresholds(): PerformanceThresholds {
    return { ...this.thresholds }
  }

  /**
   * Get tabs that should be suspended based on inactivity
   */
  getTabsForSuspension(): string[] {
    const now = new Date()
    const suspensionThreshold = this.thresholds.suspendAfterMinutes * 60 * 1000
    const tabsToSuspend: string[] = []

    for (const [tabId, tabData] of this.tabMetrics) {
      if (!tabData.isActive && !tabData.isSuspended) {
        const inactiveTime = now.getTime() - tabData.lastActivity.getTime()
        if (inactiveTime > suspensionThreshold) {
          tabsToSuspend.push(tabId)
        }
      }
    }

    return tabsToSuspend
  }

  /**
   * Generate performance report
   */
  generateReport(): {
    summary: PerformanceMetrics
    trends: {
      memoryTrend: 'increasing' | 'decreasing' | 'stable'
      cpuTrend: 'increasing' | 'decreasing' | 'stable'
    }
    recommendations: string[]
  } {
    const current = this.getCurrentMetrics()
    if (!current) {
      throw new Error('No performance data available')
    }

    const recommendations: string[] = []
    
    // Memory recommendations
    if (current.memoryUsage.percentage > this.thresholds.memoryWarning) {
      recommendations.push('Consider closing unused tabs or suspending inactive tabs')
    }
    
    // CPU recommendations
    if (current.cpuUsage > this.thresholds.cpuWarning) {
      recommendations.push('High CPU usage detected - consider reducing active tabs')
    }
    
    // Tab recommendations
    if (current.tabCount > this.thresholds.maxInactiveTabs) {
      recommendations.push('Too many tabs open - consider organizing into workspaces')
    }

    // Calculate trends
    const recentMetrics = this.metrics.slice(-10)
    const memoryTrend = this.calculateTrend(recentMetrics.map(m => m.memoryUsage.percentage))
    const cpuTrend = this.calculateTrend(recentMetrics.map(m => m.cpuUsage))

    return {
      summary: current,
      trends: {
        memoryTrend,
        cpuTrend
      },
      recommendations
    }
  }

  /**
   * Calculate trend from array of values
   */
  private calculateTrend(values: number[]): 'increasing' | 'decreasing' | 'stable' {
    if (values.length < 2) return 'stable'
    
    const first = values[0]
    const last = values[values.length - 1]
    const difference = last - first
    const threshold = 5 // 5% threshold for trend detection
    
    if (difference > threshold) return 'increasing'
    if (difference < -threshold) return 'decreasing'
    return 'stable'
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.stopMonitoring()
    this.metrics = []
    this.tabMetrics.clear()
    this.removeAllListeners()
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor()