import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { LocalAIProcessor } from '../services/LocalAIProcessor';
import { AIProcessingContext, UserTaskPreferences } from '../types/doAgent';

describe('LocalAIProcessor', () => {
  let processor: LocalAIProcessor;
  let mockContext: AIProcessingContext;

  beforeEach(async () => {
    processor = new LocalAIProcessor();
    await processor.initialize();

    mockContext = {
      currentUrl: 'https://example.com',
      pageContent: '<html><body><form><input name="email" type="email"></form></body></html>',
      userHistory: [],
      preferences: {
        autoConfirmSafeTasks: false,
        privacyLevel: 'balanced',
        allowedDomains: ['example.com'],
        blockedActions: []
      }
    };
  });

  afterEach(async () => {
    await processor.cleanup();
  });

  describe('initialization', () => {
    it('should initialize successfully', async () => {
      const newProcessor = new LocalAIProcessor();
      await newProcessor.initialize();
      expect(newProcessor.getInitializationStatus()).toBe(true);
      await newProcessor.cleanup();
    });

    it('should handle initialization errors gracefully', async () => {
      const newProcessor = new LocalAIProcessor();
      // Mock console.error to avoid noise in tests
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      // Force an error by trying to initialize twice
      await newProcessor.initialize();
      await expect(newProcessor.initialize()).resolves.not.toThrow();
      
      consoleSpy.mockRestore();
      await newProcessor.cleanup();
    });
  });

  describe('parseTaskInstructions', () => {
    it('should parse navigation instructions', async () => {
      const userInput = 'navigate to google.com';
      const result = await processor.parseTaskInstructions(userInput, mockContext);

      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].type).toBe('navigation');
      expect(result.instructions[0].description).toContain(userInput);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should parse form filling instructions', async () => {
      const userInput = 'fill the login form';
      const result = await processor.parseTaskInstructions(userInput, mockContext);

      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].type).toBe('form_fill');
      expect(result.instructions[0].requiresConfirmation).toBe(true);
    });

    it('should parse search instructions', async () => {
      const userInput = 'search for artificial intelligence';
      const result = await processor.parseTaskInstructions(userInput, mockContext);

      expect(result.instructions).toHaveLength(1);
      expect(result.instructions[0].type).toBe('search');
      expect(result.instructions[0].requiresConfirmation).toBe(false);
    });

    it('should handle multiple instruction types', async () => {
      const userInput = 'navigate to google.com and search for AI';
      const result = await processor.parseTaskInstructions(userInput, mockContext);

      expect(result.instructions.length).toBeGreaterThanOrEqual(1);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should return empty instructions for unclear input', async () => {
      const userInput = 'xyz abc random words';
      const result = await processor.parseTaskInstructions(userInput, mockContext);

      expect(result.instructions).toHaveLength(0);
      expect(result.confidence).toBe(0);
      expect(result.requiresUserInput).toBe(true);
    });

    it('should handle errors gracefully', async () => {
      const userInput = 'test input';
      // Create a context that might cause issues
      const badContext = { ...mockContext, pageContent: null as any };
      
      const result = await processor.parseTaskInstructions(userInput, badContext);
      
      expect(result.instructions).toHaveLength(0);
      expect(result.confidence).toBe(0);
      expect(result.suggestedActions).toContain('Please rephrase your request');
    });
  });

  describe('confidence calculation', () => {
    it('should return higher confidence for recognized keywords', async () => {
      const highConfidenceInput = 'navigate to website and click button';
      const lowConfidenceInput = 'xyz random unknown words';

      const highResult = await processor.parseTaskInstructions(highConfidenceInput, mockContext);
      const lowResult = await processor.parseTaskInstructions(lowConfidenceInput, mockContext);

      expect(highResult.confidence).toBeGreaterThan(lowResult.confidence);
    });

    it('should cap confidence at 0.9', async () => {
      const perfectInput = 'navigate click fill search find';
      const result = await processor.parseTaskInstructions(perfectInput, mockContext);

      expect(result.confidence).toBeLessThanOrEqual(0.9);
    });
  });

  describe('privacy and confirmation requirements', () => {
    it('should require confirmation for sensitive actions', async () => {
      const sensitiveInput = 'submit the purchase form';
      const result = await processor.parseTaskInstructions(sensitiveInput, mockContext);

      expect(result.instructions[0]?.requiresConfirmation).toBe(true);
    });

    it('should respect strict privacy settings', async () => {
      const strictContext = {
        ...mockContext,
        preferences: { ...mockContext.preferences, privacyLevel: 'strict' as const }
      };

      const userInput = 'navigate to example.com';
      const result = await processor.parseTaskInstructions(userInput, strictContext);

      expect(result.instructions[0]?.requiresConfirmation).toBe(true);
    });

    it('should allow auto-confirmation for safe tasks in open mode', async () => {
      const openContext = {
        ...mockContext,
        preferences: { 
          ...mockContext.preferences, 
          privacyLevel: 'open' as const,
          autoConfirmSafeTasks: true
        }
      };

      const userInput = 'navigate to example.com';
      const result = await processor.parseTaskInstructions(userInput, openContext);

      expect(result.instructions[0]?.requiresConfirmation).toBe(false);
    });
  });

  describe('context processing', () => {
    it('should extract page information correctly', async () => {
      const pageContent = `
        <html>
          <head><title>Test Page</title></head>
          <body>
            <form>
              <input name="username" type="text">
              <input name="password" type="password">
              <button type="submit">Login</button>
            </form>
            <a href="/search">Search</a>
          </body>
        </html>
      `;

      const context = await processor.processTaskContext(pageContent, []);

      expect(context.hasForm).toBe(true);
      expect(context.hasButtons).toBe(true);
      expect(context.hasLinks).toBe(true);
      expect(context.pageTitle).toBe('Test Page');
      expect(context.formFields).toHaveLength(2);
    });

    it('should handle malformed HTML gracefully', async () => {
      const malformedContent = '<html><body><form><input name="test"</body>';
      
      const context = await processor.processTaskContext(malformedContent, []);
      
      expect(context).toBeDefined();
      expect(context.pageTitle).toBe('Unknown Page');
    });
  });

  describe('suggested actions', () => {
    it('should provide relevant suggestions based on context', async () => {
      const googleContext = {
        ...mockContext,
        currentUrl: 'https://google.com'
      };

      const userInput = 'help me';
      const result = await processor.parseTaskInstructions(userInput, googleContext);

      expect(result.suggestedActions).toContain('Search for something');
      expect(result.suggestedActions).toContain('Navigate to a specific website');
    });

    it('should suggest form filling when forms are present', async () => {
      const formContext = {
        ...mockContext,
        pageContent: '<html><body><form><input type="text"></form></body></html>'
      };

      const userInput = 'what can I do?';
      const result = await processor.parseTaskInstructions(userInput, formContext);

      expect(result.suggestedActions).toContain('Fill out the form on this page');
    });
  });
});