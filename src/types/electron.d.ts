// Electron-specific type definitions

declare global {
  interface Window {
    electronAPI: {
      // Browser operations
      createTab: (url: string) => Promise<any>
      closeTab: (tabId: string) => Promise<void>
      navigateTab: (tabId: string, url: string) => Promise<void>
      getTab: (tabId: string) => Promise<any>
      getAllTabs: () => Promise<any[]>
      updateTabUsage: (tabId: string) => Promise<void>
      setActiveTab: (tabId: string) => Promise<void>
      
      // AI operations
      chatWithAI: (message: string, context: any) => Promise<any>
      automateTask: (task: string) => Promise<any>
      generateContent: (prompt: string, type: string) => Promise<any>
      
      // Media operations
      captureScreenshot: () => Promise<any>
      exportScreenshot: (screenshot: any, exportPath?: string) => Promise<any>
      deleteScreenshot: (screenshot: any) => Promise<any>
      organizeScreenshots: (screenshots: any[]) => Promise<any>
      popOutVideo: (videoData: any) => Promise<any>
      detectVideos: (tabId: string) => Promise<any>
      getTabVideos: (tabId: string) => Promise<any>
      syncVideoState: (videoId: string, state: any) => Promise<any>
      
      // Event listeners
      onLoadVideo: (callback: (videoData: any) => void) => void
      onSyncVideoState: (callback: (data: any) => void) => void
      notifyVideoStateChange: (videoId: string, state: any) => void
      onScreenshotCaptured: (callback: (screenshot: any) => void) => void
      
      // Platform operations
      getPlatformInfo: () => Promise<any>
      checkSystemRequirements: () => Promise<any>
      getDefaultSavePath: (type: 'screenshots' | 'downloads' | 'generated-content') => Promise<string>
      windowControl: (action: 'minimize' | 'maximize' | 'close') => Promise<void>
      saveFile: (data: Buffer | string, options: any) => Promise<any>
      
      // Settings
      getUserPreferences: () => Promise<any>
      saveUserPreferences: (preferences: any) => Promise<boolean>
      
      // External operations
      openExternal: (url: string) => Promise<{ success: boolean; error?: string }>
    }
  }

  namespace JSX {
    interface IntrinsicElements {
      webview: React.DetailedHTMLProps<React.HTMLAttributes<HTMLWebViewElement>, HTMLWebViewElement> & {
        src?: string
        partition?: string
        allowpopups?: boolean
        nodeintegration?: boolean
        plugins?: boolean
        preload?: string
        httpreferrer?: string
        useragent?: string
        disablewebsecurity?: boolean
        webpreferences?: string
      }
    }
  }
}

// Webview element interface
interface HTMLWebViewElement extends HTMLElement {
  src: string
  canGoBack(): boolean
  canGoForward(): boolean
  goBack(): void
  goForward(): void
  reload(): void
  stop(): void
  executeJavaScript(code: string): Promise<any>
  insertCSS(css: string): Promise<string>
  openDevTools(): void
  closeDevTools(): void
  isDevToolsOpened(): boolean
  isDevToolsFocused(): boolean
  inspectElement(x: number, y: number): void
  setAudioMuted(muted: boolean): void
  isAudioMuted(): boolean
  undo(): void
  redo(): void
  cut(): void
  copy(): void
  paste(): void
  pasteAndMatchStyle(): void
  delete(): void
  selectAll(): void
  unselect(): void
  replace(text: string): void
  replaceMisspelling(text: string): void
  findInPage(text: string, options?: any): number
  stopFindInPage(action: 'clearSelection' | 'keepSelection' | 'activateSelection'): void
  print(options?: any): void
  printToPDF(options: any): Promise<Buffer>
  capturePage(rect?: any): Promise<any>
  setZoomFactor(factor: number): void
  setZoomLevel(level: number): void
  getZoomFactor(): number
  getZoomLevel(): number
  setVisualZoomLevelLimits(minimumLevel: number, maximumLevel: number): void
  showDefinitionForSelection(): void
  getWebContentsId(): number
}

export {}