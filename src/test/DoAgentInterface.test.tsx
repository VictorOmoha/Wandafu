import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DoAgentInterface } from '../components/ai/DoAgentInterface';
import { DoAgentService } from '../services/DoAgentService';

// Mock the DoAgentService
vi.mock('../services/DoAgentService');

// Mock DOM methods
Object.defineProperty(window, 'location', {
  value: {
    href: 'https://example.com',
  },
  writable: true,
});

Object.defineProperty(document.documentElement, 'outerHTML', {
  value: '<html><body><form><input name="test"></form></body></html>',
  writable: true,
});

Object.defineProperty(document, 'querySelectorAll', {
  value: vi.fn(() => []),
  writable: true,
});

describe('DoAgentInterface', () => {
  let mockDoAgentService: any;

  beforeEach(() => {
    mockDoAgentService = {
      initialize: vi.fn().mockResolvedValue(undefined),
      cleanup: vi.fn().mockResolvedValue(undefined),
      parseUserInstructions: vi.fn().mockResolvedValue([]),
      automateNavigation: vi.fn().mockResolvedValue({
        success: true,
        finalUrl: 'https://example.com',
        executionTime: 100
      }),
      fillForms: vi.fn().mockResolvedValue(true),
      performSearch: vi.fn().mockResolvedValue({
        query: 'test',
        results: [],
        totalResults: 0,
        executionTime: 50
      }),
      cancelTask: vi.fn()
    };

    vi.mocked(DoAgentService).mockImplementation(() => mockDoAgentService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render the component with all main elements', () => {
      render(<DoAgentInterface />);

      expect(screen.getByText('AI Do Agent')).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/Tell me what you want to do/)).toBeInTheDocument();
      expect(screen.getByText('Execute Task')).toBeInTheDocument();
      expect(screen.getByText('Auto-Fill Forms')).toBeInTheDocument();
      expect(screen.getByText('Search')).toBeInTheDocument();
    });

    it('should initialize the DoAgent service on mount', async () => {
      render(<DoAgentInterface />);

      await waitFor(() => {
        expect(mockDoAgentService.initialize).toHaveBeenCalled();
      });
    });

    it('should cleanup the DoAgent service on unmount', async () => {
      const { unmount } = render(<DoAgentInterface />);

      unmount();

      await waitFor(() => {
        expect(mockDoAgentService.cleanup).toHaveBeenCalled();
      });
    });
  });

  describe('task input', () => {
    it('should update task input when typing', () => {
      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      fireEvent.change(input, { target: { value: 'navigate to google.com' } });

      expect(input).toHaveValue('navigate to google.com');
    });

    it('should disable input during processing', async () => {
      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'test task' } });
      fireEvent.click(executeButton);

      expect(input).toBeDisabled();
    });
  });

  describe('task execution', () => {
    it('should execute navigation task when Execute Task is clicked', async () => {
      mockDoAgentService.parseUserInstructions.mockResolvedValue([
        { id: '1', type: 'navigation', description: 'Navigate to google.com' }
      ]);

      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'navigate to google.com' } });
      fireEvent.click(executeButton);

      await waitFor(() => {
        expect(mockDoAgentService.parseUserInstructions).toHaveBeenCalledWith(
          'navigate to google.com',
          'https://example.com',
          '<html><body><form><input name="test"></form></body></html>'
        );
        expect(mockDoAgentService.automateNavigation).toHaveBeenCalledWith('navigate to google.com');
      });
    });

    it('should show suggestions when no instructions are parsed', async () => {
      mockDoAgentService.parseUserInstructions.mockResolvedValue([]);

      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'unclear input' } });
      fireEvent.click(executeButton);

      await waitFor(() => {
        expect(screen.getByText('Suggestions:')).toBeInTheDocument();
        expect(screen.getByText('Try: "navigate to google.com"')).toBeInTheDocument();
      });
    });

    it('should not execute task with empty input', () => {
      render(<DoAgentInterface />);

      const executeButton = screen.getByText('Execute Task');
      expect(executeButton).toBeDisabled();
    });

    it('should show success result after task completion', async () => {
      mockDoAgentService.parseUserInstructions.mockResolvedValue([
        { id: '1', type: 'navigation', description: 'Navigate to google.com' }
      ]);

      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'navigate to google.com' } });
      fireEvent.click(executeButton);

      await waitFor(() => {
        expect(screen.getByText('Task completed successfully!')).toBeInTheDocument();
        expect(screen.getByText('Execution time: 100ms')).toBeInTheDocument();
      });
    });

    it('should show error result when task fails', async () => {
      mockDoAgentService.parseUserInstructions.mockResolvedValue([
        { id: '1', type: 'navigation', description: 'Navigate to google.com' }
      ]);
      mockDoAgentService.automateNavigation.mockResolvedValue({
        success: false,
        error: 'Navigation failed',
        executionTime: 50
      });

      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'navigate to invalid' } });
      fireEvent.click(executeButton);

      await waitFor(() => {
        expect(screen.getByText('Task failed: Navigation failed')).toBeInTheDocument();
      });
    });
  });

  describe('form filling', () => {
    it('should execute form filling when Auto-Fill Forms is clicked', async () => {
      // Mock form elements
      const mockForm = document.createElement('form');
      const mockInput = document.createElement('input');
      mockInput.name = 'username';
      mockInput.type = 'text';
      mockForm.appendChild(mockInput);

      vi.mocked(document.querySelectorAll).mockImplementation((selector) => {
        if (selector === 'form') return [mockForm] as any;
        if (selector === 'input, select, textarea') return [mockInput] as any;
        return [] as any;
      });

      render(<DoAgentInterface />);

      const fillFormsButton = screen.getByText('Auto-Fill Forms');
      fireEvent.click(fillFormsButton);

      await waitFor(() => {
        expect(mockDoAgentService.fillForms).toHaveBeenCalledWith([
          {
            selector: '[name="username"]',
            value: 'sample value',
            type: 'text',
            sensitive: false
          }
        ]);
      });
    });

    it('should show message when no forms are found', async () => {
      vi.mocked(document.querySelectorAll).mockReturnValue([] as any);

      render(<DoAgentInterface />);

      const fillFormsButton = screen.getByText('Auto-Fill Forms');
      fireEvent.click(fillFormsButton);

      await waitFor(() => {
        expect(screen.getByText('No forms found on this page')).toBeInTheDocument();
      });
    });
  });

  describe('search functionality', () => {
    it('should execute search when Search button is clicked', async () => {
      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const searchButton = screen.getByText('Search');

      fireEvent.change(input, { target: { value: 'artificial intelligence' } });
      fireEvent.click(searchButton);

      await waitFor(() => {
        expect(mockDoAgentService.performSearch).toHaveBeenCalledWith('artificial intelligence');
      });
    });

    it('should not execute search with empty input', () => {
      render(<DoAgentInterface />);

      const searchButton = screen.getByText('Search');
      expect(searchButton).toBeDisabled();
    });
  });

  describe('suggestions', () => {
    it('should populate input when suggestion is clicked', async () => {
      mockDoAgentService.parseUserInstructions.mockResolvedValue([]);

      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'unclear input' } });
      fireEvent.click(executeButton);

      await waitFor(() => {
        const suggestion = screen.getByText('Try: "navigate to google.com"');
        fireEvent.click(suggestion);
        expect(input).toHaveValue('navigate to google.com');
      });
    });
  });

  describe('callbacks', () => {
    it('should call onTaskComplete when task is completed', async () => {
      const onTaskComplete = vi.fn();
      mockDoAgentService.parseUserInstructions.mockResolvedValue([
        { id: '1', type: 'navigation', description: 'Navigate to google.com' }
      ]);

      render(<DoAgentInterface onTaskComplete={onTaskComplete} />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'navigate to google.com' } });
      fireEvent.click(executeButton);

      await waitFor(() => {
        expect(onTaskComplete).toHaveBeenCalledWith({
          success: true,
          finalUrl: 'https://example.com',
          executionTime: 100
        });
      });
    });

    it('should pass user preferences to DoAgentService', () => {
      const userPreferences = {
        autoConfirmSafeTasks: true,
        privacyLevel: 'open' as const,
        allowedDomains: ['example.com'],
        blockedActions: []
      };

      render(<DoAgentInterface userPreferences={userPreferences} />);

      expect(DoAgentService).toHaveBeenCalledWith(userPreferences);
    });
  });

  describe('error handling', () => {
    it('should handle initialization errors gracefully', async () => {
      mockDoAgentService.initialize.mockRejectedValue(new Error('Init failed'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(<DoAgentInterface />);

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('Failed to initialize DoAgent:', expect.any(Error));
      });

      consoleSpy.mockRestore();
    });

    it('should handle task execution errors gracefully', async () => {
      mockDoAgentService.parseUserInstructions.mockRejectedValue(new Error('Parse failed'));
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(<DoAgentInterface />);

      const input = screen.getByPlaceholderText(/Tell me what you want to do/);
      const executeButton = screen.getByText('Execute Task');

      fireEvent.change(input, { target: { value: 'test task' } });
      fireEvent.click(executeButton);

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalledWith('Task execution failed:', expect.any(Error));
      });

      consoleSpy.mockRestore();
    });
  });
});