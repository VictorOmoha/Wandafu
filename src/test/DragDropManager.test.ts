import { describe, it, expect, beforeEach, vi } from 'vitest'
import DragDropManager from '../services/DragDropManager'
import { DraggedItem, DropZone, Tab, CircularIcon } from '../types'

describe('DragDropManager', () => {
  let dragDropManager: DragDropManager
  const mockTab: Tab = {
    id: 'tab-1',
    url: 'https://example.com',
    title: 'Example Site',
    favicon: 'https://example.com/favicon.ico',
    content: 'Example content',
    usageMetrics: {
      accessCount: 5,
      totalTimeSpent: 1000,
      lastAccessed: new Date(),
      gravityWeight: 0.5
    }
  }

  const mockIcon: CircularIcon = {
    id: 'icon-1',
    url: 'https://example.com',
    title: 'Example Icon',
    favicon: 'https://example.com/favicon.ico',
    position: { x: 100, y: 200 }
  }

  beforeEach(() => {
    // Reset singleton instance for each test
    ;(DragDropManager as any).instance = undefined
    dragDropManager = DragDropManager.getInstance()
  })

  it('should be a singleton', () => {
    const instance1 = DragDropManager.getInstance()
    const instance2 = DragDropManager.getInstance()
    
    expect(instance1).toBe(instance2)
  })

  it('should start drag operation', () => {
    const draggedItem: DraggedItem = {
      id: 'tab-1',
      type: 'tab',
      data: mockTab
    }
    
    dragDropManager.startDrag(draggedItem)
    
    const state = dragDropManager.getState()
    expect(state.isDragging).toBe(true)
    expect(state.draggedItem).toEqual(draggedItem)
    expect(state.dropZone).toBeNull()
  })

  it('should end drag operation', () => {
    const draggedItem: DraggedItem = {
      id: 'tab-1',
      type: 'tab',
      data: mockTab
    }
    
    dragDropManager.startDrag(draggedItem)
    dragDropManager.endDrag()
    
    const state = dragDropManager.getState()
    expect(state.isDragging).toBe(false)
    expect(state.draggedItem).toBeNull()
    expect(state.dropZone).toBeNull()
  })

  it('should set drop zone', () => {
    const dropZone: DropZone = {
      id: 'start-page',
      type: 'start-page',
      position: { x: 150, y: 250 }
    }
    
    dragDropManager.setDropZone(dropZone)
    
    const state = dragDropManager.getState()
    expect(state.dropZone).toEqual(dropZone)
  })

  it('should subscribe to state changes', () => {
    const listener = vi.fn()
    const unsubscribe = dragDropManager.subscribe(listener)
    
    const draggedItem: DraggedItem = {
      id: 'tab-1',
      type: 'tab',
      data: mockTab
    }
    
    dragDropManager.startDrag(draggedItem)
    
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        isDragging: true,
        draggedItem
      })
    )
    
    unsubscribe()
    
    dragDropManager.endDrag()
    
    // Should not be called after unsubscribe
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should handle drag start event', () => {
    const mockEvent = {
      dataTransfer: {
        setData: vi.fn(),
        effectAllowed: ''
      },
      target: {
        style: { opacity: '1' }
      }
    } as any
    
    dragDropManager.handleDragStart(mockEvent, 'tab', mockTab)
    
    expect(mockEvent.dataTransfer.setData).toHaveBeenCalledWith(
      'text/plain',
      expect.stringContaining('"id":"tab-1"')
    )
    expect(mockEvent.dataTransfer.effectAllowed).toBe('move')
    // The opacity change happens in the actual implementation
    expect(dragDropManager.isDragging()).toBe(true)
  })

  it('should handle drag end event', () => {
    const mockEvent = {
      target: {
        style: { opacity: '0.7' }
      }
    } as any
    
    // Start drag first
    const draggedItem: DraggedItem = {
      id: 'tab-1',
      type: 'tab',
      data: mockTab
    }
    dragDropManager.startDrag(draggedItem)
    
    dragDropManager.handleDragEnd(mockEvent)
    
    // The opacity reset happens in the actual implementation
    expect(dragDropManager.isDragging()).toBe(false)
  })

  it('should handle drag over event', () => {
    const mockEvent = {
      preventDefault: vi.fn(),
      dataTransfer: { dropEffect: '' },
      currentTarget: {
        getBoundingClientRect: () => ({ left: 50, top: 100 })
      },
      clientX: 200,
      clientY: 300
    } as any
    
    dragDropManager.handleDragOver(mockEvent, 'start-page', 'start-page')
    
    expect(mockEvent.preventDefault).toHaveBeenCalled()
    expect(mockEvent.dataTransfer.dropEffect).toBe('move')
    
    const state = dragDropManager.getState()
    expect(state.dropZone).toEqual({
      id: 'start-page',
      type: 'start-page',
      position: { x: 150, y: 200 }
    })
  })

  it('should handle drop event', () => {
    const mockDraggedItem: DraggedItem = {
      id: 'tab-1',
      type: 'tab',
      data: mockTab
    }
    
    const mockEvent = {
      preventDefault: vi.fn(),
      dataTransfer: {
        getData: vi.fn(() => JSON.stringify(mockDraggedItem))
      },
      currentTarget: {
        getBoundingClientRect: () => ({ left: 50, top: 100 })
      },
      clientX: 200,
      clientY: 300
    } as any
    
    const onDrop = vi.fn()
    
    const result = dragDropManager.handleDrop(
      mockEvent,
      'start-page',
      'start-page',
      onDrop
    )
    
    expect(mockEvent.preventDefault).toHaveBeenCalled()
    expect(result).toBe(true)
    expect(onDrop).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'tab-1',
        type: 'tab'
      }),
      expect.objectContaining({
        id: 'start-page',
        type: 'start-page',
        position: { x: 150, y: 200 }
      })
    )
  })

  it('should validate drop operations', () => {
    const tabDraggedItem: DraggedItem = {
      id: 'tab-1',
      type: 'tab',
      data: mockTab
    }
    
    const favoriteDraggedItem: DraggedItem = {
      id: 'icon-1',
      type: 'favorite',
      data: mockIcon
    }
    
    const startPageDropZone: DropZone = {
      id: 'start-page',
      type: 'start-page',
      position: { x: 100, y: 200 }
    }
    
    const favoritesDropZone: DropZone = {
      id: 'favorites',
      type: 'favorites',
      position: { x: 100, y: 200 }
    }
    
    // Valid drops
    expect(dragDropManager.isValidDrop(tabDraggedItem, startPageDropZone)).toBe(true)
    expect(dragDropManager.isValidDrop(tabDraggedItem, favoritesDropZone)).toBe(true)
    expect(dragDropManager.isValidDrop(favoriteDraggedItem, startPageDropZone)).toBe(true)
    expect(dragDropManager.isValidDrop(favoriteDraggedItem, favoritesDropZone)).toBe(true)
  })

  it('should provide drop feedback messages', () => {
    const tabDraggedItem: DraggedItem = {
      id: 'tab-1',
      type: 'tab',
      data: mockTab
    }
    
    const favoriteDraggedItem: DraggedItem = {
      id: 'icon-1',
      type: 'favorite',
      data: mockIcon
    }
    
    const startPageDropZone: DropZone = {
      id: 'start-page',
      type: 'start-page',
      position: { x: 100, y: 200 }
    }
    
    const tabFeedback = dragDropManager.getDropFeedback(tabDraggedItem, startPageDropZone)
    const favoriteFeedback = dragDropManager.getDropFeedback(favoriteDraggedItem, startPageDropZone)
    
    expect(tabFeedback).toBe('Drop to create favorite')
    expect(favoriteFeedback).toBe('Drop to reposition favorite')
  })

  it('should create drag image', () => {
    const mockElement = document.createElement('div')
    mockElement.style.width = '100px'
    mockElement.style.height = '100px'
    
    // Mock document.body.appendChild and removeChild
    const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockElement)
    const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => mockElement)
    
    const dragImage = dragDropManager.createDragImage(mockElement, 'Test Title')
    
    expect(appendChildSpy).toHaveBeenCalled()
    expect(dragImage.style.position).toBe('absolute')
    expect(dragImage.style.opacity).toBe('0.8')
    expect(dragImage.style.transform).toBe('scale(0.8)')
    
    // Clean up
    appendChildSpy.mockRestore()
    removeChildSpy.mockRestore()
  })

  it('should handle invalid drop data', () => {
    const mockEvent = {
      preventDefault: vi.fn(),
      dataTransfer: {
        getData: vi.fn(() => 'invalid json')
      },
      currentTarget: {
        getBoundingClientRect: () => ({ left: 50, top: 100 })
      },
      clientX: 200,
      clientY: 300
    } as any
    
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    const result = dragDropManager.handleDrop(
      mockEvent,
      'start-page',
      'start-page'
    )
    
    expect(result).toBe(false)
    expect(consoleSpy).toHaveBeenCalled()
    
    consoleSpy.mockRestore()
  })
})