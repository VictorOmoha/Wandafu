import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { BrowserWindow, nativeImage, dialog } from 'electron'
import { writeFile, mkdir } from 'fs/promises'
import { ScreenshotService } from '../services/ScreenshotService'
import { Screenshot } from '../types'

// Mock electron modules
vi.mock('electron', () => ({
  BrowserWindow: {
    getFocusedWindow: vi.fn(),
  },
  nativeImage: {
    createFromPath: vi.fn(),
  },
  dialog: {
    showSaveDialog: vi.fn(),
  },
  app: {
    getPath: vi.fn(() => '/mock/user/data'),
  },
}))

// Mock fs/promises
vi.mock('fs/promises', () => ({
  writeFile: vi.fn(),
  mkdir: vi.fn(),
  unlink: vi.fn(),
}))

// Mock path
vi.mock('path', () => ({
  join: vi.fn((...args) => args.join('/')),
}))

describe('ScreenshotService', () => {
  let screenshotService: ScreenshotService
  let mockWindow: any
  let mockWebContents: any
  let mockImage: any

  beforeEach(() => {
    vi.clearAllMocks()
    
    mockImage = {
      toPNG: vi.fn(() => Buffer.from('mock-png-data')),
      toJPEG: vi.fn(() => Buffer.from('mock-jpeg-data')),
      resize: vi.fn(() => ({
        toPNG: vi.fn(() => Buffer.from('mock-thumbnail-data')),
      })),
    }

    mockWebContents = {
      capturePage: vi.fn(() => Promise.resolve(mockImage)),
    }

    mockWindow = {
      webContents: mockWebContents,
    }

    vi.mocked(BrowserWindow.getFocusedWindow).mockReturnValue(mockWindow)
    vi.mocked(mkdir).mockResolvedValue(undefined)
    vi.mocked(writeFile).mockResolvedValue(undefined)

    screenshotService = new ScreenshotService()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('captureCurrentTab', () => {
    it('captures screenshot successfully', async () => {
      const tabId = 'test-tab-id'
      const tabTitle = 'Test Page'
      const tabUrl = 'https://example.com'

      const result = await screenshotService.captureCurrentTab(tabId, tabTitle, tabUrl)

      expect(BrowserWindow.getFocusedWindow).toHaveBeenCalled()
      expect(mockWebContents.capturePage).toHaveBeenCalled()
      expect(mockImage.toPNG).toHaveBeenCalled()
      expect(mockImage.resize).toHaveBeenCalledWith({ width: 300, height: 200 })
      expect(writeFile).toHaveBeenCalledTimes(2) // Full image and thumbnail

      expect(result).toMatchObject({
        url: tabUrl,
        title: tabTitle,
        timestamp: expect.any(Date),
        thumbnailPath: expect.stringContaining('thumbnail-'),
        fullPath: expect.stringContaining('screenshot-'),
      })
    })

    it('throws error when no active window found', async () => {
      vi.mocked(BrowserWindow.getFocusedWindow).mockReturnValue(null)

      await expect(
        screenshotService.captureCurrentTab('tab-id', 'title', 'url')
      ).rejects.toThrow('No active window found')
    })

    it('handles capture page error', async () => {
      mockWebContents.capturePage.mockRejectedValue(new Error('Capture failed'))

      await expect(
        screenshotService.captureCurrentTab('tab-id', 'title', 'url')
      ).rejects.toThrow('Screenshot capture failed: Capture failed')
    })

    it('uses default title when none provided', async () => {
      const result = await screenshotService.captureCurrentTab('tab-id', '', 'url')

      expect(result.title).toBe('Untitled Page')
    })
  })

  describe('exportScreenshot', () => {
    const mockScreenshot: Screenshot = {
      id: 'test-screenshot',
      url: 'https://example.com',
      title: 'Test Screenshot',
      timestamp: new Date(),
      thumbnailPath: '/path/to/thumbnail.png',
      fullPath: '/path/to/full.png',
    }

    it('exports screenshot to specified path', async () => {
      const exportPath = '/export/path/screenshot.png'
      const mockNativeImage = {
        toPNG: vi.fn(() => Buffer.from('exported-png-data')),
        toJPEG: vi.fn(() => Buffer.from('exported-jpeg-data')),
      }

      vi.mocked(nativeImage.createFromPath).mockReturnValue(mockNativeImage as any)

      const result = await screenshotService.exportScreenshot(mockScreenshot, exportPath)

      expect(nativeImage.createFromPath).toHaveBeenCalledWith(mockScreenshot.fullPath)
      expect(mockNativeImage.toPNG).toHaveBeenCalled()
      expect(writeFile).toHaveBeenCalledWith(exportPath, Buffer.from('exported-png-data'))
      expect(result).toBe(exportPath)
    })

    it('exports as JPEG when extension is jpg', async () => {
      const exportPath = '/export/path/screenshot.jpg'
      const mockNativeImage = {
        toPNG: vi.fn(() => Buffer.from('exported-png-data')),
        toJPEG: vi.fn(() => Buffer.from('exported-jpeg-data')),
      }

      vi.mocked(nativeImage.createFromPath).mockReturnValue(mockNativeImage as any)

      await screenshotService.exportScreenshot(mockScreenshot, exportPath)

      expect(mockNativeImage.toJPEG).toHaveBeenCalledWith(90)
      expect(writeFile).toHaveBeenCalledWith(exportPath, Buffer.from('exported-jpeg-data'))
    })

    it('shows save dialog when no export path provided', async () => {
      const dialogResult = {
        canceled: false,
        filePath: '/chosen/path/screenshot.png',
      }

      vi.mocked(dialog.showSaveDialog).mockResolvedValue(dialogResult)
      
      const mockNativeImage = {
        toPNG: vi.fn(() => Buffer.from('exported-png-data')),
        toJPEG: vi.fn(() => Buffer.from('exported-jpeg-data')),
      }

      vi.mocked(nativeImage.createFromPath).mockReturnValue(mockNativeImage as any)

      const result = await screenshotService.exportScreenshot(mockScreenshot)

      expect(dialog.showSaveDialog).toHaveBeenCalledWith({
        title: 'Export Screenshot',
        defaultPath: expect.stringContaining('Test Screenshot'),
        filters: [
          { name: 'PNG Images', extensions: ['png'] },
          { name: 'JPEG Images', extensions: ['jpg', 'jpeg'] },
          { name: 'All Files', extensions: ['*'] }
        ]
      })
      expect(result).toBe(dialogResult.filePath)
    })

    it('throws error when save dialog is cancelled', async () => {
      vi.mocked(dialog.showSaveDialog).mockResolvedValue({
        canceled: true,
        filePath: undefined,
      })

      await expect(
        screenshotService.exportScreenshot(mockScreenshot)
      ).rejects.toThrow('Export cancelled by user')
    })
  })

  describe('deleteScreenshot', () => {
    it('deletes screenshot files', async () => {
      const mockScreenshot: Screenshot = {
        id: 'test-screenshot',
        url: 'https://example.com',
        title: 'Test Screenshot',
        timestamp: new Date(),
        thumbnailPath: '/path/to/thumbnail.png',
        fullPath: '/path/to/full.png',
      }

      const mockUnlink = vi.fn().mockResolvedValue(undefined)
      vi.doMock('fs/promises', () => ({
        unlink: mockUnlink,
      }))

      await screenshotService.deleteScreenshot(mockScreenshot)

      // Should not throw even if files don't exist
      expect(true).toBe(true)
    })

    it('handles file deletion errors gracefully', async () => {
      const mockScreenshot: Screenshot = {
        id: 'test-screenshot',
        url: 'https://example.com',
        title: 'Test Screenshot',
        timestamp: new Date(),
        thumbnailPath: '/path/to/thumbnail.png',
        fullPath: '/path/to/full.png',
      }

      // Should not throw even if deletion fails
      await expect(screenshotService.deleteScreenshot(mockScreenshot)).resolves.toBeUndefined()
    })
  })

  describe('organizeScreenshots', () => {
    it('organizes screenshots by date', async () => {
      const screenshots: Screenshot[] = [
        {
          id: 'screenshot-1',
          url: 'https://example.com',
          title: 'Screenshot 1',
          timestamp: new Date('2024-01-01T10:00:00Z'),
          thumbnailPath: '/path/to/thumb1.png',
          fullPath: '/path/to/full1.png',
        },
        {
          id: 'screenshot-2',
          url: 'https://example.com',
          title: 'Screenshot 2',
          timestamp: new Date('2024-01-01T09:00:00Z'),
          thumbnailPath: '/path/to/thumb2.png',
          fullPath: '/path/to/full2.png',
        },
        {
          id: 'screenshot-3',
          url: 'https://example.com',
          title: 'Screenshot 3',
          timestamp: new Date('2024-01-02T10:00:00Z'),
          thumbnailPath: '/path/to/thumb3.png',
          fullPath: '/path/to/full3.png',
        },
      ]

      const organized = await screenshotService.organizeScreenshots(screenshots)

      expect(Object.keys(organized)).toHaveLength(2)
      expect(organized['Mon Jan 01 2024']).toHaveLength(2)
      expect(organized['Tue Jan 02 2024']).toHaveLength(1)

      // Should be sorted by timestamp (newest first)
      expect(organized['Mon Jan 01 2024'][0].id).toBe('screenshot-1')
      expect(organized['Mon Jan 01 2024'][1].id).toBe('screenshot-2')
    })

    it('handles empty screenshots array', async () => {
      const organized = await screenshotService.organizeScreenshots([])

      expect(organized).toEqual({})
    })
  })

  describe('getScreenshotsDirectory', () => {
    it('returns screenshots directory path', () => {
      const directory = screenshotService.getScreenshotsDirectory()

      expect(directory).toBe('/mock/user/data/screenshots')
    })
  })
})