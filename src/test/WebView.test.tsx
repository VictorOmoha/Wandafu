import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { WebView } from '@/components/browser/WebView'
import { theme } from '@/styles/theme'
import { Tab } from '@/types'

// Mock styled-components theme
const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  )
}

describe('WebView', () => {
  const mockTab: Tab = {
    id: 'test-tab-1',
    url: 'https://example.com',
    title: 'Example Site',
    favicon: 'https://example.com/favicon.ico',
    content: 'Example content',
    usageMetrics: {
      accessCount: 1,
      totalTimeSpent: 0,
      lastAccessed: new Date(),
      gravityWeight: 1,
    },
  }

  const mockProps = {
    tab: mockTab,
    isActive: true,
    onNavigate: vi.fn(),
    onTitleChange: vi.fn(),
    onFaviconChange: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should render loading state initially', () => {
    renderWithTheme(<WebView {...mockProps} />)
    
    expect(screen.getByText(/Loading https:\/\/example\.com\.\.\./)).toBeInTheDocument()
  })

  it('should render iframe after loading completes', async () => {
    renderWithTheme(<WebView {...mockProps} />)
    
    await waitFor(() => {
      const iframe = screen.getByTitle('Example Site')
      expect(iframe).toBeInTheDocument()
      expect(iframe).toHaveAttribute('src', 'https://example.com')
    }, { timeout: 2000 })
  })

  it('should call onTitleChange after loading', async () => {
    renderWithTheme(<WebView {...mockProps} />)
    
    await waitFor(() => {
      expect(mockProps.onTitleChange).toHaveBeenCalledWith('Example Site')
    }, { timeout: 2000 })
  })

  it('should not render when not active', () => {
    const { container } = renderWithTheme(<WebView {...mockProps} isActive={false} />)
    
    const webViewContainer = container.firstChild as HTMLElement
    expect(webViewContainer).toHaveStyle('display: none')
  })

  it('should show error for invalid URLs', async () => {
    const invalidTab = { ...mockTab, url: 'invalid-url' }
    renderWithTheme(<WebView {...mockProps} tab={invalidTab} />)
    
    await waitFor(() => {
      expect(screen.getByText(/Failed to load page/)).toBeInTheDocument()
      expect(screen.getByText(/URL: invalid-url/)).toBeInTheDocument()
    }, { timeout: 2000 })
  })

  it('should show retry button on error', async () => {
    const invalidTab = { ...mockTab, url: 'invalid-url' }
    renderWithTheme(<WebView {...mockProps} tab={invalidTab} />)
    
    await waitFor(() => {
      const retryButton = screen.getByText('Retry')
      expect(retryButton).toBeInTheDocument()
    }, { timeout: 2000 })
  })

  it('should call onNavigate when retry button is clicked', async () => {
    const invalidTab = { ...mockTab, url: 'invalid-url' }
    renderWithTheme(<WebView {...mockProps} tab={invalidTab} />)
    
    await waitFor(() => {
      const retryButton = screen.getByText('Retry')
      retryButton.click()
      expect(mockProps.onNavigate).toHaveBeenCalledWith('invalid-url')
    }, { timeout: 2000 })
  })

  it('should show "No tab selected" when tab is null', () => {
    renderWithTheme(<WebView {...mockProps} tab={null} />)
    
    expect(screen.getByText('No tab selected')).toBeInTheDocument()
  })

  it('should apply security sandbox attributes to iframe', async () => {
    renderWithTheme(<WebView {...mockProps} />)
    
    await waitFor(() => {
      const iframe = screen.getByTitle('Example Site')
      expect(iframe).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups')
    }, { timeout: 2000 })
  })

  it('should handle tab changes correctly', async () => {
    const { rerender } = renderWithTheme(<WebView {...mockProps} />)
    
    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByTitle('Example Site')).toBeInTheDocument()
    }, { timeout: 2000 })

    // Change to new tab
    const newTab = { ...mockTab, id: 'test-tab-2', url: 'https://newsite.com', title: 'New Site' }
    rerender(
      <ThemeProvider theme={theme}>
        <WebView {...mockProps} tab={newTab} />
      </ThemeProvider>
    )
    
    // Should show loading for new tab
    expect(screen.getByText(/Loading https:\/\/newsite\.com\.\.\./)).toBeInTheDocument()
  })

  it('should not trigger loading when inactive', () => {
    renderWithTheme(<WebView {...mockProps} isActive={false} />)
    
    // Should not show loading text when inactive
    expect(screen.queryByText(/Loading/)).not.toBeInTheDocument()
  })
})