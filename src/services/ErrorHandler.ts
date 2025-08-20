// Central error handling service with recovery mechanisms

import { 
  AppError, 
  RecoveryAction, 
  ErrorContext, 
  ErrorCategory, 
  ErrorSeverity,
  AIServiceError,
  BrowserEngineError,
  UIError
} from '../types/errors';
import { ErrorLogger } from './ErrorLogger';

export interface ErrorHandlerConfig {
  maxRetryAttempts: number;
  retryDelayMs: number;
  enableAutoRecovery: boolean;
  showUserNotifications: boolean;
}

export class ErrorHandler {
  private errorLogger: ErrorLogger;
  private config: ErrorHandlerConfig;
  private retryAttempts: Map<string, number> = new Map();

  constructor(
    errorLogger: ErrorLogger,
    config: Partial<ErrorHandlerConfig> = {}
  ) {
    this.errorLogger = errorLogger;
    this.config = {
      maxRetryAttempts: 3,
      retryDelayMs: 1000,
      enableAutoRecovery: true,
      showUserNotifications: true,
      ...config
    };
  }

  async handleError(error: Error | AppError, context?: Partial<ErrorContext>): Promise<RecoveryAction> {
    // Convert regular Error to AppError if needed
    const appError = this.normalizeError(error, context);
    
    // Log the error
    await this.errorLogger.logError(appError);
    
    // Determine recovery action
    const recoveryAction = this.determineRecoveryAction(appError);
    
    // Execute auto-recovery if enabled and appropriate
    if (this.config.enableAutoRecovery && recoveryAction.autoExecute && recoveryAction.action) {
      try {
        await recoveryAction.action();
      } catch (recoveryError) {
        console.warn('Auto-recovery failed:', recoveryError);
      }
    }
    
    return recoveryAction;
  }

  private normalizeError(error: Error | AppError, context?: Partial<ErrorContext>): AppError {
    if (this.isAppError(error)) {
      return error;
    }

    // Create default context
    const defaultContext: ErrorContext = {
      sessionId: this.generateSessionId(),
      timestamp: new Date(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      ...context
    };

    // Determine error category based on error message or type
    const category = this.categorizeError(error);
    const severity = this.determineSeverity(error, category);

    // Create appropriate AppError subclass
    switch (category) {
      case ErrorCategory.AI_SERVICE:
        return new AIServiceError(error.message, severity, defaultContext);
      case ErrorCategory.BROWSER_ENGINE:
        return new BrowserEngineError(error.message, severity, defaultContext);
      case ErrorCategory.USER_INTERFACE:
        return new UIError(error.message, severity, defaultContext);
      default:
        return new UIError(error.message, severity, defaultContext);
    }
  }

  private isAppError(error: Error | AppError): error is AppError {
    return 'category' in error && 'severity' in error && 'context' in error;
  }

  private categorizeError(error: Error): ErrorCategory {
    const message = error.message.toLowerCase();
    const name = error.name.toLowerCase();

    if (message.includes('ai') || message.includes('openai') || message.includes('tensorflow')) {
      return ErrorCategory.AI_SERVICE;
    }
    
    if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
      return ErrorCategory.NETWORK;
    }
    
    if (message.includes('storage') || message.includes('indexeddb') || message.includes('localstorage')) {
      return ErrorCategory.STORAGE;
    }
    
    if (message.includes('validation') || name.includes('validation')) {
      return ErrorCategory.VALIDATION;
    }
    
    if (message.includes('browser') || message.includes('chromium') || message.includes('webview')) {
      return ErrorCategory.BROWSER_ENGINE;
    }
    
    if (message.includes('component') || message.includes('render') || name.includes('react')) {
      return ErrorCategory.USER_INTERFACE;
    }

    return ErrorCategory.UNKNOWN;
  }

  private determineSeverity(error: Error, category: ErrorCategory): ErrorSeverity {
    const message = error.message.toLowerCase();

    // Critical keywords
    if (message.includes('critical') || message.includes('fatal') || message.includes('crash')) {
      return ErrorSeverity.CRITICAL;
    }

    // High severity keywords
    if (message.includes('failed') || message.includes('timeout') || message.includes('unavailable')) {
      return ErrorSeverity.HIGH;
    }

    // Category-based severity
    switch (category) {
      case ErrorCategory.BROWSER_ENGINE:
        return ErrorSeverity.HIGH;
      case ErrorCategory.AI_SERVICE:
        return ErrorSeverity.MEDIUM;
      case ErrorCategory.NETWORK:
        return ErrorSeverity.MEDIUM;
      case ErrorCategory.STORAGE:
        return ErrorSeverity.MEDIUM;
      case ErrorCategory.USER_INTERFACE:
        return ErrorSeverity.LOW;
      default:
        return ErrorSeverity.LOW;
    }
  }

  private determineRecoveryAction(error: AppError): RecoveryAction {
    // Check retry attempts
    const currentAttempts = this.retryAttempts.get(error.id) || 0;
    const canRetry = error.retryable && currentAttempts < this.config.maxRetryAttempts;

    switch (error.category) {
      case ErrorCategory.AI_SERVICE:
        return this.handleAIServiceError(error, canRetry);
      case ErrorCategory.BROWSER_ENGINE:
        return this.handleBrowserEngineError(error, canRetry);
      case ErrorCategory.USER_INTERFACE:
        return this.handleUIError(error, canRetry);
      case ErrorCategory.NETWORK:
        return this.handleNetworkError(error, canRetry);
      case ErrorCategory.STORAGE:
        return this.handleStorageError(error, canRetry);
      default:
        return this.handleUnknownError(error, canRetry);
    }
  }

  private handleAIServiceError(error: AppError, canRetry: boolean): RecoveryAction {
    if (canRetry) {
      return {
        type: 'retry',
        message: 'Retrying AI service request...',
        action: () => this.retryWithDelay(error),
        autoExecute: true
      };
    }

    if (error.severity === ErrorSeverity.CRITICAL) {
      return {
        type: 'refresh',
        message: 'AI service requires application restart. Please refresh the page.',
        autoExecute: false
      };
    }

    return {
      type: 'fallback',
      message: 'AI service temporarily unavailable. Some features may be limited.',
      action: () => this.enableFallbackMode('ai'),
      autoExecute: true
    };
  }

  private handleBrowserEngineError(error: AppError, canRetry: boolean): RecoveryAction {
    if (error.severity === ErrorSeverity.CRITICAL) {
      return {
        type: 'refresh',
        message: 'Critical browser error detected. Please refresh the page.',
        autoExecute: false
      };
    }

    if (canRetry) {
      return {
        type: 'retry',
        message: 'Retrying browser operation...',
        action: () => this.retryWithDelay(error),
        autoExecute: true
      };
    }

    return {
      type: 'fallback',
      message: 'Browser engine issue detected. Switching to safe mode.',
      action: () => this.enableFallbackMode('browser'),
      autoExecute: true
    };
  }

  private handleUIError(error: AppError, canRetry: boolean): RecoveryAction {
    if (canRetry) {
      return {
        type: 'retry',
        message: 'Retrying interface operation...',
        action: () => this.retryWithDelay(error),
        autoExecute: true
      };
    }

    return {
      type: 'fallback',
      message: 'Interface element temporarily unavailable.',
      action: () => this.enableFallbackMode('ui'),
      autoExecute: true
    };
  }

  private handleNetworkError(error: AppError, canRetry: boolean): RecoveryAction {
    if (canRetry) {
      return {
        type: 'retry',
        message: 'Retrying network request...',
        action: () => this.retryWithDelay(error),
        autoExecute: true
      };
    }

    return {
      type: 'fallback',
      message: 'Network unavailable. Working in offline mode.',
      action: () => this.enableFallbackMode('network'),
      autoExecute: true
    };
  }

  private handleStorageError(error: AppError, canRetry: boolean): RecoveryAction {
    if (canRetry) {
      return {
        type: 'retry',
        message: 'Retrying storage operation...',
        action: () => this.retryWithDelay(error),
        autoExecute: true
      };
    }

    return {
      type: 'fallback',
      message: 'Storage issue detected. Some data may not be saved.',
      action: () => this.enableFallbackMode('storage'),
      autoExecute: true
    };
  }

  private handleUnknownError(error: AppError, canRetry: boolean): RecoveryAction {
    if (canRetry) {
      return {
        type: 'retry',
        message: 'Retrying operation...',
        action: () => this.retryWithDelay(error),
        autoExecute: false
      };
    }

    return {
      type: 'ignore',
      message: 'An unexpected error occurred. Please try again.',
      autoExecute: false
    };
  }

  private async retryWithDelay(error: AppError): Promise<void> {
    const currentAttempts = this.retryAttempts.get(error.id) || 0;
    this.retryAttempts.set(error.id, currentAttempts + 1);

    // Exponential backoff
    const delay = this.config.retryDelayMs * Math.pow(2, currentAttempts);
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  private async enableFallbackMode(mode: string): Promise<void> {
    // Emit event for components to handle fallback mode
    window.dispatchEvent(new CustomEvent('fallback-mode-enabled', { 
      detail: { mode } 
    }));
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  public clearRetryAttempts(errorId?: string): void {
    if (errorId) {
      this.retryAttempts.delete(errorId);
    } else {
      this.retryAttempts.clear();
    }
  }

  public updateConfig(newConfig: Partial<ErrorHandlerConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}