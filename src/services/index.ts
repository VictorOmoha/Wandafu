// Service interfaces and base implementations
export * from './ContentAnalysisService'
export * from './ChatAgentService'

export interface BrowserService {
  createTab(url: string): Promise<string>
  closeTab(tabId: string): Promise<void>
  navigateTab(tabId: string, url: string): Promise<void>
  getCurrentTabContent(): Promise<string>
}

export interface AIService {
  analyzeWebpage(content: string, url: string): Promise<any>
  chatWithUser(message: string, context: any): Promise<string>
  automateTask(task: string): Promise<any>
  generateContent(prompt: string, type: string): Promise<any>
}

export interface StorageService {
  saveUserPreferences(preferences: any): Promise<void>
  getUserPreferences(): Promise<any>
  saveTabState(tabs: any[]): Promise<void>
  getTabState(): Promise<any[]>
}

export interface MediaService {
  captureScreenshot(): Promise<any>
  popOutVideo(videoData: any): Promise<void>
  manageDownloads(): Promise<any>
}

// Base implementations will be created in later tasks
export class BaseBrowserService implements BrowserService {
  async createTab(_url: string): Promise<string> {
    // Implementation will be added in task 3
    throw new Error('Not implemented yet')
  }

  async closeTab(_tabId: string): Promise<void> {
    // Implementation will be added in task 3
    throw new Error('Not implemented yet')
  }

  async navigateTab(_tabId: string, _url: string): Promise<void> {
    // Implementation will be added in task 3
    throw new Error('Not implemented yet')
  }

  async getCurrentTabContent(): Promise<string> {
    // Implementation will be added in task 3
    throw new Error('Not implemented yet')
  }
}