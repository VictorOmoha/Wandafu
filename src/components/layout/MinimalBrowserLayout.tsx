import React from 'react'
import styled from 'styled-components'

const LayoutContainer = styled.div`
  display: flex;
  height: 100vh;
  width: 100vw;
  background: #0a0a0a;
  color: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
`

const Sidebar = styled.div`
  width: 300px;
  background: #1a1a1a;
  border-right: 1px solid #333;
  padding: 20px;
`

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
`

const NavigationBar = styled.div`
  height: 60px;
  background: #1a1a1a;
  border-bottom: 1px solid #333;
  display: flex;
  align-items: center;
  padding: 0 20px;
`

const SearchBox = styled.input`
  flex: 1;
  background: #2a2a2a;
  border: 1px solid #444;
  border-radius: 6px;
  padding: 10px 15px;
  color: #fff;
  font-size: 14px;
  
  &:focus {
    outline: none;
    border-color: #007acc;
  }
  
  &::placeholder {
    color: #888;
  }
`

const ContentArea = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0a0a0a;
`

const StartMessage = styled.div`
  text-align: center;
  color: #888;
  font-size: 16px;
`

const TabBar = styled.div`
  width: 80px;
  background: #2a2a2a;
  border-left: 1px solid #333;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;
`

const SidebarTitle = styled.h2`
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 600;
`

const ToolButton = styled.button`
  width: 100%;
  background: transparent;
  border: 1px solid #444;
  border-radius: 6px;
  padding: 12px;
  color: #fff;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: #2a2a2a;
    border-color: #007acc;
  }
`

export const MinimalBrowserLayout: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState<string | null>(null)
  const [url, setUrl] = React.useState('')

  const handleUrlSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && url.trim()) {
      // Create a new tab
      console.log('Creating tab for:', url)
      // TODO: Implement tab creation
    }
  }

  const renderSidebarContent = () => {
    switch (activeTab) {
      case 'chat':
        return (
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>AI Chat</h3>
            <div style={{ 
              background: '#2a2a2a', 
              border: '1px solid #444', 
              borderRadius: '6px', 
              padding: '15px',
              marginBottom: '10px'
            }}>
              <div style={{ fontSize: '14px', color: '#ccc' }}>
                AI Assistant ready to help with web browsing, content analysis, and automation.
              </div>
            </div>
            <input 
              type="text" 
              placeholder="Ask me anything..."
              style={{
                width: '100%',
                background: '#2a2a2a',
                border: '1px solid #444',
                borderRadius: '4px',
                padding: '8px 12px',
                color: '#fff',
                fontSize: '14px'
              }}
            />
          </div>
        )
      case 'video':
        return (
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>Video Manager</h3>
            <div style={{ fontSize: '14px', color: '#888' }}>
              No videos detected. Videos will appear here when found on web pages.
            </div>
          </div>
        )
      case 'downloads':
        return (
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>Downloads</h3>
            <div style={{ fontSize: '14px', color: '#888' }}>
              Download history will appear here.
            </div>
          </div>
        )
      case 'gallery':
        return (
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>Screenshot Gallery</h3>
            <div style={{ fontSize: '14px', color: '#888' }}>
              Screenshots will be saved here.
            </div>
          </div>
        )
      default:
        return (
          <div style={{ marginTop: '20px', fontSize: '14px', color: '#666' }}>
            Select a tool from the tabs above to get started
          </div>
        )
    }
  }

  return (
    <LayoutContainer>
      <Sidebar>
        <SidebarTitle>Tools</SidebarTitle>
        <ToolButton 
          onClick={() => setActiveTab(activeTab === 'video' ? null : 'video')}
          style={{ background: activeTab === 'video' ? '#007acc' : 'transparent' }}
        >
          🎥 Video
        </ToolButton>
        <ToolButton 
          onClick={() => setActiveTab(activeTab === 'downloads' ? null : 'downloads')}
          style={{ background: activeTab === 'downloads' ? '#007acc' : 'transparent' }}
        >
          📥 Downloads
        </ToolButton>
        <ToolButton 
          onClick={() => setActiveTab(activeTab === 'gallery' ? null : 'gallery')}
          style={{ background: activeTab === 'gallery' ? '#007acc' : 'transparent' }}
        >
          🖼️ Gallery
        </ToolButton>
        <ToolButton 
          onClick={() => setActiveTab(activeTab === 'chat' ? null : 'chat')}
          style={{ background: activeTab === 'chat' ? '#007acc' : 'transparent' }}
        >
          🤖 AI Chat
        </ToolButton>
        
        {renderSidebarContent()}
      </Sidebar>

      <MainContent>
        <NavigationBar>
          <SearchBox 
            type="text" 
            placeholder="Enter URL or search term..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={handleUrlSubmit}
          />
          <button
            style={{
              marginLeft: '10px',
              background: '#007acc',
              border: 'none',
              borderRadius: '6px',
              padding: '10px 20px',
              color: '#fff',
              cursor: 'pointer'
            }}
            onClick={() => {
              if (url.trim()) {
                console.log('Go to:', url)
                // TODO: Actually navigate to URL
                setUrl('')
              }
            }}
          >
            Go
          </button>
        </NavigationBar>

        <ContentArea>
          <StartMessage>
            No tabs open. Enter a URL above to create a new tab.
          </StartMessage>
        </ContentArea>
      </MainContent>

      <TabBar>
        <div style={{ 
          color: '#888',
          fontSize: '10px',
          marginBottom: '20px',
          textAlign: 'center'
        }}>
          TABS
        </div>
        
        {/* Sample circular tabs */}
        <div style={{
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          background: '#007acc',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '20px'
        }}>
          🌐
        </div>
        
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          background: '#444',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '16px',
          opacity: 0.6
        }}>
          📄
        </div>
        
        <div style={{
          width: '35px',
          height: '35px',
          borderRadius: '50%',
          background: '#444',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '14px',
          opacity: 0.4
        }}>
          📊
        </div>
        
        <div style={{
          width: '60px',
          height: '2px',
          background: '#444',
          margin: '20px 0',
          borderRadius: '1px'
        }} />
        
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          border: '2px dashed #444',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '20px',
          color: '#666'
        }}>
          +
        </div>
      </TabBar>
    </LayoutContainer>
  )
}