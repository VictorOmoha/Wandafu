import { describe, it, expect, vi, beforeEach } from 'vitest'
import { VideoPopOutManager } from '../services/VideoPopOutManager'
import { VideoData } from '../types'

// Mock Electron
const mockBrowserWindow = {
  loadURL: vi.fn(),
  loadFile: vi.fn(),
  show: vi.fn(),
  close: vi.fn(),
  isDestroyed: vi.fn().mockReturnValue(false),
  once: vi.fn(),
  on: vi.fn(),
  webContents: {
    send: vi.fn()
  }
}

vi.mock('electron', () => ({
  BrowserWindow: vi.fn().mockImplementation(() => mockBrowserWindow),
  app: {
    getPath: vi.fn()
  }
}))

vi.mock('path', () => ({
  join: vi.fn().mockImplementation((...args) => args.join('/'))
}))

describe('VideoPopOutManager', () => {
  let manager: VideoPopOutManager
  let mockVideoData: VideoData

  beforeEach(() => {
    vi.clearAllMocks()
    manager = VideoPopOutManager.getInstance()
    mockVideoData = {
      id: 'video-1',
      url: 'https://example.com/video.mp4',
      title: 'Test Video',
      thumbnail: 'https://example.com/thumb.jpg',
      source: 'webpage',
      originalTabId: 'tab-1'
    }
  })

  describe('createPopOutWindow', () => {
    it('should create a pop-out window for a video', async () => {
      const popOut = await manager.createPopOutWindow(mockVideoData)

      expect(popOut.id).toMatch(/^popout_video-1_\d+$/)
      expect(popOut.videoData).toEqual(mockVideoData)
      expect(popOut.isActive).toBe(false)
      expect(mockBrowserWindow.loadURL).toHaveBeenCalled()
    })

    it('should set up window event listeners', async () => {
      await manager.createPopOutWindow(mockVideoData)

      expect(mockBrowserWindow.once).toHaveBeenCalledWith('ready-to-show', expect.any(Function))
      expect(mockBrowserWindow.on).toHaveBeenCalledWith('closed', expect.any(Function))
      expect(mockBrowserWindow.on).toHaveBeenCalledWith('focus', expect.any(Function))
      expect(mockBrowserWindow.on).toHaveBeenCalledWith('blur', expect.any(Function))
    })
  })

  describe('closePopOutWindow', () => {
    it('should close a pop-out window', async () => {
      const popOut = await manager.createPopOutWindow(mockVideoData)
      
      manager.closePopOutWindow(popOut.id)

      expect(mockBrowserWindow.close).toHaveBeenCalled()
    })

    it('should handle closing non-existent window gracefully', () => {
      expect(() => {
        manager.closePopOutWindow('non-existent')
      }).not.toThrow()
    })
  })

  describe('getPopOutWindow', () => {
    it('should return pop-out window by ID', async () => {
      const popOut = await manager.createPopOutWindow(mockVideoData)
      
      const retrieved = manager.getPopOutWindow(popOut.id)
      expect(retrieved).toBe(popOut)
    })

    it('should return undefined for non-existent window', () => {
      const retrieved = manager.getPopOutWindow('non-existent')
      expect(retrieved).toBeUndefined()
    })
  })

  describe('getAllPopOutWindows', () => {
    it('should return all active pop-out windows', async () => {
      const popOut1 = await manager.createPopOutWindow(mockVideoData)
      const popOut2 = await manager.createPopOutWindow({
        ...mockVideoData,
        id: 'video-2',
        title: 'Second Video'
      })

      const allWindows = manager.getAllPopOutWindows()
      expect(allWindows).toHaveLength(2)
      expect(allWindows).toContain(popOut1)
      expect(allWindows).toContain(popOut2)
    })
  })

  describe('getPopOutWindowsForVideo', () => {
    it('should return pop-out windows for a specific video', async () => {
      const popOut1 = await manager.createPopOutWindow(mockVideoData)
      await manager.createPopOutWindow({
        ...mockVideoData,
        id: 'video-2',
        title: 'Different Video'
      })

      const videoWindows = manager.getPopOutWindowsForVideo('video-1')
      expect(videoWindows).toHaveLength(1)
      expect(videoWindows[0]).toBe(popOut1)
    })
  })

  describe('synchronizeVideoState', () => {
    it('should synchronize video state across pop-out windows', async () => {
      await manager.createPopOutWindow(mockVideoData)
      
      const state = {
        currentTime: 30,
        isPlaying: true,
        volume: 0.8
      }

      await manager.synchronizeVideoState('video-1', state)

      expect(mockBrowserWindow.webContents.send).toHaveBeenCalledWith(
        'sync-video-state',
        {
          videoId: 'video-1',
          state
        }
      )
    })

    it('should not send to destroyed windows', async () => {
      mockBrowserWindow.isDestroyed.mockReturnValue(true)
      await manager.createPopOutWindow(mockVideoData)
      
      const state = { currentTime: 30 }
      await manager.synchronizeVideoState('video-1', state)

      expect(mockBrowserWindow.webContents.send).not.toHaveBeenCalled()
    })
  })

  describe('cleanup', () => {
    it('should close all pop-out windows', async () => {
      await manager.createPopOutWindow(mockVideoData)
      await manager.createPopOutWindow({
        ...mockVideoData,
        id: 'video-2'
      })

      manager.cleanup()

      expect(mockBrowserWindow.close).toHaveBeenCalledTimes(2)
    })

    it('should not close already destroyed windows', async () => {
      mockBrowserWindow.isDestroyed.mockReturnValue(true)
      await manager.createPopOutWindow(mockVideoData)

      manager.cleanup()

      expect(mockBrowserWindow.close).not.toHaveBeenCalled()
    })
  })
})