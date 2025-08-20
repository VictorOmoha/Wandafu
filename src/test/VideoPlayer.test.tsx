import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { configureStore } from '@reduxjs/toolkit'
import { VideoPlayer } from '../components/layout/VideoPlayer'
import { uiSlice } from '../store/slices/uiSlice'
import { theme } from '../styles/theme'
import { VideoPlayerState, VideoData } from '../types'

import { vi } from 'vitest'

// Mock electron API
const mockElectronAPI = {
  popOutVideo: vi.fn().mockResolvedValue({ success: true, windowId: 'window-1' }),
  getTabVideos: vi.fn().mockResolvedValue([]),
  syncVideoState: vi.fn().mockResolvedValue({ success: true }),
}

Object.defineProperty(window, 'electronAPI', {
  value: mockElectronAPI,
  writable: true,
})

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      ui: uiSlice.reducer,
      browser: (state = { activeTabId: 'tab-1' }) => state,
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

const mockVideoData: VideoData = {
  id: 'test-video-1',
  url: 'https://example.com/video.mp4',
  title: 'Test Video',
  thumbnail: 'https://example.com/thumbnail.jpg',
  source: 'webpage',
  originalTabId: 'tab-1',
}

const mockVideoPlayerState: VideoPlayerState = {
  isPlaying: false,
  currentVideo: mockVideoData,
  volume: 0.8,
  currentTime: 30,
  duration: 120,
  isFullscreen: false,
}

describe('VideoPlayer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Mock HTMLVideoElement methods
    Object.defineProperty(HTMLVideoElement.prototype, 'play', {
      writable: true,
      value: vi.fn().mockImplementation(() => Promise.resolve()),
    })
    
    Object.defineProperty(HTMLVideoElement.prototype, 'pause', {
      writable: true,
      value: vi.fn(),
    })
  })

  it('renders empty state when no video is playing', () => {
    const emptyState: VideoPlayerState = {
      isPlaying: false,
      currentVideo: null,
      volume: 1,
      currentTime: 0,
      duration: 0,
      isFullscreen: false,
    }
    
    renderWithProviders(<VideoPlayer state={emptyState} />)
    
    expect(screen.getByText('No video playing')).toBeInTheDocument()
    expect(screen.getByText('Videos will appear here when detected on webpages')).toBeInTheDocument()
  })

  it('renders video player with video information', () => {
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)
    
    expect(screen.getByText('Test Video')).toBeInTheDocument()
    expect(screen.getByText('From webpage')).toBeInTheDocument()
  })

  it('displays correct video source text', () => {
    const localVideoState = {
      ...mockVideoPlayerState,
      currentVideo: {
        ...mockVideoData,
        source: 'file' as const,
      },
    }
    
    renderWithProviders(<VideoPlayer state={localVideoState} />)
    
    expect(screen.getByText('Local file')).toBeInTheDocument()
  })

  it('handles play/pause button clicks', () => {
    const store = createTestStore()
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />, store)
    
    const playButton = screen.getByLabelText('Play')
    fireEvent.click(playButton)
    
    // Should call video.play()
    expect(HTMLVideoElement.prototype.play).toHaveBeenCalled()
  })

  it('handles volume changes', () => {
    const store = createTestStore()
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />, store)
    
    const volumeSlider = screen.getByLabelText('Volume')
    fireEvent.change(volumeSlider, { target: { value: '0.5' } })
    
    const state = store.getState()
    expect(state.ui.videoPlayer.volume).toBe(0.5)
  })

  it('formats time correctly', () => {
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)
    
    expect(screen.getByText('0:30 / 2:00')).toBeInTheDocument()
  })

  it('handles pop-out button click', () => {
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)
    
    const popOutButton = screen.getByText('Pop Out')
    fireEvent.click(popOutButton)
    
    expect(mockElectronAPI.popOutVideo).toHaveBeenCalledWith(mockVideoData)
  })

  it('handles fullscreen toggle', () => {
    const store = createTestStore()
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />, store)
    
    const fullscreenButton = screen.getByText('Fullscreen')
    fireEvent.click(fullscreenButton)
    
    const state = store.getState()
    expect(state.ui.videoPlayer.isFullscreen).toBe(true)
  })

  it('updates button text when fullscreen is active', () => {
    const fullscreenState = {
      ...mockVideoPlayerState,
      isFullscreen: true,
    }
    
    renderWithProviders(<VideoPlayer state={fullscreenState} />)
    
    expect(screen.getByText('Exit Full')).toBeInTheDocument()
  })

  it('shows pause button when video is playing', () => {
    const playingState = {
      ...mockVideoPlayerState,
      isPlaying: true,
    }
    
    renderWithProviders(<VideoPlayer state={playingState} />)
    
    expect(screen.getByLabelText('Pause')).toBeInTheDocument()
  })

  it('handles video element events', async () => {
    const store = createTestStore()
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />, store)
    
    const videoElement = document.querySelector('video')
    expect(videoElement).toBeInTheDocument()
    
    // Simulate timeupdate event
    Object.defineProperty(videoElement, 'currentTime', { value: 45, writable: true })
    Object.defineProperty(videoElement, 'duration', { value: 180, writable: true })
    
    fireEvent.timeUpdate(videoElement!)
    
    await waitFor(() => {
      const state = store.getState()
      expect(state.ui.videoPlayer.currentTime).toBe(45)
      expect(state.ui.videoPlayer.duration).toBe(180)
    })
  })

  it('handles video play event', async () => {
    const store = createTestStore()
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />, store)
    
    const videoElement = document.querySelector('video')
    fireEvent.play(videoElement!)
    
    await waitFor(() => {
      const state = store.getState()
      expect(state.ui.videoPlayer.isPlaying).toBe(true)
    })
  })

  it('handles video pause event', async () => {
    const store = createTestStore()
    const playingState = {
      ...mockVideoPlayerState,
      isPlaying: true,
    }
    
    renderWithProviders(<VideoPlayer state={playingState} />, store)
    
    const videoElement = document.querySelector('video')
    fireEvent.pause(videoElement!)
    
    await waitFor(() => {
      const state = store.getState()
      expect(state.ui.videoPlayer.isPlaying).toBe(false)
    })
  })

  it('sets video element properties correctly', () => {
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)
    
    const videoElement = document.querySelector('video') as HTMLVideoElement
    expect(videoElement.src).toBe(mockVideoData.url)
    expect(videoElement.poster).toBe(mockVideoData.thumbnail)
  })
})  it('loads
 detected videos for current tab', async () => {
    const detectedVideos: VideoData[] = [
      {
        id: 'detected-video-1',
        url: 'https://example.com/detected.mp4',
        title: 'Detected Video',
        thumbnail: '',
        source: 'webpage',
        originalTabId: 'tab-1'
      }
    ]

    mockElectronAPI.getTabVideos.mockResolvedValue(detectedVideos)

    const stateWithoutVideo: VideoPlayerState = {
      ...mockVideoPlayerState,
      currentVideo: null
    }

    renderWithProviders(<VideoPlayer state={stateWithoutVideo} />)

    await waitFor(() => {
      expect(mockElectronAPI.getTabVideos).toHaveBeenCalledWith('tab-1')
    })
  })

  it('displays video selection when multiple videos detected', async () => {
    const detectedVideos: VideoData[] = [
      {
        id: 'video-1',
        url: 'https://example.com/video1.mp4',
        title: 'Video 1',
        thumbnail: '',
        source: 'webpage',
        originalTabId: 'tab-1'
      },
      {
        id: 'video-2',
        url: 'https://example.com/video2.mp4',
        title: 'Video 2',
        thumbnail: '',
        source: 'webpage',
        originalTabId: 'tab-1'
      }
    ]

    mockElectronAPI.getTabVideos.mockResolvedValue(detectedVideos)

    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)

    await waitFor(() => {
      expect(screen.getByText('Available Videos')).toBeInTheDocument()
      expect(screen.getByText('Video 1')).toBeInTheDocument()
      expect(screen.getByText('Video 2')).toBeInTheDocument()
    })
  })

  it('synchronizes video state changes', async () => {
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)

    await waitFor(() => {
      expect(mockElectronAPI.syncVideoState).toHaveBeenCalledWith(
        mockVideoData.id,
        expect.objectContaining({
          currentTime: 30,
          isPlaying: true,
          volume: 0.8
        })
      )
    })
  })

  it('handles pop-out success response', async () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)
    
    const popOutButton = screen.getByText('Pop Out')
    fireEvent.click(popOutButton)
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Video popped out successfully:', 'window-1')
    })

    consoleSpy.mockRestore()
  })

  it('handles pop-out error response', async () => {
    mockElectronAPI.popOutVideo.mockResolvedValue({ success: false, error: 'Failed to create window' })
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    renderWithProviders(<VideoPlayer state={mockVideoPlayerState} />)
    
    const popOutButton = screen.getByText('Pop Out')
    fireEvent.click(popOutButton)
    
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Failed to pop out video:', 'Failed to create window')
    })

    consoleSpy.mockRestore()
  })