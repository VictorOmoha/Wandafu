import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MakeAgentService } from '../services/MakeAgentService';
import { CloudAIService } from '../services/CloudAIService';
import { OfflineFallbackService } from '../services/OfflineFallbackService';
import { DesignStyle, GameParameters, GeneratedContent } from '../types/ai';

// Mock the services
vi.mock('../services/CloudAIService');
vi.mock('../services/OfflineFallbackService');

// Mock URL.createObjectURL and URL.revokeObjectURL
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

// Mock canvas
const mockCanvasContext = {
  fillStyle: '',
  fillRect: vi.fn(),
  fillText: vi.fn(),
  font: '',
  textAlign: '',
  toDataURL: vi.fn(() => 'data:image/png;base64,mock-thumbnail')
};

const mockCanvas = {
  width: 300,
  height: 200,
  getContext: vi.fn(() => mockCanvasContext)
};

// Mock document.createElement
Object.defineProperty(global, 'document', {
  value: {
    createElement: vi.fn((tagName) => {
      if (tagName === 'canvas') {
        return mockCanvas;
      }
      return {};
    })
  },
  writable: true
});

describe('MakeAgentService', () => {
  let service: MakeAgentService;
  let mockCloudService: any;
  let mockOfflineService: any;

  const mockConfig = {
    openaiApiKey: 'test-key',
    baseUrl: 'https://api.test.com',
    enableOfflineFallback: true,
    preferOfflineForSimpleRequests: false
  };

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();

    // Reset canvas context mock
    mockCanvasContext.toDataURL.mockReturnValue('data:image/png;base64,mock-thumbnail');
    mockCanvas.getContext.mockReturnValue(mockCanvasContext);

    // Create mock instances
    mockCloudService = {
      generateWebsite: vi.fn(),
      generateGame: vi.fn(),
      generateContent: vi.fn(),
      isOnline: vi.fn(() => true),
      testConnection: vi.fn(() => Promise.resolve(true))
    };

    mockOfflineService = {
      generateOfflineWebsite: vi.fn(),
      generateOfflineGame: vi.fn(),
      generateOfflineContent: vi.fn(),
      isAvailable: vi.fn(() => true),
      getAvailableTemplates: vi.fn(() => [])
    };

    // Mock constructors
    (CloudAIService as any).mockImplementation(() => mockCloudService);
    (OfflineFallbackService as any).mockImplementation(() => mockOfflineService);

    service = new MakeAgentService(mockConfig);
  });

  describe('generateWebsite', () => {
    const mockStyle: DesignStyle = {
      theme: 'modern',
      colorScheme: 'dark',
      layout: 'single-page',
      animations: true,
      responsive: true
    };

    const mockGeneratedContent: GeneratedContent = {
      id: 'test-website-1',
      type: 'website',
      content: '<html><body><h1>Test</h1></body></html>',
      styles: 'body { margin: 0; }',
      scripts: 'console.log("test");',
      metadata: {
        title: 'Test Website',
        description: 'A test website',
        createdAt: new Date()
      }
    };

    it('should use cloud service when online and successful', async () => {
      mockCloudService.generateWebsite.mockResolvedValue({
        success: true,
        data: mockGeneratedContent
      });

      const result = await service.generateWebsite('Create a modern website', mockStyle);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockGeneratedContent);
      expect(mockCloudService.generateWebsite).toHaveBeenCalledWith(
        'Create a modern website',
        mockStyle
      );
      expect(mockOfflineService.generateOfflineWebsite).not.toHaveBeenCalled();
    });

    it('should fallback to offline when cloud fails', async () => {
      mockCloudService.generateWebsite.mockResolvedValue({
        success: false,
        error: 'API error'
      });

      mockOfflineService.generateOfflineWebsite.mockReturnValue(mockGeneratedContent);

      const result = await service.generateWebsite('Create a website', mockStyle);

      expect(result.success).toBe(true);
      expect(result.data?.metadata.tags).toContain('fallback');
      expect(mockCloudService.generateWebsite).toHaveBeenCalled();
      expect(mockOfflineService.generateOfflineWebsite).toHaveBeenCalledWith(
        'Create a website',
        mockStyle
      );
    });

    it('should use offline first for simple requests when configured', async () => {
      const simpleService = new MakeAgentService({
        ...mockConfig,
        preferOfflineForSimpleRequests: true
      });

      mockOfflineService.generateOfflineWebsite.mockReturnValue(mockGeneratedContent);

      const result = await simpleService.generateWebsite('basic website', mockStyle);

      expect(result.success).toBe(true);
      expect(mockOfflineService.generateOfflineWebsite).toHaveBeenCalled();
      expect(mockCloudService.generateWebsite).not.toHaveBeenCalled();
    });

    it('should use offline first when useOfflineFirst option is set', async () => {
      mockOfflineService.generateOfflineWebsite.mockReturnValue(mockGeneratedContent);

      const result = await service.generateWebsite(
        'Create a website',
        mockStyle,
        { useOfflineFirst: true }
      );

      expect(result.success).toBe(true);
      expect(mockOfflineService.generateOfflineWebsite).toHaveBeenCalled();
      expect(mockCloudService.generateWebsite).not.toHaveBeenCalled();
    });

    it('should handle offline service failure', async () => {
      mockCloudService.isOnline.mockReturnValue(false);
      mockOfflineService.generateOfflineWebsite.mockImplementation(() => {
        throw new Error('Offline generation failed');
      });

      const result = await service.generateWebsite('Create a website', mockStyle);

      expect(result.success).toBe(false);
      expect(result.error).toContain('No internet connection and offline generation unavailable');
    });

    it('should handle disabled offline fallback', async () => {
      const noFallbackService = new MakeAgentService({
        ...mockConfig,
        enableOfflineFallback: false
      });

      mockCloudService.isOnline.mockReturnValue(false);

      const result = await noFallbackService.generateWebsite('Create a website', mockStyle);

      expect(result.success).toBe(false);
      expect(result.error).toContain('offline fallback disabled');
    });
  });

  describe('generateGame', () => {
    const mockParameters: GameParameters = {
      genre: 'puzzle',
      difficulty: 'medium',
      multiplayer: false,
      duration: 'short',
      controls: 'mouse'
    };

    const mockGameContent: GeneratedContent = {
      id: 'test-game-1',
      type: 'game',
      content: '<canvas id="game"></canvas>',
      styles: 'canvas { border: 1px solid black; }',
      scripts: 'const canvas = document.getElementById("game");',
      metadata: {
        title: 'Puzzle Game',
        description: 'A fun puzzle game',
        createdAt: new Date()
      }
    };

    it('should use cloud service for game generation', async () => {
      mockCloudService.generateGame.mockResolvedValue({
        success: true,
        data: mockGameContent
      });

      const result = await service.generateGame('puzzle', mockParameters);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockGameContent);
      expect(mockCloudService.generateGame).toHaveBeenCalledWith('puzzle', mockParameters);
    });

    it('should fallback to offline for game generation', async () => {
      mockCloudService.generateGame.mockResolvedValue({
        success: false,
        error: 'Network error'
      });

      mockOfflineService.generateOfflineGame.mockReturnValue(mockGameContent);

      const result = await service.generateGame('puzzle', mockParameters);

      expect(result.success).toBe(true);
      expect(result.data?.metadata.tags).toContain('fallback');
      expect(mockOfflineService.generateOfflineGame).toHaveBeenCalledWith('puzzle', mockParameters);
    });

    it('should use offline first for simple game requests', async () => {
      const simpleService = new MakeAgentService({
        ...mockConfig,
        preferOfflineForSimpleRequests: true
      });

      mockOfflineService.generateOfflineGame.mockReturnValue(mockGameContent);

      const result = await simpleService.generateGame('simple game', mockParameters);

      expect(result.success).toBe(true);
      expect(mockOfflineService.generateOfflineGame).toHaveBeenCalled();
      expect(mockCloudService.generateGame).not.toHaveBeenCalled();
    });
  });

  describe('generateContent', () => {
    const mockComponentContent: GeneratedContent = {
      id: 'test-component-1',
      type: 'component',
      content: '<div class="component">Test Component</div>',
      metadata: {
        title: 'Test Component',
        description: 'A test component',
        createdAt: new Date()
      }
    };

    it('should generate generic content using cloud service', async () => {
      mockCloudService.generateContent.mockResolvedValue({
        success: true,
        data: mockComponentContent
      });

      const result = await service.generateContent('component', { type: 'button' });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockComponentContent);
      expect(mockCloudService.generateContent).toHaveBeenCalledWith('component', { type: 'button' });
    });

    it('should fallback to offline for content generation', async () => {
      mockCloudService.generateContent.mockResolvedValue({
        success: false,
        error: 'Service unavailable'
      });

      mockOfflineService.generateOfflineContent.mockReturnValue(mockComponentContent);

      const result = await service.generateContent('component', { type: 'button' });

      expect(result.success).toBe(true);
      expect(result.data?.metadata.tags).toContain('fallback');
      expect(mockOfflineService.generateOfflineContent).toHaveBeenCalledWith('component', { type: 'button' });
    });
  });

  describe('previewContent', () => {
    const mockContent: GeneratedContent = {
      id: 'test-content-1',
      type: 'website',
      content: '<h1>Test Content</h1>',
      styles: 'h1 { color: blue; }',
      scripts: 'console.log("preview");',
      metadata: {
        title: 'Test Content',
        description: 'Test content for preview',
        createdAt: new Date()
      }
    };

    it('should create preview data with blob URL', async () => {
      const result = await service.previewContent(mockContent);

      expect(result.id).toBe('preview-test-content-1');
      expect(result.previewUrl).toBe('blob:mock-url');
      expect(result.isInteractive).toBe(true); // has scripts
      expect(result.thumbnail).toBe('data:image/png;base64,mock-thumbnail');
      expect(global.URL.createObjectURL).toHaveBeenCalled();
    });

    it('should handle game content as interactive', async () => {
      const gameContent = { ...mockContent, type: 'game' as const };
      const result = await service.previewContent(gameContent);

      expect(result.isInteractive).toBe(true);
    });

    it('should handle content without scripts as non-interactive', async () => {
      const staticContent = { ...mockContent, scripts: undefined };
      const result = await service.previewContent(staticContent);

      expect(result.isInteractive).toBe(false);
    });

    it('should handle thumbnail generation failure gracefully', async () => {
      const failingCanvasContext = {
        fillStyle: '',
        fillRect: vi.fn(),
        fillText: vi.fn(),
        font: '',
        textAlign: '',
        toDataURL: vi.fn(() => { throw new Error('Canvas error'); })
      };
      mockCanvas.getContext.mockReturnValueOnce(failingCanvasContext);

      const result = await service.previewContent(mockContent);

      expect(result.thumbnail).toBeUndefined();
      expect(result.previewUrl).toBe('blob:mock-url');
    });
  });

  describe('utility methods', () => {
    it('should check online status', () => {
      expect(service.isOnline()).toBe(true);
      expect(mockCloudService.isOnline).toHaveBeenCalled();
    });

    it('should test cloud connection', async () => {
      const result = await service.testCloudConnection();
      expect(result).toBe(true);
      expect(mockCloudService.testConnection).toHaveBeenCalled();
    });

    it('should check offline availability', () => {
      expect(service.isOfflineAvailable()).toBe(true);
      expect(mockOfflineService.isAvailable).toHaveBeenCalled();
    });

    it('should get offline templates', () => {
      const mockTemplates = [{ type: 'website', template: 'test', customizable: true }];
      mockOfflineService.getAvailableTemplates.mockReturnValue(mockTemplates);

      const result = service.getOfflineTemplates('website');
      expect(result).toEqual(mockTemplates);
      expect(mockOfflineService.getAvailableTemplates).toHaveBeenCalledWith('website');
    });

    it('should update configuration', () => {
      const newConfig = { openaiApiKey: 'new-key', enableOfflineFallback: false };
      service.updateConfig(newConfig);

      // Verify that CloudAIService constructor was called again with new config
      expect(CloudAIService).toHaveBeenCalledTimes(2); // Initial + update
    });

    it('should cleanup preview URLs', () => {
      const previewData = {
        id: 'test-preview',
        previewUrl: 'blob:test-url',
        isInteractive: false
      };

      service.cleanupPreview(previewData);
      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-url');
    });

    it('should not cleanup non-blob URLs', () => {
      const previewData = {
        id: 'test-preview',
        previewUrl: 'https://example.com',
        isInteractive: false
      };

      service.cleanupPreview(previewData);
      expect(global.URL.revokeObjectURL).not.toHaveBeenCalled();
    });
  });

  describe('offline-first heuristics', () => {
    it('should identify simple requests by keywords', async () => {
      const simpleService = new MakeAgentService({
        ...mockConfig,
        preferOfflineForSimpleRequests: true
      });

      mockOfflineService.generateOfflineWebsite.mockReturnValue({
        id: 'test',
        type: 'website',
        content: 'test',
        metadata: { title: 'test', description: 'test', createdAt: new Date() }
      });

      const simplePrompts = [
        'basic website',
        'simple template',
        'minimal design',
        'hello world site',
        'demo page'
      ];

      for (const prompt of simplePrompts) {
        await simpleService.generateWebsite(prompt, {
          theme: 'modern',
          colorScheme: 'light',
          layout: 'single-page',
          animations: false,
          responsive: true
        });
      }

      expect(mockOfflineService.generateOfflineWebsite).toHaveBeenCalledTimes(simplePrompts.length);
      expect(mockCloudService.generateWebsite).not.toHaveBeenCalled();
    });

    it('should identify simple requests by length', async () => {
      const simpleService = new MakeAgentService({
        ...mockConfig,
        preferOfflineForSimpleRequests: true
      });

      mockOfflineService.generateOfflineWebsite.mockReturnValue({
        id: 'test',
        type: 'website',
        content: 'test',
        metadata: { title: 'test', description: 'test', createdAt: new Date() }
      });

      await simpleService.generateWebsite('short', {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: false,
        responsive: true
      });

      expect(mockOfflineService.generateOfflineWebsite).toHaveBeenCalled();
      expect(mockCloudService.generateWebsite).not.toHaveBeenCalled();
    });

    it('should use cloud for complex requests', async () => {
      const simpleService = new MakeAgentService({
        ...mockConfig,
        preferOfflineForSimpleRequests: true
      });

      mockCloudService.generateWebsite.mockResolvedValue({
        success: true,
        data: {
          id: 'test',
          type: 'website',
          content: 'test',
          metadata: { title: 'test', description: 'test', createdAt: new Date() }
        }
      });

      await simpleService.generateWebsite(
        'Create a complex e-commerce website with advanced features, user authentication, payment processing, and inventory management',
        {
          theme: 'modern',
          colorScheme: 'light',
          layout: 'multi-page',
          animations: true,
          responsive: true
        }
      );

      expect(mockCloudService.generateWebsite).toHaveBeenCalled();
      expect(mockOfflineService.generateOfflineWebsite).not.toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle both cloud and offline failures', async () => {
      mockCloudService.generateWebsite.mockResolvedValue({
        success: false,
        error: 'Cloud service error'
      });

      mockOfflineService.generateOfflineWebsite.mockImplementation(() => {
        throw new Error('Offline service error');
      });

      const result = await service.generateWebsite('test', {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      });

      expect(result.success).toBe(false);
      expect(mockCloudService.generateWebsite).toHaveBeenCalled();
      expect(mockOfflineService.generateOfflineWebsite).toHaveBeenCalled();
    });

    it('should handle offline-first failure with cloud fallback', async () => {
      mockOfflineService.generateOfflineWebsite.mockImplementation(() => {
        throw new Error('Offline failed');
      });

      mockCloudService.generateWebsite.mockResolvedValue({
        success: true,
        data: {
          id: 'test',
          type: 'website',
          content: 'test',
          metadata: { title: 'test', description: 'test', createdAt: new Date() }
        }
      });

      const result = await service.generateWebsite(
        'test',
        { theme: 'modern', colorScheme: 'light', layout: 'single-page', animations: true, responsive: true },
        { useOfflineFirst: true }
      );

      expect(result.success).toBe(true);
      expect(mockOfflineService.generateOfflineWebsite).toHaveBeenCalled();
      expect(mockCloudService.generateWebsite).toHaveBeenCalled();
    });
  });
});