import { SplitScreenLayout, SplitPane } from '../types'

export interface SplitScreenServiceInterface {
  createHorizontalSplit(tabIds: string[]): SplitScreenLayout
  createVerticalSplit(tabIds: string[]): SplitScreenLayout
  addPane(layout: SplitScreenLayout, tabId: string): SplitScreenLayout
  removePane(layout: SplitScreenLayout, paneId: string): SplitScreenLayout
  updatePaneTab(layout: SplitScreenLayout, paneId: string, tabId: string): SplitScreenLayout
  resizePane(layout: SplitScreenLayout, paneId: string, newSize: number): SplitScreenLayout
  switchLayout(layout: SplitScreenLayout, newType: 'horizontal' | 'vertical'): SplitScreenLayout
  validateLayout(layout: SplitScreenLayout): boolean
  saveSplitScreenState(layout: SplitScreenLayout): Promise<void>
  loadSplitScreenState(): Promise<SplitScreenLayout | null>
}

class SplitScreenService implements SplitScreenServiceInterface {
  private static instance: SplitScreenService
  private readonly SPLIT_SCREEN_KEY = 'split_screen_layout'

  private constructor() {}

  public static getInstance(): SplitScreenService {
    if (!SplitScreenService.instance) {
      SplitScreenService.instance = new SplitScreenService()
    }
    return SplitScreenService.instance
  }

  public createHorizontalSplit(tabIds: string[]): SplitScreenLayout {
    const panes = this.createPanes(tabIds, 'horizontal')
    
    return {
      id: `split-${Date.now()}`,
      type: 'horizontal',
      panes,
      activePane: panes[0]?.id || ''
    }
  }

  public createVerticalSplit(tabIds: string[]): SplitScreenLayout {
    const panes = this.createPanes(tabIds, 'vertical')
    
    return {
      id: `split-${Date.now()}`,
      type: 'vertical',
      panes,
      activePane: panes[0]?.id || ''
    }
  }

  public addPane(layout: SplitScreenLayout, tabId: string): SplitScreenLayout {
    const newPane: SplitPane = {
      id: `pane-${Date.now()}`,
      tabId,
      size: this.calculateNewPaneSize(layout.panes),
      minSize: 20,
      maxSize: 80
    }

    // Adjust existing panes to make room
    const adjustedPanes = this.redistributePaneSizes([...layout.panes, newPane])

    return {
      ...layout,
      panes: adjustedPanes,
      activePane: newPane.id
    }
  }

  public removePane(layout: SplitScreenLayout, paneId: string): SplitScreenLayout {
    const paneIndex = layout.panes.findIndex(p => p.id === paneId)
    if (paneIndex === -1) {
      throw new Error(`Pane with id ${paneId} not found`)
    }

    const removedPane = layout.panes[paneIndex]
    const remainingPanes = layout.panes.filter(p => p.id !== paneId)

    if (remainingPanes.length === 0) {
      throw new Error('Cannot remove the last pane')
    }

    // Redistribute the removed pane's size among remaining panes
    const redistributedPanes = this.redistributePaneSizes(remainingPanes, removedPane.size)

    // Update active pane if necessary
    let newActivePane = layout.activePane
    if (layout.activePane === paneId) {
      newActivePane = remainingPanes[Math.min(paneIndex, remainingPanes.length - 1)].id
    }

    return {
      ...layout,
      panes: redistributedPanes,
      activePane: newActivePane
    }
  }

  public updatePaneTab(layout: SplitScreenLayout, paneId: string, tabId: string): SplitScreenLayout {
    const panes = layout.panes.map(pane =>
      pane.id === paneId ? { ...pane, tabId } : pane
    )

    return {
      ...layout,
      panes
    }
  }

  public resizePane(layout: SplitScreenLayout, paneId: string, newSize: number): SplitScreenLayout {
    const paneIndex = layout.panes.findIndex(p => p.id === paneId)
    if (paneIndex === -1) {
      throw new Error(`Pane with id ${paneId} not found`)
    }

    const pane = layout.panes[paneIndex]
    const sizeDiff = newSize - pane.size

    // Find adjacent pane to adjust
    const adjacentIndex = paneIndex < layout.panes.length - 1 ? paneIndex + 1 : paneIndex - 1
    if (adjacentIndex < 0 || adjacentIndex >= layout.panes.length) {
      return layout // No adjacent pane to adjust
    }

    const adjacentPane = layout.panes[adjacentIndex]
    const newAdjacentSize = adjacentPane.size - sizeDiff

    // Validate size constraints
    if (newSize < pane.minSize || newSize > pane.maxSize ||
        newAdjacentSize < adjacentPane.minSize || newAdjacentSize > adjacentPane.maxSize) {
      return layout // Invalid resize
    }

    const panes = layout.panes.map((p, index) => {
      if (index === paneIndex) return { ...p, size: newSize }
      if (index === adjacentIndex) return { ...p, size: newAdjacentSize }
      return p
    })

    return {
      ...layout,
      panes
    }
  }

  public switchLayout(layout: SplitScreenLayout, newType: 'horizontal' | 'vertical'): SplitScreenLayout {
    if (layout.type === newType) return layout

    return {
      ...layout,
      type: newType
    }
  }

  public validateLayout(layout: SplitScreenLayout): boolean {
    if (!layout.panes || layout.panes.length === 0) return false
    
    // Check that sizes add up to approximately 100%
    const totalSize = layout.panes.reduce((sum, pane) => sum + pane.size, 0)
    if (Math.abs(totalSize - 100) > 1) return false

    // Check size constraints
    for (const pane of layout.panes) {
      if (pane.size < pane.minSize || pane.size > pane.maxSize) return false
    }

    // Check that active pane exists
    if (!layout.panes.find(p => p.id === layout.activePane)) return false

    return true
  }

  public async saveSplitScreenState(layout: SplitScreenLayout): Promise<void> {
    try {
      localStorage.setItem(this.SPLIT_SCREEN_KEY, JSON.stringify(layout))
    } catch (error) {
      console.error('Failed to save split screen state:', error)
      throw error
    }
  }

  public async loadSplitScreenState(): Promise<SplitScreenLayout | null> {
    try {
      const stored = localStorage.getItem(this.SPLIT_SCREEN_KEY)
      if (!stored) return null

      const layout = JSON.parse(stored) as SplitScreenLayout
      
      // Validate the loaded layout
      if (!this.validateLayout(layout)) {
        console.warn('Invalid split screen layout found, ignoring')
        return null
      }

      return layout
    } catch (error) {
      console.error('Failed to load split screen state:', error)
      return null
    }
  }

  private createPanes(tabIds: string[], layoutType: 'horizontal' | 'vertical'): SplitPane[] {
    if (tabIds.length === 0) return []

    const paneSize = 100 / tabIds.length
    
    return tabIds.map((tabId, index) => ({
      id: `pane-${Date.now()}-${index}`,
      tabId,
      size: paneSize,
      minSize: 20,
      maxSize: 80
    }))
  }

  private calculateNewPaneSize(existingPanes: SplitPane[]): number {
    if (existingPanes.length === 0) return 100

    // Calculate average size and use that for the new pane
    const averageSize = 100 / (existingPanes.length + 1)
    return Math.max(20, Math.min(80, averageSize))
  }

  private redistributePaneSizes(panes: SplitPane[], extraSize: number = 0): SplitPane[] {
    if (panes.length === 0) return []

    const totalAvailableSize = 100 + extraSize
    const targetSize = totalAvailableSize / panes.length

    return panes.map(pane => ({
      ...pane,
      size: Math.max(pane.minSize, Math.min(pane.maxSize, targetSize))
    }))
  }
}

export const splitScreenService = SplitScreenService.getInstance()