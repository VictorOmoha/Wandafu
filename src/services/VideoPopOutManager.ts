import { BrowserWindow } from '../utils/electronMock'
import { join } from 'path'
import { VideoData } from '../types'

export interface PopOutWindow {
  id: string
  window: any
  videoData: VideoData
  isActive: boolean
}

export class VideoPopOutManager {
  private static instance: VideoPopOutManager
  private popOutWindows: Map<string, PopOutWindow> = new Map()

  static getInstance(): VideoPopOutManager {
    if (!VideoPopOutManager.instance) {
      VideoPopOutManager.instance = new VideoPopOutManager()
    }
    return VideoPopOutManager.instance
  }

  /**
   * Create a pop-out window for a video
   */
  async createPopOutWindow(videoData: VideoData): Promise<PopOutWindow> {
    const windowId = `popout_${videoData.id}_${Date.now()}`
    
    // Create the pop-out window
    const popOutWindow = new BrowserWindow({
      width: 800,
      height: 600,
      minWidth: 400,
      minHeight: 300,
      title: `Video: ${videoData.title}`,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: join(__dirname, 'preload.js')
      },
      show: false, // Don't show until ready
      frame: true,
      titleBarStyle: 'default'
    })

    // Load the video pop-out HTML
    const isDev = process.env.NODE_ENV === 'development'
    if (isDev) {
      await (popOutWindow as any).loadURL(`http://localhost:3000/video-popout?videoId=${videoData.id}`)
    } else {
      await (popOutWindow as any).loadFile(join(__dirname, '../dist-react/video-popout.html'), {
        query: { videoId: videoData.id }
      })
    }

    // Set up window event handlers
    popOutWindow.once('ready-to-show', () => {
      popOutWindow.show()
      
      // Send video data to the renderer process
      popOutWindow.webContents.send('load-video', videoData)
    })

    popOutWindow.on('closed', () => {
      this.popOutWindows.delete(windowId)
    })

    // Handle window focus events for state synchronization
    popOutWindow.on('focus', () => {
      this.setWindowActive(windowId, true)
    })

    popOutWindow.on('blur', () => {
      this.setWindowActive(windowId, false)
    })

    const popOut: PopOutWindow = {
      id: windowId,
      window: popOutWindow,
      videoData,
      isActive: false
    }

    this.popOutWindows.set(windowId, popOut)
    return popOut
  }

  /**
   * Close a pop-out window
   */
  closePopOutWindow(windowId: string): void {
    const popOut = this.popOutWindows.get(windowId)
    if (popOut && !popOut.window.isDestroyed()) {
      popOut.window.close()
    }
    this.popOutWindows.delete(windowId)
  }

  /**
   * Get a pop-out window by ID
   */
  getPopOutWindow(windowId: string): PopOutWindow | undefined {
    return this.popOutWindows.get(windowId)
  }

  /**
   * Get all active pop-out windows
   */
  getAllPopOutWindows(): PopOutWindow[] {
    return Array.from(this.popOutWindows.values())
  }

  /**
   * Find pop-out windows for a specific video
   */
  getPopOutWindowsForVideo(videoId: string): PopOutWindow[] {
    return Array.from(this.popOutWindows.values())
      .filter(popOut => popOut.videoData.id === videoId)
  }

  /**
   * Set window active state
   */
  private setWindowActive(windowId: string, isActive: boolean): void {
    const popOut = this.popOutWindows.get(windowId)
    if (popOut) {
      popOut.isActive = isActive
    }
  }

  /**
   * Synchronize video state between main page and pop-out
   */
  async synchronizeVideoState(videoId: string, state: {
    currentTime?: number
    isPlaying?: boolean
    volume?: number
  }): Promise<void> {
    const popOuts = this.getPopOutWindowsForVideo(videoId)
    
    for (const popOut of popOuts) {
      if (!popOut.window.isDestroyed()) {
        popOut.window.webContents.send('sync-video-state', {
          videoId,
          state
        })
      }
    }
  }

  /**
   * Clean up all pop-out windows
   */
  cleanup(): void {
    for (const popOut of this.popOutWindows.values()) {
      if (!popOut.window.isDestroyed()) {
        popOut.window.close()
      }
    }
    this.popOutWindows.clear()
  }
}

export const videoPopOutManager = VideoPopOutManager.getInstance()