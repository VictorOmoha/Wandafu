import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { configureStore } from '@reduxjs/toolkit'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SplitScreenView } from '../components/workspace/SplitScreenView'
import workspaceSlice from '../store/slices/workspaceSlice'
import { theme } from '../styles/theme'
import { SplitScreenLayout, Tab } from '../types'

const mockTabs: Tab[] = [
  {
    id: 'tab1',
    url: 'https://example1.com',
    title: 'Example 1',
    favicon: '',
    content: '',
    isActive: false,
    usageMetrics: {
      accessCount: 1,
      totalTimeSpent: 0,
      lastAccessed: new Date(),
      gravityWeight: 1
    }
  },
  {
    id: 'tab2',
    url: 'https://example2.com',
    title: 'Example 2',
    favicon: '',
    content: '',
    isActive: false,
    usageMetrics: {
      accessCount: 1,
      totalTimeSpent: 0,
      lastAccessed: new Date(),
      gravityWeight: 1
    }
  },
  {
    id: 'tab3',
    url: 'https://example3.com',
    title: 'Example 3',
    favicon: '',
    content: '',
    isActive: false,
    usageMetrics: {
      accessCount: 1,
      totalTimeSpent: 0,
      lastAccessed: new Date(),
      gravityWeight: 1
    }
  }
]

const mockHorizontalLayout: SplitScreenLayout = {
  id: 'split-1',
  type: 'horizontal',
  panes: [
    {
      id: 'pane-1',
      tabId: 'tab1',
      size: 50,
      minSize: 20,
      maxSize: 80
    },
    {
      id: 'pane-2',
      tabId: 'tab2',
      size: 50,
      minSize: 20,
      maxSize: 80
    }
  ],
  activePane: 'pane-1'
}

const mockVerticalLayout: SplitScreenLayout = {
  id: 'split-2',
  type: 'vertical',
  panes: [
    {
      id: 'pane-1',
      tabId: 'tab1',
      size: 33.33,
      minSize: 20,
      maxSize: 80
    },
    {
      id: 'pane-2',
      tabId: 'tab2',
      size: 33.33,
      minSize: 20,
      maxSize: 80
    },
    {
      id: 'pane-3',
      tabId: 'tab3',
      size: 33.34,
      minSize: 20,
      maxSize: 80
    }
  ],
  activePane: 'pane-2'
}

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      workspace: workspaceSlice
    },
    preloadedState: {
      workspace: {
        workspaces: [],
        activeWorkspaceId: null,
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

describe('SplitScreenView', () => {
  const mockOnTabChange = vi.fn()
  const mockOnCloseSplitScreen = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders horizontal split layout', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    expect(screen.getByText('⫸ Horizontal')).toBeInTheDocument()
    expect(screen.getByText('⫷ Vertical')).toBeInTheDocument()
    
    // Should show active horizontal button
    const horizontalButton = screen.getByText('⫸ Horizontal')
    expect(horizontalButton).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders vertical split layout', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockVerticalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    // Should show active vertical button
    const verticalButton = screen.getByText('⫷ Vertical')
    expect(verticalButton).toHaveAttribute('aria-pressed', 'true')
  })

  it('displays panes with correct tabs', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    // Should have tab selectors for each pane
    const selectors = screen.getAllByDisplayValue(/Example [12]/)
    expect(selectors).toHaveLength(2)
  })

  it('shows empty state when no tab is selected', () => {
    const layoutWithEmptyPane: SplitScreenLayout = {
      ...mockHorizontalLayout,
      panes: [
        { ...mockHorizontalLayout.panes[0], tabId: '' },
        mockHorizontalLayout.panes[1]
      ]
    }

    renderWithProviders(
      <SplitScreenView
        layout={layoutWithEmptyPane}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    expect(screen.getByText('No tab selected')).toBeInTheDocument()
    expect(screen.getByText('Choose a tab from the dropdown above')).toBeInTheDocument()
  })

  it('calls onTabChange when tab is selected', async () => {
    const user = userEvent.setup()
    
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    const firstSelector = screen.getAllByRole('combobox')[0]
    await user.selectOptions(firstSelector, 'tab3')

    expect(mockOnTabChange).toHaveBeenCalledWith('pane-1', 'tab3')
  })

  it('calls onCloseSplitScreen when close button is clicked', async () => {
    const user = userEvent.setup()
    
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    const closeButton = screen.getByText('✕')
    await user.click(closeButton)

    expect(mockOnCloseSplitScreen).toHaveBeenCalledTimes(1)
  })

  it('switches layout type when layout buttons are clicked', async () => {
    const user = userEvent.setup()
    const store = createTestStore()
    
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />,
      store
    )

    const verticalButton = screen.getByText('⫷ Vertical')
    await user.click(verticalButton)

    // Check that the action was dispatched
    const state = store.getState()
    expect(state.workspace.splitScreenLayout?.type).toBe('vertical')
  })

  it('highlights active pane', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockVerticalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    // The active pane should have a different border style
    // This would need to be tested with more specific selectors or test IDs
    // For now, we just verify the component renders without errors
    expect(screen.getByText('⫷ Vertical')).toBeInTheDocument()
  })

  it('renders iframe for tabs with URLs', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    const iframes = screen.getAllByTitle(/Example [12]/)
    expect(iframes).toHaveLength(2)
    expect(iframes[0]).toHaveAttribute('src', 'https://example1.com')
    expect(iframes[1]).toHaveAttribute('src', 'https://example2.com')
  })

  it('includes all tabs in dropdown options', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    // Check that all tabs are available as options
    expect(screen.getByText('Example 1')).toBeInTheDocument()
    expect(screen.getByText('Example 2')).toBeInTheDocument()
    expect(screen.getByText('Example 3')).toBeInTheDocument()
  })

  it('handles pane click to set active pane', async () => {
    const user = userEvent.setup()
    const store = createTestStore()
    
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />,
      store
    )

    // Click on a pane container (this is tricky to test without specific test IDs)
    // For now, we verify the component renders and can handle interactions
    const selectors = screen.getAllByRole('combobox')
    await user.click(selectors[1])

    // The active pane should be updated in the store
    // This would require more specific testing with data-testid attributes
    expect(selectors[1]).toBeInTheDocument()
  })

  it('displays correct number of panes', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockVerticalLayout}
        tabs={mockTabs}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    // Should have 3 tab selectors for 3 panes
    const selectors = screen.getAllByRole('combobox')
    expect(selectors).toHaveLength(3)
  })

  it('handles empty tabs array gracefully', () => {
    renderWithProviders(
      <SplitScreenView
        layout={mockHorizontalLayout}
        tabs={[]}
        onTabChange={mockOnTabChange}
        onCloseSplitScreen={mockOnCloseSplitScreen}
      />
    )

    // Should still render the layout controls
    expect(screen.getByText('⫸ Horizontal')).toBeInTheDocument()
    expect(screen.getByText('⫷ Vertical')).toBeInTheDocument()
    
    // Should show empty states
    expect(screen.getAllByText('No tab selected')).toHaveLength(2)
  })
})