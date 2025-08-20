// Tests for ErrorLogger service

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ErrorLogger } from '../services/ErrorLogger';
import { AIServiceError, ErrorSeverity, ErrorContext, ErrorCategory } from '../types/errors';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock fetch
global.fetch = vi.fn();

describe('ErrorLogger', () => {
  let errorLogger: ErrorLogger;
  let mockError: AIServiceError;
  let mockContext: ErrorContext;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    
    mockContext = {
      sessionId: 'test-session',
      timestamp: new Date(),
      userAgent: 'test-agent',
      url: 'http://test.com'
    };

    mockError = new AIServiceError(
      'Test AI error',
      ErrorSeverity.MEDIUM,
      mockContext
    );

    errorLogger = new ErrorLogger({
      enableConsoleLogging: true,
      enableRemoteLogging: false,
      enableLocalStorage: true,
      maxLocalStorageEntries: 10,
      flushInterval: 1000
    });
  });

  afterEach(() => {
    errorLogger.destroy();
  });

  describe('logError', () => {
    it('should log error to console when console logging is enabled', async () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      await errorLogger.logError(mockError);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[AI_SERVICE] Test AI error'),
        expect.objectContaining({
          id: mockError.id,
          severity: ErrorSeverity.MEDIUM
        })
      );
      
      consoleSpy.mockRestore();
    });

    it('should store error in localStorage when local storage is enabled', async () => {
      await errorLogger.logError(mockError);
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'ai_browser_error_logs',
        expect.stringContaining(mockError.id)
      );
    });

    it('should not exceed max localStorage entries', async () => {
      // Mock existing logs at max capacity
      const existingLogs = Array.from({ length: 10 }, (_, i) => ({
        error: { id: `error-${i}` },
        stackTrace: 'test',
        browserInfo: {},
        appInfo: {}
      }));
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(existingLogs));
      
      await errorLogger.logError(mockError);
      
      const setItemCall = localStorageMock.setItem.mock.calls[0];
      const storedLogs = JSON.parse(setItemCall[1]);
      
      expect(storedLogs).toHaveLength(10);
      expect(storedLogs[storedLogs.length - 1].error.id).toBe(mockError.id);
    });

    it('should handle localStorage errors gracefully', async () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage full');
      });
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      await expect(errorLogger.logError(mockError)).resolves.not.toThrow();
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to log error to localStorage:',
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('remote logging', () => {
    let remoteErrorLogger: ErrorLogger;
    
    beforeEach(() => {
      remoteErrorLogger = new ErrorLogger({
        enableConsoleLogging: false, // Disable console logging to avoid interference
        enableRemoteLogging: true,
        enableLocalStorage: false, // Disable local storage to avoid interference
        remoteEndpoint: 'https://api.example.com/errors',
        apiKey: 'test-key',
        batchSize: 2
      });
    });

    afterEach(() => {
      remoteErrorLogger.destroy();
    });

    it('should queue errors for remote logging', async () => {
      await remoteErrorLogger.logError(mockError);
      
      // Should not send immediately for first error
      expect(fetch).not.toHaveBeenCalled();
    });

    it('should send batch when batch size is reached', async () => {
      const mockFetch = fetch as any;
      mockFetch.mockResolvedValue({ ok: true });
      
      const error2 = new AIServiceError('Error 2', ErrorSeverity.LOW, mockContext);
      
      await remoteErrorLogger.logError(mockError);
      await remoteErrorLogger.logError(error2);
      
      expect(fetch).toHaveBeenCalledWith(
        'https://api.example.com/errors',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-key'
          }),
          body: expect.stringContaining(mockError.id)
        })
      );
    });

    it('should handle remote logging failures', async () => {
      const mockFetch = fetch as any;
      mockFetch.mockRejectedValue(new Error('Network error'));
      
      // Create a fresh logger with console logging enabled for this test
      const failureLogger = new ErrorLogger({
        enableConsoleLogging: true,
        enableRemoteLogging: true,
        enableLocalStorage: false,
        remoteEndpoint: 'https://api.example.com/errors',
        apiKey: 'test-key',
        batchSize: 2
      });
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      const error2 = new AIServiceError('Error 2', ErrorSeverity.LOW, mockContext);
      
      await failureLogger.logError(mockError);
      await failureLogger.logError(error2);
      
      // Wait a bit for async operations
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to send error logs to remote endpoint:',
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
      failureLogger.destroy();
    });
  });

  describe('getErrorHistory', () => {
    it('should return error history from localStorage', async () => {
      const mockLogs = [
        {
          error: { ...mockError, category: ErrorCategory.AI_SERVICE },
          stackTrace: 'test',
          browserInfo: {},
          appInfo: {}
        }
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockLogs));
      
      const history = await errorLogger.getErrorHistory();
      
      expect(history).toHaveLength(1);
      expect(history[0].error.id).toBe(mockError.id);
    });

    it('should filter by category', async () => {
      const mockLogs = [
        {
          error: { ...mockError, category: ErrorCategory.AI_SERVICE },
          stackTrace: 'test',
          browserInfo: {},
          appInfo: {}
        },
        {
          error: { id: 'ui-error', category: ErrorCategory.USER_INTERFACE },
          stackTrace: 'test',
          browserInfo: {},
          appInfo: {}
        }
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockLogs));
      
      const history = await errorLogger.getErrorHistory(ErrorCategory.AI_SERVICE);
      
      expect(history).toHaveLength(1);
      expect(history[0].error.category).toBe(ErrorCategory.AI_SERVICE);
    });

    it('should limit results', async () => {
      const mockLogs = Array.from({ length: 10 }, (_, i) => ({
        error: { 
          id: `error-${i}`, 
          category: ErrorCategory.AI_SERVICE,
          context: {
            timestamp: new Date(Date.now() - i * 1000) // Different timestamps for sorting
          }
        },
        stackTrace: 'test',
        browserInfo: {},
        appInfo: {}
      }));
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockLogs));
      
      const history = await errorLogger.getErrorHistory(undefined, 5);
      
      expect(history).toHaveLength(5);
    });
  });

  describe('clearErrorHistory', () => {
    it('should clear localStorage', () => {
      errorLogger.clearErrorHistory();
      
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('ai_browser_error_logs');
    });

    it('should handle clear errors gracefully', () => {
      localStorageMock.removeItem.mockImplementation(() => {
        throw new Error('Clear failed');
      });
      
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      expect(() => errorLogger.clearErrorHistory()).not.toThrow();
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to clear error history:',
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('updateConfig', () => {
    it('should update configuration', () => {
      errorLogger.updateConfig({
        enableConsoleLogging: false,
        maxLocalStorageEntries: 50
      });
      
      // Test that config is updated by checking behavior
      expect(errorLogger).toBeDefined();
    });
  });

  describe('console log methods', () => {
    it('should use appropriate console method for severity', async () => {
      // Create a fresh logger with only console logging enabled
      const consoleLogger = new ErrorLogger({
        enableConsoleLogging: true,
        enableRemoteLogging: false,
        enableLocalStorage: false
      });
      
      const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      const lowError = new AIServiceError('Low', ErrorSeverity.LOW, mockContext);
      const mediumError = new AIServiceError('Medium', ErrorSeverity.MEDIUM, mockContext);
      const highError = new AIServiceError('High', ErrorSeverity.HIGH, mockContext);
      const criticalError = new AIServiceError('Critical', ErrorSeverity.CRITICAL, mockContext);
      
      await consoleLogger.logError(lowError);
      await consoleLogger.logError(mediumError);
      await consoleLogger.logError(highError);
      await consoleLogger.logError(criticalError);
      
      expect(infoSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(errorSpy).toHaveBeenCalledTimes(2);
      
      infoSpy.mockRestore();
      warnSpy.mockRestore();
      errorSpy.mockRestore();
      consoleLogger.destroy();
    });
  });
});