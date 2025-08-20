import * as tf from '@tensorflow/tfjs';
import { 
  TaskInstruction, 
  TaskParsingResult, 
  AIProcessingContext,
  UserTaskPreferences 
} from '../types/doAgent';

export class LocalAIProcessor {
  private model: tf.LayersModel | null = null;
  private isInitialized = false;
  private tokenizer: Map<string, number> = new Map();
  private reverseTokenizer: Map<number, string> = new Map();

  constructor() {
    this.initializeTokenizer();
  }

  async initialize(): Promise<void> {
    try {
      // For now, we'll use a simple rule-based approach
      // In a real implementation, you would load a pre-trained model
      this.isInitialized = true;
      console.log('Local AI Processor initialized');
    } catch (error) {
      console.error('Failed to initialize Local AI Processor:', error);
      throw error;
    }
  }

  private initializeTokenizer(): void {
    // Simple tokenizer for basic task understanding
    const commonTokens = [
      'navigate', 'go', 'click', 'fill', 'form', 'search', 'find', 'scroll',
      'wait', 'submit', 'login', 'register', 'buy', 'purchase', 'download',
      'upload', 'save', 'delete', 'edit', 'update', 'create', 'open', 'close'
    ];

    commonTokens.forEach((token, index) => {
      this.tokenizer.set(token.toLowerCase(), index);
      this.reverseTokenizer.set(index, token.toLowerCase());
    });
  }

  async parseTaskInstructions(
    userInput: string, 
    context: AIProcessingContext
  ): Promise<TaskParsingResult> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const instructions = await this.analyzeUserInput(userInput, context);
      const confidence = this.calculateConfidence(userInput, instructions);
      const requiresUserInput = this.determineIfUserInputRequired(instructions);
      const suggestedActions = this.generateSuggestedActions(userInput, context);

      return {
        instructions,
        confidence,
        requiresUserInput,
        suggestedActions
      };
    } catch (error) {
      console.error('Error parsing task instructions:', error);
      return {
        instructions: [],
        confidence: 0,
        requiresUserInput: true,
        suggestedActions: ['Please rephrase your request']
      };
    }
  }

  private async analyzeUserInput(
    userInput: string, 
    context: AIProcessingContext
  ): Promise<TaskInstruction[]> {
    const instructions: TaskInstruction[] = [];
    const lowercaseInput = userInput.toLowerCase();
    
    // Rule-based parsing for common patterns
    if (this.containsNavigationKeywords(lowercaseInput)) {
      instructions.push(this.createNavigationInstruction(userInput, context));
    }
    
    if (this.containsFormKeywords(lowercaseInput)) {
      instructions.push(this.createFormFillInstruction(userInput, context));
    }
    
    if (this.containsSearchKeywords(lowercaseInput)) {
      instructions.push(this.createSearchInstruction(userInput, context));
    }

    return instructions;
  }

  private containsNavigationKeywords(input: string): boolean {
    const navigationKeywords = ['navigate', 'go to', 'visit', 'open', 'click'];
    return navigationKeywords.some(keyword => input.includes(keyword));
  }

  private containsFormKeywords(input: string): boolean {
    const formKeywords = ['fill', 'form', 'submit', 'login', 'register', 'sign up'];
    return formKeywords.some(keyword => input.includes(keyword));
  }

  private containsSearchKeywords(input: string): boolean {
    const searchKeywords = ['search', 'find', 'look for', 'query'];
    return searchKeywords.some(keyword => input.includes(keyword));
  }

  private createNavigationInstruction(
    userInput: string, 
    context: AIProcessingContext
  ): TaskInstruction {
    return {
      id: `nav_${Date.now()}`,
      type: 'navigation',
      description: `Navigate based on: ${userInput}`,
      parameters: {
        originalInput: userInput,
        currentUrl: context.currentUrl
      },
      priority: 1,
      requiresConfirmation: this.requiresConfirmation(userInput, context.preferences)
    };
  }

  private createFormFillInstruction(
    userInput: string, 
    context: AIProcessingContext
  ): TaskInstruction {
    return {
      id: `form_${Date.now()}`,
      type: 'form_fill',
      description: `Fill form based on: ${userInput}`,
      parameters: {
        originalInput: userInput,
        currentUrl: context.currentUrl
      },
      priority: 2,
      requiresConfirmation: true // Always require confirmation for form filling
    };
  }

  private createSearchInstruction(
    userInput: string, 
    context: AIProcessingContext
  ): TaskInstruction {
    return {
      id: `search_${Date.now()}`,
      type: 'search',
      description: `Search based on: ${userInput}`,
      parameters: {
        originalInput: userInput,
        currentUrl: context.currentUrl
      },
      priority: 1,
      requiresConfirmation: false
    };
  }

  private calculateConfidence(userInput: string, instructions: TaskInstruction[]): number {
    if (instructions.length === 0) return 0;
    
    // Simple confidence calculation based on keyword matches
    const tokens = userInput.toLowerCase().split(/\s+/);
    const recognizedTokens = tokens.filter(token => this.tokenizer.has(token));
    
    return Math.min(0.9, recognizedTokens.length / tokens.length);
  }

  private determineIfUserInputRequired(instructions: TaskInstruction[]): boolean {
    return instructions.length === 0 || 
           instructions.some(inst => inst.requiresConfirmation);
  }

  private generateSuggestedActions(
    userInput: string, 
    context: AIProcessingContext
  ): string[] {
    const suggestions: string[] = [];
    
    if (context.currentUrl.includes('google.com')) {
      suggestions.push('Search for something');
      suggestions.push('Navigate to a specific website');
    }
    
    if (context.pageContent.includes('form')) {
      suggestions.push('Fill out the form on this page');
    }
    
    suggestions.push('Take a screenshot');
    suggestions.push('Scroll down to see more content');
    
    return suggestions;
  }

  private requiresConfirmation(
    userInput: string, 
    preferences: UserTaskPreferences
  ): boolean {
    if (preferences.privacyLevel === 'strict') return true;
    if (preferences.privacyLevel === 'open' && preferences.autoConfirmSafeTasks) return false;
    
    // Check for sensitive actions
    const sensitiveKeywords = ['submit', 'purchase', 'buy', 'delete', 'login'];
    return sensitiveKeywords.some(keyword => 
      userInput.toLowerCase().includes(keyword)
    );
  }

  async processTaskContext(
    pageContent: string, 
    userHistory: string[]
  ): Promise<Record<string, any>> {
    // Extract relevant information from page content
    const context = {
      hasForm: pageContent.includes('<form'),
      hasSearchBox: pageContent.includes('type="search"') || 
                   pageContent.includes('search'),
      hasButtons: pageContent.includes('<button'),
      hasLinks: pageContent.includes('<a href'),
      pageTitle: this.extractPageTitle(pageContent),
      formFields: this.extractFormFields(pageContent)
    };

    return context;
  }

  private extractPageTitle(pageContent: string): string {
    const titleMatch = pageContent.match(/<title>(.*?)<\/title>/i);
    return titleMatch ? titleMatch[1] : 'Unknown Page';
  }

  private extractFormFields(pageContent: string): string[] {
    const inputMatches = pageContent.match(/<input[^>]*>/gi) || [];
    return inputMatches.map(input => {
      const nameMatch = input.match(/name="([^"]*)"/i);
      const typeMatch = input.match(/type="([^"]*)"/i);
      return `${nameMatch?.[1] || 'unknown'} (${typeMatch?.[1] || 'text'})`;
    });
  }

  getInitializationStatus(): boolean {
    return this.isInitialized;
  }

  async cleanup(): Promise<void> {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
    this.isInitialized = false;
  }
}