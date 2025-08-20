import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '@/store'
import { addTab, removeTab, setActiveTab } from '@/store/slices/tabsSlice'
import { TabManager } from '@/components/browser/TabManager'
import { CircularTabManager } from '@/components/browser/CircularTabManager'
import { Sidebar } from '@/components/layout/Sidebar'
import StartPage from '@/components/layout/StartPage'
import { Omnibox } from '@/components/navigation/Omnibox'
import { WorkspaceManager } from '@/components/workspace/WorkspaceManager'
import { SplitScreenView } from '@/components/workspace/SplitScreenView'
import { ChatInterface } from '@/components/layout/ChatInterface'
import { DoAgentInterface } from '@/components/ai/DoAgentInterface'
import { MakeAgentInterface } from '@/components/ai/MakeAgentInterface'
import { PerformanceMonitor } from '@/components/performance/PerformanceMonitor'
import SettingsButton from '@/components/ui/SettingsButton'
import { IntegrationService } from '@/services/IntegrationService'
import { ErrorBoundary } from '@/components/error/ErrorBoundary'

const LayoutContainer = styled.div`
  display: flex;
  height: 100vh;
  width: 100vw;
  background: ${props => props.theme.colors.background};
  position: relative;
`

const MainContent = styled.div<{ $sidebarVisible: boolean; $splitScreen: boolean }>`
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-left: ${props => props.$sidebarVisible ? '320px' : '0'};
  transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  @media (max-width: 768px) {
    margin-left: 0;
  }
`

const NavigationBar = styled.div`
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  min-height: 60px;
  gap: 12px;
  z-index: 100;
`

const ContentArea = styled.div<{ $showStartPage: boolean }>`
  flex: 1;
  display: flex;
  overflow: hidden;
  position: relative;
`

const TabBar = styled.div`
  width: 80px;
  background: ${props => props.theme.colors.tabBar};
  border-left: 1px solid ${props => props.theme.colors.border};
  z-index: 50;
`

const AIInterfaceContainer = styled.div<{ $visible: boolean }>`
  position: fixed;
  top: 0;
  right: 0;
  width: 400px;
  height: 100vh;
  background: ${props => props.theme.colors.surface};
  border-left: 1px solid ${props => props.theme.colors.border};
  transform: translateX(${props => props.$visible ? '0' : '100%'});
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 200;
  display: flex;
  flex-direction: column;
`

const WorkspaceContainer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
`

export const BrowserLayout: React.FC = () => {
  const dispatch = useDispatch()
  const [integrationService, setIntegrationService] = useState<IntegrationService | null>(null)
  
  // UI state
  const sidebarVisible = useSelector((state: RootState) => state.ui.sidebarVisible)
  const activeAIInterface = useSelector((state: RootState) => state.ui.activeAIInterface)
  const splitScreenEnabled = useSelector((state: RootState) => state.ui.splitScreenEnabled)
  const showPerformanceMonitor = useSelector((state: RootState) => state.ui.showPerformanceMonitor)
  
  // Browser state
  const activeTabs = useSelector((state: RootState) => state.tabs.tabs)
  const activeTabId = useSelector((state: RootState) => state.tabs.activeTabId)
  const showStartPage = activeTabs.length === 0 || !activeTabId

  // Workspace state
  const activeWorkspace = useSelector((state: RootState) => state.workspace?.activeWorkspace)

  useEffect(() => {
    const initializeIntegration = async () => {
      try {
        const service = IntegrationService.getInstance()
        await service.initialize()
        setIntegrationService(service)

        // Listen for integration events
        service.on('integration:event', (event) => {
          console.log('Integration event:', event)
        })

        service.on('tab:created', (tabData) => {
          dispatch(addTab(tabData))
        })

        service.on('tab:closed', (payload) => {
          dispatch(removeTab(payload.tabId))
        })

        service.on('content:analyzed', (analysis) => {
          dispatch({ type: 'ai/setContentAnalysis', payload: analysis })
        })

        // Create initial tab if none exist
        if (activeTabs.length === 0) {
          const initialTab = {
            url: 'https://www.google.com',
            title: 'Google',
            favicon: 'https://www.google.com/favicon.ico',
            usageWeight: 0
          }
          dispatch(addTab(initialTab))
        }

      } catch (error) {
        console.error('Failed to initialize integration service:', error)
      }
    }

    initializeIntegration()

    return () => {
      if (integrationService) {
        integrationService.shutdown()
      }
    }
  }, [dispatch, activeTabs.length])

  const renderMainContent = () => {
    // Always show TabManager - it handles empty state internally
    return (
      <ErrorBoundary level="feature">
        <TabManager />
      </ErrorBoundary>
    )
  }

  const renderAIInterface = () => {
    switch (activeAIInterface) {
      case 'chat':
        return <ChatInterface />
      case 'do':
        return <DoAgentInterface />
      case 'make':
        return <MakeAgentInterface />
      default:
        return null
    }
  }

  return (
    <LayoutContainer>
      <ErrorBoundary level="layout">
        <Sidebar />
      </ErrorBoundary>

      <MainContent 
        $sidebarVisible={sidebarVisible} 
        $splitScreen={splitScreenEnabled}
      >
        <NavigationBar>
          <ErrorBoundary level="component">
            <Omnibox />
          </ErrorBoundary>
          <ErrorBoundary level="component">
            <WorkspaceManager />
          </ErrorBoundary>
          <ErrorBoundary level="component">
            <SettingsButton />
          </ErrorBoundary>
        </NavigationBar>

        <ContentArea $showStartPage={showStartPage}>
          <WorkspaceContainer>
            {renderMainContent()}
          </WorkspaceContainer>
        </ContentArea>

        {/* Performance Monitor Overlay */}
        {showPerformanceMonitor && (
          <ErrorBoundary level="component">
            <PerformanceMonitor />
          </ErrorBoundary>
        )}
      </MainContent>

      <TabBar>
        <ErrorBoundary level="component">
          <CircularTabManager 
            tabs={activeTabs}
            activeTabId={activeTabId}
            onTabSelect={(tabId) => {
              dispatch(setActiveTab(tabId))
            }}
            onTabClose={(tabId) => {
              dispatch(removeTab(tabId))
              integrationService?.emit('tab:closed', { tabId })
            }}
            onTabCreate={() => {
              const newTab = {
                url: 'https://example.com',
                title: 'New Tab',
                favicon: '',
                usageWeight: 0
              }
              dispatch(addTab(newTab))
              integrationService?.emit('tab:created', newTab)
            }}
          />
        </ErrorBoundary>
      </TabBar>

      {/* AI Interface Overlay */}
      <AIInterfaceContainer $visible={!!activeAIInterface}>
        <ErrorBoundary level="feature">
          {renderAIInterface()}
        </ErrorBoundary>
      </AIInterfaceContainer>
    </LayoutContainer>
  )
}