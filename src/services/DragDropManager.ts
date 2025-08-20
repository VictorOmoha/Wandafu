import { DragDropState, DraggedItem, DropZone, Point, Tab, CircularIcon } from '../types'

export class DragDropManager {
  private static instance: DragDropManager
  private state: DragDropState = {
    isDragging: false,
    draggedItem: null,
    dropZone: null
  }
  private listeners: Array<(state: DragDropState) => void> = []

  static getInstance(): DragDropManager {
    if (!DragDropManager.instance) {
      DragDropManager.instance = new DragDropManager()
    }
    return DragDropManager.instance
  }

  /**
   * Subscribe to drag drop state changes
   */
  subscribe(listener: (state: DragDropState) => void): () => void {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  /**
   * Notify all listeners of state changes
   */
  private notify(): void {
    this.listeners.forEach(listener => listener({ ...this.state }))
  }

  /**
   * Start dragging an item
   */
  startDrag(item: DraggedItem): void {
    this.state = {
      isDragging: true,
      draggedItem: item,
      dropZone: null
    }
    this.notify()
  }

  /**
   * End dragging
   */
  endDrag(): void {
    this.state = {
      isDragging: false,
      draggedItem: null,
      dropZone: null
    }
    this.notify()
  }

  /**
   * Set current drop zone
   */
  setDropZone(dropZone: DropZone | null): void {
    this.state = {
      ...this.state,
      dropZone
    }
    this.notify()
  }

  /**
   * Get current drag drop state
   */
  getState(): DragDropState {
    return { ...this.state }
  }

  /**
   * Check if currently dragging
   */
  isDragging(): boolean {
    return this.state.isDragging
  }

  /**
   * Get dragged item
   */
  getDraggedItem(): DraggedItem | null {
    return this.state.draggedItem
  }

  /**
   * Get current drop zone
   */
  getDropZone(): DropZone | null {
    return this.state.dropZone
  }

  /**
   * Handle drag start event
   */
  handleDragStart(
    event: DragEvent,
    itemType: 'tab' | 'favorite',
    itemData: Tab | CircularIcon
  ): void {
    if (!event.dataTransfer) return

    const draggedItem: DraggedItem = {
      id: itemData.id,
      type: itemType,
      data: itemData
    }

    // Set drag data
    event.dataTransfer.setData('text/plain', JSON.stringify(draggedItem))
    event.dataTransfer.effectAllowed = 'move'

    // Add visual feedback
    if (event.target instanceof HTMLElement) {
      event.target.style.opacity = '0.7'
    }

    this.startDrag(draggedItem)
  }

  /**
   * Handle drag end event
   */
  handleDragEnd(event: DragEvent): void {
    // Reset visual feedback
    if (event.target instanceof HTMLElement) {
      event.target.style.opacity = '1'
    }

    this.endDrag()
  }

  /**
   * Handle drag over event
   */
  handleDragOver(event: DragEvent, dropZoneId: string, dropZoneType: DropZone['type']): void {
    event.preventDefault()
    event.dataTransfer!.dropEffect = 'move'

    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const position: Point = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    }

    this.setDropZone({
      id: dropZoneId,
      type: dropZoneType,
      position
    })
  }

  /**
   * Handle drag leave event
   */
  handleDragLeave(event: DragEvent): void {
    // Only clear drop zone if we're leaving the actual drop zone
    const relatedTarget = event.relatedTarget as HTMLElement
    const currentTarget = event.currentTarget as HTMLElement
    
    if (!currentTarget.contains(relatedTarget)) {
      this.setDropZone(null)
    }
  }

  /**
   * Handle drop event
   */
  handleDrop(
    event: DragEvent,
    dropZoneId: string,
    dropZoneType: DropZone['type'],
    onDrop?: (draggedItem: DraggedItem, dropZone: DropZone) => void
  ): boolean {
    event.preventDefault()

    const dragDataString = event.dataTransfer?.getData('text/plain')
    if (!dragDataString) return false

    try {
      const draggedItem: DraggedItem = JSON.parse(dragDataString)
      
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      const dropZone: DropZone = {
        id: dropZoneId,
        type: dropZoneType,
        position: {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top
        }
      }

      // Call the drop handler if provided
      if (onDrop) {
        onDrop(draggedItem, dropZone)
      }

      this.endDrag()
      return true
    } catch (error) {
      console.error('Failed to handle drop:', error)
      this.endDrag()
      return false
    }
  }

  /**
   * Create drag image for better visual feedback
   */
  createDragImage(element: HTMLElement, title: string): HTMLElement {
    const dragImage = element.cloneNode(true) as HTMLElement
    dragImage.style.position = 'absolute'
    dragImage.style.top = '-1000px'
    dragImage.style.left = '-1000px'
    dragImage.style.opacity = '0.8'
    dragImage.style.transform = 'scale(0.8)'
    dragImage.style.pointerEvents = 'none'
    
    // Add title overlay
    const titleOverlay = document.createElement('div')
    titleOverlay.textContent = title
    titleOverlay.style.position = 'absolute'
    titleOverlay.style.bottom = '-20px'
    titleOverlay.style.left = '50%'
    titleOverlay.style.transform = 'translateX(-50%)'
    titleOverlay.style.background = 'rgba(0, 0, 0, 0.8)'
    titleOverlay.style.color = 'white'
    titleOverlay.style.padding = '2px 8px'
    titleOverlay.style.borderRadius = '4px'
    titleOverlay.style.fontSize = '12px'
    titleOverlay.style.whiteSpace = 'nowrap'
    
    dragImage.appendChild(titleOverlay)
    document.body.appendChild(dragImage)
    
    // Clean up after a short delay
    setTimeout(() => {
      if (document.body.contains(dragImage)) {
        document.body.removeChild(dragImage)
      }
    }, 100)
    
    return dragImage
  }

  /**
   * Check if drop is valid
   */
  isValidDrop(draggedItem: DraggedItem, dropZone: DropZone): boolean {
    // Define valid drop combinations
    const validDrops: Record<string, DropZone['type'][]> = {
      tab: ['start-page', 'favorites'],
      favorite: ['start-page', 'favorites']
    }

    return validDrops[draggedItem.type]?.includes(dropZone.type) ?? false
  }

  /**
   * Get drop feedback message
   */
  getDropFeedback(draggedItem: DraggedItem, dropZone: DropZone): string {
    if (!this.isValidDrop(draggedItem, dropZone)) {
      return 'Cannot drop here'
    }

    switch (dropZone.type) {
      case 'start-page':
        return draggedItem.type === 'tab' 
          ? 'Drop to create favorite' 
          : 'Drop to reposition favorite'
      case 'favorites':
        return 'Drop to add to favorites'
      default:
        return 'Drop here'
    }
  }
}

export default DragDropManager