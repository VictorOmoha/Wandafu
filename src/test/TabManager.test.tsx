import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ThemeProvider } from 'styled-components'
import { TabManager } from '@/components/browser/TabManager'
import { theme } from '@/styles/theme'
import { Tab } from '@/types'

// Mock the WebView component
vi.mock('@/components/browser/WebView', () => ({
  WebView: ({ tab, isActive }: { tab: Tab | null; isActive: boolean }) => (
    <div data-testid="webview">
      {isActive && tab ? `WebView: ${tab.title} - ${tab.url}` : 'WebView: Inactive'}
    </div>
  ),
}))

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  )
}

describe('TabManager', () => {
  const mockTabs: Tab[] = [
    {
      id: 'tab-1',
      url: 'https://example1.com',
      title: 'Example 1',
      favicon: '',
      content: '',
      usageMetrics: {
        accessCount: 1,
        totalTimeSpent: 0,
        lastAccessed: new Date(),
        gravityWeight: 1,
      },
    },
    {
      id: 'tab-2',
      url: 'https://example2.com',
      title: 'Example 2',
      favicon: '',
      content: '',
      usageMetrics: {
        accessCount: 1,
        totalTimeSpent: 0,
        lastAccessed: new Date(),
        gravityWeight: 1,
      },
    },
  ]

  const mockElectronAPI = {
    getAllTabs: vi.fn(),
    createTab: vi.fn(),
    navigateTab: vi.fn(),
    closeTab: vi.fn(),
    getTab: vi.fn(),
    updateTabUsage: vi.fn(),
    chatWithAI: vi.fn(),
    automateTask: vi.fn(),
    generateContent: vi.fn(),
    captureScreenshot: vi.fn(),
    popOutVideo: vi.fn(),
    getUserPreferences: vi.fn(),
    saveUserPreferences: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Mock window.electronAPI
    Object.defineProperty(window, 'electronAPI', {
      value: mockElectronAPI,
      writable: true,
    })

    mockElectronAPI.getAllTabs.mockResolvedValue([])
    mockElectronAPI.createTab.mockResolvedValue(mockTabs[0])
    mockElectronAPI.navigateTab.mockResolvedValue(undefined)
    mockElectronAPI.closeTab.mockResolvedValue(undefined)
  })

  it('should render address bar and navigation controls', () => {
    renderWithTheme(<TabManager />)
    
    expect(screen.getByPlaceholderText('Enter URL or search term...')).toBeInTheDocument()
    expect(screen.getByText('Go')).toBeInTheDocument()
  })

  it('should load existing tabs on mount', async () => {
    mockElectronAPI.getAllTabs.mockResolvedValue(mockTabs)
    
    renderWithTheme(<TabManager />)
    
    await waitFor(() => {
      expect(mockElectronAPI.getAllTabs).toHaveBeenCalled()
    })
  })

  it('should create new tab when URL is submitted', async () => {
    renderWithTheme(<TabManager />)
    
    const urlInput = screen.getByPlaceholderText('Enter URL or search term...')
    const goButton = screen.getByText('Go')
    
    fireEvent.change(urlInput, { target: { value: 'example.com' } })
    fireEvent.click(goButton)
    
    await waitFor(() => {
      expect(mockElectronAPI.createTab).toHaveBeenCalledWith('https://example.com')
    })
  })

  it('should add https protocol to URLs without protocol', async () => {
    renderWithTheme(<TabManager />)
    
    const urlInput = screen.getByPlaceholderText('Enter URL or search term...')
    const goButton = screen.getByText('Go')
    
    fireEvent.change(urlInput, { target: { value: 'example.com' } })
    fireEvent.click(goButton)
    
    await waitFor(() => {
      expect(mockElectronAPI.createTab).toHaveBeenCalledWith('https://example.com')
    })
  })

  it('should not modify URLs that already have protocol', async () => {
    renderWithTheme(<TabManager />)
    
    const urlInput = screen.getByPlaceholderText('Enter URL or search term...')
    const goButton = screen.getByText('Go')
    
    fireEvent.change(urlInput, { target: { value: 'http://example.com' } })
    fireEvent.click(goButton)
    
    await waitFor(() => {
      expect(mockElectronAPI.createTab).toHaveBeenCalledWith('http://example.com')
    })
  })

  it('should navigate existing tab when active tab exists', async () => {
    mockElectronAPI.getAllTabs.mockResolvedValue([mockTabs[0]])
    
    renderWithTheme(<TabManager />)
    
    // Wait for tabs to load and component to update
    await waitFor(() => {
      expect(screen.getByText(/Tab: Example 1/)).toBeInTheDocument()
    })
    
    const urlInput = screen.getByPlaceholderText('Enter URL or search term...')
    const goButton = screen.getByText('Go')
    
    fireEvent.change(urlInput, { target: { value: 'newsite.com' } })
    fireEvent.click(goButton)
    
    await waitFor(() => {
      expect(mockElectronAPI.navigateTab).toHaveBeenCalledWith('tab-1', 'https://newsite.com')
    }, { timeout: 2000 })
  })

  it('should show close tab button when active tab exists', async () => {
    mockElectronAPI.getAllTabs.mockResolvedValue([mockTabs[0]])
    
    renderWithTheme(<TabManager />)
    
    await waitFor(() => {
      expect(screen.getByText('Close Tab')).toBeInTheDocument()
    })
  })

  it('should close tab when close button is clicked', async () => {
    mockElectronAPI.getAllTabs.mockResolvedValue([mockTabs[0]])
    
    renderWithTheme(<TabManager />)
    
    await waitFor(() => {
      const closeButton = screen.getByText('Close Tab')
      fireEvent.click(closeButton)
    })
    
    await waitFor(() => {
      expect(mockElectronAPI.closeTab).toHaveBeenCalledWith('tab-1')
    })
  })

  it('should show tab information when active tab exists', async () => {
    mockElectronAPI.getAllTabs.mockResolvedValue([mockTabs[0]])
    
    renderWithTheme(<TabManager />)
    
    await waitFor(() => {
      expect(screen.getByText(/Tab: Example 1/)).toBeInTheDocument()
      expect(screen.getByText(/URL: https:\/\/example1\.com/)).toBeInTheDocument()
      expect(screen.getByText(/Tabs: 1/)).toBeInTheDocument()
    })
  })

  it('should show "No tabs open" message when no tabs exist', () => {
    renderWithTheme(<TabManager />)
    
    expect(screen.getByText(/No tabs open. Enter a URL above to create a new tab./)).toBeInTheDocument()
  })

  it('should disable controls when loading', async () => {
    renderWithTheme(<TabManager />)
    
    const urlInput = screen.getByPlaceholderText('Enter URL or search term...')
    const goButton = screen.getByText('Go')
    
    fireEvent.change(urlInput, { target: { value: 'example.com' } })
    fireEvent.click(goButton)
    
    // Should show loading state
    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(urlInput).toBeDisabled()
  })

  it('should handle form submission with Enter key', async () => {
    renderWithTheme(<TabManager />)
    
    const urlInput = screen.getByPlaceholderText('Enter URL or search term...')
    
    fireEvent.change(urlInput, { target: { value: 'example.com' } })
    fireEvent.submit(urlInput.closest('form')!)
    
    await waitFor(() => {
      expect(mockElectronAPI.createTab).toHaveBeenCalledWith('https://example.com')
    })
  })

  it('should not submit empty URLs', async () => {
    renderWithTheme(<TabManager />)
    
    const goButton = screen.getByText('Go')
    fireEvent.click(goButton)
    
    // Should not call createTab with empty URL
    expect(mockElectronAPI.createTab).not.toHaveBeenCalled()
  })

  it('should handle tab creation errors gracefully', async () => {
    mockElectronAPI.createTab.mockRejectedValue(new Error('Failed to create tab'))
    
    renderWithTheme(<TabManager />)
    
    const urlInput = screen.getByPlaceholderText('Enter URL or search term...')
    const goButton = screen.getByText('Go')
    
    fireEvent.change(urlInput, { target: { value: 'example.com' } })
    fireEvent.click(goButton)
    
    await waitFor(() => {
      // Should not crash and should reset loading state
      expect(screen.getByText('Go')).toBeInTheDocument()
    })
  })

  it('should render WebView with active tab', async () => {
    mockElectronAPI.getAllTabs.mockResolvedValue([mockTabs[0]])
    
    renderWithTheme(<TabManager />)
    
    await waitFor(() => {
      expect(screen.getByTestId('webview')).toBeInTheDocument()
      expect(screen.getByText('WebView: Example 1 - https://example1.com')).toBeInTheDocument()
    })
  })
})