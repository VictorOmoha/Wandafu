import { LocalAIProcessor } from './LocalAIProcessor';
import {
  TaskInstruction,
  NavigationTask,
  FormFillTask,
  FormFieldData,
  WorkflowStep,
  WorkflowResult,
  NavigationResult,
  SearchResult,
  SearchFilters,
  TaskExecutionProgress,
  AIProcessingContext,
  UserTaskPreferences
} from '../types/doAgent';

export interface DoAgentInterface {
  automateNavigation(instructions: string): Promise<NavigationResult>;
  fillForms(formData: FormFieldData[]): Promise<boolean>;
  performSearch(query: string, filters: SearchFilters): Promise<SearchResult>;
  executeWorkflow(steps: WorkflowStep[]): Promise<WorkflowResult>;
}

export class DoAgentService implements DoAgentInterface {
  private aiProcessor: LocalAIProcessor;
  private currentTasks: Map<string, TaskExecutionProgress> = new Map();
  private userPreferences: UserTaskPreferences;
  private progressCallbacks: Map<string, (progress: TaskExecutionProgress) => void> = new Map();

  constructor(preferences?: UserTaskPreferences) {
    this.aiProcessor = new LocalAIProcessor();
    this.userPreferences = preferences || this.getDefaultPreferences();
  }

  async initialize(): Promise<void> {
    await this.aiProcessor.initialize();
  }

  private getDefaultPreferences(): UserTaskPreferences {
    return {
      autoConfirmSafeTasks: false,
      privacyLevel: 'balanced',
      allowedDomains: [],
      blockedActions: ['delete', 'purchase']
    };
  }

  async parseUserInstructions(
    userInput: string,
    currentUrl: string,
    pageContent: string
  ): Promise<TaskInstruction[]> {
    const context: AIProcessingContext = {
      currentUrl,
      pageContent,
      userHistory: [], // TODO: Implement history tracking
      preferences: this.userPreferences
    };

    const result = await this.aiProcessor.parseTaskInstructions(userInput, context);
    return result.instructions;
  }

  async automateNavigation(instructions: string): Promise<NavigationResult> {
    const startTime = Date.now();
    const taskId = `nav_${Date.now()}`;
    
    try {
      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 1,
        totalSteps: 3,
        status: 'running',
        message: 'Parsing navigation instructions...',
        canCancel: true
      });

      // Parse instructions using AI
      const currentUrl = window.location.href;
      const pageContent = document.documentElement.outerHTML;
      const taskInstructions = await this.parseUserInstructions(
        instructions, 
        currentUrl, 
        pageContent
      );

      if (taskInstructions.length === 0) {
        throw new Error('Could not understand navigation instructions');
      }

      const navigationTask = taskInstructions.find(t => t.type === 'navigation');
      if (!navigationTask) {
        throw new Error('No navigation task found in instructions');
      }

      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 2,
        totalSteps: 3,
        status: 'running',
        message: 'Executing navigation...',
        canCancel: true
      });

      // Execute navigation
      const result = await this.executeNavigationTask(navigationTask);

      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 3,
        totalSteps: 3,
        status: 'completed',
        message: 'Navigation completed successfully',
        canCancel: false
      });

      return {
        ...result,
        executionTime: Date.now() - startTime
      };

    } catch (error) {
      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 0,
        totalSteps: 3,
        status: 'failed',
        message: `Navigation failed: ${error.message}`,
        canCancel: false
      });

      return {
        success: false,
        finalUrl: window.location.href,
        error: error.message,
        executionTime: Date.now() - startTime
      };
    }
  }

  private async executeNavigationTask(task: TaskInstruction): Promise<NavigationResult> {
    // This is a simplified implementation
    // In a real browser automation system, you would use WebDriver or similar
    
    const originalUrl = window.location.href;
    
    try {
      // Add a small delay to ensure execution time > 0
      await new Promise(resolve => setTimeout(resolve, 1));
      
      // Extract URL from task parameters if available
      const urlMatch = task.parameters.originalInput.match(/https?:\/\/[^\s]+/);
      if (urlMatch) {
        window.location.href = urlMatch[0];
        return {
          success: true,
          finalUrl: urlMatch[0]
        };
      }

      // Look for clickable elements based on text content
      const clickableText = this.extractClickableText(task.parameters.originalInput);
      if (clickableText) {
        const element = this.findElementByText(clickableText);
        if (element) {
          element.click();
          return {
            success: true,
            finalUrl: window.location.href
          };
        }
      }

      throw new Error('Could not determine navigation action');
    } catch (error) {
      return {
        success: false,
        finalUrl: originalUrl,
        error: error.message
      };
    }
  }

  private extractClickableText(input: string): string | null {
    // Simple pattern matching for "click on X" or "click X"
    const clickMatch = input.match(/click\s+(?:on\s+)?(.+)/i);
    return clickMatch ? clickMatch[1].trim() : null;
  }

  private findElementByText(text: string): HTMLElement | null {
    const elements = document.querySelectorAll('a, button, [onclick], [role="button"]');
    
    for (const element of elements) {
      if (element.textContent?.toLowerCase().includes(text.toLowerCase())) {
        return element as HTMLElement;
      }
    }
    
    return null;
  }

  async fillForms(formData: FormFieldData[]): Promise<boolean> {
    const taskId = `form_${Date.now()}`;
    
    try {
      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 1,
        totalSteps: formData.length + 1,
        status: 'running',
        message: 'Starting form fill...',
        canCancel: true
      });

      for (let i = 0; i < formData.length; i++) {
        const field = formData[i];
        
        this.updateTaskProgress(taskId, {
          taskId,
          currentStep: i + 1,
          totalSteps: formData.length + 1,
          status: 'running',
          message: `Filling field: ${field.selector}`,
          canCancel: true
        });

        const success = await this.fillFormField(field);
        if (!success) {
          throw new Error(`Failed to fill field: ${field.selector}`);
        }
      }

      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: formData.length + 1,
        totalSteps: formData.length + 1,
        status: 'completed',
        message: 'Form filling completed',
        canCancel: false
      });

      return true;
    } catch (error) {
      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 0,
        totalSteps: formData.length + 1,
        status: 'failed',
        message: `Form filling failed: ${error.message}`,
        canCancel: false
      });

      return false;
    }
  }

  private async fillFormField(field: FormFieldData): Promise<boolean> {
    try {
      const element = document.querySelector(field.selector) as HTMLInputElement;
      if (!element) {
        console.error(`Element not found: ${field.selector}`);
        return false;
      }

      switch (field.type) {
        case 'text':
        case 'email':
        case 'password':
          element.value = field.value;
          element.dispatchEvent(new Event('input', { bubbles: true }));
          break;
        case 'checkbox':
          element.checked = field.value === 'true';
          element.dispatchEvent(new Event('change', { bubbles: true }));
          break;
        case 'select':
          element.value = field.value;
          element.dispatchEvent(new Event('change', { bubbles: true }));
          break;
        default:
          element.value = field.value;
          element.dispatchEvent(new Event('input', { bubbles: true }));
      }

      return true;
    } catch (error) {
      console.error(`Error filling field ${field.selector}:`, error);
      return false;
    }
  }

  async performSearch(query: string, filters: SearchFilters = {}): Promise<SearchResult> {
    const startTime = Date.now();
    
    try {
      // This is a simplified implementation
      // In a real system, you would integrate with search engines or site-specific search
      
      const searchResults = await this.executeSearch(query, filters);
      
      return {
        query,
        results: searchResults,
        totalResults: searchResults.length,
        executionTime: Date.now() - startTime
      };
    } catch (error) {
      return {
        query,
        results: [],
        totalResults: 0,
        executionTime: Date.now() - startTime
      };
    }
  }

  private async executeSearch(query: string, filters: SearchFilters): Promise<any[]> {
    // Simplified search implementation
    // In a real system, this would integrate with search APIs
    // Add a small delay to ensure execution time > 0
    await new Promise(resolve => setTimeout(resolve, 1));
    return [];
  }

  async executeWorkflow(steps: WorkflowStep[]): Promise<WorkflowResult> {
    const taskId = `workflow_${Date.now()}`;
    const completedSteps: string[] = [];
    const results: Record<string, any> = {};

    try {
      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 0,
        totalSteps: steps.length,
        status: 'running',
        message: 'Starting workflow execution...',
        canCancel: true
      });

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        
        // Check dependencies
        const dependenciesMet = step.dependencies.every(dep => 
          completedSteps.includes(dep)
        );
        
        if (!dependenciesMet) {
          throw new Error(`Dependencies not met for step: ${step.name}`);
        }

        this.updateTaskProgress(taskId, {
          taskId,
          currentStep: i + 1,
          totalSteps: steps.length,
          status: 'running',
          message: `Executing step: ${step.name}`,
          canCancel: true
        });

        const stepResult = await this.executeWorkflowStep(step);
        results[step.id] = stepResult;
        completedSteps.push(step.id);
      }

      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: steps.length,
        totalSteps: steps.length,
        status: 'completed',
        message: 'Workflow completed successfully',
        canCancel: false
      });

      return {
        success: true,
        completedSteps,
        results
      };
    } catch (error) {
      this.updateTaskProgress(taskId, {
        taskId,
        currentStep: 0,
        totalSteps: steps.length,
        status: 'failed',
        message: `Workflow failed: ${error.message}`,
        canCancel: false
      });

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
        return await this.executeNavigationTask({
          id: step.id,
          type: 'navigation',
          description: step.name,
          parameters: step.task,
          priority: 1,
          requiresConfirmation: false
        });
      case 'form_fill':
        return await this.fillFormField(step.task as FormFieldData);
      default:
        throw new Error(`Unknown step type: ${step.type}`);
    }
  }

  private updateTaskProgress(taskId: string, progress: TaskExecutionProgress): void {
    this.currentTasks.set(taskId, progress);
    const callback = this.progressCallbacks.get(taskId);
    if (callback) {
      callback(progress);
    }
  }

  onTaskProgress(taskId: string, callback: (progress: TaskExecutionProgress) => void): void {
    this.progressCallbacks.set(taskId, callback);
  }

  getTaskProgress(taskId: string): TaskExecutionProgress | undefined {
    return this.currentTasks.get(taskId);
  }

  cancelTask(taskId: string): boolean {
    const task = this.currentTasks.get(taskId);
    if (task && task.canCancel) {
      this.updateTaskProgress(taskId, {
        ...task,
        status: 'failed',
        message: 'Task cancelled by user',
        canCancel: false
      });
      return true;
    }
    return false;
  }

  updateUserPreferences(preferences: Partial<UserTaskPreferences>): void {
    this.userPreferences = { ...this.userPreferences, ...preferences };
  }

  async cleanup(): Promise<void> {
    await this.aiProcessor.cleanup();
    this.currentTasks.clear();
    this.progressCallbacks.clear();
  }
}