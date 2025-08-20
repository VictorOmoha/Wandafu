import React, { useState, useEffect } from 'react'
import styled from 'styled-components'

// Enhanced browser layout with all features
interface Tab {
  id: string
  url: string
  title: string
  favicon: string
  isActive: boolean
  usageWeight: number
}

interface ChatMessage {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface Workspace {
  id: string
  name: string
  tabs: Tab[]
  isActive: boolean
}

const LayoutContainer = styled.div`
  display: flex;
  height: 100vh;
  width: 100vw;
  background: #0a0a0a;
  color: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
`

const Sidebar = styled.div<{ $expanded: boolean }>`
  width: ${props => props.$expanded ? '400px' : '300px'};
  background: #1a1a1a;
  border-right: 1px solid #333;
  padding: 20px;
  transition: width 0.3s ease;
  overflow-y: auto;
`

const MainContent = styled.div<{ $showStartPage: boolean }>`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: ${props => props.$showStartPage ? 
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : '#0a0a0a'};
`co
nst NavigationBar = styled.div`
  height: 60px;
  background: #1a1a1a;
  border-bottom: 1px solid #333;
  display: flex;
  align-items: center;
  padding: 0 20px;
  gap: 10px;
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
    box-shadow: 0 0 0 2px rgba(0, 122, 204, 0.2);
  }
  
  &::placeholder {
    color: #888;
  }
`

const ContentArea = styled.div<{ $showStartPage: boolean }>`
  flex: 1;
  display: flex;
  position: relative;
  overflow: hidden;
`

const StartPage = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(10px);
  }
`

const StartPageContent = styled.div`
  position: relative;
  z-index: 2;
  text-align: center;
  max-width: 600px;
  padding: 40px;
`

const WelcomeTitle = styled.h1`
  font-size: 48px;
  font-weight: 700;
  margin: 0 0 20px 0;
  background: linear-gradient(45deg, #fff, #007acc);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`

const WelcomeSubtitle = styled.p`
  font-size: 18px;
  color: rgba(255, 255, 255, 0.8);
  margin: 0 0 40px 0;
  line-height: 1.6;
`con
st TabBar = styled.div`
  width: 80px;
  background: #2a2a2a;
  border-left: 1px solid #333;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px 0;
  overflow-y: auto;
`

const CircularTab = styled.div<{ $size: number; $active: boolean }>`
  width: ${props => props.$size}px;
  height: ${props => props.$size}px;
  border-radius: 50%;
  background: ${props => props.$active ? '#007acc' : '#444'};
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  
  &:hover {
    background: ${props => props.$active ? '#0099ff' : '#555'};
    transform: scale(1.1);
  }
`

const TabContent = styled.div<{ $showTabs: boolean }>`
  flex: 1;
  display: ${props => props.$showTabs ? 'block' : 'flex'};
  align-items: ${props => props.$showTabs ? 'initial' : 'center'};
  justify-content: ${props => props.$showTabs ? 'initial' : 'center'};
  background: #0a0a0a;
  position: relative;
`

const WebView = styled.iframe`
  width: 100%;
  height: 100%;
  border: none;
  background: #fff;
`

const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 400px;
  margin-top: 20px;
`

const ChatMessages = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 15px;
  background: #2a2a2a;
  border: 1px solid #444;
  border-radius: 6px 6px 0 0;
  margin-bottom: 0;
`

const ChatInput = styled.div`
  display: flex;
  background: #2a2a2a;
  border: 1px solid #444;
  border-top: none;
  border-radius: 0 0 6px 6px;
`

const ChatInputField = styled.input`
  flex: 1;
  background: transparent;
  border: none;
  padding: 12px 15px;
  color: #fff;
  font-size: 14px;
  
  &:focus {
    outline: none;
  }
  
  &::placeholder {
    color: #888;
  }
`const 
ChatSendButton = styled.button`
  background: #007acc;
  border: none;
  padding: 12px 20px;
  color: #fff;
  cursor: pointer;
  border-radius: 0 0 6px 0;
  
  &:hover {
    background: #0099ff;
  }
`

const MessageBubble = styled.div<{ $isUser: boolean }>`
  background: ${props => props.$isUser ? '#007acc' : '#333'};
  color: #fff;
  padding: 10px 15px;
  border-radius: 15px;
  margin-bottom: 10px;
  max-width: 80%;
  align-self: ${props => props.$isUser ? 'flex-end' : 'flex-start'};
  font-size: 14px;
  line-height: 1.4;
`

const WorkspaceSelector = styled.select`
  background: #2a2a2a;
  border: 1px solid #444;
  border-radius: 6px;
  padding: 8px 12px;
  color: #fff;
  font-size: 14px;
  margin-right: 10px;
  
  &:focus {
    outline: none;
    border-color: #007acc;
  }
`

const ActionButton = styled.button`
  background: #333;
  border: 1px solid #444;
  border-radius: 6px;
  padding: 8px 15px;
  color: #fff;
  cursor: pointer;
  font-size: 14px;
  
  &:hover {
    background: #444;
    border-color: #007acc;
  }
`

const SidebarTitle = styled.h2`
  margin: 0 0 20px 0;
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: space-between;
`

const ToolButton = styled.button<{ $active: boolean }>`
  width: 100%;
  background: ${props => props.$active ? '#007acc' : 'transparent'};
  border: 1px solid ${props => props.$active ? '#007acc' : '#444'};
  border-radius: 6px;
  padding: 12px;
  color: #fff;
  margin-bottom: 10px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  
  &:hover {
    background: ${props => props.$active ? '#0099ff' : '#2a2a2a'};
    border-color: #007acc;
  }
`