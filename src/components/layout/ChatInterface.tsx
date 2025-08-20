import React, { useState, useRef, useEffect } from 'react'
import styled from 'styled-components'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../store'
import { addChatMessage, setProcessing, setCurrentContext, clearChat } from '../../store/slices/aiSlice'
import { chatAgentService } from '../../services/ChatAgentService'
import { ChatMessage as ChatMessageType } from '../../types'

const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  color: white;
`

const ChatHeader = styled.div`
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
`

const HeaderContent = styled.div`
  flex: 1;
`

const HeaderActions = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`

const ActionButton = styled.button`
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.7);
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.15);
    color: white;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`

const ChatTitle = styled.h3`
  margin: 0 0 4px 0;
  font-size: 16px;
  font-weight: 600;
`

const ChatStatus = styled.div`
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  display: flex;
  align-items: center;
  gap: 8px;
`

const ContextIndicator = styled.div<{ $hasContext: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => props.$hasContext ? '#00d4ff' : 'rgba(255, 255, 255, 0.3)'};
  flex-shrink: 0;
`

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`

const Message = styled.div<{ isUser: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: ${props => props.isUser ? 'flex-end' : 'flex-start'};
`

const MessageBubble = styled.div<{ isUser: boolean }>`
  max-width: 85%;
  padding: 8px 12px;
  border-radius: 12px;
  background: ${props => props.isUser 
    ? 'linear-gradient(135deg, #00d4ff, #0099cc)'
    : 'rgba(255, 255, 255, 0.1)'
  };
  color: white;
  font-size: 13px;
  line-height: 1.4;
  word-wrap: break-word;
`

const MessageTime = styled.div<{ isUser: boolean }>`
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 4px;
  margin-left: ${props => props.isUser ? '0' : '12px'};
  margin-right: ${props => props.isUser ? '12px' : '0'};
`

const InputContainer = styled.div`
  padding: 16px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.2);
`

const InputWrapper = styled.div`
  display: flex;
  gap: 8px;
  align-items: flex-end;
`

const MessageInput = styled.textarea`
  flex: 1;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  padding: 8px 12px;
  color: white;
  font-size: 13px;
  resize: none;
  min-height: 36px;
  max-height: 100px;
  font-family: inherit;

  &::placeholder {
    color: rgba(255, 255, 255, 0.5);
  }

  &:focus {
    outline: none;
    border-color: #00d4ff;
    background: rgba(255, 255, 255, 0.15);
  }
`

const SendButton = styled.button`
  background: linear-gradient(135deg, #00d4ff, #0099cc);
  border: none;
  color: white;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 212, 255, 0.3);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
`

const TypingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  font-style: italic;
  padding: 8px 12px;
`

const TypingDots = styled.div`
  display: flex;
  gap: 2px;
  
  span {
    width: 4px;
    height: 4px;
    background: rgba(255, 255, 255, 0.6);
    border-radius: 50%;
    animation: typing 1.4s infinite ease-in-out;
    
    &:nth-child(1) { animation-delay: -0.32s; }
    &:nth-child(2) { animation-delay: -0.16s; }
  }

  @keyframes typing {
    0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
    40% { transform: scale(1); opacity: 1; }
  }
`

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: rgba(255, 255, 255, 0.5);
  padding: 20px;
`

const EmptyIcon = styled.div`
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.3;
`

export const ChatInterface: React.FC = () => {
  const dispatch = useDispatch()
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  
  const { chatMessages: chatMessagesState, isProcessing } = useSelector((state: RootState) => state.ai)
  
  // Convert timestamp strings back to Date objects for display
  const chatMessages = chatMessagesState.map(msg => ({
    ...msg,
    timestamp: new Date(msg.timestamp)
  }))
  const { tabs, activeTabId } = useSelector((state: RootState) => state.tabs)
  const currentTab = tabs.find(tab => tab.id === activeTabId) || null

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, isTyping])

  useEffect(() => {
    // Update context when current tab changes
    if (currentTab) {
      dispatch(setCurrentContext(currentTab.url))
      // Analyze webpage content for chat context
      if (currentTab.content) {
        chatAgentService.analyzeCurrentWebpage(currentTab.content, currentTab.url)
          .catch(error => console.error('Failed to analyze webpage for chat:', error))
      }
    } else {
      dispatch(setCurrentContext(null))
    }
  }, [currentTab, dispatch])

  // Load conversation history on mount
  useEffect(() => {
    const savedHistory = chatAgentService.getConversationHistory()
    if (savedHistory.length > 0) {
      // Restore conversation history to Redux store
      savedHistory.forEach(message => {
        dispatch(addChatMessage({
          role: message.role,
          content: message.content,
          timestamp: message.timestamp
        }))
      })
    }
  }, [])

  const handleSend = async () => {
    if (!inputValue.trim() || isProcessing) return

    const userMessage: ChatMessageType = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    // Add user message to store
    dispatch(addChatMessage({
      role: 'user',
      content: userMessage.content,
      timestamp: userMessage.timestamp
    }))

    // Update conversation history in service
    chatAgentService.updateConversationHistory(userMessage)

    setInputValue('')
    dispatch(setProcessing(true))
    setIsTyping(true)

    try {
      let response

      // Prepare context for AI agent
      const chatContext = {
        currentTab: currentTab || null,
        webpageAnalysis: currentTab?.aiAnalysis || null,
        conversationHistory: [...chatMessages, userMessage], // Include current message
        userQuery: userMessage.content
      }

      // Use Electron API if available, otherwise fallback to service
      if (window.electronAPI) {
        response = await window.electronAPI.chatWithAI(userMessage.content, chatContext)
      } else {
        // Fallback to service for development
        if (userMessage.content.toLowerCase().includes('summary') || 
            userMessage.content.toLowerCase().includes('summarize')) {
          response = await chatAgentService.generateSummary(chatContext)
        } else {
          response = await chatAgentService.answerQuestion(userMessage.content, chatContext)
        }
      }

      const aiMessage: ChatMessageType = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.response || response.message || response,
        timestamp: new Date()
      }

      // Add AI response to store
      dispatch(addChatMessage({
        role: 'assistant',
        content: aiMessage.content,
        timestamp: aiMessage.timestamp
      }))

      // Update conversation history in service
      chatAgentService.updateConversationHistory(aiMessage)

    } catch (error) {
      console.error('Chat error:', error)
      
      let errorContent = "I apologize, but I'm experiencing technical difficulties right now."
      
      if (error instanceof Error) {
        if (error.message.includes('network') || error.message.includes('fetch')) {
          errorContent += " This appears to be a network connectivity issue. Please check your connection and try again."
        } else if (error.message.includes('analyze')) {
          errorContent += " I'm having trouble analyzing the current webpage content. Try refreshing the page or navigating to a different webpage."
        } else {
          errorContent += " Please try again in a moment, or try rephrasing your question."
        }
      }
      
      const errorMessage: ChatMessageType = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: errorContent,
        timestamp: new Date()
      }

      dispatch(addChatMessage({
        role: 'assistant',
        content: errorMessage.content,
        timestamp: errorMessage.timestamp
      }))

      chatAgentService.updateConversationHistory(errorMessage)
    } finally {
      dispatch(setProcessing(false))
      setIsTyping(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleClearChat = () => {
    dispatch(clearChat())
    chatAgentService.clearConversationHistory()
  }

  const handleRequestSummary = async () => {
    if (isProcessing) return

    const summaryRequest: ChatMessageType = {
      id: `summary-request-${Date.now()}`,
      role: 'user',
      content: 'Please provide a summary of this webpage.',
      timestamp: new Date()
    }

    dispatch(addChatMessage({
      role: 'user',
      content: summaryRequest.content,
      timestamp: summaryRequest.timestamp
    }))

    chatAgentService.updateConversationHistory(summaryRequest)
    dispatch(setProcessing(true))
    setIsTyping(true)

    try {
      const response = await chatAgentService.generateSummary({
        currentTab,
        webpageAnalysis: currentTab?.aiAnalysis || null,
        conversationHistory: chatMessages,
        userQuery: summaryRequest.content
      })

      const aiMessage: ChatMessageType = {
        id: `summary-${Date.now()}`,
        role: 'assistant',
        content: response.message,
        timestamp: new Date()
      }

      dispatch(addChatMessage({
        role: 'assistant',
        content: aiMessage.content,
        timestamp: aiMessage.timestamp
      }))

      chatAgentService.updateConversationHistory(aiMessage)
    } catch (error) {
      console.error('Summary error:', error)
      
      const errorMessage: ChatMessageType = {
        id: `summary-error-${Date.now()}`,
        role: 'assistant',
        content: "I'm unable to generate a summary at the moment. Please ensure you're on a webpage with content, or try again later.",
        timestamp: new Date()
      }

      dispatch(addChatMessage({
        role: 'assistant',
        content: errorMessage.content,
        timestamp: errorMessage.timestamp
      }))

      chatAgentService.updateConversationHistory(errorMessage)
    } finally {
      dispatch(setProcessing(false))
      setIsTyping(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)
    
    // Auto-resize textarea
    const textarea = e.target
    textarea.style.height = 'auto'
    textarea.style.height = Math.min(textarea.scrollHeight, 100) + 'px'
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <ChatContainer>
      <ChatHeader>
        <HeaderContent>
          <ChatTitle>AI Assistant</ChatTitle>
          <ChatStatus>
            <ContextIndicator $hasContext={!!currentTab} />
            {currentTab ? `Analyzing: ${currentTab.title}` : 'Ready to help'}
          </ChatStatus>
        </HeaderContent>
        <HeaderActions>
          <ActionButton 
            onClick={handleRequestSummary}
            disabled={!currentTab || isProcessing}
            title="Get webpage summary"
          >
            Summary
          </ActionButton>
          <ActionButton 
            onClick={handleClearChat}
            disabled={chatMessages.length === 0}
            title="Clear conversation"
          >
            Clear
          </ActionButton>
        </HeaderActions>
      </ChatHeader>

      <MessagesContainer>
        {chatMessages.length === 0 ? (
          <EmptyState>
            <EmptyIcon>💬</EmptyIcon>
            <div>Start a conversation</div>
            <div style={{ fontSize: '12px', marginTop: '8px', opacity: 0.7 }}>
              Ask me anything about the current webpage or general questions
            </div>
          </EmptyState>
        ) : (
          <>
            {chatMessages.map(message => (
              <Message key={message.id} isUser={message.role === 'user'}>
                <MessageBubble isUser={message.role === 'user'}>
                  {message.content}
                </MessageBubble>
                <MessageTime isUser={message.role === 'user'}>
                  {formatTime(message.timestamp)}
                </MessageTime>
              </Message>
            ))}
            {isTyping && (
              <Message isUser={false}>
                <TypingIndicator>
                  AI is typing
                  <TypingDots>
                    <span></span>
                    <span></span>
                    <span></span>
                  </TypingDots>
                </TypingIndicator>
              </Message>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </MessagesContainer>

      <InputContainer>
        <InputWrapper>
          <MessageInput
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyPress}
            placeholder="Ask me about this webpage..."
            disabled={isProcessing}
            rows={1}
          />
          <SendButton 
            onClick={handleSend}
            disabled={!inputValue.trim() || isProcessing}
            aria-label="Send message"
          >
            ➤
          </SendButton>
        </InputWrapper>
      </InputContainer>
    </ChatContainer>
  )
}