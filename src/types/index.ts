// Global type definitions for the AI Browser application

// Re-export preferences types first
export * from './preferences'

export interface Tab {
  id: string
  url: string
  title: string
  favicon: string
  content: string
  isActive: boolean
  workspaceId?: string
  usageMetrics: {
    accessCount: number
    totalTimeSpent: number
    lastAccessed: Date
    gravityWeight: number
  }
  aiAnalysis?: WebpageAnalysis
  isSuspended?: boolean
  memoryUsage?: number
}

export interface Workspace {
  id: string
  name: string
  description?: string
  color: string
  icon: string
  tabIds: string[]
  isActive: boolean
  createdAt: Date
  lastAccessed: Date
  settings: WorkspaceSettings
}

export interface WorkspaceSettings {
  autoSave: boolean
  tabGrouping: 'domain' | 'manual' | 'none'
  maxTabs: number
  suspendInactiveTabs: boolean
}

export interface TabGroup {
  id: string
  name: string
  color: string
  workspaceId: string
  tabIds: string[]
  collapsed: boolean
  position: number
}

export interface SplitScreenLayout {
  id: string
  type: 'horizontal' | 'vertical'
  panes: SplitPane[]
  activePane: string
}

export interface SplitPane {
  id: string
  tabId: string
  size: number // percentage of total space
  minSize: number
  maxSize: number
}

export interface WebpageAnalysis {
  summary: string
  keyTopics: string[]
  sentiment: 'positive' | 'negative' | 'neutral'
  readingTime: number
}

import { UserPreferences } from './preferences'

export interface AIContext {
  sessionId: string
  currentTab: Tab
  conversationHistory: ChatMessage[]
  userPreferences: UserPreferences
  workflowHistory: CompletedWorkflow[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}



export interface CompletedWorkflow {
  id: string
  name: string
  steps: WorkflowStep[]
  completedAt: Date
  success: boolean
}

export interface WorkflowStep {
  id: string
  action: string
  parameters: Record<string, any>
  completed: boolean
}

export interface Screenshot {
  id: string
  url: string
  title: string
  timestamp: Date
  thumbnailPath: string
  fullPath: string
}

export interface CircularIcon {
  id: string
  url: string
  title: string
  favicon: string
  position: Point
}

export interface Point {
  x: number
  y: number
}

export interface StartPageProps {
  wallpaperSource: string
  favoriteIcons: CircularIcon[]
  onIconClick: (url: string) => void
  onIconDrop: (tabId: string, position: Point) => void
}

export interface WallpaperSettings {
  source: 'desktop' | 'custom' | 'default'
  customPath?: string
  opacity: number
  blur: number
}

export interface DragDropState {
  isDragging: boolean
  draggedItem: DraggedItem | null
  dropZone: DropZone | null
}

export interface DraggedItem {
  id: string
  type: 'tab' | 'favorite'
  data: Tab | CircularIcon
}

export interface DropZone {
  id: string
  type: 'start-page' | 'tab-bar' | 'favorites'
  position: Point
}

export interface FavoriteIcon extends CircularIcon {
  createdAt: Date
  lastAccessed: Date
  accessCount: number
}

export interface FavoritesManager {
  favorites: FavoriteIcon[]
  addFavorite: (tab: Tab, position: Point) => FavoriteIcon
  removeFavorite: (favoriteId: string) => void
  updateFavorite: (favoriteId: string, updates: Partial<FavoriteIcon>) => void
  getFavorites: () => FavoriteIcon[]
  saveFavorites: () => Promise<void>
  loadFavorites: () => Promise<void>
}

// Sidebar types
export interface SidebarTool {
  id: string
  name: string
  icon: string
  component: React.ComponentType<any>
  active: boolean
}

export interface VideoPlayerState {
  isPlaying: boolean
  currentVideo: VideoData | null
  volume: number
  currentTime: number
  duration: number
  isFullscreen: boolean
}

export interface VideoData {
  id: string
  url: string
  title: string
  thumbnail: string
  source: 'webpage' | 'file'
  originalTabId?: string
}

export interface DownloadManagerState {
  downloads: Download[]
  totalDownloads: number
  activeDownloads: number
}

export interface Download {
  id: string
  url: string
  filename: string
  progress: number
  status: 'pending' | 'downloading' | 'completed' | 'failed' | 'paused'
  size: number
  downloadedSize: number
  startTime: Date
  completedTime?: Date
  error?: string
}

export interface SidebarProps {
  tools: SidebarTool[]
  videoPlayer: VideoPlayerState
  downloadManager: DownloadManagerState
  screenshotGallery: Screenshot[]
  currentTool: string | null
  onToolChange: (toolId: string) => void
  onClose: () => void
}

// Performance and optimization types
export interface PerformanceMetrics {
  memoryUsage: {
    used: number
    total: number
    percentage: number
  }
  cpuUsage: number
  tabCount: number
  activeTabs: number
  suspendedTabs: number
  timestamp: Date
}

export interface SuspendedTabData {
  tabId: string
  url: string
  title: string
  favicon: string
  scrollPosition: number
  formData: Record<string, any>
  suspendedAt: Date
  memoryFreed: number
}

export interface OptimizationAction {
  id: string
  type: 'suspend_tabs' | 'clear_cache' | 'reduce_quality' | 'limit_connections'
  description: string
  impact: 'low' | 'medium' | 'high'
  estimatedSavings: {
    memory: number
    cpu: number
  }
  executed: boolean
  executedAt?: Date
}

// Electron API types
declare global {
  interface Window {
    electronAPI: {
      createTab: (url: string) => Promise<Tab>
      closeTab: (tabId: string) => Promise<void>
      navigateTab: (tabId: string, url: string) => Promise<void>
      getTab: (tabId: string) => Promise<Tab | undefined>
      getAllTabs: () => Promise<Tab[]>
      updateTabUsage: (tabId: string) => Promise<void>
      chatWithAI: (message: string, context: any) => Promise<string>
      automateTask: (task: string) => Promise<any>
      generateContent: (prompt: string, type: string) => Promise<any>
      captureScreenshot: () => Promise<Screenshot>
      popOutVideo: (videoData: any) => Promise<{ success: boolean; windowId?: string; error?: string }>
      detectVideos: (tabId: string) => Promise<{ videos: VideoData[]; hasVideos: boolean }>
      getTabVideos: (tabId: string) => Promise<VideoData[]>
      syncVideoState: (videoId: string, state: any) => Promise<{ success: boolean; error?: string }>
      onLoadVideo?: (callback: (videoData: any) => void) => void
      onSyncVideoState?: (callback: (data: any) => void) => void
      notifyVideoStateChange?: (videoId: string, state: any) => void
      getUserPreferences: () => Promise<UserPreferences>
      saveUserPreferences: (preferences: UserPreferences) => Promise<void>
      // Performance monitoring APIs
      getPerformanceMetrics: () => Promise<PerformanceMetrics>
      suspendTab: (tabId: string) => Promise<boolean>
      resumeTab: (tabId: string) => Promise<boolean>
      getSuspendedTabs: () => Promise<SuspendedTabData[]>
      optimizePerformance: () => Promise<OptimizationAction[]>
    }
  }
}