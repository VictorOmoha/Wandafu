import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export interface ChatMessageState {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string // Store as ISO string in Redux
}

interface AIState {
  chatMessages: ChatMessageState[]
  isProcessing: boolean
  currentContext: string | null
}

const initialState: AIState = {
  chatMessages: [],
  isProcessing: false,
  currentContext: null,
}

export const aiSlice = createSlice({
  name: 'ai',
  initialState,
  reducers: {
    addChatMessage: (state, action: PayloadAction<Omit<ChatMessage, 'id'>>) => {
      const newMessage: ChatMessageState = {
        ...action.payload,
        id: `msg-${Date.now()}`,
        timestamp: action.payload.timestamp.toISOString(),
      }
      state.chatMessages.push(newMessage)
    },
    setProcessing: (state, action: PayloadAction<boolean>) => {
      state.isProcessing = action.payload
    },
    setCurrentContext: (state, action: PayloadAction<string | null>) => {
      state.currentContext = action.payload
    },
    clearChat: (state) => {
      state.chatMessages = []
    },
  },
})

export const { addChatMessage, setProcessing, setCurrentContext, clearChat } = aiSlice.actions