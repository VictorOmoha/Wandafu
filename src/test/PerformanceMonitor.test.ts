import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { PerformanceMonitor } from '../services/PerformanceMonitor'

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

// Mock window.performance.memory
Object.defineProperty(window, 'performance', {
  value: {
    ...window.performance,
    memory: {
      usedJSHeapSize: 50 * 1024 * 1024, // 50MB
      totalJSHeapSize: 100 * 1024 * 1024, // 100MB
      jsHeapSizeLimit: 200 * 1024 * 1024 // 200MB
    },
    now: vi.fn(() => Date.now())
  },
  writable: true
})

describe('PerformanceMonitor', () => {
  let performanceMonitor: PerformanceMonitor

  beforeEach(() => {
    performanceMonitor = new PerformanceMonitor()
    vi.clearAllMocks()
  })

  afterEach(() => {
    performanceMonitor.cleanup()
  })

  describe('monitoring lifecycle', () => {
    it('should start monitoring with specified interval', () => {
      const spy = vi.spyOn(global, 'setInterval')
      
      performanceMonitor.startMonitoring(1000)
      
      expect(spy).toHaveBeenCalledWith(expect.any(Function), 1000)
    })

    it('should stop monitoring and clear interval', () => {
      const spy = vi.spyOn(global, 'clearInterval')
      
      performanceMonitor.startMonitoring(1000)
      performanceMonitor.stopMonitoring()
      
      expect(spy).toHaveBeenCalled()
    })

    it('should not start monitoring if already monitoring', () => {
      const spy = vi.spyOn(global, 'setInterval')
      
      performanceMonitor.startMonitoring(1000)
      performanceMonitor.startMonitoring(2000)
      
      expect(spy).toHaveBeenCalledTimes(1)
    })
  })

  describe('metrics collection', () => {
    it('should collect and store performance metrics', async () => {
      const metricsUpdateSpy = vi.fn()
      performanceMonitor.on('metricsUpdate', metricsUpdateSpy)

      // Trigger metrics collection manually
      await performanceMonitor['collectMetrics']()

      expect(metricsUpdateSpy).toHaveBeenCalled()
      const metrics = performanceMonitor.getCurrentMetrics()
      expect(metrics).toBeTruthy()
      expect(metrics?.memoryUsage.percentage).toBe(50) // 50MB / 100MB = 50%
    })

    it('should limit stored metrics to 100 entries', async () => {
      // Add more than 100 metrics
      for (let i = 0; i < 105; i++) {
        await performanceMonitor['collectMetrics']()
      }

      const historicalMetrics = performanceMonitor.getHistoricalMetrics(200)
      expect(historicalMetrics.length).toBeLessThanOrEqual(100)
    })

    it('should return null when no metrics available', () => {
      const metrics = performanceMonitor.getCurrentMetrics()
      expect(metrics).toBeNull()
    })
  })

  describe('tab metrics management', () => {
    it('should update tab metrics', () => {
      const tabId = 'test-tab-1'
      const tabData = {
        memoryUsage: 25 * 1024 * 1024,
        cpuUsage: 15,
        isActive: true
      }

      performanceMonitor.updateTabMetrics(tabId, tabData)
      const retrievedData = performanceMonitor.getTabMetrics(tabId)

      expect(retrievedData).toMatchObject(tabData)
    })

    it('should remove tab metrics', () => {
      const tabId = 'test-tab-1'
      performanceMonitor.updateTabMetrics(tabId, { memoryUsage: 1024 })
      
      performanceMonitor.removeTabMetrics(tabId)
      const retrievedData = performanceMonitor.getTabMetrics(tabId)

      expect(retrievedData).toBeNull()
    })

    it('should return all tab metrics when no tabId specified', () => {
      performanceMonitor.updateTabMetrics('tab1', { memoryUsage: 1024 })
      performanceMonitor.updateTabMetrics('tab2', { memoryUsage: 2048 })

      const allMetrics = performanceMonitor.getTabMetrics()
      expect(Array.isArray(allMetrics)).toBe(true)
      expect((allMetrics as any[]).length).toBe(2)
    })
  })

  describe('performance alerts', () => {
    it('should emit memory warning alert', async () => {
      const alertSpy = vi.fn()
      performanceMonitor.on('performanceAlert', alertSpy)

      // Mock high memory usage
      Object.defineProperty(window.performance, 'memory', {
        value: {
          usedJSHeapSize: 75 * 1024 * 1024, // 75MB
          totalJSHeapSize: 100 * 1024 * 1024, // 100MB = 75%
          jsHeapSizeLimit: 200 * 1024 * 1024
        }
      })

      await performanceMonitor['collectMetrics']()

      expect(alertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'memory',
          level: 'warning',
          value: 75
        })
      )
    })

    it('should emit memory critical alert', async () => {
      const alertSpy = vi.fn()
      performanceMonitor.on('performanceAlert', alertSpy)

      // Mock critical memory usage
      Object.defineProperty(window.performance, 'memory', {
        value: {
          usedJSHeapSize: 90 * 1024 * 1024, // 90MB
          totalJSHeapSize: 100 * 1024 * 1024, // 100MB = 90%
          jsHeapSizeLimit: 200 * 1024 * 1024
        }
      })

      await performanceMonitor['collectMetrics']()

      expect(alertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'memory',
          level: 'critical',
          value: 90
        })
      )
    })
  })

  describe('threshold management', () => {
    it('should update thresholds', () => {
      const newThresholds = {
        memoryWarning: 60,
        memoryCritical: 80
      }

      performanceMonitor.updateThresholds(newThresholds)
      const currentThresholds = performanceMonitor.getThresholds()

      expect(currentThresholds.memoryWarning).toBe(60)
      expect(currentThresholds.memoryCritical).toBe(80)
    })

    it('should emit thresholds updated event', () => {
      const thresholdsUpdatedSpy = vi.fn()
      performanceMonitor.on('thresholdsUpdated', thresholdsUpdatedSpy)

      performanceMonitor.updateThresholds({ memoryWarning: 60 })

      expect(thresholdsUpdatedSpy).toHaveBeenCalled()
    })
  })

  describe('tab suspension recommendations', () => {
    it('should identify tabs for suspension based on inactivity', () => {
      const oldDate = new Date(Date.now() - 35 * 60 * 1000) // 35 minutes ago
      
      performanceMonitor.updateTabMetrics('inactive-tab', {
        isActive: false,
        isSuspended: false,
        lastActivity: oldDate
      })

      performanceMonitor.updateTabMetrics('active-tab', {
        isActive: true,
        isSuspended: false,
        lastActivity: new Date()
      })

      const tabsToSuspend = performanceMonitor.getTabsForSuspension()
      expect(tabsToSuspend).toContain('inactive-tab')
      expect(tabsToSuspend).not.toContain('active-tab')
    })

    it('should not recommend already suspended tabs', () => {
      const oldDate = new Date(Date.now() - 35 * 60 * 1000)
      
      performanceMonitor.updateTabMetrics('suspended-tab', {
        isActive: false,
        isSuspended: true,
        lastActivity: oldDate
      })

      const tabsToSuspend = performanceMonitor.getTabsForSuspension()
      expect(tabsToSuspend).not.toContain('suspended-tab')
    })
  })

  describe('performance report generation', () => {
    it('should generate performance report with current metrics', async () => {
      await performanceMonitor['collectMetrics']()
      
      const report = performanceMonitor.generateReport()

      expect(report).toHaveProperty('summary')
      expect(report).toHaveProperty('trends')
      expect(report).toHaveProperty('recommendations')
      expect(Array.isArray(report.recommendations)).toBe(true)
    })

    it('should throw error when no performance data available', () => {
      expect(() => performanceMonitor.generateReport()).toThrow('No performance data available')
    })

    it('should include memory recommendations when usage is high', async () => {
      // Mock high memory usage
      Object.defineProperty(window.performance, 'memory', {
        value: {
          usedJSHeapSize: 80 * 1024 * 1024,
          totalJSHeapSize: 100 * 1024 * 1024,
          jsHeapSizeLimit: 200 * 1024 * 1024
        }
      })

      await performanceMonitor['collectMetrics']()
      const report = performanceMonitor.generateReport()

      expect(report.recommendations.some(rec => 
        rec.includes('closing unused tabs') || rec.includes('suspending inactive tabs')
      )).toBe(true)
    })
  })

  describe('trend calculation', () => {
    it('should calculate increasing trend', () => {
      const values = [10, 20, 30, 40, 50]
      const trend = performanceMonitor['calculateTrend'](values)
      expect(trend).toBe('increasing')
    })

    it('should calculate decreasing trend', () => {
      const values = [50, 40, 30, 20, 10]
      const trend = performanceMonitor['calculateTrend'](values)
      expect(trend).toBe('decreasing')
    })

    it('should calculate stable trend', () => {
      const values = [25, 26, 24, 25, 26]
      const trend = performanceMonitor['calculateTrend'](values)
      expect(trend).toBe('stable')
    })

    it('should return stable for insufficient data', () => {
      const values = [25]
      const trend = performanceMonitor['calculateTrend'](values)
      expect(trend).toBe('stable')
    })
  })

  describe('cleanup', () => {
    it('should cleanup all resources', () => {
      performanceMonitor.startMonitoring(1000)
      performanceMonitor.updateTabMetrics('test-tab', { memoryUsage: 1024 })

      performanceMonitor.cleanup()

      expect(performanceMonitor.getCurrentMetrics()).toBeNull()
      expect(performanceMonitor.getTabMetrics('test-tab')).toBeNull()
    })
  })
})