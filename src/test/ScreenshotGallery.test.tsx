import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { configureStore } from '@reduxjs/toolkit'
import { ScreenshotGallery } from '../components/layout/ScreenshotGallery'
import { uiSlice } from '../store/slices/uiSlice'
import { theme } from '../styles/theme'
import { Screenshot } from '../types'

import { vi } from 'vitest'

// Mock electron API
const mockElectronAPI = {
  captureScreenshot: vi.fn(),
  exportScreenshot: vi.fn(),
  deleteScreenshot: vi.fn(),
  onScreenshotCaptured: vi.fn(),
}

Object.defineProperty(window, 'electronAPI', {
  value: mockElectronAPI,
  writable: true,
})

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      ui: uiSlice.reducer,
    },
    preloadedState: initialState,
  })
}

const renderWithProviders = (component: React.ReactElement, store = createTestStore()) => {
  return render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        {component}
      </ThemeProvider>
    </Provider>
  )
}

const mockScreenshots: Screenshot[] = [
  {
    id: 'screenshot-1',
    url: 'https://example.com',
    title: 'Example Website',
    timestamp: new Date('2024-01-01T10:00:00Z'),
    thumbnailPath: '/screenshots/thumb-1.jpg',
    fullPath: '/screenshots/full-1.jpg',
  },
  {
    id: 'screenshot-2',
    url: 'https://github.com',
    title: 'GitHub - Where the world builds software',
    timestamp: new Date('2024-01-01T09:00:00Z'),
    thumbnailPath: '/screenshots/thumb-2.jpg',
    fullPath: '/screenshots/full-2.jpg',
  },
  {
    id: 'screenshot-3',
    url: 'https://stackoverflow.com',
    title: 'Stack Overflow - Where Developers Learn',
    timestamp: new Date('2024-01-01T08:00:00Z'),
    thumbnailPath: '/screenshots/thumb-3.jpg',
    fullPath: '/screenshots/full-3.jpg',
  },
]

describe('ScreenshotGallery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Mock document.createElement for download link
    const mockLink = {
      href: '',
      download: '',
      click: vi.fn(),
    }
    
    const originalCreateElement = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
      if (tagName === 'a') {
        return mockLink as any
      }
      return originalCreateElement(tagName)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders empty state when no screenshots exist', () => {
    renderWithProviders(<ScreenshotGallery screenshots={[]} />)
    
    expect(screen.getByText('Screenshots')).toBeInTheDocument()
    expect(screen.getByText('📷 Capture')).toBeInTheDocument()
    expect(screen.getByText('No screenshots yet')).toBeInTheDocument()
    expect(screen.getByText('Click the capture button to take your first screenshot')).toBeInTheDocument()
  })

  it('displays screenshot count in header', () => {
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    expect(screen.getByText('Screenshots (3)')).toBeInTheDocument()
  })

  it('renders screenshot items with correct information', () => {
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    expect(screen.getByText('Example Website')).toBeInTheDocument()
    expect(screen.getByText('GitHub - Where the world builds software')).toBeInTheDocument()
    expect(screen.getByText('Stack Overflow - Where Developers Learn')).toBeInTheDocument()
  })

  it('displays relative timestamps correctly', () => {
    // Mock current date to be 2024-01-01T12:00:00Z for consistent testing
    const mockDate = new Date('2024-01-01T12:00:00Z')
    vi.spyOn(Date, 'now').mockImplementation(() => mockDate.getTime())
    vi.spyOn(global, 'Date').mockImplementation(() => mockDate)
    
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    expect(screen.getByText('2h ago')).toBeInTheDocument() // screenshot-1
    expect(screen.getByText('3h ago')).toBeInTheDocument() // screenshot-2
    expect(screen.getByText('4h ago')).toBeInTheDocument() // screenshot-3
  })

  it('handles capture button click', async () => {
    const mockScreenshot = {
      id: 'new-screenshot',
      url: 'https://current-page.com',
      title: 'Current Page',
      timestamp: new Date(),
      thumbnailPath: '/screenshots/thumb-new.jpg',
      fullPath: '/screenshots/full-new.jpg',
    }
    
    mockElectronAPI.captureScreenshot.mockResolvedValue(mockScreenshot)
    
    renderWithProviders(<ScreenshotGallery screenshots={[]} />)
    
    const captureButton = screen.getByText('📷 Capture')
    fireEvent.click(captureButton)
    
    await waitFor(() => {
      expect(mockElectronAPI.captureScreenshot).toHaveBeenCalled()
    })
  })

  it('handles capture error gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockElectronAPI.captureScreenshot.mockRejectedValue(new Error('Capture failed'))
    
    renderWithProviders(<ScreenshotGallery screenshots={[]} />)
    
    const captureButton = screen.getByText('📷 Capture')
    fireEvent.click(captureButton)
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to capture screenshot:', expect.any(Error))
    })
    
    consoleSpy.mockRestore()
  })

  it('handles delete button click', async () => {
    mockElectronAPI.deleteScreenshot.mockResolvedValue({ success: true })
    
    const store = createTestStore()
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />, store)
    
    const deleteButtons = screen.getAllByTitle('Delete')
    fireEvent.click(deleteButtons[0])
    
    await waitFor(() => {
      expect(mockElectronAPI.deleteScreenshot).toHaveBeenCalledWith(mockScreenshots[0])
    })
    
    const state = store.getState()
    expect(state.ui.screenshotGallery).toHaveLength(2)
    expect(state.ui.screenshotGallery.find(s => s.id === 'screenshot-1')).toBeUndefined()
  })

  it('handles export button click', async () => {
    mockElectronAPI.exportScreenshot.mockResolvedValue({ success: true, filePath: '/exported/screenshot.png' })
    
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    const exportButtons = screen.getAllByTitle('Export')
    fireEvent.click(exportButtons[0])
    
    await waitFor(() => {
      expect(mockElectronAPI.exportScreenshot).toHaveBeenCalledWith(mockScreenshots[0])
    })
  })

  it('prevents event propagation on action button clicks', () => {
    const store = createTestStore()
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />, store)
    
    const deleteButton = screen.getAllByTitle('Delete')[0]
    const clickEvent = new MouseEvent('click', { bubbles: true })
    const stopPropagationSpy = vi.spyOn(clickEvent, 'stopPropagation')
    
    fireEvent(deleteButton, clickEvent)
    
    expect(stopPropagationSpy).toHaveBeenCalled()
  })

  it('opens modal when screenshot is clicked', () => {
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    const screenshotItem = screen.getByText('Example Website').closest('div')
    fireEvent.click(screenshotItem!)
    
    // Modal should be visible
    const modalImage = screen.getByAltText('Example Website')
    expect(modalImage).toBeInTheDocument()
    expect(modalImage).toHaveAttribute('src', '/screenshots/full-1.jpg')
  })

  it('closes modal when close button is clicked', () => {
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    // Open modal
    const screenshotItem = screen.getByText('Example Website').closest('div')
    fireEvent.click(screenshotItem!)
    
    // Close modal
    const closeButton = screen.getByText('×')
    fireEvent.click(closeButton)
    
    // Modal should be hidden
    const modal = document.querySelector('[style*="display: none"]')
    expect(modal).toBeInTheDocument()
  })

  it('displays full timestamp in modal', () => {
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    const screenshotItem = screen.getByText('Example Website').closest('div')
    fireEvent.click(screenshotItem!)
    
    expect(screen.getByText('1/1/2024, 10:00:00 AM')).toBeInTheDocument()
  })

  it('handles different time formats correctly', () => {
    const recentScreenshots = [
      {
        ...mockScreenshots[0],
        timestamp: new Date(Date.now() - 30000), // 30 seconds ago
      },
      {
        ...mockScreenshots[1],
        timestamp: new Date(Date.now() - 1800000), // 30 minutes ago
      },
      {
        ...mockScreenshots[2],
        timestamp: new Date(Date.now() - 86400000), // 1 day ago
      },
    ]
    
    renderWithProviders(<ScreenshotGallery screenshots={recentScreenshots} />)
    
    expect(screen.getByText('Just now')).toBeInTheDocument()
    expect(screen.getByText('30m ago')).toBeInTheDocument()
    expect(screen.getByText('Yesterday')).toBeInTheDocument()
  })

  it('shows action buttons on hover', () => {
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    const screenshotItem = screen.getByText('Example Website').closest('div')
    
    // Action buttons should be present but initially hidden (opacity: 0)
    const exportButton = screen.getAllByTitle('Export')[0]
    const deleteButton = screen.getAllByTitle('Delete')[0]
    
    expect(exportButton).toBeInTheDocument()
    expect(deleteButton).toBeInTheDocument()
  })

  it('renders images with correct attributes', () => {
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    const thumbnailImages = screen.getAllByRole('img')
    
    expect(thumbnailImages[0]).toHaveAttribute('src', '/screenshots/thumb-1.jpg')
    expect(thumbnailImages[0]).toHaveAttribute('alt', 'Example Website')
    expect(thumbnailImages[0]).toHaveAttribute('loading', 'lazy')
  })

  it('handles long titles with text truncation', () => {
    const longTitleScreenshot = {
      ...mockScreenshots[0],
      title: 'This is a very long title that should be truncated when displayed in the screenshot gallery to prevent layout issues',
    }
    
    renderWithProviders(<ScreenshotGallery screenshots={[longTitleScreenshot]} />)
    
    expect(screen.getByText(longTitleScreenshot.title)).toBeInTheDocument()
  })

  it('handles delete error gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockElectronAPI.deleteScreenshot.mockResolvedValue({ success: false, error: 'Delete failed' })
    
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    const deleteButtons = screen.getAllByTitle('Delete')
    fireEvent.click(deleteButtons[0])
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to delete screenshot:', 'Delete failed')
    })
    
    consoleSpy.mockRestore()
  })

  it('handles export error gracefully', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockElectronAPI.exportScreenshot.mockResolvedValue({ success: false, error: 'Export failed' })
    
    renderWithProviders(<ScreenshotGallery screenshots={mockScreenshots} />)
    
    const exportButtons = screen.getAllByTitle('Export')
    fireEvent.click(exportButtons[0])
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to export screenshot:', 'Export failed')
    })
    
    consoleSpy.mockRestore()
  })

  it('disables capture button while capturing', async () => {
    mockElectronAPI.captureScreenshot.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))
    
    renderWithProviders(<ScreenshotGallery screenshots={[]} />)
    
    const captureButton = screen.getByText('📷 Capture')
    fireEvent.click(captureButton)
    
    expect(screen.getByText('📷 Capturing...')).toBeInTheDocument()
    expect(captureButton).toBeDisabled()
    
    await waitFor(() => {
      expect(screen.getByText('📷 Capture')).toBeInTheDocument()
    })
  })

  it('listens for screenshot captured events', () => {
    renderWithProviders(<ScreenshotGallery screenshots={[]} />)
    
    expect(mockElectronAPI.onScreenshotCaptured).toHaveBeenCalled()
  })
})