import { GeneratedContent, ContentType, DesignStyle, GameParameters } from '../types/ai';

export interface CloudAIConfig {
  openaiApiKey?: string;
  baseUrl?: string;
  timeout?: number;
  maxRetries?: number;
}

export interface CloudAIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  retryAfter?: number;
}

export class CloudAIService {
  private config: CloudAIConfig;
  private retryCount: Map<string, number> = new Map();

  constructor(config: CloudAIConfig) {
    this.config = {
      timeout: 30000,
      maxRetries: 3,
      ...config
    };
  }

  async generateWebsite(prompt: string, style: DesignStyle): Promise<CloudAIResponse<GeneratedContent>> {
    const requestId = `website-${Date.now()}`;
    
    try {
      const response = await this.makeRequest('/generate/website', {
        prompt,
        style,
        type: 'website'
      }, requestId);

      return {
        success: true,
        data: {
          id: requestId,
          type: 'website' as ContentType,
          content: response.html,
          styles: response.css,
          scripts: response.js,
          metadata: {
            title: response.title || 'Generated Website',
            description: response.description || '',
            createdAt: new Date()
          }
        }
      };
    } catch (error) {
      return this.handleError(error, requestId);
    }
  }

  async generateGame(gameType: string, parameters: GameParameters): Promise<CloudAIResponse<GeneratedContent>> {
    const requestId = `game-${Date.now()}`;
    
    try {
      const response = await this.makeRequest('/generate/game', {
        gameType,
        parameters,
        type: 'game'
      }, requestId);

      return {
        success: true,
        data: {
          id: requestId,
          type: 'game' as ContentType,
          content: response.html,
          styles: response.css,
          scripts: response.js,
          metadata: {
            title: response.title || `Generated ${gameType} Game`,
            description: response.description || '',
            createdAt: new Date()
          }
        }
      };
    } catch (error) {
      return this.handleError(error, requestId);
    }
  }

  async generateContent(type: ContentType, specifications: any): Promise<CloudAIResponse<GeneratedContent>> {
    const requestId = `content-${Date.now()}`;
    
    try {
      const response = await this.makeRequest('/generate/content', {
        type,
        specifications
      }, requestId);

      return {
        success: true,
        data: {
          id: requestId,
          type,
          content: response.content,
          styles: response.styles,
          scripts: response.scripts,
          metadata: {
            title: response.title || 'Generated Content',
            description: response.description || '',
            createdAt: new Date()
          }
        }
      };
    } catch (error) {
      return this.handleError(error, requestId);
    }
  }

  private async makeRequest(endpoint: string, data: any, requestId: string): Promise<any> {
    const url = `${this.config.baseUrl || 'https://api.openai.com/v1'}${endpoint}`;
    const retries = this.retryCount.get(requestId) || 0;

    if (retries >= (this.config.maxRetries || 3)) {
      throw new Error('Maximum retry attempts exceeded');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.openaiApiKey}`,
          'User-Agent': 'AI-Browser/1.0'
        },
        body: JSON.stringify(data),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status === 429) {
          const retryAfter = parseInt(response.headers.get('Retry-After') || '60');
          throw new Error(`Rate limited. Retry after ${retryAfter} seconds`);
        }
        
        if (response.status >= 500) {
          throw new Error(`Server error: ${response.status}`);
        }
        
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      this.retryCount.delete(requestId);
      return result;

    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      
      // Implement exponential backoff for retryable errors
      if (this.isRetryableError(error)) {
        this.retryCount.set(requestId, retries + 1);
        const delay = Math.pow(2, retries) * 1000; // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.makeRequest(endpoint, data, requestId);
      }
      
      throw error;
    }
  }

  private isRetryableError(error: any): boolean {
    const retryableErrors = [
      'Request timeout',
      'Server error',
      'Network error',
      'ECONNRESET',
      'ENOTFOUND',
      'ECONNREFUSED'
    ];
    
    return retryableErrors.some(retryableError => 
      error.message?.includes(retryableError) || error.code?.includes(retryableError)
    );
  }

  private handleError(error: any, requestId: string): CloudAIResponse<GeneratedContent> {
    console.error(`CloudAI request ${requestId} failed:`, error);
    
    let errorMessage = 'Unknown error occurred';
    let retryAfter: number | undefined;

    if (error.message?.includes('Rate limited')) {
      errorMessage = 'API rate limit exceeded. Please try again later.';
      retryAfter = 60;
    } else if (error.message?.includes('timeout')) {
      errorMessage = 'Request timed out. Please check your connection and try again.';
    } else if (error.message?.includes('Network error')) {
      errorMessage = 'Network error. Please check your internet connection.';
    } else if (error.message?.includes('Server error')) {
      errorMessage = 'AI service is temporarily unavailable. Please try again later.';
    } else if (error.message) {
      errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
      retryAfter
    };
  }

  isOnline(): boolean {
    return navigator.onLine;
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.config.baseUrl || 'https://api.openai.com'}/health`, {
        method: 'GET',
        timeout: 5000
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}