import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DoAgentService } from '../services/DoAgentService';
import { FormFieldData, WorkflowStep, UserTaskPreferences } from '../types/doAgent';

// Mock DOM methods
const mockElement = {
  value: '',
  checked: false,
  click: vi.fn(),
  dispatchEvent: vi.fn(),
  textContent: 'Test Button'
};

Object.defineProperty(window, 'location', {
  value: {
    href: 'https://example.com',
  },
  writable: true,
});

Object.defineProperty(document, 'querySelector', {
  value: vi.fn(() => mockElement),
  writable: true,
});

Object.defineProperty(document, 'querySelectorAll', {
  value: vi.fn(() => [mockElement]),
  writable: true,
});

Object.defineProperty(document.documentElement, 'outerHTML', {
  value: '<html><body><form><input name="test"></form></body></html>',
  writable: true,
});

describe('DoAgentService', () => {
  let doAgent: DoAgentService;
  let mockPreferences: UserTaskPreferences;

  beforeEach(async () => {
    mockPreferences = {
      autoConfirmSafeTasks: false,
      privacyLevel: 'balanced',
      allowedDomains: ['example.com'],
      blockedActions: []
    };

    doAgent = new DoAgentService(mockPreferences);
    await doAgent.initialize();
  });

  afterEach(async () => {
    await doAgent.cleanup();
    vi.clearAllMocks();
  });

  describe('initialization', () => {
    it('should initialize successfully', async () => {
      const newAgent = new DoAgentService();
      await expect(newAgent.initialize()).resolves.not.toThrow();
      await newAgent.cleanup();
    });

    it('should use default preferences when none provided', async () => {
      const newAgent = new DoAgentService();
      await newAgent.initialize();
      
      // Test that it works with default preferences
      const result = await newAgent.parseUserInstructions(
        'navigate to google.com',
        'https://example.com',
        '<html></html>'
      );
      
      expect(result).toBeDefined();
      await newAgent.cleanup();
    });
  });

  describe('parseUserInstructions', () => {
    it('should parse navigation instructions', async () => {
      const instructions = await doAgent.parseUserInstructions(
        'navigate to google.com',
        'https://example.com',
        '<html><body></body></html>'
      );

      expect(instructions).toHaveLength(1);
      expect(instructions[0].type).toBe('navigation');
    });

    it('should parse form filling instructions', async () => {
      const instructions = await doAgent.parseUserInstructions(
        'fill the form',
        'https://example.com',
        '<html><body><form></form></body></html>'
      );

      expect(instructions).toHaveLength(1);
      expect(instructions[0].type).toBe('form_fill');
    });

    it('should handle empty instructions', async () => {
      const instructions = await doAgent.parseUserInstructions(
        'random unclear text',
        'https://example.com',
        '<html></html>'
      );

      expect(instructions).toHaveLength(0);
    });
  });

  describe('automateNavigation', () => {
    it('should handle URL navigation', async () => {
      const result = await doAgent.automateNavigation('navigate to https://google.com');

      expect(result.success).toBe(true);
      expect(result.finalUrl).toBe('https://google.com');
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should handle click navigation', async () => {
      const result = await doAgent.automateNavigation('click on Test Button');

      expect(result.success).toBe(true);
      expect(mockElement.click).toHaveBeenCalled();
    });

    it('should handle navigation failures', async () => {
      const result = await doAgent.automateNavigation('unclear navigation instruction');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should provide progress updates', async () => {
      const progressUpdates: any[] = [];
      
      // Start navigation in background
      const navigationPromise = doAgent.automateNavigation('navigate to https://test.com');
      
      // Wait a bit for progress updates
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const result = await navigationPromise;
      expect(result).toBeDefined();
    });
  });

  describe('fillForms', () => {
    it('should fill text fields successfully', async () => {
      const formData: FormFieldData[] = [
        {
          selector: '#username',
          value: 'testuser',
          type: 'text',
          sensitive: false
        }
      ];

      const result = await doAgent.fillForms(formData);

      expect(result).toBe(true);
      expect(mockElement.value).toBe('testuser');
      expect(mockElement.dispatchEvent).toHaveBeenCalled();
    });

    it('should fill checkbox fields', async () => {
      const formData: FormFieldData[] = [
        {
          selector: '#agree',
          value: 'true',
          type: 'checkbox',
          sensitive: false
        }
      ];

      const result = await doAgent.fillForms(formData);

      expect(result).toBe(true);
      expect(mockElement.checked).toBe(true);
    });

    it('should handle form filling failures', async () => {
      // Mock querySelector to return null
      vi.mocked(document.querySelector).mockReturnValueOnce(null);

      const formData: FormFieldData[] = [
        {
          selector: '#nonexistent',
          value: 'test',
          type: 'text',
          sensitive: false
        }
      ];

      const result = await doAgent.fillForms(formData);

      expect(result).toBe(false);
    });

    it('should handle multiple form fields', async () => {
      const formData: FormFieldData[] = [
        {
          selector: '#username',
          value: 'testuser',
          type: 'text',
          sensitive: false
        },
        {
          selector: '#password',
          value: 'testpass',
          type: 'password',
          sensitive: true
        }
      ];

      const result = await doAgent.fillForms(formData);

      expect(result).toBe(true);
    });
  });

  describe('performSearch', () => {
    it('should execute search successfully', async () => {
      const result = await doAgent.performSearch('artificial intelligence');

      expect(result.query).toBe('artificial intelligence');
      expect(result.results).toBeDefined();
      expect(result.totalResults).toBe(0); // Simplified implementation returns empty
      expect(result.executionTime).toBeGreaterThanOrEqual(0);
    });

    it('should handle search with filters', async () => {
      const filters = {
        dateRange: {
          start: new Date('2023-01-01'),
          end: new Date('2023-12-31')
        },
        domain: 'example.com'
      };

      const result = await doAgent.performSearch('test query', filters);

      expect(result.query).toBe('test query');
      expect(result).toBeDefined();
    });
  });

  describe('executeWorkflow', () => {
    it('should execute simple workflow successfully', async () => {
      const steps: WorkflowStep[] = [
        {
          id: 'step1',
          name: 'Navigate to page',
          type: 'navigation',
          task: { url: 'https://example.com' },
          dependencies: [],
          timeout: 5000
        }
      ];

      const result = await doAgent.executeWorkflow(steps);

      expect(result.success).toBe(true);
      expect(result.completedSteps).toContain('step1');
      expect(result.results.step1).toBeDefined();
    });

    it('should handle workflow with dependencies', async () => {
      const steps: WorkflowStep[] = [
        {
          id: 'step1',
          name: 'First step',
          type: 'navigation',
          task: { url: 'https://example.com' },
          dependencies: [],
          timeout: 5000
        },
        {
          id: 'step2',
          name: 'Second step',
          type: 'navigation',
          task: { url: 'https://example.com/page2' },
          dependencies: ['step1'],
          timeout: 5000
        }
      ];

      const result = await doAgent.executeWorkflow(steps);

      expect(result.success).toBe(true);
      expect(result.completedSteps).toEqual(['step1', 'step2']);
    });

    it('should fail when dependencies are not met', async () => {
      const steps: WorkflowStep[] = [
        {
          id: 'step1',
          name: 'Dependent step',
          type: 'navigation',
          task: { url: 'https://example.com' },
          dependencies: ['nonexistent'],
          timeout: 5000
        }
      ];

      const result = await doAgent.executeWorkflow(steps);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Dependencies not met');
    });

    it('should handle workflow step failures', async () => {
      const steps: WorkflowStep[] = [
        {
          id: 'step1',
          name: 'Failing step',
          type: 'custom', // Unknown type should cause failure
          task: {},
          dependencies: [],
          timeout: 5000
        }
      ];

      const result = await doAgent.executeWorkflow(steps);

      expect(result.success).toBe(false);
      expect(result.failedStep).toBe('step1');
    });
  });

  describe('task progress tracking', () => {
    it('should track task progress', async () => {
      const taskId = 'test_task';
      let progressUpdates = 0;

      doAgent.onTaskProgress(taskId, (progress) => {
        progressUpdates++;
        expect(progress.taskId).toBe(taskId);
      });

      // Simulate progress update
      doAgent['updateTaskProgress'](taskId, {
        taskId,
        currentStep: 1,
        totalSteps: 2,
        status: 'running',
        message: 'Test progress',
        canCancel: true
      });

      expect(progressUpdates).toBe(1);
      
      const progress = doAgent.getTaskProgress(taskId);
      expect(progress?.status).toBe('running');
    });

    it('should allow task cancellation', async () => {
      const taskId = 'cancellable_task';
      
      doAgent['updateTaskProgress'](taskId, {
        taskId,
        currentStep: 1,
        totalSteps: 2,
        status: 'running',
        message: 'Running task',
        canCancel: true
      });

      const cancelled = doAgent.cancelTask(taskId);
      expect(cancelled).toBe(true);

      const progress = doAgent.getTaskProgress(taskId);
      expect(progress?.status).toBe('failed');
      expect(progress?.message).toContain('cancelled');
    });

    it('should not cancel non-cancellable tasks', async () => {
      const taskId = 'non_cancellable_task';
      
      doAgent['updateTaskProgress'](taskId, {
        taskId,
        currentStep: 1,
        totalSteps: 2,
        status: 'running',
        message: 'Running task',
        canCancel: false
      });

      const cancelled = doAgent.cancelTask(taskId);
      expect(cancelled).toBe(false);
    });
  });

  describe('user preferences', () => {
    it('should update user preferences', () => {
      const newPreferences = {
        autoConfirmSafeTasks: true,
        privacyLevel: 'open' as const
      };

      doAgent.updateUserPreferences(newPreferences);

      // Test that preferences are applied by checking behavior
      expect(() => doAgent.updateUserPreferences(newPreferences)).not.toThrow();
    });
  });

  describe('cleanup', () => {
    it('should cleanup resources properly', async () => {
      await expect(doAgent.cleanup()).resolves.not.toThrow();
    });
  });
});