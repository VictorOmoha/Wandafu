import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface Tab {
  id: string
  url: string
  title: string
  favicon: string
  usageWeight: number
  position: number
  isActive: boolean
}

interface TabsState {
  tabs: Tab[]
  activeTabId: string | null
}

const initialState: TabsState = {
  tabs: [],
  activeTabId: null,
}

export const tabsSlice = createSlice({
  name: 'tabs',
  initialState,
  reducers: {
    addTab: (state, action: PayloadAction<Omit<Tab, 'id' | 'position'>>) => {
      const newTab: Tab = {
        ...action.payload,
        id: `tab-${Date.now()}`,
        position: state.tabs.length,
        isActive: true,
      }
      // Set all other tabs to inactive
      state.tabs.forEach(tab => {
        tab.isActive = false
      })
      state.tabs.push(newTab)
      state.activeTabId = newTab.id
    },
    removeTab: (state, action: PayloadAction<string>) => {
      state.tabs = state.tabs.filter(tab => tab.id !== action.payload)
      if (state.activeTabId === action.payload) {
        state.activeTabId = state.tabs.length > 0 ? state.tabs[0].id : null
      }
    },
    setActiveTab: (state, action: PayloadAction<string>) => {
      state.tabs.forEach(tab => {
        tab.isActive = tab.id === action.payload
      })
      state.activeTabId = action.payload
    },
    updateTabUsage: (state, action: PayloadAction<string>) => {
      const tab = state.tabs.find(t => t.id === action.payload)
      if (tab) {
        tab.usageWeight += 1
      }
    },
    updateTab: (state, action: PayloadAction<{ id: string; updates: Partial<Tab> }>) => {
      const tab = state.tabs.find(t => t.id === action.payload.id)
      if (tab) {
        Object.assign(tab, action.payload.updates)
      }
    },
  },
})

export const { addTab, removeTab, setActiveTab, updateTabUsage, updateTab } = tabsSlice.actions