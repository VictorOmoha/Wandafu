// Error types and interfaces for the error handling system

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum ErrorCategory {
  AI_SERVICE = 'ai_service',
  BROWSER_ENGINE = 'browser_engine',
  USER_INTERFACE = 'user_interface',
  NETWORK = 'network',
  STORAGE = 'storage',
  VALIDATION = 'validation',
  UNKNOWN = 'unknown'
}

export interface ErrorContext {
  userId?: string;
  sessionId: string;
  timestamp: Date;
  url?: string;
  userAgent: string;
  component?: string;
  action?: string;
  additionalData?: Record<string, any>;
}

export interface AppError extends Error {
  id: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  context: ErrorContext;
  recoverable: boolean;
  userMessage: string;
  technicalMessage: string;
  retryable: boolean;
  retryCount?: number;
}

export interface RecoveryAction {
  type: 'retry' | 'fallback' | 'redirect' | 'refresh' | 'ignore';
  message: string;
  action?: () => Promise<void>;
  autoExecute?: boolean;
}

export interface ErrorReport {
  error: AppError;
  stackTrace: string;
  browserInfo: {
    userAgent: string;
    platform: string;
    language: string;
    cookieEnabled: boolean;
  };
  appInfo: {
    version: string;
    buildNumber: string;
    environment: string;
  };
}

// AI Service specific errors
export class AIServiceError extends Error implements AppError {
  id: string;
  category = ErrorCategory.AI_SERVICE;
  severity: ErrorSeverity;
  context: ErrorContext;
  recoverable: boolean;
  userMessage: string;
  technicalMessage: string;
  retryable: boolean;
  retryCount?: number;

  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    context: ErrorContext,
    recoverable: boolean = true,
    retryable: boolean = true
  ) {
    super(message);
    this.id = `ai_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.severity = severity;
    this.context = context;
    this.recoverable = recoverable;
    this.retryable = retryable;
    this.technicalMessage = message;
    this.userMessage = this.generateUserMessage();
    this.name = 'AIServiceError';
  }

  private generateUserMessage(): string {
    switch (this.severity) {
      case ErrorSeverity.LOW:
        return 'AI service is temporarily unavailable. Some features may be limited.';
      case ErrorSeverity.MEDIUM:
        return 'AI service encountered an issue. Please try again in a moment.';
      case ErrorSeverity.HIGH:
        return 'AI service is currently unavailable. Please check your connection and try again.';
      case ErrorSeverity.CRITICAL:
        return 'AI service has encountered a critical error. Please restart the application.';
      default:
        return 'An unexpected AI service error occurred.';
    }
  }
}

// Browser Engine specific errors
export class BrowserEngineError extends Error implements AppError {
  id: string;
  category = ErrorCategory.BROWSER_ENGINE;
  severity: ErrorSeverity;
  context: ErrorContext;
  recoverable: boolean;
  userMessage: string;
  technicalMessage: string;
  retryable: boolean;
  retryCount?: number;

  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    context: ErrorContext,
    recoverable: boolean = true,
    retryable: boolean = false
  ) {
    super(message);
    this.id = `browser_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.severity = severity;
    this.context = context;
    this.recoverable = recoverable;
    this.retryable = retryable;
    this.technicalMessage = message;
    this.userMessage = this.generateUserMessage();
    this.name = 'BrowserEngineError';
  }

  private generateUserMessage(): string {
    switch (this.severity) {
      case ErrorSeverity.LOW:
        return 'Page loading issue detected. Content may not display correctly.';
      case ErrorSeverity.MEDIUM:
        return 'Browser engine encountered an issue. Please refresh the page.';
      case ErrorSeverity.HIGH:
        return 'Browser engine error. Please close and reopen the tab.';
      case ErrorSeverity.CRITICAL:
        return 'Critical browser error. Please restart the application.';
      default:
        return 'An unexpected browser error occurred.';
    }
  }
}

// UI specific errors
export class UIError extends Error implements AppError {
  id: string;
  category = ErrorCategory.USER_INTERFACE;
  severity: ErrorSeverity;
  context: ErrorContext;
  recoverable: boolean;
  userMessage: string;
  technicalMessage: string;
  retryable: boolean;
  retryCount?: number;

  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.LOW,
    context: ErrorContext,
    recoverable: boolean = true,
    retryable: boolean = true
  ) {
    super(message);
    this.id = `ui_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.severity = severity;
    this.context = context;
    this.recoverable = recoverable;
    this.retryable = retryable;
    this.technicalMessage = message;
    this.userMessage = this.generateUserMessage();
    this.name = 'UIError';
  }

  private generateUserMessage(): string {
    switch (this.severity) {
      case ErrorSeverity.LOW:
        return 'Interface element temporarily unavailable.';
      case ErrorSeverity.MEDIUM:
        return 'Interface error detected. Some features may not work correctly.';
      case ErrorSeverity.HIGH:
        return 'Interface error. Please refresh the page.';
      case ErrorSeverity.CRITICAL:
        return 'Critical interface error. Please restart the application.';
      default:
        return 'An unexpected interface error occurred.';
    }
  }
}