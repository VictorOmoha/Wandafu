import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { ThemeProvider } from 'styled-components'
import { CircularTabManager } from '@/components/browser/CircularTabManager'
import { Tab } from '@/types'

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
  useSpring: vi.fn(() => ({ get: () => 0, set: vi.fn() })),
  useTransform: vi.fn(() => 0),
}))

// Mock gravity algorithm
vi.mock('@/utils/gravityAlgorithm', () => ({
  calculateTabPositions: vi.fn((tabs) => {
    // Sort tabs by gravity weight (highest first) and assign positions
    const sorted = [...tabs].sort((a: any, b: any) => 
      b.usageMetrics.gravityWeight - a.usageMetrics.gravityWeight
    )
    return sorted.map((tab: any, index: number) => ({
      tabId: tab.id,
      position: index,
      weight: tab.usageMetrics.gravityWeight
    }))
  }),
  TabUsageTracker: vi.fn(() => ({
    startTracking: vi.fn(),
    stopTracking: vi.fn(() => 0),
    switchTab: vi.fn(() => 0),
    getCurrentTimeSpent: vi.fn(() => 0),
  })),
  updateUsageMetrics: vi.fn(),
}))

// Mock theme
const mockTheme = {
  colors: {
    primary: '#667eea',
    background: '#ffffff',
    surface: '#f8f9fa',
    text: '#333333',
    textSecondary: '#666666',
    border: '#e0e0e0',
  }
}

// Mock electron API
const mockElectronAPI = {
  updateTabUsage: vi.fn().mockResolvedValue(undefined),
}

Object.defineProperty(window, 'electronAPI', {
  value: mockElectronAPI,
  writable: true,
})

// Sample tab data
const createMockTab = (id: string, overrides: Partial<Tab> = {}): Tab => ({
  id,
  url: `https://example${id}.com`,
  title: `Example ${id}`,
  favicon: `https://example${id}.com/favicon.ico`,
  content: '',
  usageMetrics: {
    accessCount: 1,
    totalTimeSpent: 1000,
    lastAccessed: new Date(),
    gravityWeight: 1,
  },
  ...overrides,
})

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={mockTheme}>
      {component}
    </ThemeProvider>
  )
}

describe('CircularTabManager', () => {
  const mockOnTabSelect = vi.fn()
  const mockOnTabClose = vi.fn()
  const mockOnTabCreate = vi.fn()

  const defaultProps = {
    tabs: [
      createMockTab('1'),
      createMockTab('2'),
      createMockTab('3'),
    ],
    activeTabId: '1',
    onTabSelect: mockOnTabSelect,
    onTabClose: mockOnTabClose,
    onTabCreate: mockOnTabCreate,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders circular tabs correctly', () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    // Should render all tabs
    expect(screen.getAllByRole('img')).toHaveLength(3)
    
    // Should render add tab button
    expect(screen.getByText('+')).toBeInTheDocument()
  })

  it('displays tab favicons correctly', () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    const favicons = screen.getAllByRole('img')
    expect(favicons[0]).toHaveAttribute('src', 'https://example1.com/favicon.ico')
    expect(favicons[0]).toHaveAttribute('alt', 'Example 1')
  })

  it('shows fallback initial when favicon is empty', async () => {
    const tabsWithoutFavicon = [
      createMockTab('1', { favicon: '', title: 'Test Page' })
    ]
    
    renderWithTheme(
      <CircularTabManager 
        {...defaultProps} 
        tabs={tabsWithoutFavicon}
      />
    )
    
    // Should show fallback with first letter of title
    expect(screen.getByText('T')).toBeInTheDocument()
  })

  it('calls onTabSelect when tab is clicked', async () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    const tabElements = screen.getAllByRole('img')
    fireEvent.click(tabElements[1].parentElement!)
    
    expect(mockOnTabSelect).toHaveBeenCalledWith('2')
    expect(mockElectronAPI.updateTabUsage).toHaveBeenCalledWith('2')
  })

  it('calls onTabCreate when add button is clicked', () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    const addButton = screen.getByText('+')
    fireEvent.click(addButton)
    
    expect(mockOnTabCreate).toHaveBeenCalled()
  })

  it('shows close button on hover', async () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    const tabElements = screen.getAllByRole('img')
    const tabContainer = tabElements[0].parentElement!
    
    fireEvent.mouseEnter(tabContainer)
    
    await waitFor(() => {
      expect(screen.getByText('×')).toBeInTheDocument()
    })
  })

  it('calls onTabClose when close button is clicked', async () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    const tabElements = screen.getAllByRole('img')
    const tabContainer = tabElements[0].parentElement!
    
    fireEvent.mouseEnter(tabContainer)
    
    await waitFor(() => {
      const closeButton = screen.getByText('×')
      fireEvent.click(closeButton)
    })
    
    expect(mockOnTabClose).toHaveBeenCalledWith('1')
  })

  it('does not show close button when only one tab exists', async () => {
    const singleTab = [createMockTab('1')]
    
    renderWithTheme(
      <CircularTabManager 
        {...defaultProps} 
        tabs={singleTab}
      />
    )
    
    const tabElements = screen.getAllByRole('img')
    const tabContainer = tabElements[0].parentElement!
    
    fireEvent.mouseEnter(tabContainer)
    
    // Wait a bit to ensure close button doesn't appear
    await new Promise(resolve => setTimeout(resolve, 100))
    
    expect(screen.queryByText('×')).not.toBeInTheDocument()
  })

  it('shows tooltip on hover', async () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    const tabElements = screen.getAllByRole('img')
    const tabContainer = tabElements[0].parentElement!
    
    fireEvent.mouseEnter(tabContainer)
    
    await waitFor(() => {
      expect(screen.getByText('Example 1')).toBeInTheDocument()
    })
  })

  it('sorts tabs by gravity weight when gravity is enabled', () => {
    const tabsWithDifferentWeights = [
      createMockTab('1', { usageMetrics: { ...createMockTab('1').usageMetrics, gravityWeight: 1 } }),
      createMockTab('2', { usageMetrics: { ...createMockTab('2').usageMetrics, gravityWeight: 5 } }),
      createMockTab('3', { usageMetrics: { ...createMockTab('3').usageMetrics, gravityWeight: 3 } }),
    ]
    
    renderWithTheme(
      <CircularTabManager 
        {...defaultProps} 
        tabs={tabsWithDifferentWeights}
        gravityEnabled={true}
      />
    )
    
    const favicons = screen.getAllByRole('img')
    // Tab with highest gravity weight (5) should be first
    expect(favicons[0]).toHaveAttribute('alt', 'Example 2')
    // Tab with medium gravity weight (3) should be second
    expect(favicons[1]).toHaveAttribute('alt', 'Example 3')
    // Tab with lowest gravity weight (1) should be last
    expect(favicons[2]).toHaveAttribute('alt', 'Example 1')
  })

  it('maintains original order when gravity is disabled', () => {
    const tabsWithDifferentWeights = [
      createMockTab('1', { usageMetrics: { ...createMockTab('1').usageMetrics, gravityWeight: 1 } }),
      createMockTab('2', { usageMetrics: { ...createMockTab('2').usageMetrics, gravityWeight: 5 } }),
      createMockTab('3', { usageMetrics: { ...createMockTab('3').usageMetrics, gravityWeight: 3 } }),
    ]
    
    renderWithTheme(
      <CircularTabManager 
        {...defaultProps} 
        tabs={tabsWithDifferentWeights}
        gravityEnabled={false}
      />
    )
    
    const favicons = screen.getAllByRole('img')
    // Should maintain original order
    expect(favicons[0]).toHaveAttribute('alt', 'Example 1')
    expect(favicons[1]).toHaveAttribute('alt', 'Example 2')
    expect(favicons[2]).toHaveAttribute('alt', 'Example 3')
  })

  it('handles empty tabs array', () => {
    renderWithTheme(
      <CircularTabManager 
        {...defaultProps} 
        tabs={[]}
        activeTabId={null}
      />
    )
    
    // Should still render add button
    expect(screen.getByText('+')).toBeInTheDocument()
    // Should not render any tab images
    expect(screen.queryAllByRole('img')).toHaveLength(0)
  })

  it('applies active styling to the active tab', () => {
    renderWithTheme(<CircularTabManager {...defaultProps} />)
    
    const tabElements = screen.getAllByRole('img')
    const activeTabContainer = tabElements[0].parentElement!
    const inactiveTabContainer = tabElements[1].parentElement!
    
    // Active tab should have different styling (this is a simplified check)
    expect(activeTabContainer).toHaveStyle('background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)')
  })

  it('shows fallback initial when no favicon is available', () => {
    const tabWithoutFavicon = [
      createMockTab('1', { 
        favicon: '', 
        url: 'https://github.com/user/repo',
        title: ''
      })
    ]
    
    renderWithTheme(
      <CircularTabManager 
        {...defaultProps} 
        tabs={tabWithoutFavicon}
      />
    )
    
    // Should show fallback with first letter of hostname
    expect(screen.getByText('G')).toBeInTheDocument()
  })
})