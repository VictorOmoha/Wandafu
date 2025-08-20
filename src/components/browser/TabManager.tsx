import React, { useState, useEffect } from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '@/store'
import { addTab, removeTab, setActiveTab, updateTab } from '@/store/slices/tabsSlice'
import { WebView } from './WebView'

interface TabManagerProps {
  className?: string
}

const TabManagerContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
`

const TabContent = styled.div`
  flex: 1;
  position: relative;
  overflow: hidden;
`

const AddressBar = styled.div`
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  gap: 8px;
`

const UrlInput = styled.input`
  flex: 1;
  padding: 8px 12px;
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 4px;
  background: ${props => props.theme.colors.background};
  color: ${props => props.theme.colors.text};
  font-size: 14px;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
  }
`

const NavigationButton = styled.button`
  padding: 8px 12px;
  background: ${props => props.theme.colors.primary};
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;

  &:hover {
    background: ${props => props.theme.colors.primaryHover};
  }

  &:disabled {
    background: ${props => props.theme.colors.disabled};
    cursor: not-allowed;
  }
`

const TabInfo = styled.div`
  padding: 8px 12px;
  background: ${props => props.theme.colors.surface};
  border-bottom: 1px solid ${props => props.theme.colors.border};
  font-size: 12px;
  color: ${props => props.theme.colors.textSecondary};
`

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: ${props => props.theme.colors.textSecondary};
  text-align: center;
  padding: 40px;
  
  h2 {
    margin-bottom: 16px;
    color: ${props => props.theme.colors.text};
  }
  
  p {
    margin-bottom: 24px;
    line-height: 1.5;
  }
`

export const TabManager: React.FC<TabManagerProps> = ({ className }) => {
  const dispatch = useDispatch()
  const tabs = useSelector((state: RootState) => state.tabs.tabs)
  const activeTabId = useSelector((state: RootState) => state.tabs.activeTabId)
  const [urlInput, setUrlInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Update URL input when active tab changes
  useEffect(() => {
    const activeTab = tabs.find(tab => tab.id === activeTabId)
    if (activeTab) {
      setUrlInput(activeTab.url)
    }
  }, [activeTabId, tabs])

  const createNewTab = async (url: string) => {
    if (!url.trim()) return

    setIsLoading(true)
    try {
      let formattedUrl = url.trim()
      
      // Handle search queries vs URLs
      if (!formattedUrl.includes('.') && !formattedUrl.startsWith('http')) {
        // Treat as search query
        formattedUrl = `https://www.google.com/search?q=${encodeURIComponent(formattedUrl)}`
      } else if (!formattedUrl.startsWith('http')) {
        // Treat as domain
        formattedUrl = `https://${formattedUrl}`
      }
      
      // Always create tab in Redux first for immediate UI feedback
      dispatch(addTab({
        url: formattedUrl,
        title: 'Loading...',
        favicon: '',
        usageWeight: 1,
        isActive: true
      }))
      
      setUrlInput(formattedUrl)
      console.log('Created new tab with URL:', formattedUrl)
      
      // Try to use Electron API in background
      if (window.electronAPI) {
        try {
          await window.electronAPI.createTab(formattedUrl)
        } catch (error) {
          console.error('Electron API failed:', error)
        }
      }
      
    } catch (error) {
      console.error('Failed to create tab:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const navigateTab = async (tabId: string, url: string) => {
    if (!url.trim()) {
      console.log('❌ NavigateTab: Empty URL provided')
      return
    }

    console.log('🔄 NavigateTab called:', { tabId, url })
    setIsLoading(true)
    
    try {
      let formattedUrl = url.trim()
      
      // Handle search queries vs URLs
      if (!formattedUrl.includes('.') && !formattedUrl.startsWith('http')) {
        // Treat as search query
        formattedUrl = `https://www.google.com/search?q=${encodeURIComponent(formattedUrl)}`
        console.log('🔍 NavigateTab: Formatted as search:', formattedUrl)
      } else if (!formattedUrl.startsWith('http')) {
        // Treat as domain
        formattedUrl = `https://${formattedUrl}`
        console.log('🌐 NavigateTab: Added https:', formattedUrl)
      }
      
      console.log('📡 NavigateTab: Updating Redux store with URL:', formattedUrl)
      
      // Update tab URL in Redux store FIRST
      dispatch(updateTab({ 
        id: tabId, 
        updates: { 
          url: formattedUrl, 
          title: 'Loading...'
        }
      }))
      
      // Update URL input to match
      setUrlInput(formattedUrl)
      
      // Try to use Electron API if available (optional)
      if (window.electronAPI) {
        try {
          await window.electronAPI.navigateTab(tabId, formattedUrl)
          console.log('📡 NavigateTab: Electron API call successful')
        } catch (error) {
          console.warn('📡 NavigateTab: Electron API failed (this is OK):', error)
        }
      }
      
      console.log('✅ NavigateTab: Navigation completed successfully')
    } catch (error) {
      console.error('❌ NavigateTab: Failed to navigate tab:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const closeTab = async (tabId: string) => {
    try {
      // Try to use Electron API if available
      if (window.electronAPI) {
        try {
          await window.electronAPI.closeTab(tabId)
        } catch (error) {
          console.error('Electron close tab failed:', error)
        }
      }
      
      dispatch(removeTab(tabId))
    } catch (error) {
      console.error('Failed to close tab:', error)
    }
  }

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    let url = urlInput.trim()
    
    console.log('🚀 Form submitted with URL:', url)
    alert(`Go button clicked! URL: ${url}`) // Temporary debug alert
    
    if (!url) {
      console.log('❌ Empty URL, ignoring')
      alert('Empty URL provided!')
      return
    }
    
    // Handle search queries vs URLs
    if (!url.includes('.') && !url.startsWith('http')) {
      // Treat as search query
      url = `https://www.google.com/search?q=${encodeURIComponent(url)}`
      console.log('🔍 Treating as search query:', url)
    } else if (!url.startsWith('http')) {
      // Treat as domain
      url = `https://${url}`
      console.log('🌐 Adding https to domain:', url)
    }
    
    if (activeTabId) {
      console.log('🔄 Navigating existing tab:', activeTabId, 'to:', url)
      navigateTab(activeTabId, url)
    } else {
      console.log('➕ Creating new tab with URL:', url)
      createNewTab(url)
    }
  }

  const handleTitleChange = (title: string) => {
    if (activeTabId) {
      dispatch(updateTab({ 
        id: activeTabId, 
        updates: { title }
      }))
    }
  }

  const handleFaviconChange = (favicon: string) => {
    if (activeTabId) {
      dispatch(updateTab({ 
        id: activeTabId, 
        updates: { favicon }
      }))
    }
  }

  const handleTabSelect = (tabId: string) => {
    dispatch(setActiveTab(tabId))
    
    // Update usage via Electron API if available
    if (window.electronAPI) {
      window.electronAPI.updateTabUsage(tabId).catch(console.error)
    }
  }

  const activeTab = tabs.find(tab => tab.id === activeTabId) || null

  return (
    <TabManagerContainer className={className}>
      <AddressBar>
        <form onSubmit={handleUrlSubmit} style={{ display: 'flex', flex: 1, gap: '8px' }}>
          <UrlInput
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Enter URL or search term (e.g., google.com, github.com, or 'cats')"
            disabled={isLoading}
          />
          <NavigationButton type="submit" disabled={isLoading}>
            {isLoading ? 'Loading...' : 'Go'}
          </NavigationButton>
        </form>
        <NavigationButton 
          onClick={() => createNewTab('https://www.google.com')}
          style={{ background: '#28a745' }}
        >
          + New Tab
        </NavigationButton>
        {activeTab && (
          <NavigationButton 
            onClick={() => activeTab && closeTab(activeTab.id)}
            style={{ background: '#dc3545' }}
          >
            Close Tab
          </NavigationButton>
        )}
      </AddressBar>

      {activeTab && (
        <TabInfo>
          Tab: {activeTab.title} | URL: {activeTab.url} | Tabs: {tabs.length}
        </TabInfo>
      )}

      <TabContent>
        {activeTab ? (
          <WebView
            tabId={activeTab.id}
            url={activeTab.url}
            isActive={true}
            onNavigate={(url) => {
              // Only navigate if URL is actually different to prevent loops
              const normalizedNewUrl = url.trim()
              const normalizedCurrentUrl = activeTab.url.trim()
              if (normalizedNewUrl !== normalizedCurrentUrl) {
                navigateTab(activeTab.id, url)
              }
            }}
            onTitleChange={handleTitleChange}
            onFaviconChange={handleFaviconChange}
          />
        ) : (
          <EmptyState>
            <h2>Welcome to AI Browser</h2>
            <p>Enter a URL or search term above to start browsing.</p>
            <p>Try searching for something like "cats" or visit "github.com"</p>
          </EmptyState>
        )}
      </TabContent>
    </TabManagerContainer>
  )
}