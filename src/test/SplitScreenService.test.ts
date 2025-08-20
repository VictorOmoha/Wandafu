import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
}

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

// Import after mocking localStorage
const { splitScreenService } = await import('../services/SplitScreenService')

describe('SplitScreenService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorageMock.getItem.mockReturnValue(null)
  })

  describe('Layout Creation', () => {
    it('creates horizontal split layout', () => {
      const tabIds = ['tab1', 'tab2']
      const layout = splitScreenService.createHorizontalSplit(tabIds)
      
      expect(layout.type).toBe('horizontal')
      expect(layout.panes).toHaveLength(2)
      expect(layout.panes[0].size).toBe(50)
      expect(layout.panes[1].size).toBe(50)
      expect(layout.activePane).toBe(layout.panes[0].id)
    })

    it('creates vertical split layout', () => {
      const tabIds = ['tab1', 'tab2', 'tab3']
      const layout = splitScreenService.createVerticalSplit(tabIds)
      
      expect(layout.type).toBe('vertical')
      expect(layout.panes).toHaveLength(3)
      expect(layout.panes[0].size).toBeCloseTo(33.33, 1)
      expect(layout.panes[1].size).toBeCloseTo(33.33, 1)
      expect(layout.panes[2].size).toBeCloseTo(33.33, 1)
    })

    it('creates empty layout with no tabs', () => {
      const layout = splitScreenService.createHorizontalSplit([])
      
      expect(layout.panes).toHaveLength(0)
      expect(layout.activePane).toBe('')
    })
  })

  describe('Pane Management', () => {
    it('adds pane to existing layout', () => {
      const initialLayout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      const updatedLayout = splitScreenService.addPane(initialLayout, 'tab3')
      
      expect(updatedLayout.panes).toHaveLength(3)
      expect(updatedLayout.panes.find(p => p.tabId === 'tab3')).toBeDefined()
      expect(updatedLayout.activePane).toBe(updatedLayout.panes[2].id)
    })

    it('removes pane from layout', () => {
      const initialLayout = splitScreenService.createHorizontalSplit(['tab1', 'tab2', 'tab3'])
      const paneToRemove = initialLayout.panes[1]
      const updatedLayout = splitScreenService.removePane(initialLayout, paneToRemove.id)
      
      expect(updatedLayout.panes).toHaveLength(2)
      expect(updatedLayout.panes.find(p => p.id === paneToRemove.id)).toBeUndefined()
    })

    it('throws error when removing last pane', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1'])
      
      expect(() => {
        splitScreenService.removePane(layout, layout.panes[0].id)
      }).toThrow('Cannot remove the last pane')
    })

    it('throws error when removing non-existent pane', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      
      expect(() => {
        splitScreenService.removePane(layout, 'non-existent-pane')
      }).toThrow('Pane with id non-existent-pane not found')
    })

    it('updates active pane when removing active pane', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2', 'tab3'])
      const activePaneId = layout.activePane
      const updatedLayout = splitScreenService.removePane(layout, activePaneId)
      
      expect(updatedLayout.activePane).not.toBe(activePaneId)
      expect(updatedLayout.panes.find(p => p.id === updatedLayout.activePane)).toBeDefined()
    })
  })

  describe('Pane Updates', () => {
    it('updates pane tab', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      const paneId = layout.panes[0].id
      const updatedLayout = splitScreenService.updatePaneTab(layout, paneId, 'new-tab')
      
      const updatedPane = updatedLayout.panes.find(p => p.id === paneId)
      expect(updatedPane?.tabId).toBe('new-tab')
    })

    it('resizes pane within constraints', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      const paneId = layout.panes[0].id
      const updatedLayout = splitScreenService.resizePane(layout, paneId, 60)
      
      const resizedPane = updatedLayout.panes.find(p => p.id === paneId)
      const adjacentPane = updatedLayout.panes.find(p => p.id !== paneId)
      
      expect(resizedPane?.size).toBe(60)
      expect(adjacentPane?.size).toBe(40)
    })

    it('rejects resize that violates constraints', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      const paneId = layout.panes[0].id
      
      // Try to resize beyond max size
      const updatedLayout = splitScreenService.resizePane(layout, paneId, 90)
      
      // Should remain unchanged
      expect(updatedLayout.panes[0].size).toBe(50)
      expect(updatedLayout.panes[1].size).toBe(50)
    })

    it('throws error when resizing non-existent pane', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      
      expect(() => {
        splitScreenService.resizePane(layout, 'non-existent-pane', 60)
      }).toThrow('Pane with id non-existent-pane not found')
    })
  })

  describe('Layout Switching', () => {
    it('switches from horizontal to vertical', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      const updatedLayout = splitScreenService.switchLayout(layout, 'vertical')
      
      expect(updatedLayout.type).toBe('vertical')
      expect(updatedLayout.panes).toEqual(layout.panes) // Panes should remain the same
    })

    it('does not change layout when switching to same type', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      const updatedLayout = splitScreenService.switchLayout(layout, 'horizontal')
      
      expect(updatedLayout).toBe(layout) // Should return the same object
    })
  })

  describe('Layout Validation', () => {
    it('validates correct layout', () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      
      expect(splitScreenService.validateLayout(layout)).toBe(true)
    })

    it('rejects layout with no panes', () => {
      const layout = {
        id: 'test',
        type: 'horizontal' as const,
        panes: [],
        activePane: ''
      }
      
      expect(splitScreenService.validateLayout(layout)).toBe(false)
    })

    it('rejects layout with incorrect total size', () => {
      const layout = {
        id: 'test',
        type: 'horizontal' as const,
        panes: [
          { id: 'pane1', tabId: 'tab1', size: 30, minSize: 20, maxSize: 80 },
          { id: 'pane2', tabId: 'tab2', size: 30, minSize: 20, maxSize: 80 }
        ],
        activePane: 'pane1'
      }
      
      expect(splitScreenService.validateLayout(layout)).toBe(false)
    })

    it('rejects layout with pane size violations', () => {
      const layout = {
        id: 'test',
        type: 'horizontal' as const,
        panes: [
          { id: 'pane1', tabId: 'tab1', size: 10, minSize: 20, maxSize: 80 }, // Below min
          { id: 'pane2', tabId: 'tab2', size: 90, minSize: 20, maxSize: 80 }  // Above max
        ],
        activePane: 'pane1'
      }
      
      expect(splitScreenService.validateLayout(layout)).toBe(false)
    })

    it('rejects layout with invalid active pane', () => {
      const layout = {
        id: 'test',
        type: 'horizontal' as const,
        panes: [
          { id: 'pane1', tabId: 'tab1', size: 50, minSize: 20, maxSize: 80 },
          { id: 'pane2', tabId: 'tab2', size: 50, minSize: 20, maxSize: 80 }
        ],
        activePane: 'non-existent-pane'
      }
      
      expect(splitScreenService.validateLayout(layout)).toBe(false)
    })
  })

  describe('Persistence', () => {
    it('saves split screen state to localStorage', async () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      
      await splitScreenService.saveSplitScreenState(layout)
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'split_screen_layout',
        JSON.stringify(layout)
      )
    })

    it('loads split screen state from localStorage', async () => {
      const layout = splitScreenService.createHorizontalSplit(['tab1', 'tab2'])
      localStorageMock.getItem.mockReturnValue(JSON.stringify(layout))
      
      const loadedLayout = await splitScreenService.loadSplitScreenState()
      
      expect(loadedLayout).toEqual(layout)
    })

    it('returns null when no saved state exists', async () => {
      localStorageMock.getItem.mockReturnValue(null)
      
      const loadedLayout = await splitScreenService.loadSplitScreenState()
      
      expect(loadedLayout).toBeNull()
    })

    it('returns null when saved state is invalid', async () => {
      const invalidLayout = {
        id: 'test',
        type: 'horizontal',
        panes: [], // Invalid - no panes
        activePane: ''
      }
      localStorageMock.getItem.mockReturnValue(JSON.stringify(invalidLayout))
      
      const loadedLayout = await splitScreenService.loadSplitScreenState()
      
      expect(loadedLayout).toBeNull()
    })

    it('handles localStorage errors gracefully', async () => {
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage error')
      })
      
      const loadedLayout = await splitScreenService.loadSplitScreenState()
      
      expect(loadedLayout).toBeNull()
    })
  })
})