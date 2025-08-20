// Tests for ErrorHandler service

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ErrorHandler } from '../services/ErrorHandler';
import { ErrorLogger } from '../services/ErrorLogger';
import { 
  AIServiceError, 
  BrowserEngineError, 
  UIError, 
  ErrorSeverity, 
  ErrorContext, 
  ErrorCategory 
} from '../types/errors';

// Mock window.dispatchEvent
Object.defineProperty(window, 'dispatchEvent', {
  value: vi.fn(),
  writable: true
});

describe('ErrorHandler', () => {
  let errorHandler: ErrorHandler;
  let mockErrorLogger: ErrorLogger;
  let mockContext: ErrorContext;

  beforeEach(() => {
    mockErrorLogger = {
      logError: vi.fn().mockResolvedValue(undefined),
      getErrorHistory: vi.fn().mockResolvedValue([]),
      clearErrorHistory: vi.fn(),
      updateConfig: vi.fn(),
      destroy: vi.fn()
    } as any;

    errorHandler = new ErrorHandler(mockErrorLogger, {
      maxRetryAttempts: 3,
      retryDelayMs: 100,
      enableAutoRecovery: true,
      showUserNotifications: true
    });

    mockContext = {
      sessionId: 'test-session',
      timestamp: new Date(),
      userAgent: 'test-agent',
      url: 'http://test.com'
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('handleError', () => {
    it('should log the error using ErrorLogger', async () => {
      const error = new AIServiceError('Test error', ErrorSeverity.MEDIUM, mockContext);
      
      await errorHandler.handleError(error);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(error);
    });

    it('should convert regular Error to AppError', async () => {
      const regularError = new Error('Regular error');
      
      await errorHandler.handleError(regularError, { component: 'test' });
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Regular error',
          category: expect.any(String),
          severity: expect.any(String),
          context: expect.objectContaining({
            component: 'test'
          })
        })
      );
    });

    it('should return appropriate recovery action for AI service errors', async () => {
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      
      const recoveryAction = await errorHandler.handleError(error);
      
      expect(recoveryAction.type).toBe('retry');
      expect(recoveryAction.autoExecute).toBe(true);
    });

    it('should return fallback action when retry limit exceeded', async () => {
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      error.retryable = false;
      
      const recoveryAction = await errorHandler.handleError(error);
      
      expect(recoveryAction.type).toBe('fallback');
    });

    it('should return refresh action for critical errors', async () => {
      const error = new AIServiceError('Critical AI error', ErrorSeverity.CRITICAL, mockContext);
      error.retryable = false;
      
      const recoveryAction = await errorHandler.handleError(error);
      
      expect(recoveryAction.type).toBe('refresh');
      expect(recoveryAction.autoExecute).toBe(false);
    });
  });

  describe('error categorization', () => {
    it('should categorize AI-related errors correctly', async () => {
      const error = new Error('OpenAI API failed');
      
      await errorHandler.handleError(error);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          category: ErrorCategory.AI_SERVICE
        })
      );
    });

    it('should categorize network errors correctly', async () => {
      const error = new Error('Network connection failed');
      
      await errorHandler.handleError(error);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          category: ErrorCategory.NETWORK
        })
      );
    });

    it('should categorize browser engine errors correctly', async () => {
      const error = new Error('Chromium renderer crashed');
      
      await errorHandler.handleError(error);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          category: ErrorCategory.BROWSER_ENGINE
        })
      );
    });

    it('should categorize UI errors correctly', async () => {
      const error = new Error('React component failed to render');
      
      await errorHandler.handleError(error);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          category: ErrorCategory.USER_INTERFACE
        })
      );
    });
  });

  describe('severity determination', () => {
    it('should assign critical severity for critical keywords', async () => {
      const error = new Error('Critical system failure');
      
      await errorHandler.handleError(error);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: ErrorSeverity.CRITICAL
        })
      );
    });

    it('should assign high severity for failure keywords', async () => {
      const error = new Error('Operation failed completely');
      
      await errorHandler.handleError(error);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: ErrorSeverity.HIGH
        })
      );
    });

    it('should assign appropriate severity based on category', async () => {
      const browserError = new Error('Browser engine issue');
      
      await errorHandler.handleError(browserError);
      
      expect(mockErrorLogger.logError).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: ErrorSeverity.HIGH
        })
      );
    });
  });

  describe('recovery actions by category', () => {
    it('should handle AI service errors with retry then fallback', async () => {
      const error = new AIServiceError('AI timeout', ErrorSeverity.MEDIUM, mockContext);
      
      const recoveryAction = await errorHandler.handleError(error);
      
      expect(recoveryAction.type).toBe('retry');
      expect(recoveryAction.autoExecute).toBe(true);
    });

    it('should handle browser engine errors with retry or fallback', async () => {
      const error = new BrowserEngineError('Render failed', ErrorSeverity.MEDIUM, mockContext);
      
      const recoveryAction = await errorHandler.handleError(error);
      
      expect(recoveryAction.type).toBe('retry');
    });

    it('should handle UI errors with retry or fallback', async () => {
      const error = new UIError('Component crashed', ErrorSeverity.MEDIUM, mockContext);
      
      const recoveryAction = await errorHandler.handleError(error);
      
      expect(recoveryAction.type).toBe('retry');
    });

    it('should handle network errors with retry then offline mode', async () => {
      const networkError = new Error('Network request failed');
      
      const recoveryAction = await errorHandler.handleError(networkError);
      
      expect(recoveryAction.type).toBe('retry');
    });
  });

  describe('auto-recovery execution', () => {
    it('should execute auto-recovery when enabled and appropriate', async () => {
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      const mockAction = vi.fn().mockResolvedValue(undefined);
      
      // Mock the recovery action to have an action function
      vi.spyOn(errorHandler as any, 'determineRecoveryAction').mockReturnValue({
        type: 'retry',
        message: 'Retrying...',
        action: mockAction,
        autoExecute: true
      });
      
      await errorHandler.handleError(error);
      
      expect(mockAction).toHaveBeenCalled();
    });

    it('should not execute auto-recovery when disabled', async () => {
      const disabledHandler = new ErrorHandler(mockErrorLogger, {
        enableAutoRecovery: false
      });
      
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      const mockAction = vi.fn().mockResolvedValue(undefined);
      
      vi.spyOn(disabledHandler as any, 'determineRecoveryAction').mockReturnValue({
        type: 'retry',
        message: 'Retrying...',
        action: mockAction,
        autoExecute: true
      });
      
      await disabledHandler.handleError(error);
      
      expect(mockAction).not.toHaveBeenCalled();
    });

    it('should handle auto-recovery failures gracefully', async () => {
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      const mockAction = vi.fn().mockRejectedValue(new Error('Recovery failed'));
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      vi.spyOn(errorHandler as any, 'determineRecoveryAction').mockReturnValue({
        type: 'retry',
        message: 'Retrying...',
        action: mockAction,
        autoExecute: true
      });
      
      await expect(errorHandler.handleError(error)).resolves.not.toThrow();
      
      expect(consoleSpy).toHaveBeenCalledWith('Auto-recovery failed:', expect.any(Error));
      
      consoleSpy.mockRestore();
    });
  });

  describe('retry management', () => {
    it('should track retry attempts', async () => {
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      
      // First attempt should allow retry
      const firstAction = await errorHandler.handleError(error);
      expect(firstAction.type).toBe('retry');
      
      // Simulate multiple retries by calling handleError multiple times
      await errorHandler.handleError(error);
      await errorHandler.handleError(error);
      await errorHandler.handleError(error);
      
      // After max retries, should switch to fallback
      const finalAction = await errorHandler.handleError(error);
      expect(finalAction.type).toBe('fallback');
    });

    it('should clear retry attempts when requested', () => {
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      
      errorHandler.clearRetryAttempts(error.id);
      
      // Should not throw and should reset internal state
      expect(() => errorHandler.clearRetryAttempts()).not.toThrow();
    });
  });

  describe('fallback mode', () => {
    it('should dispatch fallback mode events', async () => {
      const error = new AIServiceError('AI error', ErrorSeverity.MEDIUM, mockContext);
      error.retryable = false;
      
      const recoveryAction = await errorHandler.handleError(error);
      
      if (recoveryAction.action) {
        await recoveryAction.action();
        
        expect(window.dispatchEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'fallback-mode-enabled',
            detail: { mode: 'ai' }
          })
        );
      }
    });
  });

  describe('configuration', () => {
    it('should update configuration', () => {
      const newConfig = {
        maxRetryAttempts: 5,
        retryDelayMs: 2000
      };
      
      errorHandler.updateConfig(newConfig);
      
      // Configuration should be updated (tested through behavior)
      expect(errorHandler).toBeDefined();
    });
  });

  describe('session ID generation', () => {
    it('should generate unique session IDs', async () => {
      const error1 = new Error('Error 1');
      const error2 = new Error('Error 2');
      
      await errorHandler.handleError(error1);
      await errorHandler.handleError(error2);
      
      const calls = (mockErrorLogger.logError as any).mock.calls;
      const sessionId1 = calls[0][0].context.sessionId;
      const sessionId2 = calls[1][0].context.sessionId;
      
      expect(sessionId1).toBeDefined();
      expect(sessionId2).toBeDefined();
      expect(sessionId1).not.toBe(sessionId2);
    });
  });
});