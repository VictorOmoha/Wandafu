import { CloudAIService, CloudAIConfig, CloudAIResponse } from './CloudAIService';
import { OfflineFallbackService } from './OfflineFallbackService';
import { GeneratedContent, ContentType, DesignStyle, GameParameters, PreviewData } from '../types/ai';

export interface MakeAgentConfig extends CloudAIConfig {
  enableOfflineFallback: boolean;
  preferOfflineForSimpleRequests: boolean;
}

export interface ContentGenerationOptions {
  useOfflineFirst?: boolean;
  requireOnline?: boolean;
  timeout?: number;
}

export class MakeAgentService {
  private cloudService: CloudAIService;
  private offlineService: OfflineFallbackService;
  private config: MakeAgentConfig;

  constructor(config: MakeAgentConfig) {
    this.config = {
      enableOfflineFallback: true,
      preferOfflineForSimpleRequests: false,
      ...config
    };
    
    this.cloudService = new CloudAIService(config);
    this.offlineService = new OfflineFallbackService();
  }

  async generateWebsite(
    prompt: string, 
    style: DesignStyle, 
    options: ContentGenerationOptions = {}
  ): Promise<CloudAIResponse<GeneratedContent>> {
    // Check if we should use offline first
    if (options.useOfflineFirst || this.shouldUseOfflineFirst(prompt)) {
      try {
        const offlineContent = this.offlineService.generateOfflineWebsite(prompt, style);
        return {
          success: true,
          data: offlineContent
        };
      } catch (error) {
        console.warn('Offline generation failed, falling back to cloud:', error);
      }
    }

    // Try cloud service if online and not requiring offline
    if (!options.requireOnline && this.cloudService.isOnline()) {
      const cloudResult = await this.cloudService.generateWebsite(prompt, style);
      
      // If cloud fails and offline fallback is enabled, try offline
      if (!cloudResult.success && this.config.enableOfflineFallback) {
        try {
          const offlineContent = this.offlineService.generateOfflineWebsite(prompt, style);
          return {
            success: true,
            data: {
              ...offlineContent,
              metadata: {
                ...offlineContent.metadata,
                tags: [...(offlineContent.metadata.tags || []), 'fallback']
              }
            }
          };
        } catch (offlineError) {
          console.error('Both cloud and offline generation failed:', offlineError);
        }
      }
      
      return cloudResult;
    }

    // Fallback to offline if cloud is not available
    if (this.config.enableOfflineFallback) {
      try {
        const offlineContent = this.offlineService.generateOfflineWebsite(prompt, style);
        return {
          success: true,
          data: offlineContent
        };
      } catch (error) {
        return {
          success: false,
          error: 'Content generation failed: No internet connection and offline generation unavailable'
        };
      }
    }

    return {
      success: false,
      error: 'Content generation failed: No internet connection and offline fallback disabled'
    };
  }

  async generateGame(
    gameType: string, 
    parameters: GameParameters, 
    options: ContentGenerationOptions = {}
  ): Promise<CloudAIResponse<GeneratedContent>> {
    // Check if we should use offline first
    if (options.useOfflineFirst || this.shouldUseOfflineFirst(`${gameType} game`)) {
      try {
        const offlineContent = this.offlineService.generateOfflineGame(gameType, parameters);
        return {
          success: true,
          data: offlineContent
        };
      } catch (error) {
        console.warn('Offline game generation failed, falling back to cloud:', error);
      }
    }

    // Try cloud service if online
    if (!options.requireOnline && this.cloudService.isOnline()) {
      const cloudResult = await this.cloudService.generateGame(gameType, parameters);
      
      // If cloud fails and offline fallback is enabled, try offline
      if (!cloudResult.success && this.config.enableOfflineFallback) {
        try {
          const offlineContent = this.offlineService.generateOfflineGame(gameType, parameters);
          return {
            success: true,
            data: {
              ...offlineContent,
              metadata: {
                ...offlineContent.metadata,
                tags: [...(offlineContent.metadata.tags || []), 'fallback']
              }
            }
          };
        } catch (offlineError) {
          console.error('Both cloud and offline game generation failed:', offlineError);
        }
      }
      
      return cloudResult;
    }

    // Fallback to offline if cloud is not available
    if (this.config.enableOfflineFallback) {
      try {
        const offlineContent = this.offlineService.generateOfflineGame(gameType, parameters);
        return {
          success: true,
          data: offlineContent
        };
      } catch (error) {
        return {
          success: false,
          error: 'Game generation failed: No internet connection and offline generation unavailable'
        };
      }
    }

    return {
      success: false,
      error: 'Game generation failed: No internet connection and offline fallback disabled'
    };
  }

  async generateContent(
    type: ContentType, 
    specifications: any, 
    options: ContentGenerationOptions = {}
  ): Promise<CloudAIResponse<GeneratedContent>> {
    // Check if we should use offline first
    if (options.useOfflineFirst || this.shouldUseOfflineFirst(`${type} content`)) {
      try {
        const offlineContent = this.offlineService.generateOfflineContent(type, specifications);
        return {
          success: true,
          data: offlineContent
        };
      } catch (error) {
        console.warn('Offline content generation failed, falling back to cloud:', error);
      }
    }

    // Try cloud service if online
    if (!options.requireOnline && this.cloudService.isOnline()) {
      const cloudResult = await this.cloudService.generateContent(type, specifications);
      
      // If cloud fails and offline fallback is enabled, try offline
      if (!cloudResult.success && this.config.enableOfflineFallback) {
        try {
          const offlineContent = this.offlineService.generateOfflineContent(type, specifications);
          return {
            success: true,
            data: {
              ...offlineContent,
              metadata: {
                ...offlineContent.metadata,
                tags: [...(offlineContent.metadata.tags || []), 'fallback']
              }
            }
          };
        } catch (offlineError) {
          console.error('Both cloud and offline content generation failed:', offlineError);
        }
      }
      
      return cloudResult;
    }

    // Fallback to offline if cloud is not available
    if (this.config.enableOfflineFallback) {
      try {
        const offlineContent = this.offlineService.generateOfflineContent(type, specifications);
        return {
          success: true,
          data: offlineContent
        };
      } catch (error) {
        return {
          success: false,
          error: 'Content generation failed: No internet connection and offline generation unavailable'
        };
      }
    }

    return {
      success: false,
      error: 'Content generation failed: No internet connection and offline fallback disabled'
    };
  }

  async previewContent(content: GeneratedContent): Promise<PreviewData> {
    const previewId = `preview-${content.id}`;
    
    // Create a blob URL for the content preview
    const htmlContent = this.createPreviewHTML(content);
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const previewUrl = URL.createObjectURL(blob);

    // Generate thumbnail if possible
    let thumbnail: string | undefined;
    try {
      thumbnail = await this.generateThumbnail(content);
    } catch (error) {
      console.warn('Failed to generate thumbnail:', error);
    }

    return {
      id: previewId,
      thumbnail,
      previewUrl,
      isInteractive: content.type === 'game' || !!content.scripts,
      loadTime: Date.now()
    };
  }

  private createPreviewHTML(content: GeneratedContent): string {
    const styles = content.styles || '';
    const scripts = content.scripts || '';
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${content.metadata.title}</title>
    <style>
      ${styles}
      
      /* Preview-specific styles */
      body {
        margin: 0;
        padding: 20px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      
      .preview-header {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 10px 20px;
        font-size: 14px;
        z-index: 10000;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      
      .preview-content {
        margin-top: 60px;
      }
      
      .preview-badge {
        background: #007acc;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
      }
    </style>
</head>
<body>
    <div class="preview-header">
      <span>Preview: ${content.metadata.title}</span>
      <span class="preview-badge">${content.type.toUpperCase()}</span>
    </div>
    <div class="preview-content">
      ${content.content}
    </div>
    <script>
      ${scripts}
      
      // Preview-specific scripts
      console.log('Preview loaded for:', '${content.metadata.title}');
      
      // Prevent navigation in preview
      document.addEventListener('click', function(e) {
        const target = e.target;
        if (target.tagName === 'A' && target.href) {
          e.preventDefault();
          console.log('Navigation prevented in preview mode');
        }
      });
    </script>
</body>
</html>`;
  }

  private async generateThumbnail(content: GeneratedContent): Promise<string> {
    // This is a simplified thumbnail generation
    // In a real implementation, you might use a headless browser or canvas
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Canvas context not available');
    }

    // Draw a simple representation based on content type
    ctx.fillStyle = this.getTypeColor(content.type);
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'white';
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(content.type.toUpperCase(), canvas.width / 2, canvas.height / 2);
    
    ctx.font = '14px Arial';
    ctx.fillText(content.metadata.title, canvas.width / 2, canvas.height / 2 + 30);

    return canvas.toDataURL('image/png');
  }

  private getTypeColor(type: ContentType): string {
    const colors = {
      website: '#4CAF50',
      game: '#FF9800',
      component: '#2196F3',
      script: '#9C27B0',
      style: '#E91E63'
    };
    return colors[type] || '#607D8B';
  }

  private shouldUseOfflineFirst(prompt: string): boolean {
    if (!this.config.preferOfflineForSimpleRequests) {
      return false;
    }

    // Simple heuristics to determine if a request is "simple"
    const simpleKeywords = [
      'basic', 'simple', 'minimal', 'template', 'starter',
      'hello world', 'example', 'demo', 'test'
    ];

    const promptLower = prompt.toLowerCase();
    return simpleKeywords.some(keyword => promptLower.includes(keyword)) ||
           prompt.length < 50; // Short prompts are likely simple
  }

  // Utility methods
  isOnline(): boolean {
    return this.cloudService.isOnline();
  }

  async testCloudConnection(): Promise<boolean> {
    return this.cloudService.testConnection();
  }

  isOfflineAvailable(): boolean {
    return this.offlineService.isAvailable();
  }

  getOfflineTemplates(type: ContentType) {
    return this.offlineService.getAvailableTemplates(type);
  }

  updateConfig(newConfig: Partial<MakeAgentConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Update cloud service config if needed
    if (newConfig.openaiApiKey || newConfig.baseUrl || newConfig.timeout || newConfig.maxRetries) {
      this.cloudService = new CloudAIService({
        ...this.config,
        ...newConfig
      });
    }
  }

  // Cleanup method for preview URLs
  cleanupPreview(previewData: PreviewData): void {
    if (previewData.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewData.previewUrl);
    }
  }
}