// Error logging and reporting service

import { AppError, ErrorReport, ErrorContext, ErrorCategory, ErrorSeverity } from '../types/errors';

export interface ErrorLoggerConfig {
  enableConsoleLogging: boolean;
  enableRemoteLogging: boolean;
  enableLocalStorage: boolean;
  maxLocalStorageEntries: number;
  remoteEndpoint?: string;
  apiKey?: string;
  batchSize: number;
  flushInterval: number;
}

export class ErrorLogger {
  private config: ErrorLoggerConfig;
  private errorQueue: ErrorReport[] = [];
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(config: Partial<ErrorLoggerConfig> = {}) {
    this.config = {
      enableConsoleLogging: true,
      enableRemoteLogging: false,
      enableLocalStorage: true,
      maxLocalStorageEntries: 100,
      batchSize: 10,
      flushInterval: 30000, // 30 seconds
      ...config
    };

    this.startFlushTimer();
  }

  async logError(error: AppError): Promise<void> {
    const errorReport = this.createErrorReport(error);

    // Console logging
    if (this.config.enableConsoleLogging) {
      this.logToConsole(errorReport);
    }

    // Local storage logging
    if (this.config.enableLocalStorage) {
      this.logToLocalStorage(errorReport);
    }

    // Queue for remote logging
    if (this.config.enableRemoteLogging) {
      this.queueForRemoteLogging(errorReport);
    }

    // Trigger immediate flush for critical errors
    if (error.severity === ErrorSeverity.CRITICAL) {
      await this.flush();
    }
  }

  private createErrorReport(error: AppError): ErrorReport {
    return {
      error,
      stackTrace: error.stack || 'No stack trace available',
      browserInfo: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        cookieEnabled: navigator.cookieEnabled
      },
      appInfo: {
        version: process.env.REACT_APP_VERSION || '1.0.0',
        buildNumber: process.env.REACT_APP_BUILD_NUMBER || 'dev',
        environment: process.env.NODE_ENV || 'development'
      }
    };
  }

  private logToConsole(errorReport: ErrorReport): void {
    const { error } = errorReport;
    const logMethod = this.getConsoleLogMethod(error.severity);
    
    logMethod(`[${error.category.toUpperCase()}] ${error.technicalMessage}`, {
      id: error.id,
      severity: error.severity,
      context: error.context,
      stackTrace: errorReport.stackTrace
    });
  }

  private getConsoleLogMethod(severity: ErrorSeverity): typeof console.log {
    switch (severity) {
      case ErrorSeverity.LOW:
        return console.info;
      case ErrorSeverity.MEDIUM:
        return console.warn;
      case ErrorSeverity.HIGH:
      case ErrorSeverity.CRITICAL:
        return console.error;
      default:
        return console.log;
    }
  }

  private logToLocalStorage(errorReport: ErrorReport): void {
    try {
      const storageKey = 'ai_browser_error_logs';
      const existingLogs = this.getLocalStorageLogs();
      
      existingLogs.push(errorReport);
      
      // Maintain max entries limit
      if (existingLogs.length > this.config.maxLocalStorageEntries) {
        existingLogs.splice(0, existingLogs.length - this.config.maxLocalStorageEntries);
      }
      
      localStorage.setItem(storageKey, JSON.stringify(existingLogs));
    } catch (storageError) {
      console.warn('Failed to log error to localStorage:', storageError);
    }
  }

  private getLocalStorageLogs(): ErrorReport[] {
    try {
      const storageKey = 'ai_browser_error_logs';
      const logs = localStorage.getItem(storageKey);
      return logs ? JSON.parse(logs) : [];
    } catch {
      return [];
    }
  }

  private queueForRemoteLogging(errorReport: ErrorReport): void {
    this.errorQueue.push(errorReport);
    
    if (this.errorQueue.length >= this.config.batchSize) {
      this.flush();
    }
  }

  private async flush(): Promise<void> {
    if (this.errorQueue.length === 0 || !this.config.enableRemoteLogging) {
      return;
    }

    const batch = [...this.errorQueue];
    this.errorQueue = [];

    try {
      await this.sendToRemoteEndpoint(batch);
    } catch (remoteError) {
      console.warn('Failed to send error logs to remote endpoint:', remoteError);
      // Re-queue the failed batch (with limit to prevent infinite growth)
      if (this.errorQueue.length < this.config.batchSize * 2) {
        this.errorQueue.unshift(...batch);
      }
    }
  }

  private async sendToRemoteEndpoint(errorReports: ErrorReport[]): Promise<void> {
    if (!this.config.remoteEndpoint) {
      throw new Error('Remote endpoint not configured');
    }

    const response = await fetch(this.config.remoteEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.config.apiKey && { 'Authorization': `Bearer ${this.config.apiKey}` })
      },
      body: JSON.stringify({
        errors: errorReports,
        timestamp: new Date().toISOString()
      })
    });

    if (!response.ok) {
      throw new Error(`Remote logging failed: ${response.status} ${response.statusText}`);
    }
  }

  private startFlushTimer(): void {
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.config.flushInterval);
  }

  public async getErrorHistory(category?: ErrorCategory, limit: number = 50): Promise<ErrorReport[]> {
    const logs = this.getLocalStorageLogs();
    
    let filteredLogs = logs;
    if (category) {
      filteredLogs = logs.filter(log => log.error.category === category);
    }
    
    return filteredLogs
      .sort((a, b) => new Date(b.error.context.timestamp).getTime() - new Date(a.error.context.timestamp).getTime())
      .slice(0, limit);
  }

  public clearErrorHistory(): void {
    try {
      localStorage.removeItem('ai_browser_error_logs');
    } catch (error) {
      console.warn('Failed to clear error history:', error);
    }
  }

  public updateConfig(newConfig: Partial<ErrorLoggerConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Restart flush timer if interval changed
    if (newConfig.flushInterval && this.flushTimer) {
      clearInterval(this.flushTimer);
      this.startFlushTimer();
    }
  }

  public destroy(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    
    // Final flush
    this.flush();
  }
}