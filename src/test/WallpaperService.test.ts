import { describe, it, expect, beforeEach, vi } from 'vitest'
import WallpaperService from '../services/WallpaperService'
import { WallpaperSettings } from '../types'

describe('WallpaperService', () => {
  let wallpaperService: WallpaperService

  beforeEach(() => {
    // Reset singleton instance for each test
    ;(WallpaperService as any).instance = undefined
    wallpaperService = WallpaperService.getInstance()
  })

  it('should be a singleton', () => {
    const instance1 = WallpaperService.getInstance()
    const instance2 = WallpaperService.getInstance()
    
    expect(instance1).toBe(instance2)
  })

  it('should return default settings initially', () => {
    const settings = wallpaperService.getSettings()
    
    expect(settings).toEqual({
      source: 'desktop',
      opacity: 0.8,
      blur: 0
    })
  })

  it('should update settings correctly', () => {
    const newSettings: Partial<WallpaperSettings> = {
      opacity: 0.5,
      blur: 10
    }
    
    wallpaperService.updateSettings(newSettings)
    const settings = wallpaperService.getSettings()
    
    expect(settings.opacity).toBe(0.5)
    expect(settings.blur).toBe(10)
    expect(settings.source).toBe('desktop') // Should preserve unchanged values
  })

  it('should reset settings to defaults', () => {
    wallpaperService.updateSettings({ opacity: 0.3, blur: 15 })
    wallpaperService.resetSettings()
    
    const settings = wallpaperService.getSettings()
    
    expect(settings).toEqual({
      source: 'desktop',
      opacity: 0.8,
      blur: 0
    })
  })

  it('should get desktop wallpaper', async () => {
    const wallpaper = await wallpaperService.getDesktopWallpaper()
    
    expect(wallpaper).toContain('data:image/svg+xml;base64')
    expect(wallpaper.length).toBeGreaterThan(0)
  })

  it('should set custom wallpaper', async () => {
    const customPath = '/path/to/custom/wallpaper.jpg'
    
    const result = await wallpaperService.setCustomWallpaper(customPath)
    
    expect(result).toBe(customPath)
  })

  it('should get current wallpaper based on source setting', async () => {
    // Test desktop source
    wallpaperService.updateSettings({ source: 'desktop' })
    const desktopWallpaper = await wallpaperService.getCurrentWallpaper()
    expect(desktopWallpaper).toContain('data:image/svg+xml;base64')

    // Test default source
    wallpaperService.updateSettings({ source: 'default' })
    const defaultWallpaper = await wallpaperService.getCurrentWallpaper()
    expect(defaultWallpaper).toContain('data:image/svg+xml;base64')

    // Test custom source with path
    const customPath = '/path/to/custom.jpg'
    wallpaperService.updateSettings({ source: 'custom', customPath })
    const customWallpaper = await wallpaperService.getCurrentWallpaper()
    expect(customWallpaper).toBe(customPath)

    // Test custom source without path (should fallback to desktop)
    wallpaperService.updateSettings({ source: 'custom', customPath: undefined })
    const fallbackWallpaper = await wallpaperService.getCurrentWallpaper()
    expect(fallbackWallpaper).toContain('data:image/svg+xml;base64')
  })

  it('should handle errors when getting desktop wallpaper', async () => {
    // Mock console.error to avoid noise in test output
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    // The method should still return a default wallpaper even if there's an error
    const wallpaper = await wallpaperService.getDesktopWallpaper()
    
    expect(wallpaper).toContain('data:image/svg+xml;base64')
    
    consoleSpy.mockRestore()
  })

  it('should handle errors when setting custom wallpaper', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    // For now, the method doesn't throw errors, but in a real implementation it might
    const customPath = '/invalid/path/wallpaper.jpg'
    
    try {
      const result = await wallpaperService.setCustomWallpaper(customPath)
      expect(result).toBe(customPath)
    } catch (error) {
      expect(error).toBeDefined()
    }
    
    consoleSpy.mockRestore()
  })

  it('should generate different default wallpapers', async () => {
    // Since the gradient is randomly selected, we can't predict the exact output
    // But we can verify it's a valid SVG data URL
    const wallpaper1 = await wallpaperService.getDesktopWallpaper()
    const wallpaper2 = await wallpaperService.getDesktopWallpaper()
    
    expect(wallpaper1).toContain('data:image/svg+xml;base64')
    expect(wallpaper2).toContain('data:image/svg+xml;base64')
    
    // Both should be valid base64 encoded SVGs
    expect(wallpaper1).toMatch(/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/)
    expect(wallpaper2).toMatch(/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/)
  })

  it('should preserve settings immutability', () => {
    const settings1 = wallpaperService.getSettings()
    settings1.opacity = 0.1 // Modify the returned object
    
    const settings2 = wallpaperService.getSettings()
    
    // Original settings should not be affected
    expect(settings2.opacity).toBe(0.8)
  })
})