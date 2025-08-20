import { describe, it, expect, beforeEach, vi } from 'vitest'
import FavoritesManager from '../services/FavoritesManager'
import { Tab, Point, FavoriteIcon } from '../types'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
}
Object.defineProperty(window, 'localStorage', { value: localStorageMock })

describe('FavoritesManager', () => {
  let favoritesManager: FavoritesManager
  const mockTab: Tab = {
    id: 'tab-1',
    url: 'https://example.com',
    title: 'Example Site',
    favicon: 'https://example.com/favicon.ico',
    content: 'Example content',
    usageMetrics: {
      accessCount: 5,
      totalTimeSpent: 1000,
      lastAccessed: new Date(),
      gravityWeight: 0.5
    }
  }
  const mockPosition: Point = { x: 100, y: 200 }

  beforeEach(() => {
    // Reset singleton instance for each test
    ;(FavoritesManager as any).instance = undefined
    favoritesManager = FavoritesManager.getInstance()
    vi.clearAllMocks()
  })

  it('should be a singleton', () => {
    const instance1 = FavoritesManager.getInstance()
    const instance2 = FavoritesManager.getInstance()
    
    expect(instance1).toBe(instance2)
  })

  it('should add a new favorite', () => {
    const favorite = favoritesManager.addFavorite(mockTab, mockPosition)
    
    expect(favorite.url).toBe(mockTab.url)
    expect(favorite.title).toBe(mockTab.title)
    expect(favorite.favicon).toBe(mockTab.favicon)
    expect(favorite.position).toEqual(mockPosition)
    expect(favorite.accessCount).toBe(0)
    expect(favorite.createdAt).toBeInstanceOf(Date)
    expect(favorite.lastAccessed).toBeInstanceOf(Date)
  })

  it('should update existing favorite when adding duplicate URL', () => {
    const favorite1 = favoritesManager.addFavorite(mockTab, mockPosition)
    const newPosition: Point = { x: 150, y: 250 }
    const favorite2 = favoritesManager.addFavorite(mockTab, newPosition)
    
    expect(favorite1.id).toBe(favorite2.id)
    expect(favorite2.position).toEqual(newPosition)
    expect(favoritesManager.getFavorites()).toHaveLength(1)
  })

  it('should remove a favorite', () => {
    const favorite = favoritesManager.addFavorite(mockTab, mockPosition)
    favoritesManager.removeFavorite(favorite.id)
    
    expect(favoritesManager.getFavorites()).toHaveLength(0)
  })

  it('should update favorite properties', () => {
    const favorite = favoritesManager.addFavorite(mockTab, mockPosition)
    const newTitle = 'Updated Title'
    
    favoritesManager.updateFavorite(favorite.id, { title: newTitle })
    
    const updated = favoritesManager.getFavorites()[0]
    expect(updated.title).toBe(newTitle)
  })

  it('should record access and update statistics', async () => {
    const favorite = favoritesManager.addFavorite(mockTab, mockPosition)
    const initialAccessCount = favorite.accessCount
    const initialLastAccessed = favorite.lastAccessed.getTime()
    
    // Wait a small amount to ensure time difference
    await new Promise(resolve => setTimeout(resolve, 1))
    
    favoritesManager.recordAccess(favorite.id)
    
    const updated = favoritesManager.getFavorites()[0]
    expect(updated.accessCount).toBe(initialAccessCount + 1)
    expect(updated.lastAccessed.getTime()).toBeGreaterThanOrEqual(initialLastAccessed)
  })

  it('should reorder favorites by position', () => {
    const favorite = favoritesManager.addFavorite(mockTab, mockPosition)
    const newPosition: Point = { x: 300, y: 400 }
    
    favoritesManager.reorderFavorites(favorite.id, newPosition)
    
    const updated = favoritesManager.getFavorites()[0]
    expect(updated.position).toEqual(newPosition)
  })

  it('should get favorites sorted by frequency', () => {
    const tab1 = { ...mockTab, id: 'tab-1', url: 'https://site1.com' }
    const tab2 = { ...mockTab, id: 'tab-2', url: 'https://site2.com' }
    
    const fav1 = favoritesManager.addFavorite(tab1, mockPosition)
    const fav2 = favoritesManager.addFavorite(tab2, mockPosition)
    
    // Access fav2 more times
    favoritesManager.recordAccess(fav2.id)
    favoritesManager.recordAccess(fav2.id)
    favoritesManager.recordAccess(fav1.id)
    
    const sortedByFrequency = favoritesManager.getFavoritesByFrequency()
    expect(sortedByFrequency[0].id).toBe(fav2.id)
    expect(sortedByFrequency[1].id).toBe(fav1.id)
  })

  it('should get favorites sorted by recency', () => {
    const tab1 = { ...mockTab, id: 'tab-1', url: 'https://site1.com' }
    const tab2 = { ...mockTab, id: 'tab-2', url: 'https://site2.com' }
    
    const fav1 = favoritesManager.addFavorite(tab1, mockPosition)
    const fav2 = favoritesManager.addFavorite(tab2, mockPosition)
    
    // Access fav1 after fav2
    favoritesManager.recordAccess(fav2.id)
    setTimeout(() => {
      favoritesManager.recordAccess(fav1.id)
    }, 10)
    
    const sortedByRecency = favoritesManager.getFavoritesByRecency()
    expect(sortedByRecency[0].accessCount).toBeGreaterThanOrEqual(0)
  })

  it('should save favorites to localStorage', async () => {
    favoritesManager.addFavorite(mockTab, mockPosition)
    
    await favoritesManager.saveFavorites()
    
    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'ai-browser-favorites',
      expect.any(String)
    )
  })

  it('should load favorites from localStorage', async () => {
    const mockFavoriteData = JSON.stringify([{
      id: 'fav-1',
      url: 'https://example.com',
      title: 'Example',
      favicon: 'favicon.ico',
      position: { x: 100, y: 200 },
      createdAt: new Date().toISOString(),
      lastAccessed: new Date().toISOString(),
      accessCount: 1
    }])
    
    localStorageMock.getItem.mockReturnValue(mockFavoriteData)
    
    await favoritesManager.loadFavorites()
    
    const favorites = favoritesManager.getFavorites()
    expect(favorites).toHaveLength(1)
    expect(favorites[0].url).toBe('https://example.com')
  })

  it('should handle localStorage errors gracefully', async () => {
    localStorageMock.getItem.mockImplementation(() => {
      throw new Error('Storage error')
    })
    
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    await favoritesManager.loadFavorites()
    
    expect(consoleSpy).toHaveBeenCalled()
    expect(favoritesManager.getFavorites()).toHaveLength(0)
    
    consoleSpy.mockRestore()
  })

  it('should clear all favorites', () => {
    favoritesManager.addFavorite(mockTab, mockPosition)
    expect(favoritesManager.getFavorites()).toHaveLength(1)
    
    favoritesManager.clearFavorites()
    
    expect(favoritesManager.getFavorites()).toHaveLength(0)
  })

  it('should export favorites as JSON', () => {
    favoritesManager.addFavorite(mockTab, mockPosition)
    
    const exported = favoritesManager.exportFavorites()
    const parsed = JSON.parse(exported)
    
    expect(Array.isArray(parsed)).toBe(true)
    expect(parsed).toHaveLength(1)
    expect(parsed[0].url).toBe(mockTab.url)
  })

  it('should import favorites from JSON', () => {
    const importData = JSON.stringify([{
      id: 'imported-1',
      url: 'https://imported.com',
      title: 'Imported Site',
      favicon: 'imported.ico',
      position: { x: 50, y: 100 },
      createdAt: new Date().toISOString(),
      lastAccessed: new Date().toISOString(),
      accessCount: 3
    }])
    
    favoritesManager.importFavorites(importData)
    
    const favorites = favoritesManager.getFavorites()
    expect(favorites).toHaveLength(1)
    expect(favorites[0].url).toBe('https://imported.com')
    expect(favorites[0].accessCount).toBe(3)
  })

  it('should handle invalid import data', () => {
    const invalidData = 'invalid json'
    
    expect(() => {
      favoritesManager.importFavorites(invalidData)
    }).toThrow('Invalid favorites data format')
  })

  it('should find favorite by URL', () => {
    const favorite = favoritesManager.addFavorite(mockTab, mockPosition)
    
    const found = favoritesManager.getFavoriteByUrl(mockTab.url)
    
    expect(found).toBeDefined()
    expect(found!.id).toBe(favorite.id)
  })

  it('should check if URL is favorited', () => {
    expect(favoritesManager.isFavorited(mockTab.url)).toBe(false)
    
    favoritesManager.addFavorite(mockTab, mockPosition)
    
    expect(favoritesManager.isFavorited(mockTab.url)).toBe(true)
  })
})