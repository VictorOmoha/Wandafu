import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CloudAIService } from '../services/CloudAIService';
import { DesignStyle, GameParameters } from '../types/ai';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock navigator.onLine
Object.defineProperty(navigator, 'onLine', {
  writable: true,
  value: true
});

describe('CloudAIService', () => {
  let service: CloudAIService;
  const mockConfig = {
    openaiApiKey: 'test-api-key',
    baseUrl: 'https://api.test.com',
    timeout: 5000,
    maxRetries: 2
  };

  beforeEach(() => {
    service = new CloudAIService(mockConfig);
    mockFetch.mockClear();
    vi.clearAllTimers();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('generateWebsite', () => {
    it('should successfully generate a website', async () => {
      const mockResponse = {
        html: '<html><body><h1>Test Site</h1></body></html>',
        css: 'body { margin: 0; }',
        js: 'console.log("test");',
        title: 'Test Website',
        description: 'A test website'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
        headers: new Map()
      });

      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'dark',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const result = await service.generateWebsite('Create a modern website', style);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.type).toBe('website');
      expect(result.data?.content).toBe(mockResponse.html);
      expect(result.data?.styles).toBe(mockResponse.css);
      expect(result.data?.scripts).toBe(mockResponse.js);
      expect(result.data?.metadata.title).toBe('Test Website');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/generate/website',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-api-key'
          }),
          body: JSON.stringify({
            prompt: 'Create a modern website',
            style,
            type: 'website'
          })
        })
      );
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request'
      });

      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: false,
        responsive: true
      };

      const result = await service.generateWebsite('Invalid prompt', style);

      expect(result.success).toBe(false);
      expect(result.error).toContain('API error: 400');
    });

    it('should handle rate limiting with retry-after header', async () => {
      const headers = new Map();
      headers.set('Retry-After', '120');

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers
      });

      const style: DesignStyle = {
        theme: 'minimal',
        colorScheme: 'light',
        layout: 'blog',
        animations: false,
        responsive: true
      };

      const result = await service.generateWebsite('Test prompt', style);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Rate limited');
      expect(result.retryAfter).toBe(60);
    });
  });

  describe('generateGame', () => {
    it('should successfully generate a game', async () => {
      const mockResponse = {
        html: '<canvas id="game"></canvas>',
        css: 'canvas { border: 1px solid black; }',
        js: 'const canvas = document.getElementById("game");',
        title: 'Puzzle Game',
        description: 'A fun puzzle game'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const parameters: GameParameters = {
        genre: 'puzzle',
        difficulty: 'medium',
        multiplayer: false,
        duration: 'short',
        controls: 'mouse'
      };

      const result = await service.generateGame('puzzle', parameters);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.type).toBe('game');
      expect(result.data?.content).toBe(mockResponse.html);
      expect(result.data?.metadata.title).toBe('Puzzle Game');
    });

    it('should handle server errors with retry logic', async () => {
      // First call fails with server error
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      });

      // Second call succeeds
      const mockResponse = {
        html: '<div>Game</div>',
        css: 'div { color: red; }',
        js: 'console.log("game");',
        title: 'Arcade Game'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const parameters: GameParameters = {
        genre: 'arcade',
        difficulty: 'easy',
        multiplayer: false,
        duration: 'medium',
        controls: 'keyboard'
      };

      const resultPromise = service.generateGame('arcade', parameters);
      
      // Fast-forward through the retry delay
      vi.advanceTimersByTime(1000);
      
      const result = await resultPromise;

      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('generateContent', () => {
    it('should generate generic content', async () => {
      const mockResponse = {
        content: '<div>Custom content</div>',
        styles: 'div { padding: 10px; }',
        scripts: 'console.log("custom");',
        title: 'Custom Component'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse)
      });

      const result = await service.generateContent('component', { 
        type: 'button',
        style: 'modern' 
      });

      expect(result.success).toBe(true);
      expect(result.data?.type).toBe('component');
      expect(result.data?.content).toBe(mockResponse.content);
    });
  });

  describe('error handling and retries', () => {
    it('should retry on network errors with exponential backoff', async () => {
      // First two calls fail with network error
      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'));

      // Third call succeeds
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({
          html: '<div>Success</div>',
          title: 'Success'
        })
      });

      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const resultPromise = service.generateWebsite('Test', style);
      
      // Fast-forward through retry delays
      vi.advanceTimersByTime(1000); // First retry after 1s
      vi.advanceTimersByTime(2000); // Second retry after 2s
      
      const result = await resultPromise;

      expect(result.success).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(3);
    });

    it('should stop retrying after max attempts', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const resultPromise = service.generateWebsite('Test', style);
      
      // Fast-forward through all retry delays
      vi.advanceTimersByTime(10000);
      
      const result = await resultPromise;

      expect(result.success).toBe(false);
      expect(result.error).toContain('Maximum retry attempts exceeded');
      expect(mockFetch).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });

    it('should handle timeout errors', async () => {
      mockFetch.mockImplementation(() => 
        new Promise((resolve) => {
          // Never resolve to simulate timeout
        })
      );

      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const resultPromise = service.generateWebsite('Test', style);
      
      // Fast-forward past timeout
      vi.advanceTimersByTime(6000);
      
      const result = await resultPromise;

      expect(result.success).toBe(false);
      expect(result.error).toContain('Request timeout');
    });

    it('should not retry non-retryable errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        statusText: 'Unauthorized'
      });

      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const result = await service.generateWebsite('Test', style);

      expect(result.success).toBe(false);
      expect(result.error).toContain('API error: 401');
      expect(mockFetch).toHaveBeenCalledTimes(1); // No retries
    });
  });

  describe('connection utilities', () => {
    it('should check online status', () => {
      expect(service.isOnline()).toBe(true);
      
      Object.defineProperty(navigator, 'onLine', { value: false });
      expect(service.isOnline()).toBe(false);
    });

    it('should test connection to API', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200
      });

      const isConnected = await service.testConnection();
      expect(isConnected).toBe(true);

      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/health',
        expect.objectContaining({
          method: 'GET',
          timeout: 5000
        })
      );
    });

    it('should handle connection test failures', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection failed'));

      const isConnected = await service.testConnection();
      expect(isConnected).toBe(false);
    });
  });
});