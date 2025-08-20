import React, { useState, useRef, useCallback, useEffect } from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../store'
import { SplitScreenLayout, SplitPane, Tab } from '../../types'
import { setSplitScreenLayout, updateSplitPane, setActiveSplitPane } from '../../store/slices/workspaceSlice'

interface SplitScreenViewProps {
  layout: SplitScreenLayout
  tabs: Tab[]
  onTabChange: (paneId: string, tabId: string) => void
  onCloseSplitScreen: () => void
}

const Container = styled.div`
  display: flex
  flex-direction: column
  height: 100%
  background: ${props => props.theme.colors.background}
`

const Header = styled.div`
  display: flex
  justify-content: between
  align-items: center
  padding: 8px 16px
  background: ${props => props.theme.colors.surface}
  border-bottom: 1px solid ${props => props.theme.colors.border}
`

const LayoutControls = styled.div`
  display: flex
  gap: 8px
  align-items: center
`

const LayoutButton = styled.button<{ $active: boolean }>`
  background: ${props => props.$active ? props.theme.colors.primary : 'transparent'}
  color: ${props => props.$active ? 'white' : props.theme.colors.text}
  border: 1px solid ${props => props.$active ? props.theme.colors.primary : props.theme.colors.border}
  border-radius: 6px
  padding: 6px 12px
  font-size: 12px
  cursor: pointer
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.$active ? props.theme.colors.primaryDark : props.theme.colors.border}
  }
`

const CloseButton = styled.button`
  background: none
  border: none
  color: ${props => props.theme.colors.textSecondary}
  font-size: 18px
  cursor: pointer
  padding: 4px
  border-radius: 4px
  margin-left: auto
  transition: all 0.2s ease

  &:hover {
    background: ${props => props.theme.colors.border}
    color: ${props => props.theme.colors.text}
  }
`

const SplitContainer = styled.div<{ $direction: 'horizontal' | 'vertical' }>`
  display: flex
  flex-direction: ${props => props.$direction === 'horizontal' ? 'row' : 'column'}
  flex: 1
  overflow: hidden
`

const PaneContainer = styled.div<{ $size: number; $isActive: boolean }>`
  flex: 0 0 ${props => props.$size}%
  display: flex
  flex-direction: column
  border: 2px solid ${props => props.$isActive ? props.theme.colors.primary : 'transparent'}
  border-radius: 4px
  margin: 2px
  overflow: hidden
  background: ${props => props.theme.colors.surface}
`

const PaneHeader = styled.div`
  display: flex
  align-items: center
  padding: 8px 12px
  background: ${props => props.theme.colors.background}
  border-bottom: 1px solid ${props => props.theme.colors.border}
  min-height: 40px
`

const TabSelector = styled.select`
  flex: 1
  background: ${props => props.theme.colors.surface}
  color: ${props => props.theme.colors.text}
  border: 1px solid ${props => props.theme.colors.border}
  border-radius: 4px
  padding: 4px 8px
  font-size: 12px
  cursor: pointer

  &:focus {
    outline: none
    border-color: ${props => props.theme.colors.primary}
  }
`

const PaneContent = styled.div`
  flex: 1
  display: flex
  align-items: center
  justify-content: center
  background: ${props => props.theme.colors.background}
  color: ${props => props.theme.colors.textSecondary}
  font-size: 14px
  position: relative
  overflow: hidden
`

const WebViewFrame = styled.iframe`
  width: 100%
  height: 100%
  border: none
  background: white
`

const ResizeHandle = styled.div<{ $direction: 'horizontal' | 'vertical' }>`
  background: ${props => props.theme.colors.border}
  cursor: ${props => props.$direction === 'horizontal' ? 'col-resize' : 'row-resize'}
  transition: background 0.2s ease
  z-index: 10

  ${props => props.$direction === 'horizontal' ? `
    width: 4px;
    height: 100%;
    &:hover {
      background: ${props.theme.colors.primary};
    }
  ` : `
    height: 4px;
    width: 100%;
    &:hover {
      background: ${props.theme.colors.primary};
    }
  `}
`

const EmptyState = styled.div`
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  height: 100%
  color: ${props => props.theme.colors.textSecondary}
  text-align: center
`

const EmptyIcon = styled.div`
  font-size: 48px
  margin-bottom: 16px
  opacity: 0.5
`

const EmptyText = styled.div`
  font-size: 14px
  margin-bottom: 8px
`

const EmptySubtext = styled.div`
  font-size: 12px
  opacity: 0.7
`

export const SplitScreenView: React.FC<SplitScreenViewProps> = ({
  layout,
  tabs,
  onTabChange,
  onCloseSplitScreen
}) => {
  const dispatch = useDispatch()
  const [isResizing, setIsResizing] = useState(false)
  const [resizingPaneIndex, setResizingPaneIndex] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleLayoutChange = (newType: 'horizontal' | 'vertical') => {
    const newLayout: SplitScreenLayout = {
      ...layout,
      type: newType
    }
    dispatch(setSplitScreenLayout(newLayout))
  }

  const handlePaneClick = (paneId: string) => {
    dispatch(setActiveSplitPane(paneId))
  }

  const handleTabChange = (paneId: string, tabId: string) => {
    onTabChange(paneId, tabId)
  }

  const getTabById = (tabId: string): Tab | undefined => {
    return tabs.find(tab => tab.id === tabId)
  }

  const startResize = useCallback((paneIndex: number) => {
    setIsResizing(true)
    setResizingPaneIndex(paneIndex)
  }, [])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing || resizingPaneIndex === null || !containerRef.current) return

    const container = containerRef.current
    const containerRect = container.getBoundingClientRect()
    
    let newSize: number
    if (layout.type === 'horizontal') {
      const mouseX = e.clientX - containerRect.left
      newSize = (mouseX / containerRect.width) * 100
    } else {
      const mouseY = e.clientY - containerRect.top
      newSize = (mouseY / containerRect.height) * 100
    }

    // Constrain size between min and max
    const pane = layout.panes[resizingPaneIndex]
    newSize = Math.max(pane.minSize, Math.min(pane.maxSize, newSize))

    // Update the pane size and adjust the next pane
    if (resizingPaneIndex < layout.panes.length - 1) {
      const nextPane = layout.panes[resizingPaneIndex + 1]
      const sizeDiff = newSize - pane.size
      const nextPaneNewSize = nextPane.size - sizeDiff

      if (nextPaneNewSize >= nextPane.minSize && nextPaneNewSize <= nextPane.maxSize) {
        dispatch(updateSplitPane({ paneId: pane.id, size: newSize }))
        dispatch(updateSplitPane({ paneId: nextPane.id, size: nextPaneNewSize }))
      }
    }
  }, [isResizing, resizingPaneIndex, layout, dispatch])

  const stopResize = useCallback(() => {
    setIsResizing(false)
    setResizingPaneIndex(null)
  }, [])

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', stopResize)
      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', stopResize)
      }
    }
  }, [isResizing, handleMouseMove, stopResize])

  const renderPane = (pane: SplitPane, index: number) => {
    const tab = getTabById(pane.tabId)
    const isActive = layout.activePane === pane.id

    return (
      <React.Fragment key={pane.id}>
        <PaneContainer
          $size={pane.size}
          $isActive={isActive}
          onClick={() => handlePaneClick(pane.id)}
        >
          <PaneHeader>
            <TabSelector
              value={pane.tabId}
              onChange={(e) => handleTabChange(pane.id, e.target.value)}
            >
              <option value="">Select a tab...</option>
              {tabs.map(tab => (
                <option key={tab.id} value={tab.id}>
                  {tab.title || tab.url}
                </option>
              ))}
            </TabSelector>
          </PaneHeader>
          
          <PaneContent>
            {tab ? (
              <WebViewFrame
                src={tab.url}
                title={tab.title}
                sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
              />
            ) : (
              <EmptyState>
                <EmptyIcon>📄</EmptyIcon>
                <EmptyText>No tab selected</EmptyText>
                <EmptySubtext>Choose a tab from the dropdown above</EmptySubtext>
              </EmptyState>
            )}
          </PaneContent>
        </PaneContainer>

        {index < layout.panes.length - 1 && (
          <ResizeHandle
            $direction={layout.type}
            onMouseDown={() => startResize(index)}
          />
        )}
      </React.Fragment>
    )
  }

  return (
    <Container>
      <Header>
        <LayoutControls>
          <LayoutButton
            $active={layout.type === 'horizontal'}
            onClick={() => handleLayoutChange('horizontal')}
          >
            ⫸ Horizontal
          </LayoutButton>
          <LayoutButton
            $active={layout.type === 'vertical'}
            onClick={() => handleLayoutChange('vertical')}
          >
            ⫷ Vertical
          </LayoutButton>
        </LayoutControls>
        
        <CloseButton onClick={onCloseSplitScreen}>
          ✕
        </CloseButton>
      </Header>

      <SplitContainer ref={containerRef} $direction={layout.type}>
        {layout.panes.map((pane, index) => renderPane(pane, index))}
      </SplitContainer>
    </Container>
  )
}