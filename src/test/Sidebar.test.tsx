import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { configureStore } from '@reduxjs/toolkit'
import { Sidebar } from '../components/layout/Sidebar'
import { uiSlice } from '../store/slices/uiSlice'
import { aiSlice } from '../store/slices/aiSlice'
import browserReducer from '../store/slices/browserSlice'
import { theme } from '../styles/theme'

import { vi } from 'vitest'

// Mock electron API
const mockElectronAPI = {
  captureScreenshot: vi.fn(),
  popOutVideo: vi.fn(),
  chatWithAI: vi.fn(),
}

Object.defineProperty(window, 'electronAPI', {
  value: mockElectronAPI,
  writable: true,
})

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      ui: uiSlice.reducer,
      browser: browserReducer,
      ai: aiSlice.reducer,
    },
    preloadedState: {
      ui: {
        sidebarVisible: true,
        currentTool: null,
        theme: 'dark',
        wallpaperSource: '',
        videoPlayer: {
          isPlaying: false,
          currentVideo: null,
          volume: 1,
          currentTime: 0,
          duration: 0,
          isFullscreen: false,
        },
        downloadManager: {
          downloads: [],
          totalDownloads: 0,
          activeDownloads: 0,
        },
        screenshotGallery: [],
      },
      browser: {
        tabs: [],
        activeTabId: null,
        isLoading: false,
      },
      ai: {
        chatMessages: [],
        isProcessing: false,
        currentContext: null,
      },
      ...initialState,
    },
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

describe('Sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders sidebar with tool tabs', () => {
    renderWithProviders(<Sidebar />)
    
    expect(screen.getByText('Tools')).toBeInTheDocument()
    expect(screen.getByText('Video')).toBeInTheDocument()
    expect(screen.getByText('Downloads')).toBeInTheDocument()
    expect(screen.getByText('Gallery')).toBeInTheDocument()
    expect(screen.getByText('AI Chat')).toBeInTheDocument()
  })

  it('shows empty state when no tool is selected', () => {
    renderWithProviders(<Sidebar />)
    
    expect(screen.getByText('Select a tool from the tabs above to get started')).toBeInTheDocument()
  })

  it('switches tools when tab is clicked', () => {
    const store = createTestStore()
    renderWithProviders(<Sidebar />, store)
    
    const videoTab = screen.getByText('Video')
    fireEvent.click(videoTab)
    
    const state = store.getState()
    expect(state.ui.currentTool).toBe('video')
  })

  it('toggles tool off when clicking active tab', () => {
    const store = createTestStore({
      ui: {
        sidebarVisible: true,
        currentTool: 'video',
        theme: 'dark',
        wallpaperSource: '',
        videoPlayer: {
          isPlaying: false,
          currentVideo: null,
          volume: 1,
          currentTime: 0,
          duration: 0,
          isFullscreen: false,
        },
        downloadManager: {
          downloads: [],
          totalDownloads: 0,
          activeDownloads: 0,
        },
        screenshotGallery: [],
      },
    })
    
    renderWithProviders(<Sidebar />, store)
    
    const videoTab = screen.getByText('Video')
    fireEvent.click(videoTab)
    
    const state = store.getState()
    expect(state.ui.currentTool).toBe(null)
  })

  it('closes sidebar when close button is clicked', () => {
    const store = createTestStore()
    renderWithProviders(<Sidebar />, store)
    
    const closeButton = screen.getByLabelText('Close sidebar')
    fireEvent.click(closeButton)
    
    const state = store.getState()
    expect(state.ui.sidebarVisible).toBe(false)
  })

  it('renders video player when video tool is selected', () => {
    const store = createTestStore({
      ui: {
        sidebarVisible: true,
        currentTool: 'video',
        theme: 'dark',
        wallpaperSource: '',
        videoPlayer: {
          isPlaying: false,
          currentVideo: null,
          volume: 1,
          currentTime: 0,
          duration: 0,
          isFullscreen: false,
        },
        downloadManager: {
          downloads: [],
          totalDownloads: 0,
          activeDownloads: 0,
        },
        screenshotGallery: [],
      },
    })
    
    renderWithProviders(<Sidebar />, store)
    
    expect(screen.getByText('No video playing')).toBeInTheDocument()
  })

  it('renders download manager when downloads tool is selected', () => {
    const store = createTestStore({
      ui: {
        sidebarVisible: true,
        currentTool: 'downloads',
        theme: 'dark',
        wallpaperSource: '',
        videoPlayer: {
          isPlaying: false,
          currentVideo: null,
          volume: 1,
          currentTime: 0,
          duration: 0,
          isFullscreen: false,
        },
        downloadManager: {
          downloads: [],
          totalDownloads: 0,
          activeDownloads: 0,
        },
        screenshotGallery: [],
      },
    })
    
    renderWithProviders(<Sidebar />, store)
    
    expect(screen.getByText('No downloads yet')).toBeInTheDocument()
  })

  it('renders screenshot gallery when gallery tool is selected', () => {
    const store = createTestStore({
      ui: {
        sidebarVisible: true,
        currentTool: 'screenshots',
        theme: 'dark',
        wallpaperSource: '',
        videoPlayer: {
          isPlaying: false,
          currentVideo: null,
          volume: 1,
          currentTime: 0,
          duration: 0,
          isFullscreen: false,
        },
        downloadManager: {
          downloads: [],
          totalDownloads: 0,
          activeDownloads: 0,
        },
        screenshotGallery: [],
      },
    })
    
    renderWithProviders(<Sidebar />, store)
    
    expect(screen.getByText('Screenshots')).toBeInTheDocument()
    expect(screen.getByText('📷 Capture')).toBeInTheDocument()
  })

  it('renders chat interface when chat tool is selected', () => {
    const store = createTestStore({
      ui: {
        sidebarVisible: true,
        currentTool: 'chat',
        theme: 'dark',
        wallpaperSource: '',
        videoPlayer: {
          isPlaying: false,
          currentVideo: null,
          volume: 1,
          currentTime: 0,
          duration: 0,
          isFullscreen: false,
        },
        downloadManager: {
          downloads: [],
          totalDownloads: 0,
          activeDownloads: 0,
        },
        screenshotGallery: [],
      },
    })
    
    renderWithProviders(<Sidebar />, store)
    
    expect(screen.getByText('AI Assistant')).toBeInTheDocument()
    expect(screen.getByText('Start a conversation')).toBeInTheDocument()
  })

  it('handles responsive design', () => {
    // Mock window.matchMedia for responsive tests
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation(query => ({
        matches: query.includes('768px'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })

    renderWithProviders(<Sidebar />)
    
    // Sidebar should still render on mobile
    expect(screen.getByText('Tools')).toBeInTheDocument()
  })
})

describe('Sidebar Integration', () => {
  it('integrates with state management correctly', () => {
    const store = createTestStore()
    renderWithProviders(<Sidebar />, store)
    
    // Test initial state
    expect(store.getState().ui.sidebarVisible).toBe(true)
    expect(store.getState().ui.currentTool).toBe(null)
    
    // Test tool switching
    const videoTab = screen.getByText('Video')
    fireEvent.click(videoTab)
    
    expect(store.getState().ui.currentTool).toBe('video')
  })

  it('maintains tool state across renders', () => {
    const store = createTestStore({
      ui: {
        sidebarVisible: true,
        currentTool: 'downloads',
        theme: 'dark',
        wallpaperSource: '',
        videoPlayer: {
          isPlaying: false,
          currentVideo: null,
          volume: 1,
          currentTime: 0,
          duration: 0,
          isFullscreen: false,
        },
        downloadManager: {
          downloads: [],
          totalDownloads: 0,
          activeDownloads: 0,
        },
        screenshotGallery: [],
      },
    })
    
    const { rerender } = renderWithProviders(<Sidebar />, store)
    
    // Downloads tool should be active - check if it has the active styling
    const downloadsTab = screen.getByText('Downloads').closest('button')
    expect(downloadsTab).toHaveAttribute('aria-label', 'Switch to Downloads')
    
    // Re-render and check state persistence
    rerender(
      <Provider store={store}>
        <ThemeProvider theme={theme}>
          <Sidebar />
        </ThemeProvider>
      </Provider>
    )
    
    expect(store.getState().ui.currentTool).toBe('downloads')
  })
})