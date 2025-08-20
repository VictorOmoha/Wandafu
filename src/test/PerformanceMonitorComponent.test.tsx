import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { PerformanceMonitor } from '../components/performance/PerformanceMonitor'

// Mock the services
vi.mock('../services/PerformanceMonitor', () => ({
  performanceMonitor: {
    startMonitoring: vi.fn(),
    on: vi.fn(),
    removeListener: vi.fn(),
    getCurrentMetrics: vi.fn(() => ({
      memoryUsage: { percentage: 65, used: 65 * 1024 * 1024, total: 100 * 1024 * 1024 },
      cpuUsage: 45,
      tabCount: 8,
      activeTabs: 3,
      suspendedTabs: 2,
      timestamp: new Date()
    }))
  }
}))

vi.mock('../services/TabSuspensionService', () => ({
  tabSuspensionService: {
    on: vi.fn(),
    removeListener: vi.fn(),
    getSuspendedTabs: vi.fn(() => [
      {
        tabId: 'tab1',
        url: 'https://example.com',
        title: 'Example Page',
        suspendedAt: new Date(Date.now() - 10 * 60 * 1000), // 10 minutes ago
        memoryFreed: 25 * 1024 * 1024 // 25MB
      },
      {
        tabId: 'tab2',
        url: 'https://test.com',
        title: 'Test Page',
        suspendedAt: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
        memoryFreed: 15 * 1024 * 1024 // 15MB
      }
    ]),
    suspendInactiveTabs: vi.fn().mockResolvedValue(['tab3', 'tab4']),
    resumeTab: vi.fn().mockResolvedValue(true),
    resumeAllTabs: vi.fn().mockResolvedValue(['tab1', 'tab2'])
  }
}))

vi.mock('../services/ResourceOptimizer', () => ({
  resourceOptimizer: {
    on: vi.fn(),
    removeListener: vi.fn(),
    forceOptimization: vi.fn().mockResolvedValue(undefined)
  }
}))

// Mock theme
const mockTheme = {
  colors: {
    surface: '#ffffff',
    background: '#f8f9fa',
    border: '#e9ecef',
    text: '#212529',
    textSecondary: '#6c757d',
    primary: '#007bff',
    primaryHover: '#0056b3'
  }
}

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={mockTheme}>
      {component}
    </ThemeProvider>
  )
}

describe('PerformanceMonitor Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('rendering', () => {
    it('should render performance monitor component', () => {
      renderWithTheme(<PerformanceMonitor />)
      
      expect(screen.getByText('Performance Monitor')).toBeInTheDocument()
      expect(screen.getByText('Suspend Tabs')).toBeInTheDocument()
      expect(screen.getByText('Optimize')).toBeInTheDocument()
    })

    it('should display performance metrics', async () => {
      const { performanceMonitor } = await import('../services/PerformanceMonitor')
      
      // Mock metrics update
      const mockMetrics = {
        memoryUsage: { percentage: 75, used: 75 * 1024 * 1024, total: 100 * 1024 * 1024 },
        cpuUsage: 60,
        tabCount: 10,
        activeTabs: 4,
        suspendedTabs: 3,
        timestamp: new Date()
      }

      // Simulate metrics update
      const onCall = performanceMonitor.on as any
      const metricsUpdateCallback = onCall.mock.calls.find((call: any) => call[0] === 'metricsUpdate')?.[1]
      
      renderWithTheme(<PerformanceMonitor />)
      
      if (metricsUpdateCallback) {
        metricsUpdateCallback(mockMetrics)
      }

      await waitFor(() => {
        expect(screen.getByText('75.0%')).toBeInTheDocument() // Memory usage
        expect(screen.getByText('60.0%')).toBeInTheDocument() // CPU usage
        expect(screen.getByText('4')).toBeInTheDocument() // Active tabs
        expect(screen.getByText('3')).toBeInTheDocument() // Suspended tabs
      })
    })

    it('should display suspended tabs list', async () => {
      renderWithTheme(<PerformanceMonitor />)
      
      await waitFor(() => {
        expect(screen.getByText('Suspended Tabs (2)')).toBeInTheDocument()
        expect(screen.getByText('Example Page')).toBeInTheDocument()
        expect(screen.getByText('Test Page')).toBeInTheDocument()
        expect(screen.getByText('https://example.com')).toBeInTheDocument()
        expect(screen.getByText('https://test.com')).toBeInTheDocument()
      })
    })

    it('should show memory and CPU status colors', async () => {
      const { performanceMonitor } = await import('../services/PerformanceMonitor')
      
      const criticalMetrics = {
        memoryUsage: { percentage: 90, used: 90 * 1024 * 1024, total: 100 * 1024 * 1024 },
        cpuUsage: 85,
        tabCount: 15,
        activeTabs: 5,
        suspendedTabs: 2,
        timestamp: new Date()
      }

      const onCall = performanceMonitor.on as any
      const metricsUpdateCallback = onCall.mock.calls.find((call: any) => call[0] === 'metricsUpdate')?.[1]
      
      renderWithTheme(<PerformanceMonitor />)
      
      if (metricsUpdateCallback) {
        metricsUpdateCallback(criticalMetrics)
      }

      await waitFor(() => {
        expect(screen.getByText('90.0%')).toBeInTheDocument()
        expect(screen.getByText('85.0%')).toBeInTheDocument()
      })
    })
  })

  describe('performance alerts', () => {
    it('should display performance alerts', async () => {
      const { performanceMonitor } = await import('../services/PerformanceMonitor')
      
      const onCall = performanceMonitor.on as any
      const alertCallback = onCall.mock.calls.find((call: any) => call[0] === 'performanceAlert')?.[1]
      
      renderWithTheme(<PerformanceMonitor />)
      
      if (alertCallback) {
        alertCallback({
          type: 'memory',
          level: 'critical',
          value: 88.5,
          threshold: 85,
          message: 'Critical memory usage detected'
        })
      }

      await waitFor(() => {
        expect(screen.getByText(/Critical memory usage detected/)).toBeInTheDocument()
        expect(screen.getByText(/88.5% - threshold: 85%/)).toBeInTheDocument()
      })
    })

    it('should limit displayed alerts to 2', async () => {
      const { performanceMonitor } = await import('../services/PerformanceMonitor')
      
      const onCall = performanceMonitor.on as any
      const alertCallback = onCall.mock.calls.find((call: any) => call[0] === 'performanceAlert')?.[1]
      
      renderWithTheme(<PerformanceMonitor />)
      
      if (alertCallback) {
        // Add 3 alerts
        alertCallback({ type: 'memory', level: 'warning', value: 75, threshold: 70, message: 'Alert 1' })
        alertCallback({ type: 'cpu', level: 'warning', value: 65, threshold: 60, message: 'Alert 2' })
        alertCallback({ type: 'memory', level: 'critical', value: 90, threshold: 85, message: 'Alert 3' })
      }

      await waitFor(() => {
        // Should only show the last 2 alerts
        expect(screen.queryByText('Alert 1')).not.toBeInTheDocument()
        expect(screen.getByText('Alert 2')).toBeInTheDocument()
        expect(screen.getByText('Alert 3')).toBeInTheDocument()
      })
    })
  })

  describe('user interactions', () => {
    it('should handle optimize button click', async () => {
      const { resourceOptimizer } = await import('../services/ResourceOptimizer')
      
      renderWithTheme(<PerformanceMonitor />)
      
      const optimizeButton = screen.getByText('Optimize')
      fireEvent.click(optimizeButton)
      
      await waitFor(() => {
        expect(resourceOptimizer.forceOptimization).toHaveBeenCalled()
      })
    })

    it('should handle suspend tabs button click', async () => {
      const { tabSuspensionService } = await import('../services/TabSuspensionService')
      
      renderWithTheme(<PerformanceMonitor />)
      
      const suspendButton = screen.getByText('Suspend Tabs')
      fireEvent.click(suspendButton)
      
      await waitFor(() => {
        expect(tabSuspensionService.suspendInactiveTabs).toHaveBeenCalledWith(5)
      })
    })

    it('should handle resume individual tab', async () => {
      const { tabSuspensionService } = await import('../services/TabSuspensionService')
      
      renderWithTheme(<PerformanceMonitor />)
      
      await waitFor(() => {
        const resumeButtons = screen.getAllByText('Resume')
        expect(resumeButtons.length).toBeGreaterThan(0)
        
        fireEvent.click(resumeButtons[0])
      })
      
      await waitFor(() => {
        expect(tabSuspensionService.resumeTab).toHaveBeenCalledWith('tab1')
      })
    })

    it('should handle resume all tabs', async () => {
      const { tabSuspensionService } = await import('../services/TabSuspensionService')
      
      renderWithTheme(<PerformanceMonitor />)
      
      await waitFor(() => {
        const resumeAllButton = screen.getByText('Resume All')
        fireEvent.click(resumeAllButton)
      })
      
      await waitFor(() => {
        expect(tabSuspensionService.resumeAllTabs).toHaveBeenCalled()
      })
    })

    it('should disable buttons during optimization', async () => {
      const { resourceOptimizer } = await import('../services/ResourceOptimizer')
      
      const onCall = resourceOptimizer.on as any
      const optimizationStartedCallback = onCall.mock.calls.find((call: any) => call[0] === 'optimizationStarted')?.[1]
      const optimizationCompletedCallback = onCall.mock.calls.find((call: any) => call[0] === 'optimizationCompleted')?.[1]
      
      renderWithTheme(<PerformanceMonitor />)
      
      // Start optimization
      if (optimizationStartedCallback) {
        optimizationStartedCallback([])
      }

      await waitFor(() => {
        expect(screen.getByText('Optimizing...')).toBeInTheDocument()
        expect(screen.getByText('Suspend Tabs')).toBeDisabled()
      })

      // Complete optimization
      if (optimizationCompletedCallback) {
        optimizationCompletedCallback([])
      }

      await waitFor(() => {
        expect(screen.getByText('Optimize')).toBeInTheDocument()
        expect(screen.getByText('Suspend Tabs')).not.toBeDisabled()
      })
    })
  })

  describe('data formatting', () => {
    it('should format bytes correctly', async () => {
      renderWithTheme(<PerformanceMonitor />)
      
      await waitFor(() => {
        // Should show formatted memory values
        expect(screen.getByText(/MB/)).toBeInTheDocument()
      })
    })

    it('should format time correctly', async () => {
      renderWithTheme(<PerformanceMonitor />)
      
      await waitFor(() => {
        // Should show time since suspension
        expect(screen.getByText(/ago/)).toBeInTheDocument()
      })
    })

    it('should show memory freed information', async () => {
      renderWithTheme(<PerformanceMonitor />)
      
      await waitFor(() => {
        expect(screen.getByText(/Freed/)).toBeInTheDocument()
      })
    })
  })

  describe('component lifecycle', () => {
    it('should start monitoring on mount', async () => {
      const { performanceMonitor } = await vi.importMock('../services/PerformanceMonitor')
      
      renderWithTheme(<PerformanceMonitor />)
      
      expect(performanceMonitor.startMonitoring).toHaveBeenCalledWith(5000)
    })

    it('should setup event listeners on mount', async () => {
      const { performanceMonitor } = await vi.importMock('../services/PerformanceMonitor')
      const { tabSuspensionService } = await vi.importMock('../services/TabSuspensionService')
      const { resourceOptimizer } = await vi.importMock('../services/ResourceOptimizer')
      
      renderWithTheme(<PerformanceMonitor />)
      
      expect(performanceMonitor.on).toHaveBeenCalledWith('metricsUpdate', expect.any(Function))
      expect(performanceMonitor.on).toHaveBeenCalledWith('performanceAlert', expect.any(Function))
      expect(tabSuspensionService.on).toHaveBeenCalledWith('tabSuspended', expect.any(Function))
      expect(tabSuspensionService.on).toHaveBeenCalledWith('tabResumed', expect.any(Function))
      expect(resourceOptimizer.on).toHaveBeenCalledWith('optimizationStarted', expect.any(Function))
      expect(resourceOptimizer.on).toHaveBeenCalledWith('optimizationCompleted', expect.any(Function))
    })

    it('should cleanup event listeners on unmount', async () => {
      const { performanceMonitor } = await vi.importMock('../services/PerformanceMonitor')
      const { tabSuspensionService } = await vi.importMock('../services/TabSuspensionService')
      const { resourceOptimizer } = await vi.importMock('../services/ResourceOptimizer')
      
      const { unmount } = renderWithTheme(<PerformanceMonitor />)
      
      unmount()
      
      expect(performanceMonitor.removeListener).toHaveBeenCalled()
      expect(tabSuspensionService.removeListener).toHaveBeenCalled()
      expect(resourceOptimizer.removeListener).toHaveBeenCalled()
    })
  })
})