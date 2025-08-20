import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import {
  calculateGravityWeight,
  updateUsageMetrics,
  calculateTabPositions,
  interpolatePosition,
  TabUsageTracker,
  createDefaultUsageMetrics,
  sanitizeUsageMetrics,
  type UsageMetrics,
  type GravityPosition
} from '@/utils/gravityAlgorithm'
import { Tab } from '@/types'

// Mock Date for consistent testing
const mockDate = new Date('2024-01-01T12:00:00Z')

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(mockDate)
})

afterEach(() => {
  vi.useRealTimers()
})

const createMockTab = (id: string, metrics: Partial<UsageMetrics> = {}): Tab => ({
  id,
  url: `https://example${id}.com`,
  title: `Example ${id}`,
  favicon: '',
  content: '',
  usageMetrics: {
    accessCount: 1,
    totalTimeSpent: 1000,
    lastAccessed: new Date(),
    gravityWeight: 1,
    ...metrics
  }
})

describe('gravityAlgorithm', () => {
  describe('calculateGravityWeight', () => {
    it('calculates higher weight for frequently accessed tabs', () => {
      const highUsageMetrics: UsageMetrics = {
        accessCount: 50,
        totalTimeSpent: 300000, // 5 minutes
        lastAccessed: new Date(),
        gravityWeight: 0
      }
      
      const lowUsageMetrics: UsageMetrics = {
        accessCount: 2,
        totalTimeSpent: 30000, // 30 seconds
        lastAccessed: new Date(),
        gravityWeight: 0
      }
      
      const highWeight = calculateGravityWeight(highUsageMetrics)
      const lowWeight = calculateGravityWeight(lowUsageMetrics)
      
      expect(highWeight).toBeGreaterThan(lowWeight)
    })
    
    it('applies recency factor - recent tabs get higher weight', () => {
      const recentMetrics: UsageMetrics = {
        accessCount: 10,
        totalTimeSpent: 60000,
        lastAccessed: new Date(), // Now
        gravityWeight: 0
      }
      
      const oldMetrics: UsageMetrics = {
        accessCount: 10,
        totalTimeSpent: 60000,
        lastAccessed: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24 hours ago
        gravityWeight: 0
      }
      
      const recentWeight = calculateGravityWeight(recentMetrics)
      const oldWeight = calculateGravityWeight(oldMetrics)
      
      expect(recentWeight).toBeGreaterThan(oldWeight)
    })
    
    it('handles edge cases gracefully', () => {
      const zeroMetrics: UsageMetrics = {
        accessCount: 0,
        totalTimeSpent: 0,
        lastAccessed: new Date(),
        gravityWeight: 0
      }
      
      const weight = calculateGravityWeight(zeroMetrics)
      expect(weight).toBeGreaterThanOrEqual(0)
    })
    
    it('caps time spent weight at reasonable maximum', () => {
      const extremeMetrics: UsageMetrics = {
        accessCount: 1,
        totalTimeSpent: 24 * 60 * 60 * 1000, // 24 hours
        lastAccessed: new Date(),
        gravityWeight: 0
      }
      
      const normalMetrics: UsageMetrics = {
        accessCount: 1,
        totalTimeSpent: 8 * 60 * 60 * 1000, // 8 hours
        lastAccessed: new Date(),
        gravityWeight: 0
      }
      
      const extremeWeight = calculateGravityWeight(extremeMetrics)
      const normalWeight = calculateGravityWeight(normalMetrics)
      
      // Should be capped, so difference shouldn't be too extreme
      expect(extremeWeight / normalWeight).toBeLessThan(2)
    })
  })
  
  describe('updateUsageMetrics', () => {
    it('increments access count', () => {
      const currentMetrics: UsageMetrics = {
        accessCount: 5,
        totalTimeSpent: 1000,
        lastAccessed: new Date(Date.now() - 1000),
        gravityWeight: 1
      }
      
      const updated = updateUsageMetrics(currentMetrics)
      expect(updated.accessCount).toBe(6)
    })
    
    it('adds time spent', () => {
      const currentMetrics: UsageMetrics = {
        accessCount: 5,
        totalTimeSpent: 1000,
        lastAccessed: new Date(Date.now() - 1000),
        gravityWeight: 1
      }
      
      const updated = updateUsageMetrics(currentMetrics, 5000)
      expect(updated.totalTimeSpent).toBe(6000)
    })
    
    it('updates last accessed time', () => {
      const oldTime = new Date(Date.now() - 10000)
      const currentMetrics: UsageMetrics = {
        accessCount: 5,
        totalTimeSpent: 1000,
        lastAccessed: oldTime,
        gravityWeight: 1
      }
      
      const updated = updateUsageMetrics(currentMetrics)
      expect(updated.lastAccessed.getTime()).toBeGreaterThan(oldTime.getTime())
    })
  })
  
  describe('calculateTabPositions', () => {
    it('sorts tabs by gravity weight', () => {
      const tabs = [
        createMockTab('1', { 
          accessCount: 1,
          totalTimeSpent: 1000,
          lastAccessed: new Date(),
          gravityWeight: 1 
        }),
        createMockTab('2', { 
          accessCount: 10,
          totalTimeSpent: 10000,
          lastAccessed: new Date(),
          gravityWeight: 5 
        }),
        createMockTab('3', { 
          accessCount: 5,
          totalTimeSpent: 5000,
          lastAccessed: new Date(),
          gravityWeight: 3 
        }),
      ]
      
      const positions = calculateTabPositions(tabs)
      
      // Should be sorted by recalculated weight (highest first)
      // Tab 2 should have highest weight due to higher usage
      expect(positions[0].tabId).toBe('2') // Highest usage
      expect(positions[2].tabId).toBe('1') // Lowest usage
    })
    
    it('assigns sequential positions', () => {
      const tabs = [
        createMockTab('1', { gravityWeight: 1 }),
        createMockTab('2', { gravityWeight: 2 }),
      ]
      
      const positions = calculateTabPositions(tabs)
      
      expect(positions[0].position).toBe(0)
      expect(positions[1].position).toBe(1)
    })
    
    it('recalculates gravity weights', () => {
      const tabs = [
        createMockTab('1', { 
          accessCount: 10,
          totalTimeSpent: 60000,
          lastAccessed: new Date(),
          gravityWeight: 0 // Should be recalculated
        }),
      ]
      
      const positions = calculateTabPositions(tabs)
      
      expect(positions[0].weight).toBeGreaterThan(0)
    })
    
    it('handles empty tabs array', () => {
      const positions = calculateTabPositions([])
      expect(positions).toEqual([])
    })
  })
  
  describe('interpolatePosition', () => {
    it('returns current position at progress 0', () => {
      const result = interpolatePosition(10, 20, 0)
      expect(result).toBe(10)
    })
    
    it('returns target position at progress 1', () => {
      const result = interpolatePosition(10, 20, 1)
      expect(result).toBe(20)
    })
    
    it('returns interpolated value at progress 0.5', () => {
      const result = interpolatePosition(10, 20, 0.5)
      expect(result).toBeGreaterThan(10)
      expect(result).toBeLessThan(20)
    })
    
    it('handles negative positions', () => {
      const result = interpolatePosition(-10, 10, 0.5)
      expect(result).toBeGreaterThan(-10)
      expect(result).toBeLessThan(10)
    })
  })
  
  describe('TabUsageTracker', () => {
    let tracker: TabUsageTracker
    
    beforeEach(() => {
      tracker = new TabUsageTracker()
    })
    
    it('starts tracking a tab', () => {
      tracker.startTracking('tab1')
      expect(tracker.getCurrentTimeSpent()).toBeGreaterThanOrEqual(0)
    })
    
    it('stops tracking and returns time spent', () => {
      tracker.startTracking('tab1')
      
      // Simulate some time passing
      vi.advanceTimersByTime(1000)
      
      const timeSpent = tracker.stopTracking()
      expect(timeSpent).toBeGreaterThanOrEqual(1000)
    })
    
    it('calls usage callback when stopping', () => {
      const callback = vi.fn()
      tracker.startTracking('tab1', callback)
      
      vi.advanceTimersByTime(1000)
      tracker.stopTracking()
      
      expect(callback).toHaveBeenCalledWith(expect.any(Number))
    })
    
    it('switches between tabs correctly', () => {
      const callback1 = vi.fn()
      const callback2 = vi.fn()
      
      tracker.startTracking('tab1', callback1)
      vi.advanceTimersByTime(1000)
      
      const timeSpent = tracker.switchTab('tab2', callback2)
      
      expect(timeSpent).toBeGreaterThanOrEqual(1000)
      expect(callback1).toHaveBeenCalled()
      expect(tracker.getCurrentTimeSpent()).toBeGreaterThanOrEqual(0)
    })
    
    it('returns 0 when not tracking', () => {
      expect(tracker.getCurrentTimeSpent()).toBe(0)
      expect(tracker.stopTracking()).toBe(0)
    })
  })
  
  describe('createDefaultUsageMetrics', () => {
    it('creates valid default metrics', () => {
      const metrics = createDefaultUsageMetrics()
      
      expect(metrics.accessCount).toBe(1)
      expect(metrics.totalTimeSpent).toBe(0)
      expect(metrics.gravityWeight).toBe(1)
      expect(metrics.lastAccessed).toEqual(expect.any(Date))
    })
  })
  
  describe('sanitizeUsageMetrics', () => {
    it('sanitizes invalid values', () => {
      const invalidMetrics = {
        accessCount: -5,
        totalTimeSpent: -1000,
        gravityWeight: -2
      }
      
      const sanitized = sanitizeUsageMetrics(invalidMetrics)
      
      expect(sanitized.accessCount).toBe(0)
      expect(sanitized.totalTimeSpent).toBe(0)
      expect(sanitized.gravityWeight).toBe(0)
      expect(sanitized.lastAccessed).toEqual(expect.any(Date))
    })
    
    it('preserves valid values', () => {
      const validMetrics = {
        accessCount: 10,
        totalTimeSpent: 5000,
        lastAccessed: new Date('2024-01-01'),
        gravityWeight: 3.5
      }
      
      const sanitized = sanitizeUsageMetrics(validMetrics)
      
      expect(sanitized.accessCount).toBe(10)
      expect(sanitized.totalTimeSpent).toBe(5000)
      expect(sanitized.lastAccessed).toEqual(new Date('2024-01-01'))
      expect(sanitized.gravityWeight).toBe(3.5)
    })
    
    it('provides defaults for missing values', () => {
      const partialMetrics = {
        accessCount: 5
      }
      
      const sanitized = sanitizeUsageMetrics(partialMetrics)
      
      expect(sanitized.accessCount).toBe(5)
      expect(sanitized.totalTimeSpent).toBe(0)
      expect(sanitized.gravityWeight).toBe(0)
      expect(sanitized.lastAccessed).toEqual(expect.any(Date))
    })
  })
})