import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { Tab } from '../../types'

interface BrowserState {
  tabs: Tab[]
  activeTabId: string | null
  isLoading: boolean
}

const initialState: BrowserState = {
  tabs: [],
  activeTabId: null,
  isLoading: false
}

const browserSlice = createSlice({
  name: 'browser',
  initialState,
  reducers: {
    setTabs: (state, action: PayloadAction<Tab[]>) => {
      state.tabs = action.payload
    },
    addTab: (state, action: PayloadAction<Tab>) => {
      state.tabs.push(action.payload)
    },
    removeTab: (state, action: PayloadAction<string>) => {
      state.tabs = state.tabs.filter(tab => tab.id !== action.payload)
      if (state.activeTabId === action.payload) {
        state.activeTabId = state.tabs.length > 0 ? state.tabs[0].id : null
      }
    },
    updateTab: (state, action: PayloadAction<Partial<Tab> & { id: string }>) => {
      const index = state.tabs.findIndex(tab => tab.id === action.payload.id)
      if (index !== -1) {
        state.tabs[index] = { ...state.tabs[index], ...action.payload }
      }
    },
    setActiveTab: (state, action: PayloadAction<string>) => {
      state.activeTabId = action.payload
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload
    }
  }
})

export const {
  setTabs,
  addTab,
  removeTab,
  updateTab,
  setActiveTab,
  setLoading
} = browserSlice.actions

export default browserSlice.reducer