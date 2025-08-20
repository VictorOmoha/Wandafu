import React, { useState, useEffect, useCallback, useRef } from 'react'
import styled from 'styled-components'
import { StartPageProps, CircularIcon, Point, WallpaperSettings, FavoriteIcon, DraggedItem, DropZone } from '../../types'
import FavoritesManager from '../../services/FavoritesManager'
import DragDropManager from '../../services/DragDropManager'

const StartPageContainer = styled.div<{ wallpaperUrl: string; opacity: number; blur: number }>`
  width: 100%;
  height: 100vh;
  position: relative;
  background-image: url(${props => props.wallpaperUrl});
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, ${props => 1 - props.opacity});
    backdrop-filter: blur(${props => props.blur}px);
    z-index: 1;
  }
`

const IconGrid = styled.div`
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 2rem;
  max-width: 80%;
  max-height: 70%;
  padding: 2rem;
  
  @media (max-width: 768px) {
    grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
    gap: 1.5rem;
    max-width: 90%;
  }
  
  @media (max-width: 480px) {
    grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
    gap: 1rem;
    max-width: 95%;
  }
`

const CircularIconContainer = styled.div<{ 
  isDragging?: boolean
  isDropTarget?: boolean
  canDrop?: boolean
}>`
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border: 2px solid rgba(255, 255, 255, 0.2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  
  &:hover {
    transform: scale(1.05);
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.4);
  }
  
  ${props => props.isDragging && `
    opacity: 0.7;
    transform: scale(0.95);
    cursor: grabbing;
  `}
  
  ${props => props.isDropTarget && props.canDrop && `
    border-color: rgba(76, 175, 80, 0.8);
    background: rgba(76, 175, 80, 0.1);
    transform: scale(1.1);
  `}
  
  ${props => props.isDropTarget && !props.canDrop && `
    border-color: rgba(244, 67, 54, 0.8);
    background: rgba(244, 67, 54, 0.1);
  `}
  
  @media (max-width: 768px) {
    width: 100px;
    height: 100px;
  }
  
  @media (max-width: 480px) {
    width: 80px;
    height: 80px;
  }
`

const DeleteButton = styled.button`
  position: absolute;
  top: -8px;
  right: -8px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(244, 67, 54, 0.9);
  border: 2px solid white;
  color: white;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s ease;
  z-index: 10;
  
  &:hover {
    background: rgba(244, 67, 54, 1);
  }
  
  ${CircularIconContainer}:hover & {
    opacity: 1;
  }
`

const DropFeedback = styled.div<{ visible: boolean; canDrop: boolean }>`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: ${props => props.canDrop 
    ? 'rgba(76, 175, 80, 0.9)' 
    : 'rgba(244, 67, 54, 0.9)'};
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  font-size: 0.8rem;
  white-space: nowrap;
  opacity: ${props => props.visible ? 1 : 0};
  transition: opacity 0.2s ease;
  pointer-events: none;
  z-index: 100;
`

const IconImage = styled.img`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 0.5rem;
  
  @media (max-width: 768px) {
    width: 40px;
    height: 40px;
  }
  
  @media (max-width: 480px) {
    width: 32px;
    height: 32px;
  }
`

const IconTitle = styled.span`
  color: white;
  font-size: 0.75rem;
  text-align: center;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  
  @media (max-width: 768px) {
    font-size: 0.7rem;
  }
  
  @media (max-width: 480px) {
    font-size: 0.65rem;
  }
`

const WallpaperControls = styled.div`
  position: absolute;
  top: 2rem;
  right: 2rem;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
  padding: 1rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
`

const ControlButton = styled.button`
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.8rem;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.3);
  }
`

const SliderContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`

const SliderLabel = styled.label`
  color: white;
  font-size: 0.7rem;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
`

const Slider = styled.input`
  width: 100px;
  height: 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.2);
  outline: none;
  
  &::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: white;
    cursor: pointer;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  }
`

const StartPage: React.FC<StartPageProps> = ({
  wallpaperSource,
  favoriteIcons,
  onIconClick,
  onIconDrop
}) => {
  const [wallpaperSettings, setWallpaperSettings] = useState<WallpaperSettings>({
    source: 'desktop',
    opacity: 0.8,
    blur: 0
  })
  const [wallpaperUrl, setWallpaperUrl] = useState<string>('')
  const [favorites, setFavorites] = useState<FavoriteIcon[]>([])
  const [dragState, setDragState] = useState({
    isDragging: false,
    draggedItem: null as DraggedItem | null,
    dropZone: null as DropZone | null
  })
  const [dropFeedback, setDropFeedback] = useState<string>('')
  
  const favoritesManager = useRef(FavoritesManager.getInstance())
  const dragDropManager = useRef(DragDropManager.getInstance())
  const containerRef = useRef<HTMLDivElement>(null)

  // Desktop wallpaper detection and loading
  const loadDesktopWallpaper = useCallback(async () => {
    try {
      // In a real Electron app, this would use the main process to get the desktop wallpaper
      // For now, we'll use a fallback or the provided wallpaperSource
      if (wallpaperSource) {
        setWallpaperUrl(wallpaperSource)
      } else {
        // Fallback to a default gradient
        setWallpaperUrl('data:image/svg+xml;base64,' + btoa(`
          <svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
              </linearGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#grad)" />
          </svg>
        `))
      }
    } catch (error) {
      console.error('Failed to load desktop wallpaper:', error)
      // Use default gradient as fallback
      setWallpaperUrl('data:image/svg+xml;base64,' + btoa(`
        <svg width="1920" height="1080" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
              <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#grad)" />
        </svg>
      `))
    }
  }, [wallpaperSource])

  useEffect(() => {
    loadDesktopWallpaper()
    loadFavorites()
    
    // Subscribe to drag drop state changes
    const unsubscribe = dragDropManager.current.subscribe((state) => {
      setDragState(state)
      
      if (state.isDragging && state.draggedItem && state.dropZone) {
        const feedback = dragDropManager.current.getDropFeedback(
          state.draggedItem,
          state.dropZone
        )
        setDropFeedback(feedback)
      } else {
        setDropFeedback('')
      }
    })
    
    return unsubscribe
  }, [loadDesktopWallpaper])

  const loadFavorites = useCallback(async () => {
    await favoritesManager.current.loadFavorites()
    setFavorites(favoritesManager.current.getFavorites())
  }, [])

  const handleIconClick = (icon: CircularIcon | FavoriteIcon) => {
    // Record access if it's a favorite
    if ('accessCount' in icon) {
      favoritesManager.current.recordAccess(icon.id)
      setFavorites(favoritesManager.current.getFavorites())
    }
    onIconClick(icon.url)
  }

  const handleFavoriteDelete = (favoriteId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    favoritesManager.current.removeFavorite(favoriteId)
    setFavorites(favoritesManager.current.getFavorites())
  }

  const handleDragStart = (e: React.DragEvent, icon: CircularIcon | FavoriteIcon) => {
    const itemType = 'accessCount' in icon ? 'favorite' : 'tab'
    dragDropManager.current.handleDragStart(e, itemType, icon)
    
    // Create custom drag image
    const dragImage = dragDropManager.current.createDragImage(
      e.currentTarget as HTMLElement,
      icon.title
    )
    e.dataTransfer.setDragImage(dragImage, 60, 60)
  }

  const handleDragEnd = (e: React.DragEvent) => {
    dragDropManager.current.handleDragEnd(e)
  }

  const handleDragOver = (e: React.DragEvent) => {
    dragDropManager.current.handleDragOver(e, 'start-page', 'start-page')
  }

  const handleDragLeave = (e: React.DragEvent) => {
    dragDropManager.current.handleDragLeave(e)
  }

  const handleDrop = (e: React.DragEvent) => {
    const success = dragDropManager.current.handleDrop(
      e,
      'start-page',
      'start-page',
      (draggedItem, dropZone) => {
        if (draggedItem.type === 'tab') {
          // Create favorite from tab
          const tab = draggedItem.data as any // In real app, this would be properly typed
          const favorite = favoritesManager.current.addFavorite(tab, dropZone.position)
          setFavorites(favoritesManager.current.getFavorites())
          
          // Call the original onIconDrop for backward compatibility
          onIconDrop(draggedItem.id, dropZone.position)
        } else if (draggedItem.type === 'favorite') {
          // Reposition favorite
          const favorite = draggedItem.data as FavoriteIcon
          favoritesManager.current.reorderFavorites(favorite.id, dropZone.position)
          setFavorites(favoritesManager.current.getFavorites())
        }
      }
    )
    
    if (!success) {
      console.warn('Drop operation failed')
    }
  }

  const handleWallpaperChange = async () => {
    // In a real implementation, this would open a file dialog
    // For now, we'll cycle through different sources
    const newSource = wallpaperSettings.source === 'desktop' ? 'default' : 'desktop'
    setWallpaperSettings(prev => ({ ...prev, source: newSource }))
    await loadDesktopWallpaper()
  }

  const handleOpacityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setWallpaperSettings(prev => ({ ...prev, opacity: parseFloat(e.target.value) }))
  }

  const handleBlurChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setWallpaperSettings(prev => ({ ...prev, blur: parseInt(e.target.value) }))
  }

  // Combine favorites with favoriteIcons prop for backward compatibility
  const allIcons = [...favorites, ...favoriteIcons.filter(icon => 
    !favorites.some(fav => fav.url === icon.url)
  )]

  return (
    <StartPageContainer
      ref={containerRef}
      wallpaperUrl={wallpaperUrl}
      opacity={wallpaperSettings.opacity}
      blur={wallpaperSettings.blur}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <WallpaperControls>
        <ControlButton onClick={handleWallpaperChange}>
          Change Wallpaper
        </ControlButton>
        <SliderContainer>
          <SliderLabel>Opacity</SliderLabel>
          <Slider
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={wallpaperSettings.opacity}
            onChange={handleOpacityChange}
          />
        </SliderContainer>
        <SliderContainer>
          <SliderLabel>Blur</SliderLabel>
          <Slider
            type="range"
            min="0"
            max="20"
            step="1"
            value={wallpaperSettings.blur}
            onChange={handleBlurChange}
          />
        </SliderContainer>
      </WallpaperControls>

      <IconGrid>
        {allIcons.map((icon) => {
          const isFavorite = 'accessCount' in icon
          const isDragging = dragState.draggedItem?.id === icon.id
          const isDropTarget = dragState.isDragging && dragState.dropZone?.type === 'start-page'
          const canDrop = dragState.draggedItem ? 
            dragDropManager.current.isValidDrop(dragState.draggedItem, { 
              id: 'start-page', 
              type: 'start-page', 
              position: { x: 0, y: 0 } 
            }) : false
          
          return (
            <CircularIconContainer
              key={icon.id}
              isDragging={isDragging}
              isDropTarget={isDropTarget}
              canDrop={canDrop}
              onClick={() => handleIconClick(icon)}
              draggable
              onDragStart={(e) => handleDragStart(e, icon)}
              onDragEnd={handleDragEnd}
            >
              {isFavorite && (
                <DeleteButton
                  onClick={(e) => handleFavoriteDelete(icon.id, e)}
                  title="Remove favorite"
                >
                  ×
                </DeleteButton>
              )}
              <IconImage
                src={icon.favicon || '/default-favicon.png'}
                alt={icon.title}
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.src = '/default-favicon.png'
                }}
              />
              <IconTitle>{icon.title}</IconTitle>
            </CircularIconContainer>
          )
        })}
      </IconGrid>

      <DropFeedback
        visible={!!dropFeedback && dragState.isDragging}
        canDrop={dragState.draggedItem ? 
          dragDropManager.current.isValidDrop(dragState.draggedItem, { 
            id: 'start-page', 
            type: 'start-page', 
            position: { x: 0, y: 0 } 
          }) : false}
      >
        {dropFeedback}
      </DropFeedback>
    </StartPageContainer>
  )
}

export default StartPage