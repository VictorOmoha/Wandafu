import { 
  NavigationTask, 
  FormFillTask, 
  FormFieldData, 
  WorkflowStep, 
  WorkflowResult,
  TaskExecutionProgress 
} from '../types/doAgent';

export interface AutomationResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export interface ConfirmationDialog {
  title: string;
  message: string;
  details?: string;
  type: 'info' | 'warning' | 'danger';
  confirmText?: string;
  cancelText?: string;
}

export class BrowserAutomationService {
  private progressCallbacks: Map<string, (progress: TaskExecutionProgress) => void> = new Map();
  private confirmationHandler?: (dialog: ConfirmationDialog) => Promise<boolean>;

  constructor() {
    this.setupEventListeners();
  }

  setConfirmationHandler(handler: (dialog: ConfirmationDialog) => Promise<boolean>): void {
    this.confirmationHandler = handler;
  }

  private setupEventListeners(): void {
    // Listen for page navigation events
    window.addEventListener('beforeunload', () => {
      this.notifyNavigationStart();
    });

    // Listen for form submission events
    document.addEventListener('submit', (event) => {
      this.handleFormSubmission(event);
    });
  }

  private notifyNavigationStart(): void {
    console.log('Navigation started');
  }

  private handleFormSubmission(event: Event): void {
    const form = event.target as HTMLFormElement;
    console.log('Form submission detected:', form);
  }

  async navigateToUrl(url: string, requiresConfirmation: boolean = false): Promise<AutomationResult> {
    try {
      if (requiresConfirmation && this.confirmationHandler) {
        const confirmed = await this.confirmationHandler({
          title: 'Navigation Confirmation',
          message: `Do you want to navigate to ${url}?`,
          type: 'info',
          confirmText: 'Navigate',
          cancelText: 'Cancel'
        });

        if (!confirmed) {
          return {
            success: false,
            message: 'Navigation cancelled by user'
          };
        }
      }

      // Validate URL
      const urlObj = new URL(url);
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        throw new Error('Only HTTP and HTTPS URLs are allowed');
      }

      // Navigate to URL
      window.location.href = url;

      return {
        success: true,
        message: `Navigating to ${url}`,
        data: { url, timestamp: Date.now() }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Navigation failed',
        error: error.message
      };
    }
  }

  async clickElement(selector: string, requiresConfirmation: boolean = false): Promise<AutomationResult> {
    try {
      const element = document.querySelector(selector) as HTMLElement;
      if (!element) {
        return {
          success: false,
          message: `Element not found: ${selector}`,
          error: 'Element not found'
        };
      }

      if (requiresConfirmation && this.confirmationHandler) {
        const elementText = element.textContent?.trim() || element.tagName;
        const confirmed = await this.confirmationHandler({
          title: 'Click Confirmation',
          message: `Do you want to click on "${elementText}"?`,
          details: `Element: ${selector}`,
          type: 'info',
          confirmText: 'Click',
          cancelText: 'Cancel'
        });

        if (!confirmed) {
          return {
            success: false,
            message: 'Click cancelled by user'
          };
        }
      }

      // Scroll element into view
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });

      // Wait a bit for scroll to complete
      await new Promise(resolve => setTimeout(resolve, 300));

      // Click the element
      element.click();

      return {
        success: true,
        message: `Clicked element: ${selector}`,
        data: { 
          selector, 
          elementText: element.textContent?.trim(),
          timestamp: Date.now() 
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Click failed',
        error: error.message
      };
    }
  }

  async fillFormField(fieldData: FormFieldData, requiresConfirmation: boolean = false): Promise<AutomationResult> {
    try {
      const element = document.querySelector(fieldData.selector) as HTMLInputElement;
      if (!element) {
        return {
          success: false,
          message: `Form field not found: ${fieldData.selector}`,
          error: 'Element not found'
        };
      }

      if (requiresConfirmation && this.confirmationHandler) {
        const fieldName = element.name || element.id || fieldData.selector;
        const displayValue = fieldData.sensitive ? '***' : fieldData.value;
        
        const confirmed = await this.confirmationHandler({
          title: 'Form Fill Confirmation',
          message: `Do you want to fill "${fieldName}" with "${displayValue}"?`,
          details: `Field type: ${fieldData.type}`,
          type: fieldData.sensitive ? 'warning' : 'info',
          confirmText: 'Fill',
          cancelText: 'Cancel'
        });

        if (!confirmed) {
          return {
            success: false,
            message: 'Form fill cancelled by user'
          };
        }
      }

      // Scroll field into view
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await new Promise(resolve => setTimeout(resolve, 200));

      // Focus the element
      element.focus();

      // Fill based on field type
      switch (fieldData.type) {
        case 'text':
        case 'email':
        case 'password':
        case 'search':
        case 'url':
        case 'tel':
          element.value = fieldData.value;
          element.dispatchEvent(new Event('input', { bubbles: true }));
          element.dispatchEvent(new Event('change', { bubbles: true }));
          break;

        case 'checkbox':
          element.checked = fieldData.value.toLowerCase() === 'true';
          element.dispatchEvent(new Event('change', { bubbles: true }));
          break;

        case 'radio':
          if (fieldData.value.toLowerCase() === 'true') {
            element.checked = true;
            element.dispatchEvent(new Event('change', { bubbles: true }));
          }
          break;

        case 'select':
          const selectElement = element as HTMLSelectElement;
          selectElement.value = fieldData.value;
          selectElement.dispatchEvent(new Event('change', { bubbles: true }));
          break;

        default:
          element.value = fieldData.value;
          element.dispatchEvent(new Event('input', { bubbles: true }));
      }

      return {
        success: true,
        message: `Filled field: ${fieldData.selector}`,
        data: { 
          selector: fieldData.selector, 
          type: fieldData.type,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Form fill failed',
        error: error.message
      };
    }
  }

  async submitForm(formSelector: string, requiresConfirmation: boolean = true): Promise<AutomationResult> {
    try {
      const form = document.querySelector(formSelector) as HTMLFormElement;
      if (!form) {
        return {
          success: false,
          message: `Form not found: ${formSelector}`,
          error: 'Form not found'
        };
      }

      if (requiresConfirmation && this.confirmationHandler) {
        const formName = form.name || form.id || 'form';
        const confirmed = await this.confirmationHandler({
          title: 'Form Submission Confirmation',
          message: `Do you want to submit the ${formName}?`,
          details: 'This action will send the form data to the server.',
          type: 'warning',
          confirmText: 'Submit',
          cancelText: 'Cancel'
        });

        if (!confirmed) {
          return {
            success: false,
            message: 'Form submission cancelled by user'
          };
        }
      }

      // Submit the form
      form.submit();

      return {
        success: true,
        message: `Form submitted: ${formSelector}`,
        data: { 
          formSelector,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Form submission failed',
        error: error.message
      };
    }
  }

  async scrollToElement(selector: string): Promise<AutomationResult> {
    try {
      const element = document.querySelector(selector) as HTMLElement;
      if (!element) {
        return {
          success: false,
          message: `Element not found: ${selector}`,
          error: 'Element not found'
        };
      }

      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center',
        inline: 'center'
      });

      return {
        success: true,
        message: `Scrolled to element: ${selector}`,
        data: { selector, timestamp: Date.now() }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Scroll failed',
        error: error.message
      };
    }
  }

  async waitForElement(selector: string, timeout: number = 5000): Promise<AutomationResult> {
    const startTime = Date.now();
    
    return new Promise((resolve) => {
      const checkElement = () => {
        const element = document.querySelector(selector);
        
        if (element) {
          resolve({
            success: true,
            message: `Element found: ${selector}`,
            data: { 
              selector, 
              waitTime: Date.now() - startTime,
              timestamp: Date.now()
            }
          });
          return;
        }

        if (Date.now() - startTime >= timeout) {
          resolve({
            success: false,
            message: `Element not found within timeout: ${selector}`,
            error: 'Timeout exceeded'
          });
          return;
        }

        setTimeout(checkElement, 100);
      };

      checkElement();
    });
  }

  async executeNavigationTask(task: NavigationTask): Promise<AutomationResult> {
    switch (task.action) {
      case 'navigate':
        if (!task.url) {
          return {
            success: false,
            message: 'URL is required for navigation',
            error: 'Missing URL'
          };
        }
        return await this.navigateToUrl(task.url, true);

      case 'click':
        if (!task.selector) {
          return {
            success: false,
            message: 'Selector is required for click action',
            error: 'Missing selector'
          };
        }
        return await this.clickElement(task.selector, true);

      case 'scroll':
        if (!task.selector) {
          return {
            success: false,
            message: 'Selector is required for scroll action',
            error: 'Missing selector'
          };
        }
        return await this.scrollToElement(task.selector);

      case 'wait':
        if (!task.selector) {
          return {
            success: false,
            message: 'Selector is required for wait action',
            error: 'Missing selector'
          };
        }
        return await this.waitForElement(task.selector, task.waitTime || 5000);

      default:
        return {
          success: false,
          message: `Unknown navigation action: ${task.action}`,
          error: 'Unknown action'
        };
    }
  }

  async executeFormFillTask(task: FormFillTask): Promise<AutomationResult> {
    const results: AutomationResult[] = [];
    
    try {
      // Fill each field
      for (const field of task.fields) {
        const result = await this.fillFormField(field, task.requiresUserConfirmation);
        results.push(result);
        
        if (!result.success) {
          return {
            success: false,
            message: `Failed to fill field: ${field.selector}`,
            error: result.error,
            data: { results }
          };
        }
      }

      // Submit form if requested
      if (task.submitAfterFill) {
        const submitResult = await this.submitForm(task.formSelector, true);
        results.push(submitResult);
        
        if (!submitResult.success) {
          return {
            success: false,
            message: 'Form filling succeeded but submission failed',
            error: submitResult.error,
            data: { results }
          };
        }
      }

      return {
        success: true,
        message: `Successfully filled ${task.fields.length} fields`,
        data: { results, fieldsCount: task.fields.length }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Form fill task failed',
        error: error.message,
        data: { results }
      };
    }
  }

  async executeWorkflowWithProgress(
    steps: WorkflowStep[], 
    progressCallback?: (progress: TaskExecutionProgress) => void
  ): Promise<WorkflowResult> {
    const taskId = `workflow_${Date.now()}`;
    const completedSteps: string[] = [];
    const results: Record<string, any> = {};

    const updateProgress = (currentStep: number, message: string, status: any) => {
      const progress: TaskExecutionProgress = {
        taskId,
        currentStep,
        totalSteps: steps.length,
        status,
        message,
        canCancel: status === 'running'
      };

      if (progressCallback) {
        progressCallback(progress);
      }
    };

    try {
      updateProgress(0, 'Starting workflow execution...', 'running');

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        
        updateProgress(i + 1, `Executing step: ${step.name}`, 'running');

        // Check dependencies
        const dependenciesMet = step.dependencies.every(dep => 
          completedSteps.includes(dep)
        );
        
        if (!dependenciesMet) {
          const missingDeps = step.dependencies.filter(dep => 
            !completedSteps.includes(dep)
          );
          throw new Error(`Dependencies not met for step "${step.name}": ${missingDeps.join(', ')}`);
        }

        // Execute step with timeout
        const stepResult = await Promise.race([
          this.executeWorkflowStep(step),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Step timeout')), step.timeout)
          )
        ]);

        results[step.id] = stepResult;
        completedSteps.push(step.id);

        // Check if step failed
        if (stepResult && typeof stepResult === 'object' && 'success' in stepResult && !stepResult.success) {
          throw new Error(`Step "${step.name}" failed: ${stepResult.error || 'Unknown error'}`);
        }
      }

      updateProgress(steps.length, 'Workflow completed successfully', 'completed');

      return {
        success: true,
        completedSteps,
        results
      };
    } catch (error) {
      updateProgress(0, `Workflow failed: ${error.message}`, 'failed');

      return {
        success: false,
        completedSteps,
        failedStep: steps.find(s => !completedSteps.includes(s.id))?.id,
        error: error.message,
        results
      };
    }
  }

  private async executeWorkflowStep(step: WorkflowStep): Promise<any> {
    switch (step.type) {
      case 'navigation':
        return await this.executeNavigationTask(step.task as NavigationTask);
      
      case 'form_fill':
        return await this.executeFormFillTask(step.task as FormFillTask);
      
      case 'search':
        // For search steps, we'll just return success
        // In a real implementation, this would integrate with search functionality
        return {
          success: true,
          message: 'Search step completed',
          data: step.task
        };
      
      case 'custom':
        // For custom steps, execute the provided function if available
        if (typeof step.task === 'function') {
          return await step.task();
        }
        return {
          success: true,
          message: 'Custom step completed',
          data: step.task
        };
      
      default:
        throw new Error(`Unknown step type: ${step.type}`);
    }
  }

  // Utility methods for finding elements
  findElementByText(text: string, tagNames: string[] = ['a', 'button', '[role="button"]']): HTMLElement | null {
    const selector = tagNames.join(', ');
    const elements = document.querySelectorAll(selector);
    
    for (const element of elements) {
      if (element.textContent?.toLowerCase().includes(text.toLowerCase())) {
        return element as HTMLElement;
      }
    }
    
    return null;
  }

  findFormFields(formSelector?: string): FormFieldData[] {
    const forms = formSelector 
      ? document.querySelectorAll(formSelector)
      : document.querySelectorAll('form');
    
    const fields: FormFieldData[] = [];
    
    forms.forEach(form => {
      const inputs = form.querySelectorAll('input, select, textarea');
      inputs.forEach(input => {
        const element = input as HTMLInputElement;
        const name = element.name || element.id;
        
        if (name) {
          fields.push({
            selector: element.name ? `[name="${element.name}"]` : `#${element.id}`,
            value: element.value || '',
            type: (element.type as any) || 'text',
            sensitive: element.type === 'password'
          });
        }
      });
    });
    
    return fields;
  }

  onProgress(taskId: string, callback: (progress: TaskExecutionProgress) => void): void {
    this.progressCallbacks.set(taskId, callback);
  }

  cleanup(): void {
    this.progressCallbacks.clear();
  }
}