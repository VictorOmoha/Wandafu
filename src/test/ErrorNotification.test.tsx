// Tests for ErrorNotification component and manager

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { 
  ErrorNotification, 
  ErrorNotificationManager, 
  globalNotificationManager 
} from '../components/error/ErrorNotification';
import { AIServiceError, ErrorSeverity, ErrorContext } from '../types/errors';

describe('ErrorNotification', () => {
  let mockError: AIServiceError;
  let mockContext: ErrorContext;

  beforeEach(() => {
    vi.useFakeTimers();
    
    mockContext = {
      sessionId: 'test-session',
      timestamp: new Date(),
      userAgent: 'test-agent',
      url: 'http://test.com'
    };

    mockError = new AIServiceError(
      'Test notification error',
      ErrorSeverity.MEDIUM,
      mockContext
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('basic rendering', () => {
    it('should render error notification with message', () => {
      const onDismiss = vi.fn();

      render(<ErrorNotification error={mockError} onDismiss={onDismiss} />);

      expect(screen.getByText('Warning')).toBeInTheDocument();
      expect(screen.getByText(mockError.userMessage)).toBeInTheDocument();
    });

    it('should show appropriate icon and title for different severities', () => {
      const criticalError = new AIServiceError(
        'Critical error',
        ErrorSeverity.CRITICAL,
        mockContext
      );

      render(<ErrorNotification error={criticalError} onDismiss={vi.fn()} />);

      expect(screen.getByText('💥')).toBeInTheDocument();
      expect(screen.getByText('Critical Error')).toBeInTheDocument();
    });

    it('should show low severity as info notification', () => {
      const lowError = new AIServiceError(
        'Info message',
        ErrorSeverity.LOW,
        mockContext
      );

      render(<ErrorNotification error={lowError} onDismiss={vi.fn()} />);

      expect(screen.getByText('ℹ️')).toBeInTheDocument();
      expect(screen.getByText('Info')).toBeInTheDocument();
    });
  });

  describe('user interactions', () => {
    it('should call onDismiss when close button is clicked', () => {
      const onDismiss = vi.fn();

      render(<ErrorNotification error={mockError} onDismiss={onDismiss} />);

      const closeButton = screen.getByText('×');
      fireEvent.click(closeButton);

      // Should trigger exit animation, then call onDismiss after timeout
      vi.advanceTimersByTime(300);
      expect(onDismiss).toHaveBeenCalled();
    });

    it('should call onRetry when retry button is clicked', () => {
      const onRetry = vi.fn();
      const onDismiss = vi.fn();

      render(
        <ErrorNotification 
          error={mockError} 
          onDismiss={onDismiss}
          onRetry={onRetry}
        />
      );

      const retryButton = screen.getByText('Retry');
      fireEvent.click(retryButton);

      expect(onRetry).toHaveBeenCalled();
      
      // Should also dismiss after retry
      vi.advanceTimersByTime(300);
      expect(onDismiss).toHaveBeenCalled();
    });

    it('should call onDismiss when dismiss button is clicked', () => {
      const onDismiss = vi.fn();

      render(<ErrorNotification error={mockError} onDismiss={onDismiss} />);

      const dismissButton = screen.getByText('Dismiss');
      fireEvent.click(dismissButton);

      vi.advanceTimersByTime(300);
      expect(onDismiss).toHaveBeenCalled();
    });
  });

  describe('auto-hide functionality', () => {
    it('should auto-hide after specified duration for medium severity', async () => {
      const onDismiss = vi.fn();

      render(
        <ErrorNotification 
          error={mockError} 
          onDismiss={onDismiss}
          autoHide={true}
          duration={3000}
        />
      );

      // Should not dismiss immediately
      expect(onDismiss).not.toHaveBeenCalled();

      // Should dismiss after duration
      vi.advanceTimersByTime(3000);
      vi.advanceTimersByTime(300); // Animation time
      
      expect(onDismiss).toHaveBeenCalled();
    });

    it('should not auto-hide for high severity errors', () => {
      const highError = new AIServiceError(
        'High severity error',
        ErrorSeverity.HIGH,
        mockContext
      );
      const onDismiss = vi.fn();

      render(
        <ErrorNotification 
          error={highError} 
          onDismiss={onDismiss}
          autoHide={true}
          duration={1000}
        />
      );

      vi.advanceTimersByTime(2000);
      expect(onDismiss).not.toHaveBeenCalled();
    });

    it('should not auto-hide when autoHide is disabled', () => {
      const onDismiss = vi.fn();

      render(
        <ErrorNotification 
          error={mockError} 
          onDismiss={onDismiss}
          autoHide={false}
          duration={1000}
        />
      );

      vi.advanceTimersByTime(2000);
      expect(onDismiss).not.toHaveBeenCalled();
    });

    it('should show progress bar for auto-hiding notifications', () => {
      render(
        <ErrorNotification 
          error={mockError} 
          onDismiss={vi.fn()}
          autoHide={true}
          duration={5000}
        />
      );

      // Progress bar should be present for auto-hiding notifications
      const progressBar = document.querySelector('[class*="ProgressBar"]');
      expect(progressBar).toBeInTheDocument();
    });
  });

  describe('retry functionality', () => {
    it('should show retry button for retryable errors', () => {
      render(
        <ErrorNotification 
          error={mockError} 
          onDismiss={vi.fn()}
          onRetry={vi.fn()}
        />
      );

      expect(screen.getByText('Retry')).toBeInTheDocument();
    });

    it('should not show retry button for non-retryable errors', () => {
      mockError.retryable = false;

      render(
        <ErrorNotification 
          error={mockError} 
          onDismiss={vi.fn()}
          onRetry={vi.fn()}
        />
      );

      expect(screen.queryByText('Retry')).not.toBeInTheDocument();
    });

    it('should not show retry button when onRetry is not provided', () => {
      render(<ErrorNotification error={mockError} onDismiss={vi.fn()} />);

      expect(screen.queryByText('Retry')).not.toBeInTheDocument();
    });
  });

  describe('animation states', () => {
    it('should apply exit animation when dismissing', () => {
      const onDismiss = vi.fn();

      render(<ErrorNotification error={mockError} onDismiss={onDismiss} />);

      const closeButton = screen.getByText('×');
      fireEvent.click(closeButton);

      // Should apply exit animation class
      const container = document.querySelector('[class*="NotificationContainer"]');
      expect(container).toHaveStyle('animation: slideOut 0.3s ease-out');
    });
  });
});

describe('ErrorNotificationManager', () => {
  let manager: ErrorNotificationManager;
  let mockError: AIServiceError;
  let mockContext: ErrorContext;

  beforeEach(() => {
    manager = new ErrorNotificationManager();
    
    mockContext = {
      sessionId: 'test-session',
      timestamp: new Date(),
      userAgent: 'test-agent',
      url: 'http://test.com'
    };

    mockError = new AIServiceError(
      'Manager test error',
      ErrorSeverity.MEDIUM,
      mockContext
    );
  });

  describe('notification management', () => {
    it('should add notifications', () => {
      const listener = vi.fn();
      manager.subscribe(listener);

      manager.addNotification(mockError);

      expect(listener).toHaveBeenCalledWith([mockError]);
      expect(manager.getNotifications()).toEqual([mockError]);
    });

    it('should remove notifications by ID', () => {
      const listener = vi.fn();
      manager.subscribe(listener);

      manager.addNotification(mockError);
      manager.removeNotification(mockError.id);

      expect(listener).toHaveBeenCalledTimes(2);
      expect(listener).toHaveBeenLastCalledWith([]);
      expect(manager.getNotifications()).toEqual([]);
    });

    it('should clear all notifications', () => {
      const listener = vi.fn();
      manager.subscribe(listener);

      const error2 = new AIServiceError('Error 2', ErrorSeverity.LOW, mockContext);
      
      manager.addNotification(mockError);
      manager.addNotification(error2);
      manager.clearAll();

      expect(listener).toHaveBeenLastCalledWith([]);
      expect(manager.getNotifications()).toEqual([]);
    });

    it('should handle multiple subscribers', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      
      manager.subscribe(listener1);
      manager.subscribe(listener2);

      manager.addNotification(mockError);

      expect(listener1).toHaveBeenCalledWith([mockError]);
      expect(listener2).toHaveBeenCalledWith([mockError]);
    });

    it('should return unsubscribe function', () => {
      const listener = vi.fn();
      const unsubscribe = manager.subscribe(listener);

      manager.addNotification(mockError);
      expect(listener).toHaveBeenCalledTimes(1);

      unsubscribe();
      manager.addNotification(mockError);
      
      // Should not be called again after unsubscribe
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('notification ordering', () => {
    it('should maintain notification order', () => {
      const error1 = new AIServiceError('Error 1', ErrorSeverity.LOW, mockContext);
      const error2 = new AIServiceError('Error 2', ErrorSeverity.HIGH, mockContext);

      manager.addNotification(error1);
      manager.addNotification(error2);

      const notifications = manager.getNotifications();
      expect(notifications).toEqual([error1, error2]);
    });
  });
});

describe('globalNotificationManager', () => {
  beforeEach(() => {
    globalNotificationManager.clearAll();
  });

  it('should be a singleton instance', () => {
    expect(globalNotificationManager).toBeInstanceOf(ErrorNotificationManager);
  });

  it('should persist across imports', () => {
    const mockError = new AIServiceError(
      'Global test error',
      ErrorSeverity.MEDIUM,
      {
        sessionId: 'test',
        timestamp: new Date(),
        userAgent: 'test',
        url: 'test'
      }
    );

    globalNotificationManager.addNotification(mockError);
    expect(globalNotificationManager.getNotifications()).toHaveLength(1);
  });
});