import React, { useState, useEffect } from 'react'
import styled from 'styled-components'
import { useDispatch } from 'react-redux'
import { removeScreenshot, addScreenshot } from '../../store/slices/uiSlice'
import { Screenshot } from '../../types'

const GalleryContainer = styled.div`
  padding: 20px
  color: white
`

const GalleryHeader = styled.div`
  display: flex
  justify-content: space-between
  align-items: center
  margin-bottom: 16px
`

const GalleryTitle = styled.h3`
  margin: 0
  font-size: 16px
  font-weight: 600
`

const CaptureButton = styled.button`
  background: rgba(0, 212, 255, 0.2)
  border: 1px solid rgba(0, 212, 255, 0.4)
  color: #00d4ff
  padding: 6px 12px
  border-radius: 6px
  font-size: 12px
  cursor: pointer
  transition: all 0.2s ease

  &:hover:not(:disabled) {
    background: rgba(0, 212, 255, 0.3)
    border-color: rgba(0, 212, 255, 0.6)
  }

  &:disabled {
    opacity: 0.5
    cursor: not-allowed
  }
`

const GalleryGrid = styled.div`
  display: grid
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr))
  gap: 12px
`

const ScreenshotItem = styled.div`
  position: relative
  background: rgba(255, 255, 255, 0.05)
  border: 1px solid rgba(255, 255, 255, 0.1)
  border-radius: 8px
  overflow: hidden
  cursor: pointer
  transition: all 0.2s ease

  &:hover {
    background: rgba(255, 255, 255, 0.08)
    border-color: rgba(255, 255, 255, 0.2)
    transform: translateY(-2px)
  }
`

const ScreenshotImage = styled.img`
  width: 100%
  height: 80px
  object-fit: cover
  display: block
`

const ScreenshotInfo = styled.div`
  padding: 8px
`

const ScreenshotTitle = styled.div`
  font-size: 11px
  font-weight: 500
  color: white
  margin-bottom: 4px
  line-height: 1.2
  display: -webkit-box
  -webkit-line-clamp: 2
  -webkit-box-orient: vertical
  overflow: hidden
`

const ScreenshotDate = styled.div`
  font-size: 10px
  color: rgba(255, 255, 255, 0.5)
`

const ScreenshotActions = styled.div`
  position: absolute
  top: 4px
  right: 4px
  display: flex
  gap: 4px
  opacity: 0
  transition: opacity 0.2s ease

  ${ScreenshotItem}:hover & {
    opacity: 1
  }
`

const ActionButton = styled.button`
  background: rgba(0, 0, 0, 0.7)
  border: none
  color: white
  width: 24px
  height: 24px
  border-radius: 4px
  font-size: 12px
  cursor: pointer
  display: flex
  align-items: center
  justify-content: center
  transition: all 0.2s ease

  &:hover {
    background: rgba(0, 0, 0, 0.9)
  }
`

const Modal = styled.div<{ visible: boolean }>`
  position: fixed
  top: 0
  left: 0
  right: 0
  bottom: 0
  background: rgba(0, 0, 0, 0.9)
  display: ${props => props.visible ? 'flex' : 'none'}
  align-items: center
  justify-content: center
  z-index: 10000
  padding: 20px
`

const ModalContent = styled.div`
  max-width: 90vw
  max-height: 90vh
  position: relative
`

const ModalImage = styled.img`
  max-width: 100%
  max-height: 100%
  object-fit: contain
  border-radius: 8px
`

const ModalClose = styled.button`
  position: absolute
  top: -40px
  right: 0
  background: none
  border: none
  color: white
  font-size: 24px
  cursor: pointer
  padding: 8px
  border-radius: 4px
  transition: background 0.2s ease

  &:hover {
    background: rgba(255, 255, 255, 0.1)
  }
`

const ModalInfo = styled.div`
  position: absolute
  bottom: -60px
  left: 0
  right: 0
  color: white
  text-align: center
`

const ModalTitle = styled.div`
  font-size: 14px
  font-weight: 500
  margin-bottom: 4px
`

const ModalDate = styled.div`
  font-size: 12px
  color: rgba(255, 255, 255, 0.7)
`

const EmptyState = styled.div`
  text-align: center
  padding: 40px 20px
  color: rgba(255, 255, 255, 0.5)
`

const EmptyIcon = styled.div`
  font-size: 48px
  margin-bottom: 16px
  opacity: 0.3
`

interface ScreenshotGalleryProps {
  screenshots: Screenshot[]
}

export const ScreenshotGallery: React.FC<ScreenshotGalleryProps> = ({ screenshots }) => {
  const dispatch = useDispatch()
  const [selectedScreenshot, setSelectedScreenshot] = useState<Screenshot | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)

  useEffect(() => {
    // Listen for screenshot captured events
    const handleScreenshotCaptured = (screenshot: Screenshot) => {
      dispatch(addScreenshot(screenshot))
    }

    window.electronAPI?.onScreenshotCaptured?.(handleScreenshotCaptured)
  }, [dispatch])

  const handleCapture = async () => {
    if (isCapturing) return
    
    setIsCapturing(true)
    try {
      await window.electronAPI?.captureScreenshot()
      // Screenshot will be added to store via the onScreenshotCaptured event
    } catch (error) {
      console.error('Failed to capture screenshot:', error)
    } finally {
      setIsCapturing(false)
    }
  }

  const handleDelete = async (screenshot: Screenshot, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const result = await window.electronAPI?.deleteScreenshot?.(screenshot)
      if (result?.success) {
        dispatch(removeScreenshot(screenshot.id))
      } else {
        console.error('Failed to delete screenshot:', result?.error)
      }
    } catch (error) {
      console.error('Failed to delete screenshot:', error)
    }
  }

  const handleExport = async (screenshot: Screenshot, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const result = await window.electronAPI?.exportScreenshot?.(screenshot)
      if (result?.success) {
        console.log('Screenshot exported to:', result.filePath)
      } else {
        console.error('Failed to export screenshot:', result?.error)
      }
    } catch (error) {
      console.error('Failed to export screenshot:', error)
    }
  }

  const formatDate = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60))
      if (hours === 0) {
        const minutes = Math.floor(diff / (1000 * 60))
        return minutes === 0 ? 'Just now' : `${minutes}m ago`
      }
      return `${hours}h ago`
    } else if (days === 1) {
      return 'Yesterday'
    } else if (days < 7) {
      return `${days}d ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  if (screenshots.length === 0) {
    return (
      <GalleryContainer>
        <GalleryHeader>
          <GalleryTitle>Screenshots</GalleryTitle>
          <CaptureButton onClick={handleCapture} disabled={isCapturing}>
            📷 {isCapturing ? 'Capturing...' : 'Capture'}
          </CaptureButton>
        </GalleryHeader>
        
        <EmptyState>
          <EmptyIcon>📷</EmptyIcon>
          <div>No screenshots yet</div>
          <div style={{ fontSize: '12px', marginTop: '8px', opacity: 0.7 }}>
            Click the capture button to take your first screenshot
          </div>
        </EmptyState>
      </GalleryContainer>
    )
  }

  return (
    <GalleryContainer>
      <GalleryHeader>
        <GalleryTitle>Screenshots ({screenshots.length})</GalleryTitle>
        <CaptureButton onClick={handleCapture} disabled={isCapturing}>
          📷 {isCapturing ? 'Capturing...' : 'Capture'}
        </CaptureButton>
      </GalleryHeader>

      <GalleryGrid>
        {screenshots.map(screenshot => (
          <ScreenshotItem 
            key={screenshot.id}
            onClick={() => setSelectedScreenshot(screenshot)}
          >
            <ScreenshotImage 
              src={screenshot.thumbnailPath} 
              alt={screenshot.title}
              loading="lazy"
            />
            <ScreenshotInfo>
              <ScreenshotTitle>{screenshot.title}</ScreenshotTitle>
              <ScreenshotDate>{formatDate(new Date(screenshot.timestamp))}</ScreenshotDate>
            </ScreenshotInfo>
            <ScreenshotActions>
              <ActionButton
                onClick={(e) => handleExport(screenshot, e)}
                title="Export"
              >
                ⬇️
              </ActionButton>
              <ActionButton
                onClick={(e) => handleDelete(screenshot, e)}
                title="Delete"
              >
                🗑️
              </ActionButton>
            </ScreenshotActions>
          </ScreenshotItem>
        ))}
      </GalleryGrid>

      <Modal visible={selectedScreenshot !== null}>
        {selectedScreenshot && (
          <ModalContent>
            <ModalClose onClick={() => setSelectedScreenshot(null)}>
              ×
            </ModalClose>
            <ModalImage 
              src={selectedScreenshot.fullPath} 
              alt={selectedScreenshot.title}
            />
            <ModalInfo>
              <ModalTitle>{selectedScreenshot.title}</ModalTitle>
              <ModalDate>{new Date(selectedScreenshot.timestamp).toLocaleString()}</ModalDate>
            </ModalInfo>
          </ModalContent>
        )}
      </Modal>
    </GalleryContainer>
  )
}