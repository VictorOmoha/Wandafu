export type ContentType = 'website' | 'game' | 'component' | 'script' | 'style';

export interface DesignStyle {
  theme: 'modern' | 'classic' | 'minimal' | 'futuristic' | 'retro';
  colorScheme: 'light' | 'dark' | 'auto';
  layout: 'single-page' | 'multi-page' | 'dashboard' | 'blog';
  animations: boolean;
  responsive: boolean;
}

export interface GameParameters {
  genre: 'puzzle' | 'arcade' | 'strategy' | 'adventure' | 'simulation';
  difficulty: 'easy' | 'medium' | 'hard';
  multiplayer: boolean;
  duration: 'short' | 'medium' | 'long';
  controls: 'keyboard' | 'mouse' | 'touch' | 'hybrid';
}

export interface GeneratedContent {
  id: string;
  type: ContentType;
  content: string;
  styles?: string;
  scripts?: string;
  metadata: {
    title: string;
    description: string;
    createdAt: Date;
    tags?: string[];
    author?: string;
  };
}

export interface PreviewData {
  id: string;
  thumbnail?: string;
  previewUrl: string;
  isInteractive: boolean;
  loadTime?: number;
}

export interface GenerationRequest {
  type: ContentType;
  prompt: string;
  style?: DesignStyle;
  parameters?: GameParameters;
  specifications?: any;
}

export interface AIError {
  code: string;
  message: string;
  details?: any;
  retryable: boolean;
}

export interface OfflineFallback {
  type: ContentType;
  template: string;
  customizable: boolean;
}