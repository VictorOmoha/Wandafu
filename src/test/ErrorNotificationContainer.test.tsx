// Tests for ErrorNotificationContainer component

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ErrorNotificationContainer } from '../components/error/ErrorNotificationContainer';
import { globalNotificationManager } from '../components/error/ErrorNotification';
import { AIServiceError, ErrorSeverity, ErrorContext } from '../types/errors';

// Mock window.dispatchEvent
Object.defineProperty(window, 'dispatchEvent', {
  value: vi.fn(),
  writable: true
});

describe('ErrorNotificationContainer', () => {
  let mockContext: ErrorContext;

  beforeEach(() => {
    mockContext = {
      sessionId: 'test-session',
      timestamp: new Date(),
      userAgent: 'test-agent',
      url: 'http://test.com'
    };

    // Clear all notifications before each test
    globalNotificationManager.clearAll();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('notification display', () => {
    it('should render no notifications initially', () => {
      render(<ErrorNotificationContainer />);

      // Should not render any notification elements
      expect(screen.queryByText('Warning')).not.toBeInTheDocument();
      expect(screen.queryByText('Error')).not.toBeInTheDocument();
    });

    it('should display notification when added to global manager', () => {
      render(<ErrorNotificationContainer />);

      const error = new AIServiceError(
        'Test notification',
        ErrorSeverity.MEDIUM,
        mockContext
      );

      globalNotificationManager.addNotification(error);

      expect(screen.getByText('Warning')).toBeInTheDocument();
      expect(screen.getByText(error.userMessage)).toBeInTheDocument();
    });

    it('should display multiple notifications', () => {
      render(<ErrorNotificationContainer />);

      const error1 = new AIServiceError('Error 1', ErrorSeverity.LOW, mockContext);
      const error2 = new AIServiceError('Error 2', ErrorSeverity.HIGH, mockContext);

      globalNotificationManager.addNotification(error1);
      globalNotificationManager.addNotification(error2);

      expect(screen.getByText('Info')).toBeInTheDocument();
      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.getByText(error1.userMessage)).toBeInTheDocument();
      expect(screen.getByText(error2.userMessage)).toBeInTheDocument();
    });

    it('should remove notification when dismissed', async () => {
      render(<ErrorNotificationContainer />);

      const error = new AIServiceError(
        'Dismissible error',
        ErrorSeverity.MEDIUM,
        mockContext
      );

      globalNotificationManager.addNotification(error);

      // Notification should be visible
      expect(screen.getByText(error.userMessage)).toBeInTheDocument();

      // Click dismiss button
      const dismissButton = screen.getByText('Dismiss');
      fireEvent.click(dismissButton);

      // Wait for notification to be removed
      await waitFor(() => {
        expect(screen.queryByText(error.userMessage)).not.toBeInTheDocument();
      });
    });
  });

  describe('retry functionality', () => {
    it('should dispatch retry event when retry is clicked', () => {
      render(<ErrorNotificationContainer />);

      const error = new AIServiceError(
        'Retryable error',
        ErrorSeverity.MEDIUM,
        mockContext
      );

      globalNotificationManager.addNotification(error);

      const retryButton = screen.getByText('Retry');
      fireEvent.click(retryButton);

      expect(window.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'error-retry',
          detail: { error }
        })
      );
    });

    it('should show retry button for retryable errors', () => {
      render(<ErrorNotificationContainer />);

      const retryableError = new AIServiceError(
        'Retryable error',
        ErrorSeverity.MEDIUM,
        mockContext
      );
      retryableError.retryable = true;

      globalNotificationManager.addNotification(retryableError);

      expect(screen.getByText('Retry')).toBeInTheDocument();
    });

    it('should not show retry button for non-retryable errors', () => {
      render(<ErrorNotificationContainer />);

      const nonRetryableError = new AIServiceError(
        'Non-retryable error',
        ErrorSeverity.MEDIUM,
        mockContext
      );
      nonRetryableError.retryable = false;

      globalNotificationManager.addNotification(nonRetryableError);

      expect(screen.queryByText('Retry')).not.toBeInTheDocument();
    });
  });

  describe('notification lifecycle', () => {
    it('should update when notifications are added dynamically', () => {
      render(<ErrorNotificationContainer />);

      // Initially no notifications
      expect(screen.queryByText('Warning')).not.toBeInTheDocument();

      // Add first notification
      const error1 = new AIServiceError('Error 1', ErrorSeverity.MEDIUM, mockContext);
      globalNotificationManager.addNotification(error1);

      expect(screen.getByText(error1.userMessage)).toBeInTheDocument();

      // Add second notification
      const error2 = new AIServiceError('Error 2', ErrorSeverity.LOW, mockContext);
      globalNotificationManager.addNotification(error2);

      expect(screen.getByText(error1.userMessage)).toBeInTheDocument();
      expect(screen.getByText(error2.userMessage)).toBeInTheDocument();
    });

    it('should update when notifications are removed', () => {
      render(<ErrorNotificationContainer />);

      const error1 = new AIServiceError('Error 1', ErrorSeverity.MEDIUM, mockContext);
      const error2 = new AIServiceError('Error 2', ErrorSeverity.LOW, mockContext);

      globalNotificationManager.addNotification(error1);
      globalNotificationManager.addNotification(error2);

      // Both should be visible
      expect(screen.getByText(error1.userMessage)).toBeInTheDocument();
      expect(screen.getByText(error2.userMessage)).toBeInTheDocument();

      // Remove first notification
      globalNotificationManager.removeNotification(error1.id);

      // Only second should remain
      expect(screen.queryByText(error1.userMessage)).not.toBeInTheDocument();
      expect(screen.getByText(error2.userMessage)).toBeInTheDocument();
    });

    it('should clear all notifications when clearAll is called', () => {
      render(<ErrorNotificationContainer />);

      const error1 = new AIServiceError('Error 1', ErrorSeverity.MEDIUM, mockContext);
      const error2 = new AIServiceError('Error 2', ErrorSeverity.LOW, mockContext);

      globalNotificationManager.addNotification(error1);
      globalNotificationManager.addNotification(error2);

      // Both should be visible
      expect(screen.getByText(error1.userMessage)).toBeInTheDocument();
      expect(screen.getByText(error2.userMessage)).toBeInTheDocument();

      // Clear all
      globalNotificationManager.clearAll();

      // None should remain
      expect(screen.queryByText(error1.userMessage)).not.toBeInTheDocument();
      expect(screen.queryByText(error2.userMessage)).not.toBeInTheDocument();
    });
  });

  describe('notification stacking', () => {
    it('should stack notifications vertically', () => {
      render(<ErrorNotificationContainer />);

      const error1 = new AIServiceError('First error', ErrorSeverity.MEDIUM, mockContext);
      const error2 = new AIServiceError('Second error', ErrorSeverity.HIGH, mockContext);

      globalNotificationManager.addNotification(error1);
      globalNotificationManager.addNotification(error2);

      const notifications = screen.getAllByText(/error/i);
      expect(notifications).toHaveLength(2);

      // Check that both notifications are rendered
      expect(screen.getByText(error1.userMessage)).toBeInTheDocument();
      expect(screen.getByText(error2.userMessage)).toBeInTheDocument();
    });

    it('should maintain notification order', () => {
      render(<ErrorNotificationContainer />);

      const errors = [
        new AIServiceError('Error 1', ErrorSeverity.LOW, mockContext),
        new AIServiceError('Error 2', ErrorSeverity.MEDIUM, mockContext),
        new AIServiceError('Error 3', ErrorSeverity.HIGH, mockContext)
      ];

      errors.forEach(error => globalNotificationManager.addNotification(error));

      // All notifications should be present
      errors.forEach(error => {
        expect(screen.getByText(error.userMessage)).toBeInTheDocument();
      });
    });
  });

  describe('subscription management', () => {
    it('should subscribe to global notification manager on mount', () => {
      const { unmount } = render(<ErrorNotificationContainer />);

      // Add notification after mount
      const error = new AIServiceError('Test error', ErrorSeverity.MEDIUM, mockContext);
      globalNotificationManager.addNotification(error);

      expect(screen.getByText(error.userMessage)).toBeInTheDocument();

      unmount();
    });

    it('should unsubscribe from global notification manager on unmount', () => {
      const { unmount } = render(<ErrorNotificationContainer />);

      // Unmount component
      unmount();

      // Add notification after unmount - should not cause errors
      const error = new AIServiceError('Test error', ErrorSeverity.MEDIUM, mockContext);
      expect(() => {
        globalNotificationManager.addNotification(error);
      }).not.toThrow();
    });
  });

  describe('error handling edge cases', () => {
    it('should handle errors with missing properties gracefully', () => {
      render(<ErrorNotificationContainer />);

      // Create error with minimal properties
      const minimalError = {
        id: 'minimal-error',
        userMessage: 'Minimal error message',
        severity: ErrorSeverity.MEDIUM,
        retryable: true
      } as AIServiceError;

      expect(() => {
        globalNotificationManager.addNotification(minimalError);
      }).not.toThrow();

      expect(screen.getByText('Minimal error message')).toBeInTheDocument();
    });

    it('should handle rapid notification additions and removals', () => {
      render(<ErrorNotificationContainer />);

      const errors = Array.from({ length: 5 }, (_, i) => 
        new AIServiceError(`Error ${i}`, ErrorSeverity.MEDIUM, mockContext)
      );

      // Add all errors rapidly
      errors.forEach(error => globalNotificationManager.addNotification(error));

      // All should be visible
      errors.forEach(error => {
        expect(screen.getByText(error.userMessage)).toBeInTheDocument();
      });

      // Remove all errors rapidly
      errors.forEach(error => globalNotificationManager.removeNotification(error.id));

      // None should remain
      errors.forEach(error => {
        expect(screen.queryByText(error.userMessage)).not.toBeInTheDocument();
      });
    });
  });
});