import { WallpaperSettings } from '../types'

export class WallpaperService {
  private static instance: WallpaperService
  private currentWallpaper: string = ''
  private settings: WallpaperSettings = {
    source: 'desktop',
    opacity: 0.8,
    blur: 0
  }

  static getInstance(): WallpaperService {
    if (!WallpaperService.instance) {
      WallpaperService.instance = new WallpaperService()
    }
    return WallpaperService.instance
  }

  /**
   * Get the current desktop wallpaper
   * In a real Electron app, this would communicate with the main process
   * to access system APIs for wallpaper detection
   */
  async getDesktopWallpaper(): Promise<string> {
    try {
      // In production, this would use Electron's main process to:
      // - On Windows: Query registry or use Windows API
      // - On macOS: Use NSWorkspace or AppleScript
      // - On Linux: Check various desktop environment configs
      
      // For now, return a default gradient
      return this.generateDefaultWallpaper()
    } catch (error) {
      console.error('Failed to get desktop wallpaper:', error)
      return this.generateDefaultWallpaper()
    }
  }

  /**
   * Generate a default gradient wallpaper
   */
  private generateDefaultWallpaper(): string {
    const gradients = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
      'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
    ]
    
    const randomGradient = gradients[Math.floor(Math.random() * gradients.length)]
    
    return `data:image/svg+xml;base64,${btoa(`
      <svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#grad)" />
      </svg>
    `)}`
  }

  /**
   * Set custom wallpaper from file path
   */
  async setCustomWallpaper(filePath: string): Promise<string> {
    try {
      // In production, this would validate the file and convert it to a data URL
      // For now, just return the file path
      this.currentWallpaper = filePath
      return filePath
    } catch (error) {
      console.error('Failed to set custom wallpaper:', error)
      throw error
    }
  }

  /**
   * Get wallpaper settings
   */
  getSettings(): WallpaperSettings {
    return { ...this.settings }
  }

  /**
   * Update wallpaper settings
   */
  updateSettings(newSettings: Partial<WallpaperSettings>): void {
    this.settings = { ...this.settings, ...newSettings }
  }

  /**
   * Reset to default settings
   */
  resetSettings(): void {
    this.settings = {
      source: 'desktop',
      opacity: 0.8,
      blur: 0
    }
  }

  /**
   * Get current wallpaper URL based on settings
   */
  async getCurrentWallpaper(): Promise<string> {
    switch (this.settings.source) {
      case 'desktop':
        return await this.getDesktopWallpaper()
      case 'custom':
        return this.settings.customPath || await this.getDesktopWallpaper()
      case 'default':
      default:
        return this.generateDefaultWallpaper()
    }
  }
}

export default WallpaperService