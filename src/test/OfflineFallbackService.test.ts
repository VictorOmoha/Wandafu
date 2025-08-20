import { describe, it, expect, beforeEach } from 'vitest';
import { OfflineFallbackService } from '../services/OfflineFallbackService';
import { DesignStyle, GameParameters } from '../types/ai';

describe('OfflineFallbackService', () => {
  let service: OfflineFallbackService;

  beforeEach(() => {
    service = new OfflineFallbackService();
  });

  describe('generateOfflineWebsite', () => {
    it('should generate a website with basic template', () => {
      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'dark',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const result = service.generateOfflineWebsite('Create a portfolio website', style);

      expect(result.id).toMatch(/^offline-website-\d+$/);
      expect(result.type).toBe('website');
      expect(result.content).toContain('<!DOCTYPE html>');
      expect(result.content).toContain('<title>');
      expect(result.styles).toContain('body');
      expect(result.scripts).toContain('addEventListener');
      expect(result.metadata.title).toContain('Website');
      expect(result.metadata.tags).toContain('offline');
    });

    it('should extract title from prompt', () => {
      const style: DesignStyle = {
        theme: 'classic',
        colorScheme: 'light',
        layout: 'blog',
        animations: false,
        responsive: true
      };

      const result = service.generateOfflineWebsite('Create a website with title: My Amazing Blog', style);

      expect(result.metadata.title).toBe('My Amazing Blog');
      expect(result.content).toContain('My Amazing Blog');
    });

    it('should apply different theme styles', () => {
      const modernStyle: DesignStyle = {
        theme: 'modern',
        colorScheme: 'dark',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const classicStyle: DesignStyle = {
        theme: 'classic',
        colorScheme: 'light',
        layout: 'multi-page',
        animations: false,
        responsive: true
      };

      const modernResult = service.generateOfflineWebsite('Modern site', modernStyle);
      const classicResult = service.generateOfflineWebsite('Classic site', classicStyle);

      expect(modernResult.styles).toContain('linear-gradient');
      expect(classicResult.styles).toContain('#f4f4f4');
      expect(modernResult.content).toContain('class="modern"');
      expect(classicResult.content).toContain('class="classic"');
    });

    it('should handle futuristic theme', () => {
      const style: DesignStyle = {
        theme: 'futuristic',
        colorScheme: 'dark',
        layout: 'dashboard',
        animations: true,
        responsive: true
      };

      const result = service.generateOfflineWebsite('Futuristic dashboard', style);

      expect(result.styles).toContain('#0a0a0a');
      expect(result.styles).toContain('#00ff00');
      expect(result.styles).toContain('Courier New');
    });

    it('should handle retro theme', () => {
      const style: DesignStyle = {
        theme: 'retro',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const result = service.generateOfflineWebsite('Retro website', style);

      expect(result.styles).toContain('#ff6b6b');
      expect(result.styles).toContain('Comic Sans MS');
    });
  });

  describe('generateOfflineGame', () => {
    it('should generate a basic game template', () => {
      const parameters: GameParameters = {
        genre: 'puzzle',
        difficulty: 'medium',
        multiplayer: false,
        duration: 'short',
        controls: 'mouse'
      };

      const result = service.generateOfflineGame('puzzle', parameters);

      expect(result.id).toMatch(/^offline-game-\d+$/);
      expect(result.type).toBe('game');
      expect(result.content).toContain('<canvas id="game-canvas"');
      expect(result.content).toContain('puzzle');
      expect(result.content).toContain('medium');
      expect(result.content).toContain('mouse');
      expect(result.styles).toContain('#game-container');
      expect(result.scripts).toContain('gameLoop');
      expect(result.metadata.title).toContain('puzzle');
      expect(result.metadata.tags).toContain('game');
    });

    it('should customize game based on parameters', () => {
      const arcadeParams: GameParameters = {
        genre: 'arcade',
        difficulty: 'hard',
        multiplayer: true,
        duration: 'long',
        controls: 'keyboard'
      };

      const result = service.generateOfflineGame('arcade', arcadeParams);

      expect(result.content).toContain('arcade');
      expect(result.content).toContain('hard');
      expect(result.content).toContain('keyboard');
      expect(result.scripts).toContain('arcade Game Running');
    });

    it('should include game controls and scoring', () => {
      const parameters: GameParameters = {
        genre: 'strategy',
        difficulty: 'easy',
        multiplayer: false,
        duration: 'medium',
        controls: 'hybrid'
      };

      const result = service.generateOfflineGame('strategy', parameters);

      expect(result.content).toContain('start-btn');
      expect(result.content).toContain('pause-btn');
      expect(result.content).toContain('reset-btn');
      expect(result.content).toContain('score-value');
      expect(result.scripts).toContain('startGame');
      expect(result.scripts).toContain('pauseGame');
      expect(result.scripts).toContain('resetGame');
    });
  });

  describe('generateOfflineContent', () => {
    it('should generate component content', () => {
      const result = service.generateOfflineContent('component', { type: 'button' });

      expect(result.id).toMatch(/^offline-component-\d+$/);
      expect(result.type).toBe('component');
      expect(result.content).toContain('generated-component');
      expect(result.metadata.title).toBe('Offline component');
      expect(result.metadata.tags).toContain('component');
    });

    it('should handle different content types', () => {
      const scriptResult = service.generateOfflineContent('script', {});
      const styleResult = service.generateOfflineContent('style', {});

      expect(scriptResult.type).toBe('script');
      expect(styleResult.type).toBe('style');
    });

    it('should throw error for unavailable templates', () => {
      expect(() => {
        service.generateOfflineContent('unknown' as any, {});
      }).toThrow('No offline template available for type: unknown');
    });
  });

  describe('template management', () => {
    it('should always be available', () => {
      expect(service.isAvailable()).toBe(true);
    });

    it('should return available templates for content types', () => {
      const websiteTemplates = service.getAvailableTemplates('website');
      const gameTemplates = service.getAvailableTemplates('game');
      const componentTemplates = service.getAvailableTemplates('component');

      expect(websiteTemplates).toHaveLength(1);
      expect(gameTemplates).toHaveLength(1);
      expect(componentTemplates).toHaveLength(1);

      expect(websiteTemplates[0].type).toBe('website');
      expect(websiteTemplates[0].customizable).toBe(true);
    });

    it('should return empty array for unknown content types', () => {
      const unknownTemplates = service.getAvailableTemplates('unknown' as any);
      expect(unknownTemplates).toHaveLength(0);
    });
  });

  describe('content extraction', () => {
    it('should extract title from various prompt formats', () => {
      const prompts = [
        'Create a website with title: My Portfolio',
        'Make a site titled "Company Homepage"',
        'Build a website, title should be Personal Blog'
      ];

      prompts.forEach(prompt => {
        const style: DesignStyle = {
          theme: 'modern',
          colorScheme: 'light',
          layout: 'single-page',
          animations: true,
          responsive: true
        };

        const result = service.generateOfflineWebsite(prompt, style);
        expect(result.metadata.title).toBeTruthy();
        expect(result.metadata.title).not.toBe('Offline Generated Website');
      });
    });

    it('should use default title when none found', () => {
      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const result = service.generateOfflineWebsite('Create a simple website', style);
      expect(result.metadata.title).toBe('Offline Generated Website');
    });

    it('should generate consistent IDs', () => {
      const style: DesignStyle = {
        theme: 'modern',
        colorScheme: 'light',
        layout: 'single-page',
        animations: true,
        responsive: true
      };

      const result1 = service.generateOfflineWebsite('Test', style);
      const result2 = service.generateOfflineWebsite('Test', style);

      expect(result1.id).not.toBe(result2.id);
      expect(result1.id).toMatch(/^offline-website-\d+$/);
      expect(result2.id).toMatch(/^offline-website-\d+$/);
    });
  });
});