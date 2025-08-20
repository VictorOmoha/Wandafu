import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { Workspace, TabGroup, SplitScreenLayout } from '../../types'

interface WorkspaceState {
  workspaces: Workspace[]
  activeWorkspaceId: string | null
  tabGroups: TabGroup[]
  splitScreenLayout: SplitScreenLayout | null
  isWorkspaceManagerOpen: boolean
  isLoading: boolean
}

const initialState: WorkspaceState = {
  workspaces: [],
  activeWorkspaceId: null,
  tabGroups: [],
  splitScreenLayout: null,
  isWorkspaceManagerOpen: false,
  isLoading: false
}

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setWorkspaces: (state, action: PayloadAction<Workspace[]>) => {
      state.workspaces = action.payload
    },
    addWorkspace: (state, action: PayloadAction<Workspace>) => {
      state.workspaces.push(action.payload)
    },
    updateWorkspace: (state, action: PayloadAction<Partial<Workspace> & { id: string }>) => {
      const index = state.workspaces.findIndex(w => w.id === action.payload.id)
      if (index !== -1) {
        state.workspaces[index] = { ...state.workspaces[index], ...action.payload }
      }
    },
    removeWorkspace: (state, action: PayloadAction<string>) => {
      state.workspaces = state.workspaces.filter(w => w.id !== action.payload)
      if (state.activeWorkspaceId === action.payload) {
        state.activeWorkspaceId = state.workspaces.length > 0 ? state.workspaces[0].id : null
      }
    },
    setActiveWorkspace: (state, action: PayloadAction<string | null>) => {
      // Deactivate current workspace
      state.workspaces.forEach(w => w.isActive = false)
      
      // Activate new workspace
      if (action.payload) {
        const workspace = state.workspaces.find(w => w.id === action.payload)
        if (workspace) {
          workspace.isActive = true
          workspace.lastAccessed = new Date()
        }
      }
      
      state.activeWorkspaceId = action.payload
    },
    setTabGroups: (state, action: PayloadAction<TabGroup[]>) => {
      state.tabGroups = action.payload
    },
    addTabGroup: (state, action: PayloadAction<TabGroup>) => {
      state.tabGroups.push(action.payload)
    },
    updateTabGroup: (state, action: PayloadAction<Partial<TabGroup> & { id: string }>) => {
      const index = state.tabGroups.findIndex(g => g.id === action.payload.id)
      if (index !== -1) {
        state.tabGroups[index] = { ...state.tabGroups[index], ...action.payload }
      }
    },
    removeTabGroup: (state, action: PayloadAction<string>) => {
      state.tabGroups = state.tabGroups.filter(g => g.id !== action.payload)
    },
    addTabToWorkspace: (state, action: PayloadAction<{ workspaceId: string; tabId: string }>) => {
      const workspace = state.workspaces.find(w => w.id === action.payload.workspaceId)
      if (workspace && !workspace.tabIds.includes(action.payload.tabId)) {
        workspace.tabIds.push(action.payload.tabId)
        workspace.lastAccessed = new Date()
      }
    },
    removeTabFromWorkspace: (state, action: PayloadAction<{ workspaceId: string; tabId: string }>) => {
      const workspace = state.workspaces.find(w => w.id === action.payload.workspaceId)
      if (workspace) {
        workspace.tabIds = workspace.tabIds.filter(id => id !== action.payload.tabId)
      }
      
      // Also remove from tab groups
      state.tabGroups.forEach(group => {
        if (group.workspaceId === action.payload.workspaceId) {
          group.tabIds = group.tabIds.filter(id => id !== action.payload.tabId)
        }
      })
    },
    addTabToGroup: (state, action: PayloadAction<{ groupId: string; tabId: string }>) => {
      const group = state.tabGroups.find(g => g.id === action.payload.groupId)
      if (group && !group.tabIds.includes(action.payload.tabId)) {
        group.tabIds.push(action.payload.tabId)
      }
    },
    removeTabFromGroup: (state, action: PayloadAction<{ groupId: string; tabId: string }>) => {
      const group = state.tabGroups.find(g => g.id === action.payload.groupId)
      if (group) {
        group.tabIds = group.tabIds.filter(id => id !== action.payload.tabId)
      }
    },
    setSplitScreenLayout: (state, action: PayloadAction<SplitScreenLayout | null>) => {
      state.splitScreenLayout = action.payload
    },
    updateSplitPane: (state, action: PayloadAction<{ paneId: string; size: number }>) => {
      if (state.splitScreenLayout) {
        const pane = state.splitScreenLayout.panes.find(p => p.id === action.payload.paneId)
        if (pane) {
          pane.size = action.payload.size
        }
      }
    },
    setActiveSplitPane: (state, action: PayloadAction<string>) => {
      if (state.splitScreenLayout) {
        state.splitScreenLayout.activePane = action.payload
      }
    },
    setWorkspaceManagerOpen: (state, action: PayloadAction<boolean>) => {
      state.isWorkspaceManagerOpen = action.payload
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload
    }
  }
})

export const {
  setWorkspaces,
  addWorkspace,
  updateWorkspace,
  removeWorkspace,
  setActiveWorkspace,
  setTabGroups,
  addTabGroup,
  updateTabGroup,
  removeTabGroup,
  addTabToWorkspace,
  removeTabFromWorkspace,
  addTabToGroup,
  removeTabFromGroup,
  setSplitScreenLayout,
  updateSplitPane,
  setActiveSplitPane,
  setWorkspaceManagerOpen,
  setLoading
} = workspaceSlice.actions

export default workspaceSlice.reducer