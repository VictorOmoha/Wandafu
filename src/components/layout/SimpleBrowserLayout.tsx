import React, { useState } from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '@/store'
import { addTab, removeTab, setActiveTab } from '@/store/slices/tabsSlice'
import { TabManager } from '@/components/browser/TabManager'

const LayoutContainer = styled.div`
  display: flex;
  height: 100vh;
  width: 100vw;
  background: ${props => props.theme.colors.background};
`

const Sidebar = styled.div`
  width: 300px;
  background: ${props => props.theme.colors.surface};
  border-right: 1px solid ${props => props.theme.colors.border};
  padding: 20px;
  display: flex;
  flex-direction: column;
`

const SidebarTitle = styled.h2`
  margin: 0 0 20px 0;
  font-size: 18px;
  color: ${props => props.theme.colors.text};
`

const ToolButton = styled.button<{ $active?: boolean }>`
  width: 100%;
  background: ${props => props.$active ? props.theme.colors.primary : 'transparent'};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 6px;
  padding: 12px;
  color: ${props => props.theme.colors.text};
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  
  &:hover {
    background: ${props => props.$active ? props.theme.colors.primary : props.theme.colors.surface};
    border-color: ${props => props.theme.colors.primary};
  }
`

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
`

const AIPanel = styled.div<{ $visible: boolean }>`
  position: fixed;
  top: 0;
  right: 0;
  width: 400px;
  height: 100vh;
  background: ${props => props.theme.colors.surface};
  border-left: 1px solid ${props => props.theme.colors.border};
  transform: translateX(${props => props.$visible ? '0' : '100%'});
  transition: transform 0.3s ease;
  z-index: 1000;
  padding: 20px;
  overflow-y: auto;
`

const PanelTitle = styled.h3`
  margin: 0 0 20px 0;
  color: ${props => props.theme.colors.text};
`

const CloseButton = styled.button`
  position: absolute;
  top: 20px;
  right: 20px;
  background: none;
  border: none;
  color: ${props => props.theme.colors.text};
  font-size: 24px;
  cursor: pointer;
  
  &:hover {
    color: ${props => props.theme.colors.primary};
  }
`

const ChatInput = styled.input`
  width: 100%;
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 6px;
  padding: 12px;
  color: ${props => props.theme.colors.text};
  margin-top: 20px;
  
  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
  }
`

const ChatMessage = styled.div<{ $isUser?: boolean }>`
  background: ${props => props.$isUser ? props.theme.colors.primary : props.theme.colors.background};
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 10px;
  color: ${props => props.theme.colors.text};
`

export const SimpleBrowserLayout: React.FC = () => {
  const dispatch = useDispatch()
  const tabs = useSelector((state: RootState) => state.tabs.tabs)
  const [activePanel, setActivePanel] = useState<string | null>(null)
  const [chatMessages, setChatMessages] = useState<Array<{text: string, isUser: boolean}>>([])
  const [chatInput, setChatInput] = useState('')

  const handleSendChat = async () => {
    if (!chatInput.trim()) return
    
    const userMessage = { text: chatInput, isUser: true }
    setChatMessages(prev => [...prev, userMessage])
    setChatInput('')
    
    // Simulate AI response
    setTimeout(() => {
      const aiResponse = { 
        text: `I can help you with that! You asked: "${chatInput}". This is a simulated AI response.`, 
        isUser: false 
      }
      setChatMessages(prev => [...prev, aiResponse])
    }, 1000)
  }

  const renderAIPanel = () => {
    switch (activePanel) {
      case 'chat':
        return (
          <>
            <PanelTitle>🤖 AI Chat</PanelTitle>
            <div style={{ flex: 1, marginBottom: '20px' }}>
              {chatMessages.length === 0 ? (
                <div style={{ color: '#888', textAlign: 'center', marginTop: '40px' }}>
                  Start a conversation with the AI assistant
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <ChatMessage key={idx} $isUser={msg.isUser}>
                    {msg.text}
                  </ChatMessage>
                ))
              )}
            </div>
            <ChatInput
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask me anything..."
              onKeyPress={(e) => e.key === 'Enter' && handleSendChat()}
            />
          </>
        )
      case 'automation':
        return (
          <>
            <PanelTitle>🤖 Do Agent</PanelTitle>
            <div style={{ color: '#888' }}>
              Automation features will be available here.
              <br /><br />
              Try commands like:
              <ul>
                <li>Navigate to google.com</li>
                <li>Take a screenshot</li>
                <li>Search for cats</li>
              </ul>
            </div>
          </>
        )
      case 'generation':
        return (
          <>
            <PanelTitle>🎨 Make Agent</PanelTitle>
            <div style={{ color: '#888' }}>
              Content generation features will be available here.
              <br /><br />
              Generate:
              <ul>
                <li>Websites</li>
                <li>Games</li>
                <li>Applications</li>
              </ul>
            </div>
          </>
        )
      default:
        return null
    }
  }

  return (
    <LayoutContainer>
      <Sidebar>
        <SidebarTitle>AI Tools</SidebarTitle>
        
        <ToolButton 
          $active={activePanel === 'chat'}
          onClick={() => setActivePanel(activePanel === 'chat' ? null : 'chat')}
        >
          🤖 AI Chat
        </ToolButton>
        
        <ToolButton 
          $active={activePanel === 'automation'}
          onClick={() => setActivePanel(activePanel === 'automation' ? null : 'automation')}
        >
          🔧 Do Agent
        </ToolButton>
        
        <ToolButton 
          $active={activePanel === 'generation'}
          onClick={() => setActivePanel(activePanel === 'generation' ? null : 'generation')}
        >
          🎨 Make Agent
        </ToolButton>

        <div style={{ marginTop: '40px', padding: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '14px' }}>Quick Stats</h4>
          <div style={{ fontSize: '12px', color: '#888' }}>
            Open Tabs: {tabs.length}
            <br />
            Active Tools: {activePanel ? 1 : 0}
          </div>
        </div>
      </Sidebar>

      <MainContent>
        <TabManager />
      </MainContent>

      <AIPanel $visible={!!activePanel}>
        <CloseButton onClick={() => setActivePanel(null)}>×</CloseButton>
        {renderAIPanel()}
      </AIPanel>
    </LayoutContainer>
  )
}