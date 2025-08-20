export interface TaskInstruction {
  id: string;
  type: 'navigation' | 'form_fill' | 'search' | 'workflow';
  description: string;
  parameters: Record<string, any>;
  priority: number;
  requiresConfirmation: boolean;
}

export interface NavigationTask {
  url?: string;
  action: 'click' | 'scroll' | 'wait' | 'navigate';
  selector?: string;
  value?: string;
  waitTime?: number;
}

export interface FormFillTask {
  formSelector: string;
  fields: FormFieldData[];
  submitAfterFill: boolean;
  requiresUserConfirmation: boolean;
}

export interface FormFieldData {
  selector: string;
  value: string;
  type: 'text' | 'email' | 'password' | 'select' | 'checkbox' | 'radio';
  sensitive: boolean;
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: 'navigation' | 'form_fill' | 'search' | 'custom';
  task: NavigationTask | FormFillTask | any;
  dependencies: string[];
  timeout: number;
}

export interface WorkflowResult {
  success: boolean;
  completedSteps: string[];
  failedStep?: string;
  error?: string;
  results: Record<string, any>;
}

export interface TaskParsingResult {
  instructions: TaskInstruction[];
  confidence: number;
  requiresUserInput: boolean;
  suggestedActions: string[];
}

export interface AIProcessingContext {
  currentUrl: string;
  pageContent: string;
  userHistory: string[];
  preferences: UserTaskPreferences;
}

export interface UserTaskPreferences {
  autoConfirmSafeTasks: boolean;
  privacyLevel: 'strict' | 'balanced' | 'open';
  allowedDomains: string[];
  blockedActions: string[];
}

export interface TaskExecutionProgress {
  taskId: string;
  currentStep: number;
  totalSteps: number;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'waiting_confirmation';
  message: string;
  canCancel: boolean;
}

export interface NavigationResult {
  success: boolean;
  finalUrl: string;
  error?: string;
  screenshotPath?: string;
  executionTime: number;
}

export interface SearchResult {
  query: string;
  results: SearchResultItem[];
  totalResults: number;
  executionTime: number;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  relevanceScore: number;
}

export interface SearchFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  domain?: string;
  fileType?: string;
  language?: string;
}