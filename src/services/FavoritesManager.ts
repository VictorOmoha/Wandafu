import { FavoriteIcon, Tab, Point, FavoritesManager as IFavoritesManager } from '../types'

export class FavoritesManager implements IFavoritesManager {
  private static instance: FavoritesManager
  public favorites: FavoriteIcon[] = []
  private storageKey = 'ai-browser-favorites'

  static getInstance(): FavoritesManager {
    if (!FavoritesManager.instance) {
      FavoritesManager.instance = new FavoritesManager()
    }
    return FavoritesManager.instance
  }

  /**
   * Add a new favorite from a tab
   */
  addFavorite(tab: Tab, position: Point): FavoriteIcon {
    const favorite: FavoriteIcon = {
      id: `favorite-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      url: tab.url,
      title: tab.title,
      favicon: tab.favicon,
      position,
      createdAt: new Date(),
      lastAccessed: new Date(),
      accessCount: 0
    }

    // Check if favorite already exists for this URL
    const existingIndex = this.favorites.findIndex(f => f.url === tab.url)
    if (existingIndex !== -1) {
      // Update existing favorite position
      this.favorites[existingIndex] = {
        ...this.favorites[existingIndex],
        position,
        lastAccessed: new Date()
      }
      this.saveFavorites()
      return this.favorites[existingIndex]
    }

    this.favorites.push(favorite)
    this.saveFavorites()
    return favorite
  }

  /**
   * Remove a favorite by ID
   */
  removeFavorite(favoriteId: string): void {
    this.favorites = this.favorites.filter(f => f.id !== favoriteId)
    this.saveFavorites()
  }

  /**
   * Update a favorite's properties
   */
  updateFavorite(favoriteId: string, updates: Partial<FavoriteIcon>): void {
    const index = this.favorites.findIndex(f => f.id === favoriteId)
    if (index !== -1) {
      this.favorites[index] = { ...this.favorites[index], ...updates }
      this.saveFavorites()
    }
  }

  /**
   * Get all favorites
   */
  getFavorites(): FavoriteIcon[] {
    return [...this.favorites]
  }

  /**
   * Update favorite access statistics
   */
  recordAccess(favoriteId: string): void {
    const favorite = this.favorites.find(f => f.id === favoriteId)
    if (favorite) {
      favorite.lastAccessed = new Date()
      favorite.accessCount += 1
      this.saveFavorites()
    }
  }

  /**
   * Reorder favorites based on position
   */
  reorderFavorites(favoriteId: string, newPosition: Point): void {
    this.updateFavorite(favoriteId, { position: newPosition })
  }

  /**
   * Get favorites sorted by access frequency
   */
  getFavoritesByFrequency(): FavoriteIcon[] {
    return [...this.favorites].sort((a, b) => b.accessCount - a.accessCount)
  }

  /**
   * Get favorites sorted by recency
   */
  getFavoritesByRecency(): FavoriteIcon[] {
    return [...this.favorites].sort((a, b) => 
      b.lastAccessed.getTime() - a.lastAccessed.getTime()
    )
  }

  /**
   * Save favorites to localStorage
   */
  async saveFavorites(): Promise<void> {
    try {
      const favoritesData = JSON.stringify(this.favorites)
      localStorage.setItem(this.storageKey, favoritesData)
    } catch (error) {
      console.error('Failed to save favorites:', error)
    }
  }

  /**
   * Load favorites from localStorage
   */
  async loadFavorites(): Promise<void> {
    try {
      const favoritesData = localStorage.getItem(this.storageKey)
      if (favoritesData) {
        const parsed = JSON.parse(favoritesData)
        this.favorites = parsed.map((fav: any) => ({
          ...fav,
          createdAt: new Date(fav.createdAt),
          lastAccessed: new Date(fav.lastAccessed)
        }))
      }
    } catch (error) {
      console.error('Failed to load favorites:', error)
      this.favorites = []
    }
  }

  /**
   * Clear all favorites
   */
  clearFavorites(): void {
    this.favorites = []
    this.saveFavorites()
  }

  /**
   * Export favorites as JSON
   */
  exportFavorites(): string {
    return JSON.stringify(this.favorites, null, 2)
  }

  /**
   * Import favorites from JSON
   */
  importFavorites(jsonData: string): void {
    try {
      const imported = JSON.parse(jsonData)
      if (Array.isArray(imported)) {
        this.favorites = imported.map((fav: any) => ({
          ...fav,
          createdAt: new Date(fav.createdAt),
          lastAccessed: new Date(fav.lastAccessed)
        }))
        this.saveFavorites()
      }
    } catch (error) {
      console.error('Failed to import favorites:', error)
      throw new Error('Invalid favorites data format')
    }
  }

  /**
   * Get favorite by URL
   */
  getFavoriteByUrl(url: string): FavoriteIcon | undefined {
    return this.favorites.find(f => f.url === url)
  }

  /**
   * Check if URL is favorited
   */
  isFavorited(url: string): boolean {
    return this.favorites.some(f => f.url === url)
  }
}

export default FavoritesManager