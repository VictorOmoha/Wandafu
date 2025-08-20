import { Workspace, WorkspaceSettings, Tab, TabGroup } from '../types'

export interface WorkspaceServiceInterface {
  createWorkspace(name: string, description?: string): Promise<Workspace>
  deleteWorkspace(workspaceId: string): Promise<void>
  updateWorkspace(workspaceId: string, updates: Partial<Workspace>): Promise<void>
  switchWorkspace(workspaceId: string): Promise<void>
  getWorkspaces(): Workspace[]
  getActiveWorkspace(): Workspace | null
  addTabToWorkspace(tabId: string, workspaceId: string): Promise<void>
  removeTabFromWorkspace(tabId: string, workspaceId: string): Promise<void>
  createTabGroup(workspaceId: string, name: string, tabIds: string[]): Promise<TabGroup>
  updateTabGroup(groupId: string, updates: Partial<TabGroup>): Promise<void>
  deleteTabGroup(groupId: string): Promise<void>
  getTabGroups(workspaceId: string): TabGroup[]
  saveWorkspaces(): Promise<void>
  loadWorkspaces(): Promise<void>
}

class WorkspaceService implements WorkspaceServiceInterface {
  private static instance: WorkspaceService
  private workspaces: Workspace[] = []
  private activeWorkspaceId: string | null = null
  private tabGroups: TabGroup[] = []
  private readonly WORKSPACES_KEY = 'browser_workspaces'
  private readonly TAB_GROUPS_KEY = 'browser_tab_groups'
  private readonly ACTIVE_WORKSPACE_KEY = 'active_workspace_id'

  private constructor() {
    this.loadWorkspaces()
  }

  public static getInstance(): WorkspaceService {
    if (!WorkspaceService.instance) {
      WorkspaceService.instance = new WorkspaceService()
    }
    return WorkspaceService.instance
  }

  public async createWorkspace(name: string, description?: string): Promise<Workspace> {
    const workspace: Workspace = {
      id: `workspace-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      description,
      color: this.generateRandomColor(),
      icon: this.getRandomIcon(),
      tabIds: [],
      isActive: false,
      createdAt: new Date(),
      lastAccessed: new Date(),
      settings: {
        autoSave: true,
        tabGrouping: 'domain',
        maxTabs: 50,
        suspendInactiveTabs: true
      }
    }

    this.workspaces.push(workspace)
    await this.saveWorkspaces()
    return workspace
  }

  public async deleteWorkspace(workspaceId: string): Promise<void> {
    const index = this.workspaces.findIndex(w => w.id === workspaceId)
    if (index === -1) {
      throw new Error(`Workspace with id ${workspaceId} not found`)
    }

    // Remove associated tab groups
    this.tabGroups = this.tabGroups.filter(group => group.workspaceId !== workspaceId)

    // Remove workspace
    this.workspaces.splice(index, 1)

    // If this was the active workspace, switch to another one
    if (this.activeWorkspaceId === workspaceId) {
      this.activeWorkspaceId = this.workspaces.length > 0 ? this.workspaces[0].id : null
      if (this.activeWorkspaceId) {
        await this.switchWorkspace(this.activeWorkspaceId)
      }
    }

    await this.saveWorkspaces()
  }

  public async updateWorkspace(workspaceId: string, updates: Partial<Workspace>): Promise<void> {
    const workspace = this.workspaces.find(w => w.id === workspaceId)
    if (!workspace) {
      throw new Error(`Workspace with id ${workspaceId} not found`)
    }

    Object.assign(workspace, updates)
    workspace.lastAccessed = new Date()
    await this.saveWorkspaces()
  }

  public async switchWorkspace(workspaceId: string): Promise<void> {
    const workspace = this.workspaces.find(w => w.id === workspaceId)
    if (!workspace) {
      throw new Error(`Workspace with id ${workspaceId} not found`)
    }

    // Deactivate current workspace
    if (this.activeWorkspaceId) {
      const currentWorkspace = this.workspaces.find(w => w.id === this.activeWorkspaceId)
      if (currentWorkspace) {
        currentWorkspace.isActive = false
      }
    }

    // Activate new workspace
    workspace.isActive = true
    workspace.lastAccessed = new Date()
    this.activeWorkspaceId = workspaceId

    // Save state
    localStorage.setItem(this.ACTIVE_WORKSPACE_KEY, workspaceId)
    await this.saveWorkspaces()
  }

  public getWorkspaces(): Workspace[] {
    return [...this.workspaces].sort((a, b) => b.lastAccessed.getTime() - a.lastAccessed.getTime())
  }

  public getActiveWorkspace(): Workspace | null {
    if (!this.activeWorkspaceId) return null
    return this.workspaces.find(w => w.id === this.activeWorkspaceId) || null
  }

  public async addTabToWorkspace(tabId: string, workspaceId: string): Promise<void> {
    const workspace = this.workspaces.find(w => w.id === workspaceId)
    if (!workspace) {
      throw new Error(`Workspace with id ${workspaceId} not found`)
    }

    if (!workspace.tabIds.includes(tabId)) {
      workspace.tabIds.push(tabId)
      workspace.lastAccessed = new Date()
      await this.saveWorkspaces()
    }
  }

  public async removeTabFromWorkspace(tabId: string, workspaceId: string): Promise<void> {
    const workspace = this.workspaces.find(w => w.id === workspaceId)
    if (!workspace) {
      throw new Error(`Workspace with id ${workspaceId} not found`)
    }

    workspace.tabIds = workspace.tabIds.filter(id => id !== tabId)
    
    // Also remove from any tab groups
    this.tabGroups.forEach(group => {
      if (group.workspaceId === workspaceId) {
        group.tabIds = group.tabIds.filter(id => id !== tabId)
      }
    })

    await this.saveWorkspaces()
  }

  public async createTabGroup(workspaceId: string, name: string, tabIds: string[]): Promise<TabGroup> {
    const workspace = this.workspaces.find(w => w.id === workspaceId)
    if (!workspace) {
      throw new Error(`Workspace with id ${workspaceId} not found`)
    }

    const tabGroup: TabGroup = {
      id: `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      color: this.generateRandomColor(),
      workspaceId,
      tabIds: tabIds.filter(id => workspace.tabIds.includes(id)),
      collapsed: false,
      position: this.tabGroups.filter(g => g.workspaceId === workspaceId).length
    }

    this.tabGroups.push(tabGroup)
    await this.saveWorkspaces()
    return tabGroup
  }

  public async updateTabGroup(groupId: string, updates: Partial<TabGroup>): Promise<void> {
    const group = this.tabGroups.find(g => g.id === groupId)
    if (!group) {
      throw new Error(`Tab group with id ${groupId} not found`)
    }

    Object.assign(group, updates)
    await this.saveWorkspaces()
  }

  public async deleteTabGroup(groupId: string): Promise<void> {
    const index = this.tabGroups.findIndex(g => g.id === groupId)
    if (index === -1) {
      throw new Error(`Tab group with id ${groupId} not found`)
    }

    this.tabGroups.splice(index, 1)
    await this.saveWorkspaces()
  }

  public getTabGroups(workspaceId: string): TabGroup[] {
    return this.tabGroups
      .filter(group => group.workspaceId === workspaceId)
      .sort((a, b) => a.position - b.position)
  }

  public async saveWorkspaces(): Promise<void> {
    try {
      localStorage.setItem(this.WORKSPACES_KEY, JSON.stringify(this.workspaces))
      localStorage.setItem(this.TAB_GROUPS_KEY, JSON.stringify(this.tabGroups))
    } catch (error) {
      console.error('Failed to save workspaces:', error)
      throw error
    }
  }

  public async loadWorkspaces(): Promise<void> {
    try {
      // Load workspaces
      const workspacesData = localStorage.getItem(this.WORKSPACES_KEY)
      if (workspacesData) {
        const parsed = JSON.parse(workspacesData)
        this.workspaces = parsed.map((workspace: any) => ({
          ...workspace,
          createdAt: new Date(workspace.createdAt),
          lastAccessed: new Date(workspace.lastAccessed)
        }))
      }

      // Load tab groups
      const tabGroupsData = localStorage.getItem(this.TAB_GROUPS_KEY)
      if (tabGroupsData) {
        this.tabGroups = JSON.parse(tabGroupsData)
      }

      // Load active workspace
      const activeWorkspaceId = localStorage.getItem(this.ACTIVE_WORKSPACE_KEY)
      if (activeWorkspaceId && this.workspaces.find(w => w.id === activeWorkspaceId)) {
        this.activeWorkspaceId = activeWorkspaceId
        const activeWorkspace = this.workspaces.find(w => w.id === activeWorkspaceId)
        if (activeWorkspace) {
          activeWorkspace.isActive = true
        }
      }

      // Create default workspace if none exist
      if (this.workspaces.length === 0) {
        const defaultWorkspace = await this.createWorkspace('Default', 'Default workspace')
        await this.switchWorkspace(defaultWorkspace.id)
      }
    } catch (error) {
      console.error('Failed to load workspaces:', error)
      // Create default workspace on error
      const defaultWorkspace = await this.createWorkspace('Default', 'Default workspace')
      await this.switchWorkspace(defaultWorkspace.id)
    }
  }

  private generateRandomColor(): string {
    const colors = [
      '#3B82F6', '#EF4444', '#10B981', '#F59E0B', 
      '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'
    ]
    return colors[Math.floor(Math.random() * colors.length)]
  }

  private getRandomIcon(): string {
    const icons = ['🏠', '💼', '🎯', '📚', '🔬', '🎨', '⚡', '🌟']
    return icons[Math.floor(Math.random() * icons.length)]
  }
}

export const workspaceService = WorkspaceService.getInstance()