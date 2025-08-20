import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { configureStore } from '@reduxjs/toolkit'
import { vi } from 'vitest'
import { DownloadManager } from '../components/layout/DownloadManager'
import { uiSlice } from '../store/slices/uiSlice'
import { theme } from '../styles/theme'
import { DownloadManagerState, Download } from '../types'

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

const mockDownload: Download = {
  id: 'download-1',
  url: 'https://example.com/file.pdf',
  filename: 'document.pdf',
  progress: 45,
  status: 'downloading',
  size: 1024000,
  downloadedSize: 460800,
  startTime: new Date('2024-01-01T10:00:00Z'),
  completedTime: undefined,
  error: undefined,
}

const mockCompletedDownload: Download = {
  id: 'download-2',
  url: 'https://example.com/image.jpg',
  filename: 'photo.jpg',
  progress: 100,
  status: 'completed',
  size: 512000,
  downloadedSize: 512000,
  startTime: new Date('2024-01-01T09:00:00Z'),
  completedTime: new Date('2024-01-01T09:05:00Z'),
}

const mockFailedDownload: Download = {
  id: 'download-3',
  url: 'https://example.com/video.mp4',
  filename: 'movie.mp4',
  progress: 25,
  status: 'failed',
  size: 2048000,
  downloadedSize: 512000,
  startTime: new Date('2024-01-01T11:00:00Z'),
  error: 'Network connection lost',
}

const mockDownloadManagerState: DownloadManagerState = {
  downloads: [mockDownload, mockCompletedDownload, mockFailedDownload],
  totalDownloads: 3,
  activeDownloads: 1,
}

describe('DownloadManager', () => {
  it('renders empty state when no downloads exist', () => {
    const emptyState: DownloadManagerState = {
      downloads: [],
      totalDownloads: 0,
      activeDownloads: 0,
    }
    
    renderWithProviders(<DownloadManager state={emptyState} />)
    
    expect(screen.getByText('No downloads yet')).toBeInTheDocument()
    expect(screen.getByText('Downloads will appear here when you start downloading files')).toBeInTheDocument()
    expect(screen.getAllByText('0')).toHaveLength(2) // Total and Active downloads
  })

  it('displays download statistics correctly', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    expect(screen.getByText('3')).toBeInTheDocument() // Total downloads
    expect(screen.getByText('1')).toBeInTheDocument() // Active downloads
    expect(screen.getByText('Total')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
  })

  it('renders download items with correct information', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    expect(screen.getByText('document.pdf')).toBeInTheDocument()
    expect(screen.getByText('photo.jpg')).toBeInTheDocument()
    expect(screen.getByText('movie.mp4')).toBeInTheDocument()
    
    expect(screen.getByText('https://example.com/file.pdf')).toBeInTheDocument()
    expect(screen.getByText('https://example.com/image.jpg')).toBeInTheDocument()
    expect(screen.getByText('https://example.com/video.mp4')).toBeInTheDocument()
  })

  it('displays correct status badges', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    expect(screen.getByText('DOWNLOADING')).toBeInTheDocument()
    expect(screen.getByText('COMPLETED')).toBeInTheDocument()
    expect(screen.getByText('FAILED')).toBeInTheDocument()
  })

  it('formats file sizes correctly', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    expect(screen.getByText('450 KB / 1000 KB')).toBeInTheDocument() // mockDownload
    expect(screen.getByText('500 KB / 500 KB')).toBeInTheDocument() // mockCompletedDownload
    expect(screen.getByText('500 KB / 2 MB')).toBeInTheDocument() // mockFailedDownload (2048000 bytes = 2 MB)
  })

  it('shows progress percentage for downloading items', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    expect(screen.getByText('(45%)')).toBeInTheDocument()
  })

  it('displays error messages for failed downloads', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    expect(screen.getByText('Error: Network connection lost')).toBeInTheDocument()
  })

  it('handles pause button click for downloading items', () => {
    const store = createTestStore({
      ui: {
        downloadManager: mockDownloadManagerState,
      },
    })
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />, store)
    
    const pauseButton = screen.getByTitle('Pause')
    fireEvent.click(pauseButton)
    
    const state = store.getState()
    const updatedDownload = state.ui.downloadManager.downloads.find(d => d.id === 'download-1')
    expect(updatedDownload?.status).toBe('paused')
  })

  it('handles resume button click for paused items', () => {
    const pausedDownload = { ...mockDownload, status: 'paused' as const }
    const stateWithPausedDownload = {
      ...mockDownloadManagerState,
      downloads: [pausedDownload, mockCompletedDownload, mockFailedDownload],
    }
    
    const store = createTestStore({
      ui: {
        downloadManager: stateWithPausedDownload,
      },
    })
    renderWithProviders(<DownloadManager state={stateWithPausedDownload} />, store)
    
    const resumeButton = screen.getByTitle('Resume')
    fireEvent.click(resumeButton)
    
    const state = store.getState()
    const updatedDownload = state.ui.downloadManager.downloads.find(d => d.id === 'download-1')
    expect(updatedDownload?.status).toBe('downloading')
  })

  it('handles retry button click for failed items', () => {
    const store = createTestStore({
      ui: {
        downloadManager: mockDownloadManagerState,
      },
    })
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />, store)
    
    const retryButton = screen.getByTitle('Retry')
    fireEvent.click(retryButton)
    
    const state = store.getState()
    const updatedDownload = state.ui.downloadManager.downloads.find(d => d.id === 'download-3')
    expect(updatedDownload?.status).toBe('downloading')
    expect(updatedDownload?.error).toBeUndefined()
    expect(updatedDownload?.progress).toBe(0)
  })

  it('handles remove button click', () => {
    const store = createTestStore({
      ui: {
        downloadManager: mockDownloadManagerState,
      },
    })
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />, store)
    
    const removeButtons = screen.getAllByTitle('Remove')
    fireEvent.click(removeButtons[0])
    
    const state = store.getState()
    expect(state.ui.downloadManager.downloads).toHaveLength(2)
    expect(state.ui.downloadManager.downloads.find(d => d.id === 'download-1')).toBeUndefined()
  })

  it('shows correct progress bar colors based on status', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    // Check that progress bars are rendered (they have progress attributes)
    const progressBars = document.querySelectorAll('[progress]')
    expect(progressBars.length).toBeGreaterThan(0)
  })

  it('handles different file size units', () => {
    const largeDownload: Download = {
      ...mockDownload,
      size: 1073741824, // 1 GB
      downloadedSize: 536870912, // 512 MB
    }
    
    const stateWithLargeDownload = {
      ...mockDownloadManagerState,
      downloads: [largeDownload],
    }
    
    renderWithProviders(<DownloadManager state={stateWithLargeDownload} />)
    
    expect(screen.getByText('512 MB / 1 GB')).toBeInTheDocument()
  })

  it('handles zero byte files', () => {
    const zeroByteDownload: Download = {
      ...mockDownload,
      size: 0,
      downloadedSize: 0,
    }
    
    const stateWithZeroByteDownload = {
      ...mockDownloadManagerState,
      downloads: [zeroByteDownload],
    }
    
    renderWithProviders(<DownloadManager state={stateWithZeroByteDownload} />)
    
    expect(screen.getByText('0 B / 0 B')).toBeInTheDocument()
  })

  it('updates active download count correctly when status changes', () => {
    const store = createTestStore({
      ui: {
        downloadManager: mockDownloadManagerState,
      },
    })
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />, store)
    
    // Pause a downloading item
    const pauseButton = screen.getByTitle('Pause')
    fireEvent.click(pauseButton)
    
    const state = store.getState()
    expect(state.ui.downloadManager.activeDownloads).toBe(0)
  })

  it('shows appropriate action buttons based on download status', () => {
    renderWithProviders(<DownloadManager state={mockDownloadManagerState} />)
    
    // Should show pause button for downloading items
    expect(screen.getByTitle('Pause')).toBeInTheDocument()
    
    // Should show retry button for failed items
    expect(screen.getByTitle('Retry')).toBeInTheDocument()
    
    // Should show remove buttons for all items
    const removeButtons = screen.getAllByTitle('Remove')
    expect(removeButtons).toHaveLength(3)
  })
})