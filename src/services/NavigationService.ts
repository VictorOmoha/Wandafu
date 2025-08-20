export interface NavigationHistoryItem {
  id: string
  url: string
  title: string
  favicon?: string
  visitCount: number
  lastVisited: Date
  firstVisited: Date
}

export interface Bookmark {
  id: string
  url: string
  title: string
  favicon?: string
  folder?: string
  tags: string[]
  createdAt: Date
  lastAccessed?: Date
}

export interface NavigationSuggestion {
  id: string
  type: 'url' | 'search' | 'history' | 'bookmark' | 'tab'
  text: string
  url: string
  favicon?: string
  description?: string
  score: number
}

class NavigationService {
  private static instance: NavigationService
  private history: NavigationHistoryItem[] = []
  private bookmarks: Bookmark[] = []
  private readonly HISTORY_KEY = 'navigation_history'
  private readonly BOOKMARKS_KEY = 'navigation_bookmarks'
  private readonly MAX_HISTORY_ITEMS = 1000

  private constructor() {
    this.loadHistory()
    this.loadBookmarks()
  }

  public static getInstance(): NavigationService {
    if (!NavigationService.instance) {
      NavigationService.instance = new NavigationService()
    }
    return NavigationService.instance
  }

  // History Management
  public addToHistory(url: string, title: string, favicon?: string): void {
    const existingIndex = this.history.findIndex(item => item.url === url)
    const now = new Date()

    if (existingIndex >= 0) {
      // Update existing entry
      const existing = this.history[existingIndex]
      this.history[existingIndex] = {
        ...existing,
        title,
        favicon: favicon || existing.favicon,
        visitCount: existing.visitCount + 1,
        lastVisited: now
      }
    } else {
      // Add new entry
      const newItem: NavigationHistoryItem = {
        id: `history-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        url,
        title,
        favicon,
        visitCount: 1,
        lastVisited: now,
        firstVisited: now
      }
      this.history.unshift(newItem)
    }

    // Limit history size
    if (this.history.length > this.MAX_HISTORY_ITEMS) {
      this.history = this.history.slice(0, this.MAX_HISTORY_ITEMS)
    }

    this.saveHistory()
  }

  public getHistory(limit?: number): NavigationHistoryItem[] {
    const sorted = [...this.history].sort((a, b) => 
      b.lastVisited.getTime() - a.lastVisited.getTime()
    )
    return limit ? sorted.slice(0, limit) : sorted
  }

  public searchHistory(query: string, limit = 10): NavigationHistoryItem[] {
    const lowerQuery = query.toLowerCase()
    return this.history
      .filter(item => 
        item.title.toLowerCase().includes(lowerQuery) ||
        item.url.toLowerCase().includes(lowerQuery)
      )
      .sort((a, b) => {
        // Score based on visit count and recency
        const scoreA = a.visitCount * (1 / (Date.now() - a.lastVisited.getTime()))
        const scoreB = b.visitCount * (1 / (Date.now() - b.lastVisited.getTime()))
        return scoreB - scoreA
      })
      .slice(0, limit)
  }

  public clearHistory(): void {
    this.history = []
    this.saveHistory()
  }

  public removeFromHistory(url: string): void {
    this.history = this.history.filter(item => item.url !== url)
    this.saveHistory()
  }

  // Bookmark Management
  public addBookmark(url: string, title: string, favicon?: string, folder?: string, tags: string[] = []): Bookmark {
    const bookmark: Bookmark = {
      id: `bookmark-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      url,
      title,
      favicon,
      folder,
      tags,
      createdAt: new Date()
    }

    this.bookmarks.push(bookmark)
    this.saveBookmarks()
    return bookmark
  }

  public getBookmarks(folder?: string): Bookmark[] {
    if (folder) {
      return this.bookmarks.filter(bookmark => bookmark.folder === folder)
    }
    return [...this.bookmarks]
  }

  public searchBookmarks(query: string, limit = 10): Bookmark[] {
    const lowerQuery = query.toLowerCase()
    return this.bookmarks
      .filter(bookmark => 
        bookmark.title.toLowerCase().includes(lowerQuery) ||
        bookmark.url.toLowerCase().includes(lowerQuery) ||
        bookmark.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
      )
      .sort((a, b) => {
        // Prioritize exact matches in title
        const aExact = a.title.toLowerCase().includes(lowerQuery) ? 1 : 0
        const bExact = b.title.toLowerCase().includes(lowerQuery) ? 1 : 0
        if (aExact !== bExact) return bExact - aExact
        
        // Then by last accessed or creation date
        const aDate = a.lastAccessed || a.createdAt
        const bDate = b.lastAccessed || b.createdAt
        return bDate.getTime() - aDate.getTime()
      })
      .slice(0, limit)
  }

  public removeBookmark(id: string): void {
    this.bookmarks = this.bookmarks.filter(bookmark => bookmark.id !== id)
    this.saveBookmarks()
  }

  public updateBookmark(id: string, updates: Partial<Bookmark>): void {
    const index = this.bookmarks.findIndex(bookmark => bookmark.id === id)
    if (index >= 0) {
      this.bookmarks[index] = { ...this.bookmarks[index], ...updates }
      this.saveBookmarks()
    }
  }

  public isBookmarked(url: string): boolean {
    return this.bookmarks.some(bookmark => bookmark.url === url)
  }

  // URL Validation and Processing
  public isValidUrl(text: string): boolean {
    try {
      const url = text.startsWith('http') ? text : `https://${text}`
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  public normalizeUrl(text: string): string {
    if (this.isValidUrl(text)) {
      return text.startsWith('http') ? text : `https://${text}`
    }
    return text
  }

  public createSearchUrl(query: string, searchEngine = 'google'): string {
    const encodedQuery = encodeURIComponent(query)
    
    switch (searchEngine) {
      case 'google':
        return `https://www.google.com/search?q=${encodedQuery}`
      case 'bing':
        return `https://www.bing.com/search?q=${encodedQuery}`
      case 'duckduckgo':
        return `https://duckduckgo.com/?q=${encodedQuery}`
      default:
        return `https://www.google.com/search?q=${encodedQuery}`
    }
  }

  // Suggestion Generation
  public generateSuggestions(query: string, tabs: any[] = []): NavigationSuggestion[] {
    if (!query.trim()) return []

    const suggestions: NavigationSuggestion[] = []
    const lowerQuery = query.toLowerCase()

    // URL suggestion
    if (this.isValidUrl(query)) {
      const normalizedUrl = this.normalizeUrl(query)
      suggestions.push({
        id: `url-${query}`,
        type: 'url',
        text: normalizedUrl,
        url: normalizedUrl,
        description: 'Navigate to URL',
        score: 100
      })
    }

    // Search suggestion
    suggestions.push({
      id: `search-${query}`,
      type: 'search',
      text: query,
      url: this.createSearchUrl(query),
      description: `Search for "${query}"`,
      score: 90
    })

    // History suggestions
    const historyMatches = this.searchHistory(query, 5)
    historyMatches.forEach((item, index) => {
      suggestions.push({
        id: `history-${item.id}`,
        type: 'history',
        text: item.title,
        url: item.url,
        favicon: item.favicon,
        description: item.url,
        score: 80 - index * 5
      })
    })

    // Bookmark suggestions
    const bookmarkMatches = this.searchBookmarks(query, 5)
    bookmarkMatches.forEach((bookmark, index) => {
      suggestions.push({
        id: `bookmark-${bookmark.id}`,
        type: 'bookmark',
        text: bookmark.title,
        url: bookmark.url,
        favicon: bookmark.favicon,
        description: bookmark.url,
        score: 85 - index * 5
      })
    })

    // Tab suggestions
    tabs
      .filter(tab => 
        tab.title.toLowerCase().includes(lowerQuery) ||
        tab.url.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 3)
      .forEach((tab, index) => {
        suggestions.push({
          id: `tab-${tab.id}`,
          type: 'tab',
          text: tab.title,
          url: tab.url,
          favicon: tab.favicon,
          description: 'Switch to open tab',
          score: 95 - index * 5
        })
      })

    // Sort by score and return top suggestions
    return suggestions
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
  }

  // Persistence
  private loadHistory(): void {
    try {
      const stored = localStorage.getItem(this.HISTORY_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        this.history = parsed.map((item: any) => ({
          ...item,
          lastVisited: new Date(item.lastVisited),
          firstVisited: new Date(item.firstVisited)
        }))
      }
    } catch (error) {
      console.error('Failed to load navigation history:', error)
      this.history = []
    }
  }

  private saveHistory(): void {
    try {
      localStorage.setItem(this.HISTORY_KEY, JSON.stringify(this.history))
    } catch (error) {
      console.error('Failed to save navigation history:', error)
    }
  }

  private loadBookmarks(): void {
    try {
      const stored = localStorage.getItem(this.BOOKMARKS_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        this.bookmarks = parsed.map((bookmark: any) => ({
          ...bookmark,
          createdAt: new Date(bookmark.createdAt),
          lastAccessed: bookmark.lastAccessed ? new Date(bookmark.lastAccessed) : undefined
        }))
      }
    } catch (error) {
      console.error('Failed to load bookmarks:', error)
      this.bookmarks = []
    }
  }

  private saveBookmarks(): void {
    try {
      localStorage.setItem(this.BOOKMARKS_KEY, JSON.stringify(this.bookmarks))
    } catch (error) {
      console.error('Failed to save bookmarks:', error)
    }
  }
}

export const navigationService = NavigationService.getInstance()