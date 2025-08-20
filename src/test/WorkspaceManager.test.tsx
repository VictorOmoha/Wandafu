import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { configureStore } from '@reduxjs/toolkit'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { WorkspaceManager } from '../components/workspace/WorkspaceManager'
import browserSlice from '../store/slices/browserSlice'
import workspaceSlice from '../store/slices/workspaceSlice'
import { theme } from '../styles/theme'
import { workspaceService } from '../services/WorkspaceService'

// Mock the WorkspaceService
vi.mock('../services/WorkspaceService', () => {
  const mockWorkspaces = [
    {
      id: 'workspace-1',
      name: 'Work',
      description: 'Work related tabs',
      color: '#3B82F6',
      icon: '💼',
      tabIds: ['tab1', 'tab2'],
      isActive: true,
      createdAt: new Date('2024-01-01'),
      lastAccessed: new Date('2024-01-02'),
      settings: {
        autoSave: true,
        tabGrouping: 'domain',
        maxTabs: 50,
        suspendInactiveTabs: true
      }
    },
    {
      id: 'workspace-2',
      name: 'Personal',
      description: 'Personal browsing',
      color: '#10B981',
      icon: '🏠',
      tabIds: ['tab3'],
      isActive: false,
      createdAt: new Date('2024-01-01'),
      lastAccessed: new Date('2024-01-01'),
      settings: {
        autoSave: true,
        tabGrouping: 'manual',
        maxTabs: 30,
        suspendInactiveTabs: false
      }
    }
  ]

  const mockService = {
    getWorkspaces: vi.fn(() => mockWorkspaces),
    createWorkspace: vi.fn(async (name: string, description?: string) => ({
      id: `workspace-${Date.now()}`,
      name,
      description,
      color: '#3B82F6',
      icon: '🎯',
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
    })),
    switchWorkspace: vi.fn(async (workspaceId: string) => {
      mockWorkspaces.forEach(w => w.isActive = w.id === workspaceId)
    }),
    getTabGroups: vi.fn(() => [])
  }

  return { workspaceService: mockService }
})

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      browser: browserSlice,
      workspace: workspaceSlice
    },
    preloadedState: {
      browser: {
        tabs: [
          { id: 'tab1', title: 'Tab 1', url: 'https://example1.com' },
          { id: 'tab2', title: 'Tab 2', url: 'https://example2.com' },
          { id: 'tab3', title: 'Tab 3', url: 'https://example3.com' }
        ],
        activeTabId: 'tab1',
        isLoading: false
      },
      workspace: {
        workspaces: [],
        activeWorkspaceId: 'workspace-1',
        tabGroups: [],
        splitScreenLayout: null,
        isWorkspaceManagerOpen: false,
        isLoading: false
      },
      ...initialState
    }
  })
}

const renderWithProviders = (component: React.ReactElement, store = createTestStore()) => {
  return render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        {component}
      </ThemeProvider>
    </Provider>
  )
}

describe('WorkspaceManager', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders when open', () => {
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    expect(screen.getByText('Workspace Manager')).toBeInTheDocument()
  })

  it('does not render when closed', () => {
    renderWithProviders(<WorkspaceManager isOpen={false} onClose={vi.fn()} />)
    
    expect(screen.queryByText('Workspace Manager')).not.toBeInTheDocument()
  })

  it('displays existing workspaces', async () => {
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    await waitFor(() => {
      expect(screen.getByText('Work')).toBeInTheDocument()
      expect(screen.getByText('Personal')).toBeInTheDocument()
    })
    
    expect(screen.getByText('Work related tabs')).toBeInTheDocument()
    expect(screen.getByText('Personal browsing')).toBeInTheDocument()
  })

  it('shows active workspace badge', async () => {
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    await waitFor(() => {
      expect(screen.getByText('Active')).toBeInTheDocument()
    })
  })

  it('displays workspace statistics', async () => {
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    await waitFor(() => {
      // Check for tab counts
      expect(screen.getByText('2')).toBeInTheDocument() // Work workspace has 2 tabs
      expect(screen.getByText('1')).toBeInTheDocument() // Personal workspace has 1 tab
      
      // Check for labels
      expect(screen.getAllByText('Tabs')).toHaveLength(2)
      expect(screen.getAllByText('Groups')).toHaveLength(2)
    })
  })

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup()
    const mockOnClose = vi.fn()
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={mockOnClose} />)
    
    const closeButton = screen.getByText('×')
    await user.click(closeButton)
    
    expect(mockOnClose).toHaveBeenCalledTimes(1)
  })

  it('calls onClose when overlay is clicked', async () => {
    const user = userEvent.setup()
    const mockOnClose = vi.fn()
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={mockOnClose} />)
    
    // Click on the overlay (not the modal content)
    const overlay = screen.getByText('Workspace Manager').closest('[role="dialog"]')?.parentElement
    if (overlay) {
      await user.click(overlay)
      expect(mockOnClose).toHaveBeenCalledTimes(1)
    }
  })

  it('switches workspace when workspace card is clicked', async () => {
    const user = userEvent.setup()
    const store = createTestStore()
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />, store)
    
    await waitFor(() => {
      expect(screen.getByText('Personal')).toBeInTheDocument()
    })
    
    const personalWorkspace = screen.getByText('Personal').closest('div')
    if (personalWorkspace) {
      await user.click(personalWorkspace)
      
      await waitFor(() => {
        expect(workspaceService.switchWorkspace).toHaveBeenCalledWith('workspace-2')
      })
    }
  })

  it('shows create workspace form when create button is clicked', async () => {
    const user = userEvent.setup()
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    const createButton = screen.getByText('+ Create New Workspace')
    await user.click(createButton)
    
    expect(screen.getByPlaceholderText('Workspace name')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Description (optional)')).toBeInTheDocument()
  })

  it('creates new workspace when form is submitted', async () => {
    const user = userEvent.setup()
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    // Open create form
    const createButton = screen.getByText('+ Create New Workspace')
    await user.click(createButton)
    
    // Fill form
    const nameInput = screen.getByPlaceholderText('Workspace name')
    const descriptionInput = screen.getByPlaceholderText('Description (optional)')
    
    await user.type(nameInput, 'New Workspace')
    await user.type(descriptionInput, 'New workspace description')
    
    // Submit form
    const submitButton = screen.getByText('Create Workspace')
    await user.click(submitButton)
    
    await waitFor(() => {
      expect(workspaceService.createWorkspace).toHaveBeenCalledWith(
        'New Workspace',
        'New workspace description'
      )
    })
  })

  it('cancels workspace creation when cancel button is clicked', async () => {
    const user = userEvent.setup()
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    // Open create form
    const createButton = screen.getByText('+ Create New Workspace')
    await user.click(createButton)
    
    // Cancel form
    const cancelButton = screen.getByText('Cancel')
    await user.click(cancelButton)
    
    expect(screen.queryByPlaceholderText('Workspace name')).not.toBeInTheDocument()
  })

  it('disables create button when name is empty', async () => {
    const user = userEvent.setup()
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    // Open create form
    const createButton = screen.getByText('+ Create New Workspace')
    await user.click(createButton)
    
    const submitButton = screen.getByText('Create Workspace')
    expect(submitButton).toBeDisabled()
    
    // Type in name
    const nameInput = screen.getByPlaceholderText('Workspace name')
    await user.type(nameInput, 'Test')
    
    expect(submitButton).not.toBeDisabled()
  })

  it('formats last accessed date correctly', async () => {
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    await waitFor(() => {
      // Should show relative dates
      expect(screen.getByText(/days ago|Today|Yesterday/)).toBeInTheDocument()
    })
  })

  it('handles loading state during workspace operations', async () => {
    const user = userEvent.setup()
    
    // Mock a slow workspace creation
    vi.mocked(workspaceService.createWorkspace).mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({
        id: 'new-workspace',
        name: 'New Workspace',
        description: '',
        color: '#3B82F6',
        icon: '🎯',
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
      }), 100))
    )
    
    renderWithProviders(<WorkspaceManager isOpen={true} onClose={vi.fn()} />)
    
    // Open create form and submit
    const createButton = screen.getByText('+ Create New Workspace')
    await user.click(createButton)
    
    const nameInput = screen.getByPlaceholderText('Workspace name')
    await user.type(nameInput, 'Test Workspace')
    
    const submitButton = screen.getByText('Create Workspace')
    await user.click(submitButton)
    
    // Should show loading state
    expect(screen.getByText('Creating...')).toBeInTheDocument()
    expect(screen.getByText('Creating...')).toBeDisabled()
    
    // Wait for completion
    await waitFor(() => {
      expect(screen.queryByText('Creating...')).not.toBeInTheDocument()
    }, { timeout: 200 })
  })
})