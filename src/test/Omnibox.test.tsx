import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { ThemeProvider } from 'styled-components'
import { configureStore } from '@reduxjs/toolkit'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Omnibox } from '../components/navigation/Omnibox'
import browserSlice from '../store/slices/browserSlice'
import uiSlice from '../store/slices/uiSlice'
import aiSlice from '../store/slices/aiSlice'
import { theme } from '../styles/theme'
import { navigationService } from '../services/NavigationService'

// Mock the NavigationService module
vi.mock('../services/NavigationService', () => {
  const mockService = {
    generateSuggestions: vi.fn(() => []),
    addToHistory: vi.fn(),
    isValidUrl: vi.fn((url: string) => {
      // Simple URL validation for testing
      return url.includes('.') && !url.includes(' ')
    }),
    normalizeUrl: vi.fn((url: string) => {
      return url.startsWith('http') ? url : `https://${url}`
    }),
    createSearchUrl: vi.fn((query: string) => `https://www.google.com/search?q=${encodeURIComponent(query)}`)
  }
  
  return {
    navigationService: mockService,
    NavigationSuggestion: {}
  }
})

const createTestStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      browser: browserSlice
    },
    preloadedState: {
      browser: {
        tabs: [],
        activeTabId: null,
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

describe('Omnibox', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with default placeholder', () => {
    renderWithProviders(<Omnibox />)
    
    expect(screen.getByPlaceholderText('Search or enter URL...')).toBeInTheDocument()
  })

  it('renders with custom placeholder', () => {
    renderWithProviders(<Omnibox placeholder="Custom placeholder" />)
    
    expect(screen.getByPlaceholderText('Custom placeholder')).toBeInTheDocument()
  })

  it('accepts text input', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Omnibox />)
    
    const input = screen.getByPlaceholderText('Search or enter URL...')
    await user.type(input, 'test input')
    
    expect(input).toHaveValue('test input')
  })

  it('calls onNavigate callback when provided', async () => {
    const user = userEvent.setup()
    const mockOnNavigate = vi.fn()
    
    // Configure the mock to return true for valid URL
    vi.mocked(navigationService.isValidUrl).mockReturnValue(true)
    vi.mocked(navigationService.normalizeUrl).mockReturnValue('https://example.com')
    
    renderWithProviders(<Omnibox onNavigate={mockOnNavigate} />)
    
    const input = screen.getByPlaceholderText('Search or enter URL...')
    await user.type(input, 'example.com')
    await user.keyboard('{Enter}')
    
    // Wait for the async operation to complete
    await waitFor(() => {
      expect(mockOnNavigate).toHaveBeenCalledWith('https://example.com')
    })
  })

  it('creates new tab when no onNavigate callback is provided', async () => {
    const user = userEvent.setup()
    const store = createTestStore()
    
    // Configure the mock to return true for valid URL
    vi.mocked(navigationService.isValidUrl).mockReturnValue(true)
    vi.mocked(navigationService.normalizeUrl).mockReturnValue('https://example.com')
    
    renderWithProviders(<Omnibox />, store)
    
    const input = screen.getByPlaceholderText('Search or enter URL...')
    await user.type(input, 'example.com')
    await user.keyboard('{Enter}')
    
    // Wait for the async operation to complete
    await waitFor(() => {
      const state = store.getState()
      expect(state.browser.tabs).toHaveLength(1)
      expect(state.browser.tabs[0].url).toBe('https://example.com')
    })
  })

  it('clears input after navigation', async () => {
    const user = userEvent.setup()
    const store = createTestStore()
    
    // Configure the mock to return true for valid URL
    vi.mocked(navigationService.isValidUrl).mockReturnValue(true)
    vi.mocked(navigationService.normalizeUrl).mockReturnValue('https://example.com')
    
    renderWithProviders(<Omnibox />, store)
    
    const input = screen.getByPlaceholderText('Search or enter URL...') as HTMLInputElement
    await user.type(input, 'example.com')
    
    expect(input.value).toBe('example.com')
    
    await user.keyboard('{Enter}')
    
    // Wait for the async operation to complete and input to be cleared
    await waitFor(() => {
      expect(input.value).toBe('')
    })
  })

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Omnibox />)
    
    const input = screen.getByPlaceholderText('Search or enter URL...')
    await user.type(input, 'test')
    
    // Test arrow keys don't crash
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{ArrowUp}')
    await user.keyboard('{Escape}')
    
    expect(input).toBeInTheDocument()
  })

  it('handles focus and blur events', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Omnibox />)
    
    const input = screen.getByPlaceholderText('Search or enter URL...')
    
    await user.click(input)
    expect(input).toHaveFocus()
    
    await user.click(document.body)
    expect(input).not.toHaveFocus()
  })
})