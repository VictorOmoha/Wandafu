import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { VideoPlayerState, DownloadManagerState, Screenshot } from '../../types'

interface UIState {
  sidebarVisible: boolean
  currentTool: 'video' | 'downloads' | 'screenshots' | 'chat' | null
  theme: 'light' | 'dark'
  wallpaperSource: string
  videoPlayer: VideoPlayerState
  downloadManager: DownloadManagerState
  screenshotGallery: Screenshot[]
}

const initialState: UIState = {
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
}

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarVisible = !state.sidebarVisible
    },
    setCurrentTool: (state, action: PayloadAction<UIState['currentTool']>) => {
      state.currentTool = action.payload
    },
    setTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.theme = action.payload
    },
    setWallpaperSource: (state, action: PayloadAction<string>) => {
      state.wallpaperSource = action.payload
    },
    // Video player actions
    setVideoPlayerState: (state, action: PayloadAction<Partial<VideoPlayerState>>) => {
      state.videoPlayer = { ...state.videoPlayer, ...action.payload }
    },
    // Download manager actions
    addDownload: (state, action: PayloadAction<any>) => {
      state.downloadManager.downloads.push(action.payload)
      state.downloadManager.totalDownloads += 1
      if (action.payload.status === 'downloading') {
        state.downloadManager.activeDownloads += 1
      }
    },
    updateDownload: (state, action: PayloadAction<{ id: string; updates: any }>) => {
      const download = state.downloadManager.downloads.find(d => d.id === action.payload.id)
      if (download) {
        const wasActive = download.status === 'downloading'
        Object.assign(download, action.payload.updates)
        const isActive = download.status === 'downloading'
        
        if (wasActive && !isActive) {
          state.downloadManager.activeDownloads -= 1
        } else if (!wasActive && isActive) {
          state.downloadManager.activeDownloads += 1
        }
      }
    },
    removeDownload: (state, action: PayloadAction<string>) => {
      const index = state.downloadManager.downloads.findIndex(d => d.id === action.payload)
      if (index !== -1) {
        const download = state.downloadManager.downloads[index]
        if (download.status === 'downloading') {
          state.downloadManager.activeDownloads -= 1
        }
        state.downloadManager.downloads.splice(index, 1)
        state.downloadManager.totalDownloads -= 1
      }
    },
    // Screenshot gallery actions
    addScreenshot: (state, action: PayloadAction<Screenshot>) => {
      state.screenshotGallery.unshift(action.payload)
    },
    removeScreenshot: (state, action: PayloadAction<string>) => {
      state.screenshotGallery = state.screenshotGallery.filter(s => s.id !== action.payload)
    },
  },
})

export const { 
  toggleSidebar, 
  setCurrentTool, 
  setTheme, 
  setWallpaperSource,
  setVideoPlayerState,
  addDownload,
  updateDownload,
  removeDownload,
  addScreenshot,
  removeScreenshot
} = uiSlice.actions