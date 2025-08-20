// Tests for ErrorBoundary component

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ErrorBoundary, withErrorBoundary, useErrorHandler } from '../components/error/ErrorBoundary';
import { UIError, ErrorSeverity, ErrorContext } from '../types/errors';

// Mock the ErrorLogger and ErrorHandler
vi.mock('../services/ErrorLogger');
vi.mock('../services/ErrorHandler');

// Component that throws an error for testing
const ThrowError: React.FC<{ shouldThrow?: boolean; errorMessage?: string }> = ({ 
  shouldThrow = false, 
  errorMessage = 'Test error' 
}) => {
  if (shouldThrow) {
    throw new Error(errorMessage);
  }
  return <div>No error</div>;
};

// Component that works normally
const WorkingComponent: React.FC = () => {
  return <div>Working component</div>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    // Suppress console.error for cleaner test output
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('basic functionality', () => {
    it('should render children when no error occurs', () => {
      render(
        <ErrorBoundary>
          <WorkingComponent />
        </ErrorBoundary>
      );

      expect(screen.getByText('Working component')).toBeInTheDocument();
    });

    it('should catch and display error when child component throws', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Component crashed" />
        </ErrorBoundary>
      );

      expect(screen.getByText('Error Occurred')).toBeInTheDocument();
      expect(screen.getByText(/interface error/i)).toBeInTheDocument();
    });

    it('should display custom fallback when provided', () => {
      const customFallback = <div>Custom error fallback</div>;

      render(
        <ErrorBoundary fallback={customFallback}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Custom error fallback')).toBeInTheDocument();
    });
  });

  describe('error levels', () => {
    it('should show critical error for global level', () => {
      render(
        <ErrorBoundary level="global">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Application Error')).toBeInTheDocument();
    });

    it('should show appropriate error for feature level', () => {
      render(
        <ErrorBoundary level="feature">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Error Occurred')).toBeInTheDocument();
    });

    it('should show component error for component level', () => {
      render(
        <ErrorBoundary level="component">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();
    });
  });

  describe('error actions', () => {
    it('should provide retry button for retryable errors', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const retryButton = screen.getByText('Try Again');
      expect(retryButton).toBeInTheDocument();
    });

    it('should retry and clear error state when retry button is clicked', () => {
      const { rerender } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Error should be displayed
      expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();

      // Click retry button
      const retryButton = screen.getByText('Try Again');
      fireEvent.click(retryButton);

      // Re-render with working component
      rerender(
        <ErrorBoundary>
          <WorkingComponent />
        </ErrorBoundary>
      );

      expect(screen.getByText('Working component')).toBeInTheDocument();
    });

    it('should provide reload button for high severity errors', () => {
      render(
        <ErrorBoundary level="feature">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const reloadButton = screen.getByText('Reload Page');
      expect(reloadButton).toBeInTheDocument();
    });

    it('should call window.location.reload when reload button is clicked', () => {
      const mockReload = vi.fn();
      Object.defineProperty(window, 'location', {
        value: { reload: mockReload },
        writable: true
      });

      render(
        <ErrorBoundary level="feature">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      const reloadButton = screen.getByText('Reload Page');
      fireEvent.click(reloadButton);

      expect(mockReload).toHaveBeenCalled();
    });
  });

  describe('error callback', () => {
    it('should call onError callback when error occurs', () => {
      const mockOnError = vi.fn();

      render(
        <ErrorBoundary onError={mockOnError}>
          <ThrowError shouldThrow={true} errorMessage="Callback test error" />
        </ErrorBoundary>
      );

      expect(mockOnError).toHaveBeenCalledWith(
        expect.objectContaining({
          technicalMessage: 'Callback test error',
          category: 'user_interface'
        })
      );
    });
  });

  describe('auto-retry functionality', () => {
    it('should auto-retry after timeout for retryable errors', async () => {
      vi.useFakeTimers();

      const { rerender } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Error should be displayed initially
      expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();

      // Fast-forward time to trigger auto-retry
      vi.advanceTimersByTime(2000);

      // Re-render with working component to simulate successful retry
      rerender(
        <ErrorBoundary>
          <WorkingComponent />
        </ErrorBoundary>
      );

      expect(screen.getByText('Working component')).toBeInTheDocument();

      vi.useRealTimers();
    });
  });

  describe('development mode details', () => {
    it('should show technical details in development mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Dev mode error" />
        </ErrorBoundary>
      );

      expect(screen.getByText('Technical Details')).toBeInTheDocument();

      process.env.NODE_ENV = originalEnv;
    });

    it('should not show technical details in production mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.queryByText('Technical Details')).not.toBeInTheDocument();

      process.env.NODE_ENV = originalEnv;
    });
  });
});

describe('withErrorBoundary HOC', () => {
  it('should wrap component with error boundary', () => {
    const WrappedComponent = withErrorBoundary(WorkingComponent);

    render(<WrappedComponent />);

    expect(screen.getByText('Working component')).toBeInTheDocument();
  });

  it('should catch errors in wrapped component', () => {
    const WrappedComponent = withErrorBoundary(
      () => <ThrowError shouldThrow={true} />,
      'component'
    );

    render(<WrappedComponent />);

    expect(screen.getByText('Something Went Wrong')).toBeInTheDocument();
  });

  it('should use custom fallback when provided', () => {
    const customFallback = <div>HOC custom fallback</div>;
    const WrappedComponent = withErrorBoundary(
      () => <ThrowError shouldThrow={true} />,
      'component',
      customFallback
    );

    render(<WrappedComponent />);

    expect(screen.getByText('HOC custom fallback')).toBeInTheDocument();
  });

  it('should set correct display name', () => {
    const TestComponent = () => <div>Test</div>;
    TestComponent.displayName = 'TestComponent';
    
    const WrappedComponent = withErrorBoundary(TestComponent);

    expect(WrappedComponent.displayName).toBe('withErrorBoundary(TestComponent)');
  });
});

describe('useErrorHandler hook', () => {
  const TestComponent: React.FC = () => {
    const { handleError } = useErrorHandler();

    const triggerError = () => {
      const error = new Error('Hook test error');
      handleError(error, { component: 'TestComponent' });
    };

    return (
      <div>
        <span>Hook test component</span>
        <button onClick={triggerError}>Trigger Error</button>
      </div>
    );
  };

  it('should provide handleError function', () => {
    render(<TestComponent />);

    expect(screen.getByText('Hook test component')).toBeInTheDocument();
    expect(screen.getByText('Trigger Error')).toBeInTheDocument();
  });

  it('should handle errors when handleError is called', () => {
    render(<TestComponent />);

    const triggerButton = screen.getByText('Trigger Error');
    
    // Should not throw when error is handled
    expect(() => fireEvent.click(triggerButton)).not.toThrow();
  });

  it('should create new instances on each render', () => {
    let firstHandleError: any;
    let secondHandleError: any;

    const TestHookComponent = () => {
      const { handleError } = useErrorHandler();
      
      if (!firstHandleError) {
        firstHandleError = handleError;
      } else if (!secondHandleError) {
        secondHandleError = handleError;
      }

      return <div>Test</div>;
    };

    const { rerender } = render(<TestHookComponent />);
    rerender(<TestHookComponent />);

    expect(firstHandleError).toBeDefined();
    expect(secondHandleError).toBeDefined();
    expect(firstHandleError).not.toBe(secondHandleError);
  });
});