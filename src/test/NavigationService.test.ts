import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
}

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

// Import after mocking localStorage
const { navigationService } = await import('../services/NavigationService')

describe('NavigationService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorageMock.getItem.mockReturnValue(null)
    
    // Clear the service state
    navigationService.clearHistory()
    
    // Clear bookmarks by removing all existing ones
    const existingBookmarks = navigationService.getBookmarks()
    existingBookmarks.forEach(bookmark => {
      navigationService.removeBookmark(bookmark.id)
    })
  })

  describe('History Management', () => {
    it('adds new item to history', () => {
      navigationService.addToHistory('https://example.com', 'Example Site', 'favicon.ico')
      
      const history = navigationService.getHistory()
      expect(history).toHaveLength(1)
      expect(history[0]).toMatchObject({
        url: 'https://example.com',
        title: 'Example Site',
        favicon: 'favicon.ico',
        visitCount: 1
      })
    })

    it('updates existing history item', () => {
      navigationService.addToHistory('https://example.com', 'Example Site', 'favicon.ico')
      navigationService.addToHistory('https://example.com', 'Updated Title', 'new-favicon.ico')
      
      const history = navigationService.getHistory()
      expect(history).toHaveLength(1)
      expect(history[0]).toMatchObject({
        url: 'https://example.com',
        title: 'Updated Title',
        favicon: 'new-favicon.ico',
        visitCount: 2
      })
    })

    it('searches history by title and URL', () => {
      navigationService.addToHistory('https://example.com', 'Example Site')
      navigationService.addToHistory('https://test.com', 'Test Site')
      navigationService.addToHistory('https://demo.com', 'Demo Example')
      
      const results = navigationService.searchHistory('example')
      expect(results).toHaveLength(2)
      expect(results.map(r => r.url)).toContain('https://example.com')
      expect(results.map(r => r.url)).toContain('https://demo.com')
    })

    it('removes item from history', () => {
      navigationService.addToHistory('https://example.com', 'Example Site')
      navigationService.addToHistory('https://test.com', 'Test Site')
      
      navigationService.removeFromHistory('https://example.com')
      
      const history = navigationService.getHistory()
      expect(history).toHaveLength(1)
      expect(history[0].url).toBe('https://test.com')
    })

    it('clears all history', () => {
      navigationService.addToHistory('https://example.com', 'Example Site')
      navigationService.addToHistory('https://test.com', 'Test Site')
      
      navigationService.clearHistory()
      
      const history = navigationService.getHistory()
      expect(history).toHaveLength(0)
    })
  })

  describe('Bookmark Management', () => {
    it('adds new bookmark', () => {
      const bookmark = navigationService.addBookmark(
        'https://example.com',
        'Example Site',
        'favicon.ico',
        'Work',
        ['productivity', 'tools']
      )
      
      expect(bookmark).toMatchObject({
        url: 'https://example.com',
        title: 'Example Site',
        favicon: 'favicon.ico',
        folder: 'Work',
        tags: ['productivity', 'tools']
      })
      
      const bookmarks = navigationService.getBookmarks()
      expect(bookmarks).toHaveLength(1)
    })

    it('gets bookmarks by folder', () => {
      navigationService.addBookmark('https://work1.com', 'Work Site 1', '', 'Work')
      navigationService.addBookmark('https://work2.com', 'Work Site 2', '', 'Work')
      navigationService.addBookmark('https://personal.com', 'Personal Site', '', 'Personal')
      
      const workBookmarks = navigationService.getBookmarks('Work')
      expect(workBookmarks).toHaveLength(2)
      expect(workBookmarks.every(b => b.folder === 'Work')).toBe(true)
    })

    it('searches bookmarks by title, URL, and tags', () => {
      navigationService.addBookmark('https://example.com', 'Example Site', '', 'Work', ['productivity'])
      navigationService.addBookmark('https://test.com', 'Test Site', '', 'Personal', ['testing'])
      navigationService.addBookmark('https://demo.com', 'Demo Example', '', 'Work', ['demo'])
      
      const results = navigationService.searchBookmarks('example')
      expect(results).toHaveLength(2)
      expect(results.map(r => r.url)).toContain('https://example.com')
      expect(results.map(r => r.url)).toContain('https://demo.com')
    })

    it('checks if URL is bookmarked', () => {
      navigationService.addBookmark('https://example.com', 'Example Site')
      
      expect(navigationService.isBookmarked('https://example.com')).toBe(true)
      expect(navigationService.isBookmarked('https://notbookmarked.com')).toBe(false)
    })

    it('removes bookmark', () => {
      const bookmark = navigationService.addBookmark('https://example.com', 'Example Site')
      
      navigationService.removeBookmark(bookmark.id)
      
      const bookmarks = navigationService.getBookmarks()
      expect(bookmarks).toHaveLength(0)
    })
  })

  describe('URL Validation and Processing', () => {
    it('validates URLs correctly', () => {
      expect(navigationService.isValidUrl('https://example.com')).toBe(true)
      expect(navigationService.isValidUrl('http://example.com')).toBe(true)
      expect(navigationService.isValidUrl('example.com')).toBe(true)
      expect(navigationService.isValidUrl('localhost:3000')).toBe(true)
      expect(navigationService.isValidUrl('not a url')).toBe(false)
      expect(navigationService.isValidUrl('')).toBe(false)
    })

    it('normalizes URLs', () => {
      expect(navigationService.normalizeUrl('example.com')).toBe('https://example.com')
      expect(navigationService.normalizeUrl('https://example.com')).toBe('https://example.com')
      expect(navigationService.normalizeUrl('http://example.com')).toBe('http://example.com')
    })

    it('creates search URLs', () => {
      expect(navigationService.createSearchUrl('test query')).toBe(
        'https://www.google.com/search?q=test%20query'
      )
      expect(navigationService.createSearchUrl('test query', 'bing')).toBe(
        'https://www.bing.com/search?q=test%20query'
      )
      expect(navigationService.createSearchUrl('test query', 'duckduckgo')).toBe(
        'https://duckduckgo.com/?q=test%20query'
      )
    })
  })

  describe('Suggestion Generation', () => {
    beforeEach(() => {
      // Set up some test data
      navigationService.addToHistory('https://example.com', 'Example Site', 'favicon.ico')
      navigationService.addToHistory('https://test.com', 'Test Site')
      navigationService.addBookmark('https://bookmark.com', 'Bookmarked Site', '', 'Work')
    })

    it('generates URL suggestion for valid URLs', () => {
      const suggestions = navigationService.generateSuggestions('example.com')
      
      const urlSuggestion = suggestions.find(s => s.type === 'url')
      expect(urlSuggestion).toBeDefined()
      expect(urlSuggestion?.url).toBe('https://example.com')
    })

    it('generates search suggestion', () => {
      const suggestions = navigationService.generateSuggestions('test query')
      
      const searchSuggestion = suggestions.find(s => s.type === 'search')
      expect(searchSuggestion).toBeDefined()
      expect(searchSuggestion?.text).toBe('test query')
      expect(searchSuggestion?.url).toBe('https://www.google.com/search?q=test%20query')
    })

    it('includes history suggestions', () => {
      const suggestions = navigationService.generateSuggestions('example')
      
      const historySuggestion = suggestions.find(s => s.type === 'history')
      expect(historySuggestion).toBeDefined()
      expect(historySuggestion?.url).toBe('https://example.com')
    })

    it('includes bookmark suggestions', () => {
      const suggestions = navigationService.generateSuggestions('bookmark')
      
      const bookmarkSuggestion = suggestions.find(s => s.type === 'bookmark')
      expect(bookmarkSuggestion).toBeDefined()
      expect(bookmarkSuggestion?.url).toBe('https://bookmark.com')
    })

    it('includes tab suggestions', () => {
      const mockTabs = [
        {
          id: 'tab1',
          title: 'Open Tab Example',
          url: 'https://opentab.com',
          favicon: 'tab-favicon.ico'
        }
      ]
      
      const suggestions = navigationService.generateSuggestions('open', mockTabs)
      
      const tabSuggestion = suggestions.find(s => s.type === 'tab')
      expect(tabSuggestion).toBeDefined()
      expect(tabSuggestion?.url).toBe('https://opentab.com')
    })

    it('sorts suggestions by score', () => {
      const suggestions = navigationService.generateSuggestions('example.com')
      
      // URL suggestions should have higher score than search
      const urlSuggestion = suggestions.find(s => s.type === 'url')
      const searchSuggestion = suggestions.find(s => s.type === 'search')
      
      expect(urlSuggestion?.score).toBeGreaterThan(searchSuggestion?.score || 0)
    })

    it('limits number of suggestions', () => {
      // Add many history items
      for (let i = 0; i < 20; i++) {
        navigationService.addToHistory(`https://site${i}.com`, `Site ${i}`)
      }
      
      const suggestions = navigationService.generateSuggestions('site')
      expect(suggestions.length).toBeLessThanOrEqual(8)
    })

    it('returns empty array for empty query', () => {
      const suggestions = navigationService.generateSuggestions('')
      expect(suggestions).toHaveLength(0)
    })
  })

  describe('Persistence', () => {
    it('saves history to localStorage', () => {
      navigationService.addToHistory('https://example.com', 'Example Site')
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'navigation_history',
        expect.stringContaining('https://example.com')
      )
    })

    it('saves bookmarks to localStorage', () => {
      navigationService.addBookmark('https://example.com', 'Example Site')
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'navigation_bookmarks',
        expect.stringContaining('https://example.com')
      )
    })
  })
})