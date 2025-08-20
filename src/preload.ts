// Electron preload script for secure communication between main and renderer processes
import { contextBridge, ipcRenderer } from 'electron'

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Browser operations
  createTab: (url: string) => ipcRenderer.invoke('create-tab', url),
  closeTab: (tabId: string) => ipcRenderer.invoke('close-tab', tabId),
  navigateTab: (tabId: string, url: string) => ipcRenderer.invoke('navigate-tab', tabId, url),
  getTab: (tabId: string) => ipcRenderer.invoke('get-tab', tabId),
  getAllTabs: () => ipcRenderer.invoke('get-all-tabs'),
  updateTabUsage: (tabId: string) => ipcRenderer.invoke('update-tab-usage', tabId),
  setActiveTab: (tabId: string) => ipcRenderer.invoke('set-active-tab', tabId),
  
  // AI operations
  chatWithAI: (message: string, context: any) => ipcRenderer.invoke('chat-ai', message, context),
  automateTask: (task: string) => ipcRenderer.invoke('automate-task', task),
  generateContent: (prompt: string, type: string) => ipcRenderer.invoke('generate-content', prompt, type),
  
  // Media operations
  captureScreenshot: () => ipcRenderer.invoke('capture-screenshot'),
  exportScreenshot: (screenshot: any, exportPath?: string) => ipcRenderer.invoke('export-screenshot', screenshot, exportPath),
  deleteScreenshot: (screenshot: any) => ipcRenderer.invoke('delete-screenshot', screenshot),
  organizeScreenshots: (screenshots: any[]) => ipcRenderer.invoke('organize-screenshots', screenshots),
  popOutVideo: (videoData: any) => ipcRenderer.invoke('pop-out-video', videoData),
  detectVideos: (tabId: string) => ipcRenderer.invoke('detect-videos', tabId),
  getTabVideos: (tabId: string) => ipcRenderer.invoke('get-tab-videos', tabId),
  syncVideoState: (videoId: string, state: any) => ipcRenderer.invoke('sync-video-state', videoId, state),
  
  // Video pop-out window specific APIs
  onLoadVideo: (callback: (videoData: any) => void) => {
    ipcRenderer.on('load-video', (event, videoData) => callback(videoData))
  },
  onSyncVideoState: (callback: (data: any) => void) => {
    ipcRenderer.on('sync-video-state', (event, data) => callback(data))
  },
  notifyVideoStateChange: (videoId: string, state: any) => {
    ipcRenderer.send('video-state-changed', videoId, state)
  },
  
  // Screenshot event listeners
  onScreenshotCaptured: (callback: (screenshot: any) => void) => {
    ipcRenderer.on('screenshot-captured', (event, screenshot) => callback(screenshot))
  },
  
  // Platform operations
  getPlatformInfo: () => ipcRenderer.invoke('get-platform-info'),
  checkSystemRequirements: () => ipcRenderer.invoke('check-system-requirements'),
  getDefaultSavePath: (type: 'screenshots' | 'downloads' | 'generated-content') => ipcRenderer.invoke('get-default-save-path', type),
  windowControl: (action: 'minimize' | 'maximize' | 'close') => ipcRenderer.invoke('window-control', action),
  saveFile: (data: Buffer | string, options: any) => ipcRenderer.invoke('save-file', data, options),
  
  // Settings
  getUserPreferences: () => ipcRenderer.invoke('get-user-preferences'),
  saveUserPreferences: (preferences: any) => ipcRenderer.invoke('save-user-preferences', preferences),
  
  // External operations
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url)
})