import React from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../store'
import { setCurrentTool, toggleSidebar } from '../../store/slices/uiSlice'
import { VideoPlayer } from './VideoPlayer'
import { DownloadManager } from './DownloadManager'
import { ScreenshotGallery } from './ScreenshotGallery'
import { ChatInterface } from './ChatInterface'

const SidebarContainer = styled.div<{ $visible: boolean }>`
  position: fixed
  left: 0
  top: 0
  height: 100vh
  width: ${props => props.$visible ? '320px' : '0'}
  background: linear-gradient(135deg, rgba(20, 20, 30, 0.95), rgba(30, 30, 45, 0.95))
  backdrop-filter: blur(20px)
  border-right: 1px solid rgba(255, 255, 255, 0.1)
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1)
  overflow: hidden
  z-index: 1000
  display: flex
  flex-direction: column

  @media (max-width: 768px) {
    width: ${props => props.$visible ? '100vw' : '0'}
  }
`

const SidebarHeader = styled.div`
  display: flex
  align-items: center
  justify-content: space-between
  padding: 16px 20px
  border-bottom: 1px solid rgba(255, 255, 255, 0.1)
  min-height: 60px
`

const SidebarTitle = styled.h2`
  color: white
  font-size: 18px
  font-weight: 600
  margin: 0
`

const CloseButton = styled.button`
  background: none
  border: none
  color: rgba(255, 255, 255, 0.7)
  font-size: 20px
  cursor: pointer
  padding: 4px
  border-radius: 4px
  transition: all 0.2s ease

  &:hover {
    color: white
    background: rgba(255, 255, 255, 0.1)
  }
`

const ToolTabs = styled.div`
  display: flex
  border-bottom: 1px solid rgba(255, 255, 255, 0.1)
  background: rgba(0, 0, 0, 0.2)
`

const ToolTab = styled.button<{ $active: boolean }>`
  flex: 1
  padding: 12px 8px
  background: ${props => props.$active ? 'rgba(255, 255, 255, 0.1)' : 'transparent'}
  border: none
  color: ${props => props.$active ? 'white' : 'rgba(255, 255, 255, 0.7)'}
  font-size: 12px
  font-weight: 500
  cursor: pointer
  transition: all 0.2s ease
  border-bottom: 2px solid ${props => props.$active ? '#00d4ff' : 'transparent'}

  &:hover {
    background: rgba(255, 255, 255, 0.05)
    color: white
  }

  @media (max-width: 768px) {
    font-size: 10px
    padding: 10px 4px
  }
`

const ToolContent = styled.div`
  flex: 1
  overflow-y: auto
  overflow-x: hidden
`

const EmptyState = styled.div`
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  height: 200px
  color: rgba(255, 255, 255, 0.5)
  text-align: center
  padding: 20px
`

const EmptyIcon = styled.div`
  font-size: 48px
  margin-bottom: 16px
  opacity: 0.3
`

const EmptyText = styled.p`
  margin: 0
  font-size: 14px
  line-height: 1.4
`

interface SidebarProps {
  className?: string
}

export const Sidebar: React.FC<SidebarProps> = ({ className }) => {
  const dispatch = useDispatch()
  const { 
    sidebarVisible, 
    currentTool, 
    videoPlayer, 
    downloadManager, 
    screenshotGallery 
  } = useSelector((state: RootState) => state.ui)

  const tools = [
    { id: 'video', name: 'Video', icon: '🎥' },
    { id: 'downloads', name: 'Downloads', icon: '⬇️' },
    { id: 'screenshots', name: 'Gallery', icon: '📷' },
    { id: 'chat', name: 'AI Chat', icon: '💬' },
  ]

  const handleToolChange = (toolId: string) => {
    dispatch(setCurrentTool(toolId === currentTool ? null : toolId as any))
  }

  const handleClose = () => {
    dispatch(toggleSidebar())
  }

  const renderToolContent = () => {
    switch (currentTool) {
      case 'video':
        return <VideoPlayer state={videoPlayer} />
      case 'downloads':
        return <DownloadManager state={downloadManager} />
      case 'screenshots':
        return <ScreenshotGallery screenshots={screenshotGallery} />
      case 'chat':
        return <ChatInterface />
      default:
        return (
          <EmptyState>
            <EmptyIcon>🛠️</EmptyIcon>
            <EmptyText>
              Select a tool from the tabs above to get started
            </EmptyText>
          </EmptyState>
        )
    }
  }

  return (
    <SidebarContainer $visible={sidebarVisible} className={className}>
      <SidebarHeader>
        <SidebarTitle>Tools</SidebarTitle>
        <CloseButton onClick={handleClose} aria-label="Close sidebar">
          ×
        </CloseButton>
      </SidebarHeader>
      
      <ToolTabs>
        {tools.map(tool => (
          <ToolTab
            key={tool.id}
            $active={currentTool === tool.id}
            onClick={() => handleToolChange(tool.id)}
            aria-label={`Switch to ${tool.name}`}
          >
            <div>{tool.icon}</div>
            <div>{tool.name}</div>
          </ToolTab>
        ))}
      </ToolTabs>

      <ToolContent>
        {renderToolContent()}
      </ToolContent>
    </SidebarContainer>
  )
}