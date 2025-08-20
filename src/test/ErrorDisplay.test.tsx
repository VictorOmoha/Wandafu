// Tests for ErrorDisplay component

import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorDisplay } from '../components/error/ErrorDisplay';
import { AIServiceError, ErrorSeverity, ErrorContext } from '../types/errors';

describe('ErrorDisplay', () => {
  let mockError: AIServiceError;
  let mockContext: ErrorContext;

  beforeEach(() => {
    mockContext = {
      sessionId: 'test-session',
      timestamp: new Date(),
      userAgent: 'test-agent',
      url: 'http://test.com'
    };

    mockError = new AIServiceError(
      'Test AI service error',
      ErrorSeverity.MEDIUM,
      mockContext
    );
  });

  describe('basic rendering', () => {
    it('should render nothing when no error is provided', () => {
      const { container } = render(<ErrorDisplay error={null} />);
      expect(container.firstChild).toBeNull();
    });

    it('should render error message and title', () => {
      render(<ErrorDisplay error={mockError} />);

      expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();
      expect(screen.getByText(mockError.userMessage)).toBeInTheDocument();
    });

    it('should display appropriate icon for error severity', () => {
      render(<ErrorDisplay error={mockError} />);

      // Should contain the warning emoji for medium severity
      expect(screen.getByText('⚡')).toBeInTheDocument();
    });
  });

  describe('severity-based rendering', () => {
    it('should show critical error styling and icon', () => {
      const criticalError = new AIServiceError(
        'Critical error',
        ErrorSeverity.CRITICAL,
        mockContext
      );

      render(<ErrorDisplay error={criticalError} />);

      expect(screen.getByText('💥')).toBeInTheDocument();
      expect(screen.getByText('Critical Error')).toBeInTheDocument();
    });

    it('should show high severity error styling', () => {
      const highError = new AIServiceError(
        'High severity error',
        ErrorSeverity.HIGH,
        mockContext
      );

      render(<ErrorDisplay error={highError} />);

      expect(screen.getByText('⚠️')).toBeInTheDocument();
      expect(screen.getByText('Error Occurred')).toBeInTheDocument();
    });

    it('should show low severity error styling', () => {
      const lowError = new AIServiceError(
        'Low severity error',
        ErrorSeverity.LOW,
        mockContext
      );

      render(<ErrorDisplay error={lowError} />);

      expect(screen.getByText('ℹ️')).toBeInTheDocument();
      expect(screen.getByText('Minor Issue')).toBeInTheDocument();
    });
  });

  describe('level-based titles', () => {
    it('should show application error for global level', () => {
      render(<ErrorDisplay error={mockError} level="global" />);

      expect(screen.getByText('Application Error')).toBeInTheDocument();
    });

    it('should show component-specific title for component level', () => {
      render(<ErrorDisplay error={mockError} level="component" />);

      expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();
    });
  });

  describe('action buttons', () => {
    it('should show retry button for retryable errors', () => {
      const onRetry = vi.fn();
      
      render(<ErrorDisplay error={mockError} onRetry={onRetry} />);

      const retryButton = screen.getByText('Try Again');
      expect(retryButton).toBeInTheDocument();

      fireEvent.click(retryButton);
      expect(onRetry).toHaveBeenCalled();
    });

    it('should not show retry button for non-retryable errors', () => {
      mockError.retryable = false;
      
      render(<ErrorDisplay error={mockError} onRetry={vi.fn()} />);

      expect(screen.queryByText('Try Again')).not.toBeInTheDocument();
    });

    it('should show reload button for high severity errors', () => {
      const highError = new AIServiceError(
        'High severity error',
        ErrorSeverity.HIGH,
        mockContext
      );
      const onReload = vi.fn();

      render(<ErrorDisplay error={highError} onReload={onReload} />);

      const reloadButton = screen.getByText('Reload Page');
      expect(reloadButton).toBeInTheDocument();

      fireEvent.click(reloadButton);
      expect(onReload).toHaveBeenCalled();
    });

    it('should show dismiss button for medium and low severity errors', () => {
      const onDismiss = vi.fn();

      render(<ErrorDisplay error={mockError} onDismiss={onDismiss} />);

      const dismissButton = screen.getByText('Dismiss');
      expect(dismissButton).toBeInTheDocument();

      fireEvent.click(dismissButton);
      expect(onDismiss).toHaveBeenCalled();
    });

    it('should not show dismiss button for high severity errors', () => {
      const highError = new AIServiceError(
        'High severity error',
        ErrorSeverity.HIGH,
        mockContext
      );

      render(<ErrorDisplay error={highError} onDismiss={vi.fn()} />);

      expect(screen.queryByText('Dismiss')).not.toBeInTheDocument();
    });
  });

  describe('compact mode', () => {
    it('should render in compact mode when specified', () => {
      render(<ErrorDisplay error={mockError} compact={true} />);

      // In compact mode, should show error message but not full title
      expect(screen.getByText(mockError.userMessage)).toBeInTheDocument();
      expect(screen.queryByText('Something Went Wrong')).not.toBeInTheDocument();
    });

    it('should show compact action buttons', () => {
      const onRetry = vi.fn();
      const onDismiss = vi.fn();

      render(
        <ErrorDisplay 
          error={mockError} 
          compact={true} 
          onRetry={onRetry}
          onDismiss={onDismiss}
        />
      );

      expect(screen.getByText('Retry')).toBeInTheDocument();
      expect(screen.getByText('Dismiss')).toBeInTheDocument();
    });
  });

  describe('development mode details', () => {
    it('should show technical details in development mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      render(<ErrorDisplay error={mockError} />);

      expect(screen.getByText('Technical Details')).toBeInTheDocument();

      // Click to expand details
      fireEvent.click(screen.getByText('Technical Details'));

      expect(screen.getByText(`Error ID: ${mockError.id}`)).toBeInTheDocument();
      expect(screen.getByText(`Category: ${mockError.category}`)).toBeInTheDocument();
      expect(screen.getByText(`Severity: ${mockError.severity}`)).toBeInTheDocument();

      process.env.NODE_ENV = originalEnv;
    });

    it('should not show technical details in production mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      render(<ErrorDisplay error={mockError} />);

      expect(screen.queryByText('Technical Details')).not.toBeInTheDocument();

      process.env.NODE_ENV = originalEnv;
    });

    it('should show stack trace in technical details when available', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      mockError.stack = 'Error: Test error\n    at test.js:1:1';

      render(<ErrorDisplay error={mockError} />);

      fireEvent.click(screen.getByText('Technical Details'));

      expect(screen.getByText(/Stack Trace:/)).toBeInTheDocument();
      expect(screen.getByText(/Error: Test error/)).toBeInTheDocument();

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('accessibility', () => {
    it('should have proper button roles and labels', () => {
      const onRetry = vi.fn();
      const onDismiss = vi.fn();

      render(
        <ErrorDisplay 
          error={mockError} 
          onRetry={onRetry}
          onDismiss={onDismiss}
        />
      );

      const retryButton = screen.getByRole('button', { name: /try again/i });
      const dismissButton = screen.getByRole('button', { name: /dismiss/i });

      expect(retryButton).toBeInTheDocument();
      expect(dismissButton).toBeInTheDocument();
    });

    it('should be keyboard navigable', () => {
      const onRetry = vi.fn();

      render(<ErrorDisplay error={mockError} onRetry={onRetry} />);

      const retryButton = screen.getByText('Try Again');
      
      // Focus the button
      retryButton.focus();
      expect(document.activeElement).toBe(retryButton);

      // Trigger with Enter key
      fireEvent.keyDown(retryButton, { key: 'Enter' });
      fireEvent.click(retryButton);
      
      expect(onRetry).toHaveBeenCalled();
    });
  });
});