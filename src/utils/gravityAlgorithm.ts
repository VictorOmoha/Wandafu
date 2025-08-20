import { Tab } from '@/types'

export interface GravityPosition {
  tabId: string
  position: number
  weight: number
}

export interface UsageMetrics {
  accessCount: number
  totalTimeSpent: number
  lastAccessed: Date
  gravityWeight: number
}

/**
 * Calculates gravity weight based on usage patterns
 * Higher weight means the tab should be positioned higher (more gravity)
 */
export const calculateGravityWeight = (metrics: UsageMetrics): number => {
  const now = new Date()
  const timeSinceLastAccess = now.getTime() - metrics.lastAccessed.getTime()
  const hoursSinceLastAccess = timeSinceLastAccess / (1000 * 60 * 60)
  
  // Base weight from access count (logarithmic scale to prevent extreme values)
  const accessWeight = Math.log(metrics.accessCount + 1) * 10
  
  // Time spent weight (in minutes, capped at reasonable maximum)
  const timeSpentMinutes = Math.min(metrics.totalTimeSpent / (1000 * 60), 480) // Cap at 8 hours
  const timeWeight = Math.sqrt(timeSpentMinutes) * 2
  
  // Recency factor - tabs accessed recently get higher weight
  // Exponential decay over time
  const recencyFactor = Math.exp(-hoursSinceLastAccess / 24) // Decay over 24 hours
  
  // Combine all factors
  const totalWeight = (accessWeight + timeWeight) * recencyFactor
  
  return Math.max(0, totalWeight)
}

/**
 * Updates usage metrics when a tab is accessed
 */
export const updateUsageMetrics = (
  currentMetrics: UsageMetrics,
  timeSpentMs: number = 0
): UsageMetrics => {
  const now = new Date()
  
  return {
    accessCount: currentMetrics.accessCount + 1,
    totalTimeSpent: currentMetrics.totalTimeSpent + timeSpentMs,
    lastAccessed: now,
    gravityWeight: 0, // Will be recalculated
  }
}

/**
 * Calculates positions for tabs based on their gravity weights
 */
export const calculateTabPositions = (tabs: Tab[]): GravityPosition[] => {
  // First, update gravity weights for all tabs
  const tabsWithUpdatedWeights = tabs.map(tab => ({
    ...tab,
    usageMetrics: {
      ...tab.usageMetrics,
      gravityWeight: calculateGravityWeight(tab.usageMetrics)
    }
  }))
  
  // Sort by gravity weight (highest first)
  const sortedTabs = tabsWithUpdatedWeights.sort((a, b) => 
    b.usageMetrics.gravityWeight - a.usageMetrics.gravityWeight
  )
  
  // Assign positions
  return sortedTabs.map((tab, index) => ({
    tabId: tab.id,
    position: index,
    weight: tab.usageMetrics.gravityWeight
  }))
}

/**
 * Simulates smooth animation between positions
 * Returns interpolated position for animation frames
 */
export const interpolatePosition = (
  currentPosition: number,
  targetPosition: number,
  progress: number // 0 to 1
): number => {
  // Use easing function for smooth animation
  const easeInOutCubic = (t: number): number => {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  }
  
  const easedProgress = easeInOutCubic(progress)
  return currentPosition + (targetPosition - currentPosition) * easedProgress
}

/**
 * Tracks time spent on a tab
 */
export class TabUsageTracker {
  private activeTabId: string | null = null
  private startTime: number = 0
  private usageCallbacks: Map<string, (timeSpent: number) => void> = new Map()
  
  startTracking(tabId: string, onUsageUpdate?: (timeSpent: number) => void): void {
    // Stop tracking previous tab
    this.stopTracking()
    
    this.activeTabId = tabId
    this.startTime = Date.now()
    
    if (onUsageUpdate) {
      this.usageCallbacks.set(tabId, onUsageUpdate)
    }
  }
  
  stopTracking(): number {
    if (!this.activeTabId || !this.startTime) {
      return 0
    }
    
    const timeSpent = Date.now() - this.startTime
    const callback = this.usageCallbacks.get(this.activeTabId)
    
    if (callback) {
      callback(timeSpent)
      this.usageCallbacks.delete(this.activeTabId)
    }
    
    this.activeTabId = null
    this.startTime = 0
    
    return timeSpent
  }
  
  getCurrentTimeSpent(): number {
    if (!this.activeTabId || !this.startTime) {
      return 0
    }
    
    return Date.now() - this.startTime
  }
  
  switchTab(newTabId: string, onUsageUpdate?: (timeSpent: number) => void): number {
    const timeSpent = this.stopTracking()
    this.startTracking(newTabId, onUsageUpdate)
    return timeSpent
  }
}

/**
 * Creates a default usage metrics object for new tabs
 */
export const createDefaultUsageMetrics = (): UsageMetrics => ({
  accessCount: 1,
  totalTimeSpent: 0,
  lastAccessed: new Date(),
  gravityWeight: 1, // Default weight for new tabs
})

/**
 * Validates and sanitizes usage metrics
 */
export const sanitizeUsageMetrics = (metrics: Partial<UsageMetrics>): UsageMetrics => {
  return {
    accessCount: Math.max(0, metrics.accessCount || 0),
    totalTimeSpent: Math.max(0, metrics.totalTimeSpent || 0),
    lastAccessed: metrics.lastAccessed || new Date(),
    gravityWeight: Math.max(0, metrics.gravityWeight || 0),
  }
}