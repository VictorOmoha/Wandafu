// Browser-compatible screenshot service
// Electron APIs will be accessed through the preload script
import { Screenshot } from '../types'
import { BrowserWindow, nativeImage, dialog } from 'electron'
import { promises as fs } from 'fs'
import { join } from 'path'

const { mkdir, writeFile } = fs

export class ScreenshotService {
  private screenshotsDir: string

  constructor() {
    // Screenshots directory will be handled by the main process
    this.screenshotsDir = 'screenshots'
  }

  private async ensureScreenshotsDirectory(): Promise<void> {
    try {
      await mkdir(this.screenshotsDir, { recursive: true })
    } catch (error) {
      console.error('Failed to create screenshots directory:', error)
    }
  }

  async captureCurrentTab(tabId: string, tabTitle: string, tabUrl: string): Promise<Screenshot> {
    try {
      const mainWindow = BrowserWindow.getFocusedWindow()
      if (!mainWindow) {
        throw new Error('No active window found')
      }

      // Capture the current tab's content
      const image = await mainWindow.webContents.capturePage()
      
      // Generate unique filename
      const timestamp = new Date()
      const filename = `screenshot-${timestamp.getTime()}.png`
      const thumbnailFilename = `thumbnail-${timestamp.getTime()}.png`
      
      const fullPath = join(this.screenshotsDir, filename)
      const thumbnailPath = join(this.screenshotsDir, thumbnailFilename)

      // Save full-size screenshot
      const buffer = image.toPNG()
      await writeFile(fullPath, buffer)

      // Create and save thumbnail (300x200)
      const thumbnail = image.resize({ width: 300, height: 200 })
      const thumbnailBuffer = thumbnail.toPNG()
      await writeFile(thumbnailPath, thumbnailBuffer)

      const screenshot: Screenshot = {
        id: `screenshot-${timestamp.getTime()}`,
        url: tabUrl,
        title: tabTitle || 'Untitled Page',
        timestamp,
        thumbnailPath,
        fullPath
      }

      return screenshot
    } catch (error) {
      console.error('Failed to capture screenshot:', error)
      throw new Error(`Screenshot capture failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async exportScreenshot(screenshot: Screenshot, exportPath?: string): Promise<string> {
    try {
      let targetPath = exportPath
      
      if (!targetPath) {
        // Show save dialog
        const result = await dialog.showSaveDialog({
          title: 'Export Screenshot',
          defaultPath: `${screenshot.title}-${new Date(screenshot.timestamp).toISOString().slice(0, 10)}.png`,
          filters: [
            { name: 'PNG Images', extensions: ['png'] },
            { name: 'JPEG Images', extensions: ['jpg', 'jpeg'] },
            { name: 'All Files', extensions: ['*'] }
          ]
        })

        if (result.canceled || !result.filePath) {
          throw new Error('Export cancelled by user')
        }

        targetPath = result.filePath
      }

      // Read the original screenshot and save to target path
      const image = nativeImage.createFromPath(screenshot.fullPath)
      const buffer = targetPath.toLowerCase().endsWith('.jpg') || targetPath.toLowerCase().endsWith('.jpeg')
        ? image.toJPEG(90)
        : image.toPNG()

      await writeFile(targetPath, buffer)
      return targetPath
    } catch (error) {
      console.error('Failed to export screenshot:', error)
      throw new Error(`Screenshot export failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async deleteScreenshot(screenshot: Screenshot): Promise<void> {
    try {
      const fs = await import('fs/promises')
      
      // Delete both full and thumbnail files
      await Promise.allSettled([
        fs.unlink(screenshot.fullPath),
        fs.unlink(screenshot.thumbnailPath)
      ])
    } catch (error) {
      console.error('Failed to delete screenshot files:', error)
      // Don't throw error for file deletion failures
    }
  }

  async organizeScreenshots(screenshots: Screenshot[]): Promise<{ [key: string]: Screenshot[] }> {
    const organized: { [key: string]: Screenshot[] } = {}
    
    screenshots.forEach(screenshot => {
      const date = new Date(screenshot.timestamp)
      const dateKey = date.toDateString()
      
      if (!organized[dateKey]) {
        organized[dateKey] = []
      }
      
      organized[dateKey].push(screenshot)
    })

    // Sort each day's screenshots by timestamp (newest first)
    Object.keys(organized).forEach(dateKey => {
      organized[dateKey].sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
    })

    return organized
  }

  getScreenshotsDirectory(): string {
    return this.screenshotsDir
  }
}

export const screenshotService = new ScreenshotService()