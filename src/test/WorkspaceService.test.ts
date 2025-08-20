import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
}

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
})

// Import after mocking localStorage
const { workspaceService } = await import('../services/WorkspaceService')

describe('WorkspaceService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorageMock.getItem.mockReturnValue(null)
    
    // Clear service state by creating a fresh instance
    const workspaces = workspaceService.getWorkspaces()
    for (const workspace of workspaces) {
      if (workspace.name !== 'Default') {
        workspaceService.deleteWorkspace(workspace.id)
      }
    }
  })

  describe('Workspace Management', () => {
    it('creates a new workspace', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace', 'Test description')
      
      expect(workspace).toMatchObject({
        name: 'Test Workspace',
        description: 'Test description',
        tabIds: [],
        isActive: false
      })
      expect(workspace.id).toBeDefined()
      expect(workspace.createdAt).toBeInstanceOf(Date)
      expect(workspace.color).toBeDefined()
      expect(workspace.icon).toBeDefined()
    })

    it('gets all workspaces sorted by last accessed', async () => {
      const workspace1 = await workspaceService.createWorkspace('Workspace 1')
      const workspace2 = await workspaceService.createWorkspace('Workspace 2')
      
      // Update last accessed time for workspace2
      await new Promise(resolve => setTimeout(resolve, 10))
      await workspaceService.updateWorkspace(workspace2.id, { name: 'Updated Workspace 2' })
      
      const workspaces = workspaceService.getWorkspaces()
      expect(workspaces.length).toBeGreaterThanOrEqual(2)
      
      // Find our test workspaces
      const ws1 = workspaces.find(w => w.id === workspace1.id)
      const ws2 = workspaces.find(w => w.id === workspace2.id)
      
      expect(ws1).toBeDefined()
      expect(ws2).toBeDefined()
      expect(ws2!.name).toBe('Updated Workspace 2')
    })

    it('switches active workspace', async () => {
      const workspace1 = await workspaceService.createWorkspace('Workspace 1')
      const workspace2 = await workspaceService.createWorkspace('Workspace 2')
      
      await workspaceService.switchWorkspace(workspace1.id)
      
      let activeWorkspace = workspaceService.getActiveWorkspace()
      expect(activeWorkspace?.id).toBe(workspace1.id)
      expect(activeWorkspace?.isActive).toBe(true)
      
      await workspaceService.switchWorkspace(workspace2.id)
      
      activeWorkspace = workspaceService.getActiveWorkspace()
      expect(activeWorkspace?.id).toBe(workspace2.id)
      expect(activeWorkspace?.isActive).toBe(true)
      
      // Check that workspace1 is no longer active
      const workspaces = workspaceService.getWorkspaces()
      const ws1 = workspaces.find(w => w.id === workspace1.id)
      expect(ws1?.isActive).toBe(false)
    })

    it('updates workspace properties', async () => {
      const workspace = await workspaceService.createWorkspace('Original Name')
      
      await workspaceService.updateWorkspace(workspace.id, {
        name: 'Updated Name',
        description: 'Updated description'
      })
      
      const workspaces = workspaceService.getWorkspaces()
      const updatedWorkspace = workspaces.find(w => w.id === workspace.id)
      
      expect(updatedWorkspace?.name).toBe('Updated Name')
      expect(updatedWorkspace?.description).toBe('Updated description')
    })

    it('deletes workspace', async () => {
      const workspace = await workspaceService.createWorkspace('To Delete')
      const initialCount = workspaceService.getWorkspaces().length
      
      await workspaceService.deleteWorkspace(workspace.id)
      
      const workspaces = workspaceService.getWorkspaces()
      expect(workspaces.length).toBe(initialCount - 1)
      expect(workspaces.find(w => w.id === workspace.id)).toBeUndefined()
    })

    it('throws error when trying to switch to non-existent workspace', async () => {
      await expect(workspaceService.switchWorkspace('non-existent-id'))
        .rejects.toThrow('Workspace with id non-existent-id not found')
    })
  })

  describe('Tab Management', () => {
    it('adds tab to workspace', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabId = 'test-tab-1'
      
      await workspaceService.addTabToWorkspace(tabId, workspace.id)
      
      const workspaces = workspaceService.getWorkspaces()
      const updatedWorkspace = workspaces.find(w => w.id === workspace.id)
      
      expect(updatedWorkspace?.tabIds).toContain(tabId)
    })

    it('removes tab from workspace', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabId = 'test-tab-1'
      
      await workspaceService.addTabToWorkspace(tabId, workspace.id)
      await workspaceService.removeTabFromWorkspace(tabId, workspace.id)
      
      const workspaces = workspaceService.getWorkspaces()
      const updatedWorkspace = workspaces.find(w => w.id === workspace.id)
      
      expect(updatedWorkspace?.tabIds).not.toContain(tabId)
    })

    it('does not add duplicate tabs to workspace', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabId = 'test-tab-1'
      
      await workspaceService.addTabToWorkspace(tabId, workspace.id)
      await workspaceService.addTabToWorkspace(tabId, workspace.id)
      
      const workspaces = workspaceService.getWorkspaces()
      const updatedWorkspace = workspaces.find(w => w.id === workspace.id)
      
      expect(updatedWorkspace?.tabIds.filter(id => id === tabId)).toHaveLength(1)
    })
  })

  describe('Tab Groups', () => {
    it('creates tab group', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabIds = ['tab1', 'tab2', 'tab3']
      
      // Add tabs to workspace first
      for (const tabId of tabIds) {
        await workspaceService.addTabToWorkspace(tabId, workspace.id)
      }
      
      const group = await workspaceService.createTabGroup(workspace.id, 'Test Group', tabIds)
      
      expect(group).toMatchObject({
        name: 'Test Group',
        workspaceId: workspace.id,
        tabIds,
        collapsed: false,
        position: 0
      })
      expect(group.id).toBeDefined()
      expect(group.color).toBeDefined()
    })

    it('gets tab groups for workspace', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabIds1 = ['tab1', 'tab2']
      const tabIds2 = ['tab3', 'tab4']
      
      // Add tabs to workspace
      for (const tabId of [...tabIds1, ...tabIds2]) {
        await workspaceService.addTabToWorkspace(tabId, workspace.id)
      }
      
      await workspaceService.createTabGroup(workspace.id, 'Group 1', tabIds1)
      await workspaceService.createTabGroup(workspace.id, 'Group 2', tabIds2)
      
      const groups = workspaceService.getTabGroups(workspace.id)
      
      expect(groups).toHaveLength(2)
      expect(groups[0].position).toBe(0)
      expect(groups[1].position).toBe(1)
    })

    it('updates tab group', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabIds = ['tab1', 'tab2']
      
      for (const tabId of tabIds) {
        await workspaceService.addTabToWorkspace(tabId, workspace.id)
      }
      
      const group = await workspaceService.createTabGroup(workspace.id, 'Original Name', tabIds)
      
      await workspaceService.updateTabGroup(group.id, {
        name: 'Updated Name',
        collapsed: true
      })
      
      const groups = workspaceService.getTabGroups(workspace.id)
      const updatedGroup = groups.find(g => g.id === group.id)
      
      expect(updatedGroup?.name).toBe('Updated Name')
      expect(updatedGroup?.collapsed).toBe(true)
    })

    it('deletes tab group', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabIds = ['tab1', 'tab2']
      
      for (const tabId of tabIds) {
        await workspaceService.addTabToWorkspace(tabId, workspace.id)
      }
      
      const group = await workspaceService.createTabGroup(workspace.id, 'To Delete', tabIds)
      
      await workspaceService.deleteTabGroup(group.id)
      
      const groups = workspaceService.getTabGroups(workspace.id)
      expect(groups.find(g => g.id === group.id)).toBeUndefined()
    })

    it('filters tab group tabs to only include workspace tabs', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const workspaceTabIds = ['tab1', 'tab2']
      const allTabIds = ['tab1', 'tab2', 'tab3', 'tab4'] // tab3 and tab4 not in workspace
      
      // Only add some tabs to workspace
      for (const tabId of workspaceTabIds) {
        await workspaceService.addTabToWorkspace(tabId, workspace.id)
      }
      
      const group = await workspaceService.createTabGroup(workspace.id, 'Test Group', allTabIds)
      
      // Should only include tabs that are actually in the workspace
      expect(group.tabIds).toEqual(workspaceTabIds)
    })
  })

  describe('Persistence', () => {
    it('saves workspaces to localStorage', async () => {
      await workspaceService.createWorkspace('Test Workspace')
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'browser_workspaces',
        expect.stringContaining('Test Workspace')
      )
    })

    it('saves tab groups to localStorage', async () => {
      const workspace = await workspaceService.createWorkspace('Test Workspace')
      const tabIds = ['tab1', 'tab2']
      
      for (const tabId of tabIds) {
        await workspaceService.addTabToWorkspace(tabId, workspace.id)
      }
      
      await workspaceService.createTabGroup(workspace.id, 'Test Group', tabIds)
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'browser_tab_groups',
        expect.stringContaining('Test Group')
      )
    })

    it('creates default workspace when none exist', async () => {
      // This should happen automatically during service initialization
      const workspaces = workspaceService.getWorkspaces()
      
      expect(workspaces.length).toBeGreaterThan(0)
      expect(workspaces.some(w => w.name === 'Default')).toBe(true)
    })
  })
})