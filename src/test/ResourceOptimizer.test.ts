import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ResourceOptimizer } from '../services/ResourceOptimizer'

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
    getCurrentMetrics: vi.fn(() => ({
      memoryUsage: { percentage: 50, used: 50 * 1024 * 1024, total: 100 * 1024 * 1024 },
      cpuUsage: 30,
      tabCount: 5,
      activeTabs: 2,
      suspendedTabs: 0,
      timestamp: new Date()
    }))
  }
}))

// Mock tab suspension service
vi.mock('../services/TabSuspensionService', () => ({
  tabSuspensionService: {
    suspendInactiveTabs: vi.fn().mockResolvedValue(['tab1', 'tab2'])
  }
}))

describe('ResourceOptimizer', () => {
  let resourceOptimizer: ResourceOptimizer

  beforeEach(() => {
    resourceOptimizer = new ResourceOptimizer()
    vi.clearAllMocks()
  })

  afterEach(() => {
    resourceOptimizer.cleanup()
  })

  describe('initialization', () => {
    it('should initialize with default settings', () => {
      const settings = resourceOptimizer.getSettings()
      
      expect(settings.autoOptimize).toBe(true)
      expect(settings.aggressiveMode).toBe(false)
      expect(settings.optimizationInterval).toBe(10)
      expect(settings.memoryThreshold).toBe(75)
      expect(settings.cpuThreshold).toBe(70)
    })

    it('should start optimization timer on initialization', () => {
      const spy = vi.spyOn(global, 'setInterval')
      
      new ResourceOptimizer()
      
      expect(spy).toHaveBeenCalled()
    })
  })

  describe('optimization analysis', () => {
    it('should recommend tab suspension for high memory usage', () => {
      const highMemoryMetrics = {
        memoryUsage: { percentage: 80, used: 80 * 1024 * 1024, total: 100 * 1024 * 1024 },
        cpuUsage: 30,
        tabCount: 10,
        activeTabs: 3,
        suspendedTabs: 0,
        timestamp: new Date()
      }

      const actions = resourceOptimizer.analyzeAndRecommend(highMemoryMetrics)
      
      expect(actions.some(action => action.type === 'suspend_tabs')).toBe(true)
      expect(actions.some(action => action.type === 'clear_cache')).toBe(true)
    })

    it('should recommend CPU optimizations for high CPU usage', () => {
      const highCpuMetrics = {
        memoryUsage: { percentage: 50, used: 50 * 1024 * 1024, total: 100 * 1024 * 1024 },
        cpuUsage: 75,
        tabCount: 5,
        activeTabs: 2,
        suspendedTabs: 0,
        timestamp: new Date()
      }

      const actions = resourceOptimizer.analyzeAndRecommend(highCpuMetrics)
      
      expect(actions.some(action => action.type === 'reduce_quality')).toBe(true)
      expect(actions.some(action => action.type === 'limit_connections')).toBe(true)
    })

    it('should not recommend optimizations for normal usage', () => {
      const normalMetrics = {
        memoryUsage: { percentage: 50, used: 50 * 1024 * 1024, total: 100 * 1024 * 1024 },
        cpuUsage: 30,
        tabCount: 5,
        activeTabs: 2,
        suspendedTabs: 0,
        timestamp: new Date()
      }

      const actions = resourceOptimizer.analyzeAndRecommend(normalMetrics)
      
      expect(actions.length).toBe(0)
    })
  })

  describe('optimization execution', () => {
    it('should execute optimization actions', async () => {
      const actions = [
        {
          id: 'test-action',
          type: 'suspend_tabs' as const,
          description: 'Test suspension',
          impact: 'high' as const,
          estimatedSavings: { memory: 1024 * 1024, cpu: 5 },
          executed: false
        }
      ]

      const optimizationStartedSpy = vi.fn()
      const optimizationCompletedSpy = vi.fn()
      resourceOptimizer.on('optimizationStarted', optimizationStartedSpy)
      resourceOptimizer.on('optimizationCompleted', optimizationCompletedSpy)

      await resourceOptimizer.executeOptimizations(actions)

      expect(optimizationStartedSpy).toHaveBeenCalledWith(actions)
      expect(optimizationCompletedSpy).toHaveBeenCalledWith(actions)
      expect(actions[0].executed).toBe(true)
    })

    it('should not execute optimizations if already optimizing', async () => {
      const actions = [
        {
          id: 'test-action',
          type: 'suspend_tabs' as const,
          description: 'Test suspension',
          impact: 'high' as const,
          estimatedSavings: { memory: 1024 * 1024, cpu: 5 },
          executed: false
        }
      ]

      // Start first optimization (don't await)
      const firstOptimization = resourceOptimizer.executeOptimizations(actions)
      
      // Try to start second optimization immediately
      await resourceOptimizer.executeOptimizations(actions)
      
      // Wait for first to complete
      await firstOptimization

      // Should only execute once
      expect(actions[0].executed).toBe(true)
    })

    it('should emit actionExecuted event for each action', async () => {
      const actions = [
        {
          id: 'test-action',
          type: 'clear_cache' as const,
          description: 'Test cache clear',
          impact: 'medium' as const,
          estimatedSavings: { memory: 1024 * 1024, cpu: 2 },
          executed: false
        }
      ]

      const actionExecutedSpy = vi.fn()
      resourceOptimizer.on('actionExecuted', actionExecutedSpy)

      await resourceOptimizer.executeOptimizations(actions)

      expect(actionExecutedSpy).toHaveBeenCalledWith(actions[0])
    })
  })

  describe('individual optimization actions', () => {
    it('should execute tab suspension', async () => {
      const { tabSuspensionService } = await import('../services/TabSuspensionService')
      
      await resourceOptimizer['suspendInactiveTabs']()
      
      expect(tabSuspensionService.suspendInactiveTabs).toHaveBeenCalled()
    })

    it('should execute cache clearing', async () => {
      const cacheCleared = vi.fn()
      resourceOptimizer.on('cacheCleared', cacheCleared)

      await resourceOptimizer['clearCache']()

      expect(cacheCleared).toHaveBeenCalledWith({ size: 50 * 1024 * 1024 })
    })

    it('should execute quality reduction', async () => {
      const qualityReduced = vi.fn()
      resourceOptimizer.on('qualityReduced', qualityReduced)

      await resourceOptimizer['reduceQuality']()

      expect(qualityReduced).toHaveBeenCalled()
    })

    it('should execute connection limiting', async () => {
      const connectionsLimited = vi.fn()
      resourceOptimizer.on('connectionsLimited', connectionsLimited)

      await resourceOptimizer['limitConnections']()

      expect(connectionsLimited).toHaveBeenCalledWith({ maxConnections: 6 })
    })
  })

  describe('resource usage monitoring', () => {
    it('should return current resource usage', async () => {
      const usage = await resourceOptimizer.getCurrentResourceUsage()

      expect(usage).toHaveProperty('memory')
      expect(usage).toHaveProperty('cpu')
      expect(usage).toHaveProperty('network')
      expect(usage).toHaveProperty('storage')
      expect(usage.memory.percentage).toBe(50)
      expect(usage.cpu.usage).toBe(30)
    })
  })

  describe('optimization history', () => {
    it('should track optimization history', async () => {
      const actions = [
        {
          id: 'test-action',
          type: 'suspend_tabs' as const,
          description: 'Test suspension',
          impact: 'high' as const,
          estimatedSavings: { memory: 1024 * 1024, cpu: 5 },
          executed: false
        }
      ]

      await resourceOptimizer.executeOptimizations(actions)

      const history = resourceOptimizer.getOptimizationHistory()
      expect(history.length).toBe(1)
      expect(history[0].type).toBe('suspend_tabs')
      expect(history[0].executed).toBe(true)
    })

    it('should limit history entries', async () => {
      // Create many actions
      const actions = Array.from({ length: 60 }, (_, i) => ({
        id: `action-${i}`,
        type: 'clear_cache' as const,
        description: `Action ${i}`,
        impact: 'low' as const,
        estimatedSavings: { memory: 1024, cpu: 1 },
        executed: false
      }))

      await resourceOptimizer.executeOptimizations(actions)

      const history = resourceOptimizer.getOptimizationHistory()
      expect(history.length).toBeLessThanOrEqual(50)
    })
  })

  describe('optimization statistics', () => {
    it('should calculate optimization statistics', async () => {
      const actions = [
        {
          id: 'test-action-1',
          type: 'suspend_tabs' as const,
          description: 'Test suspension',
          impact: 'high' as const,
          estimatedSavings: { memory: 10 * 1024 * 1024, cpu: 5 },
          executed: false
        },
        {
          id: 'test-action-2',
          type: 'clear_cache' as const,
          description: 'Test cache clear',
          impact: 'medium' as const,
          estimatedSavings: { memory: 5 * 1024 * 1024, cpu: 2 },
          executed: false
        }
      ]

      await resourceOptimizer.executeOptimizations(actions)

      const stats = resourceOptimizer.getOptimizationStats()
      expect(stats.totalOptimizations).toBe(2)
      expect(stats.memorySaved).toBe(15 * 1024 * 1024)
      expect(stats.cpuSaved).toBe(7)
      expect(stats.lastOptimization).toBeInstanceOf(Date)
    })

    it('should return empty statistics when no optimizations performed', () => {
      const stats = resourceOptimizer.getOptimizationStats()
      
      expect(stats.totalOptimizations).toBe(0)
      expect(stats.memorySaved).toBe(0)
      expect(stats.cpuSaved).toBe(0)
      expect(stats.lastOptimization).toBeNull()
    })
  })

  describe('settings management', () => {
    it('should update optimization settings', () => {
      const newSettings = {
        autoOptimize: false,
        aggressiveMode: true,
        memoryThreshold: 60
      }

      resourceOptimizer.updateSettings(newSettings)
      const settings = resourceOptimizer.getSettings()

      expect(settings.autoOptimize).toBe(false)
      expect(settings.aggressiveMode).toBe(true)
      expect(settings.memoryThreshold).toBe(60)
    })

    it('should emit settingsUpdated event when settings change', () => {
      const settingsUpdatedSpy = vi.fn()
      resourceOptimizer.on('settingsUpdated', settingsUpdatedSpy)

      resourceOptimizer.updateSettings({ memoryThreshold: 80 })

      expect(settingsUpdatedSpy).toHaveBeenCalled()
    })
  })

  describe('force optimization', () => {
    it('should force optimization when metrics available', async () => {
      const { performanceMonitor } = await import('../services/PerformanceMonitor')
      
      // Mock high memory usage
      performanceMonitor.getCurrentMetrics = vi.fn(() => ({
        memoryUsage: { percentage: 80, used: 80 * 1024 * 1024, total: 100 * 1024 * 1024 },
        cpuUsage: 30,
        tabCount: 10,
        activeTabs: 3,
        suspendedTabs: 0,
        timestamp: new Date()
      }))

      const optimizationStartedSpy = vi.fn()
      resourceOptimizer.on('optimizationStarted', optimizationStartedSpy)

      await resourceOptimizer.forceOptimization()

      expect(optimizationStartedSpy).toHaveBeenCalled()
    })

    it('should throw error when no metrics available', async () => {
      const { performanceMonitor } = await import('../services/PerformanceMonitor')
      performanceMonitor.getCurrentMetrics = vi.fn(() => null)

      await expect(resourceOptimizer.forceOptimization()).rejects.toThrow('No performance metrics available')
    })

    it('should throw error when no optimizations needed', async () => {
      const { performanceMonitor } = await import('../services/PerformanceMonitor')
      
      // Mock normal usage
      performanceMonitor.getCurrentMetrics = vi.fn(() => ({
        memoryUsage: { percentage: 50, used: 50 * 1024 * 1024, total: 100 * 1024 * 1024 },
        cpuUsage: 30,
        tabCount: 5,
        activeTabs: 2,
        suspendedTabs: 0,
        timestamp: new Date()
      }))

      await expect(resourceOptimizer.forceOptimization()).rejects.toThrow('No optimizations needed')
    })
  })

  describe('cleanup', () => {
    it('should cleanup all resources', () => {
      const clearIntervalSpy = vi.spyOn(global, 'clearInterval')
      
      resourceOptimizer.cleanup()
      
      expect(clearIntervalSpy).toHaveBeenCalled()
      expect(resourceOptimizer.getOptimizationHistory().length).toBe(0)
    })
  })
})