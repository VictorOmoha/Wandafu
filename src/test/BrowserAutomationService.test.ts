import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BrowserAutomationService } from '../services/BrowserAutomationService';
import { NavigationTask, FormFillTask, FormFieldData, WorkflowStep } from '../types/doAgent';

// Mock DOM methods
const mockElement = {
  click: vi.fn(),
  focus: vi.fn(),
  scrollIntoView: vi.fn(),
  submit: vi.fn(),
  dispatchEvent: vi.fn(),
  querySelectorAll: vi.fn(() => [mockElement]),
  value: '',
  checked: false,
  textContent: 'Test Element',
  name: 'testField',
  id: 'testId',
  type: 'text'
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

Object.defineProperty(document, 'addEventListener', {
  value: vi.fn(),
  writable: true,
});

Object.defineProperty(window, 'addEventListener', {
  value: vi.fn(),
  writable: true,
});

describe('BrowserAutomationService', () => {
  let automationService: BrowserAutomationService;
  let mockConfirmationHandler: any;

  beforeEach(() => {
    mockConfirmationHandler = vi.fn().mockResolvedValue(true);
    automationService = new BrowserAutomationService();
    automationService.setConfirmationHandler(mockConfirmationHandler);
    vi.clearAllMocks();
  });

  afterEach(() => {
    automationService.cleanup();
  });

  describe('initialization', () => {
    it('should initialize and set up event listeners', () => {
      // Create a fresh service to test initialization
      const testService = new BrowserAutomationService();
      expect(window.addEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));
      expect(document.addEventListener).toHaveBeenCalledWith('submit', expect.any(Function));
      testService.cleanup();
    });

    it('should allow setting confirmation handler', () => {
      const handler = vi.fn();
      automationService.setConfirmationHandler(handler);
      expect(() => automationService.setConfirmationHandler(handler)).not.toThrow();
    });
  });

  describe('navigateToUrl', () => {
    it('should navigate to valid URL without confirmation', async () => {
      const result = await automationService.navigateToUrl('https://google.com', false);

      expect(result.success).toBe(true);
      expect(result.message).toContain('Navigating to https://google.com');
      expect(result.data?.url).toBe('https://google.com');
    });

    it('should request confirmation when required', async () => {
      const result = await automationService.navigateToUrl('https://google.com', true);

      expect(mockConfirmationHandler).toHaveBeenCalledWith({
        title: 'Navigation Confirmation',
        message: 'Do you want to navigate to https://google.com?',
        type: 'info',
        confirmText: 'Navigate',
        cancelText: 'Cancel'
      });
      expect(result.success).toBe(true);
    });

    it('should cancel navigation when user declines', async () => {
      mockConfirmationHandler.mockResolvedValue(false);

      const result = await automationService.navigateToUrl('https://google.com', true);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Navigation cancelled by user');
    });

    it('should reject invalid URLs', async () => {
      const result = await automationService.navigateToUrl('javascript:alert(1)', false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Only HTTP and HTTPS URLs are allowed');
    });

    it('should handle malformed URLs', async () => {
      const result = await automationService.navigateToUrl('not-a-url', false);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Navigation failed');
    });
  });

  describe('clickElement', () => {
    it('should click element successfully', async () => {
      const result = await automationService.clickElement('#test-button', false);

      expect(result.success).toBe(true);
      expect(mockElement.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center'
      });
      expect(mockElement.click).toHaveBeenCalled();
    });

    it('should request confirmation when required', async () => {
      const result = await automationService.clickElement('#test-button', true);

      expect(mockConfirmationHandler).toHaveBeenCalledWith({
        title: 'Click Confirmation',
        message: 'Do you want to click on "Test Element"?',
        details: 'Element: #test-button',
        type: 'info',
        confirmText: 'Click',
        cancelText: 'Cancel'
      });
      expect(result.success).toBe(true);
    });

    it('should handle element not found', async () => {
      vi.mocked(document.querySelector).mockReturnValueOnce(null);

      const result = await automationService.clickElement('#nonexistent', false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Element not found');
    });

    it('should cancel click when user declines', async () => {
      mockConfirmationHandler.mockResolvedValue(false);

      const result = await automationService.clickElement('#test-button', true);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Click cancelled by user');
    });
  });

  describe('fillFormField', () => {
    it('should fill text field successfully', async () => {
      const fieldData: FormFieldData = {
        selector: '#username',
        value: 'testuser',
        type: 'text',
        sensitive: false
      };

      const result = await automationService.fillFormField(fieldData, false);

      expect(result.success).toBe(true);
      expect(mockElement.focus).toHaveBeenCalled();
      expect(mockElement.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'input' })
      );
    });

    it('should fill checkbox field', async () => {
      const fieldData: FormFieldData = {
        selector: '#agree',
        value: 'true',
        type: 'checkbox',
        sensitive: false
      };

      const result = await automationService.fillFormField(fieldData, false);

      expect(result.success).toBe(true);
      expect(mockElement.checked).toBe(true);
    });

    it('should request confirmation for sensitive fields', async () => {
      const fieldData: FormFieldData = {
        selector: '#password',
        value: 'secret123',
        type: 'password',
        sensitive: true
      };

      const result = await automationService.fillFormField(fieldData, true);

      expect(mockConfirmationHandler).toHaveBeenCalledWith({
        title: 'Form Fill Confirmation',
        message: 'Do you want to fill "testField" with "***"?',
        details: 'Field type: password',
        type: 'warning',
        confirmText: 'Fill',
        cancelText: 'Cancel'
      });
      expect(result.success).toBe(true);
    });

    it('should handle field not found', async () => {
      vi.mocked(document.querySelector).mockReturnValueOnce(null);

      const fieldData: FormFieldData = {
        selector: '#nonexistent',
        value: 'test',
        type: 'text',
        sensitive: false
      };

      const result = await automationService.fillFormField(fieldData, false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Element not found');
    });
  });

  describe('submitForm', () => {
    it('should submit form with confirmation', async () => {
      const result = await automationService.submitForm('#test-form', true);

      expect(mockConfirmationHandler).toHaveBeenCalledWith({
        title: 'Form Submission Confirmation',
        message: 'Do you want to submit the testField?',
        details: 'This action will send the form data to the server.',
        type: 'warning',
        confirmText: 'Submit',
        cancelText: 'Cancel'
      });
      expect(mockElement.submit).toHaveBeenCalled();
      expect(result.success).toBe(true);
    });

    it('should handle form not found', async () => {
      vi.mocked(document.querySelector).mockReturnValueOnce(null);

      const result = await automationService.submitForm('#nonexistent', false);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Form not found');
    });
  });

  describe('scrollToElement', () => {
    it('should scroll to element successfully', async () => {
      const result = await automationService.scrollToElement('#target');

      expect(mockElement.scrollIntoView).toHaveBeenCalledWith({
        behavior: 'smooth',
        block: 'center',
        inline: 'center'
      });
      expect(result.success).toBe(true);
    });

    it('should handle element not found', async () => {
      vi.mocked(document.querySelector).mockReturnValueOnce(null);

      const result = await automationService.scrollToElement('#nonexistent');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Element not found');
    });
  });

  describe('waitForElement', () => {
    it('should find element immediately', async () => {
      const result = await automationService.waitForElement('#existing', 1000);

      expect(result.success).toBe(true);
      expect(result.data?.waitTime).toBeDefined();
    });

    it('should timeout when element not found', async () => {
      vi.mocked(document.querySelector).mockReturnValue(null);

      const result = await automationService.waitForElement('#nonexistent', 100);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Timeout exceeded');
    });
  });

  describe('executeNavigationTask', () => {
    it('should execute navigate action', async () => {
      const task: NavigationTask = {
        action: 'navigate',
        url: 'https://example.com'
      };

      const result = await automationService.executeNavigationTask(task);

      expect(result.success).toBe(true);
    });

    it('should execute click action', async () => {
      const task: NavigationTask = {
        action: 'click',
        selector: '#button'
      };

      const result = await automationService.executeNavigationTask(task);

      expect(result.success).toBe(true);
      expect(mockElement.click).toHaveBeenCalled();
    });

    it('should execute scroll action', async () => {
      const task: NavigationTask = {
        action: 'scroll',
        selector: '#target'
      };

      const result = await automationService.executeNavigationTask(task);

      expect(result.success).toBe(true);
    });

    it('should execute wait action', async () => {
      const task: NavigationTask = {
        action: 'wait',
        selector: '#element',
        waitTime: 1000
      };

      const result = await automationService.executeNavigationTask(task);

      expect(result.success).toBe(true);
    });

    it('should handle unknown action', async () => {
      const task: NavigationTask = {
        action: 'unknown' as any
      };

      const result = await automationService.executeNavigationTask(task);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unknown action');
    });

    it('should handle missing required parameters', async () => {
      const task: NavigationTask = {
        action: 'navigate'
        // Missing url
      };

      const result = await automationService.executeNavigationTask(task);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Missing URL');
    });
  });

  describe('executeFormFillTask', () => {
    it('should fill form fields successfully', async () => {
      const task: FormFillTask = {
        formSelector: '#form',
        fields: [
          {
            selector: '#username',
            value: 'testuser',
            type: 'text',
            sensitive: false
          }
        ],
        submitAfterFill: false,
        requiresUserConfirmation: false
      };

      const result = await automationService.executeFormFillTask(task);

      expect(result.success).toBe(true);
      expect(result.data?.fieldsCount).toBe(1);
    });

    it('should submit form after filling when requested', async () => {
      const task: FormFillTask = {
        formSelector: '#form',
        fields: [
          {
            selector: '#username',
            value: 'testuser',
            type: 'text',
            sensitive: false
          }
        ],
        submitAfterFill: true,
        requiresUserConfirmation: false
      };

      const result = await automationService.executeFormFillTask(task);

      expect(result.success).toBe(true);
      expect(mockElement.submit).toHaveBeenCalled();
    });

    it('should handle field filling failure', async () => {
      vi.mocked(document.querySelector).mockReturnValueOnce(null);

      const task: FormFillTask = {
        formSelector: '#form',
        fields: [
          {
            selector: '#nonexistent',
            value: 'test',
            type: 'text',
            sensitive: false
          }
        ],
        submitAfterFill: false,
        requiresUserConfirmation: false
      };

      const result = await automationService.executeFormFillTask(task);

      expect(result.success).toBe(false);
    });
  });

  describe('executeWorkflowWithProgress', () => {
    it('should execute workflow steps in order', async () => {
      const steps: WorkflowStep[] = [
        {
          id: 'step1',
          name: 'Navigate',
          type: 'navigation',
          task: { action: 'navigate', url: 'https://example.com' },
          dependencies: [],
          timeout: 5000
        },
        {
          id: 'step2',
          name: 'Click button',
          type: 'navigation',
          task: { action: 'click', selector: '#button' },
          dependencies: ['step1'],
          timeout: 5000
        }
      ];

      const progressCallback = vi.fn();
      const result = await automationService.executeWorkflowWithProgress(steps, progressCallback);

      expect(result.success).toBe(true);
      expect(result.completedSteps).toEqual(['step1', 'step2']);
      expect(progressCallback).toHaveBeenCalledTimes(4); // Start, step1, step2, complete
    });

    it('should fail when dependencies are not met', async () => {
      const steps: WorkflowStep[] = [
        {
          id: 'step1',
          name: 'Dependent step',
          type: 'navigation',
          task: { action: 'click', selector: '#button' },
          dependencies: ['nonexistent'],
          timeout: 5000
        }
      ];

      const result = await automationService.executeWorkflowWithProgress(steps);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Dependencies not met');
    });

    it('should handle step timeout', async () => {
      const steps: WorkflowStep[] = [
        {
          id: 'step1',
          name: 'Slow step',
          type: 'custom',
          task: () => new Promise(resolve => setTimeout(resolve, 1000)),
          dependencies: [],
          timeout: 10 // Very short timeout
        }
      ];

      const result = await automationService.executeWorkflowWithProgress(steps);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Step timeout');
    });
  });

  describe('utility methods', () => {
    it('should find element by text', () => {
      const element = automationService.findElementByText('Test Element');

      expect(element).toBe(mockElement);
    });

    it('should return null when element not found by text', () => {
      mockElement.textContent = 'Different text';

      const element = automationService.findElementByText('Test Element');

      expect(element).toBeNull();
    });

    it('should find form fields', () => {
      const fields = automationService.findFormFields();

      expect(fields).toHaveLength(1);
      expect(fields[0].selector).toBe('[name="testField"]');
      expect(fields[0].type).toBe('text');
    });

    it('should find form fields in specific form', () => {
      const fields = automationService.findFormFields('#specific-form');

      expect(fields).toHaveLength(1);
    });
  });

  describe('progress tracking', () => {
    it('should register progress callback', () => {
      const callback = vi.fn();
      automationService.onProgress('task1', callback);

      expect(() => automationService.onProgress('task1', callback)).not.toThrow();
    });
  });

  describe('cleanup', () => {
    it('should cleanup resources', () => {
      automationService.onProgress('task1', vi.fn());
      automationService.cleanup();

      expect(() => automationService.cleanup()).not.toThrow();
    });
  });
});