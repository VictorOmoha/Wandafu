import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from '../App'

// Mock the electronAPI
const mockElectronAPI = {
  getAllTabs: vi.fn(() => Promise.resolve([])),
  createTab: vi.fn(),
  navigateTab: vi.fn(),
  closeTab: vi.fn(),
  getTab: vi.fn(),
  updateTabUsage: vi.fn(),
  chatWithAI: vi.fn(),
  automateTask: vi.fn(),
  generateContent: vi.fn(),
  captureScreenshot: vi.fn(),
  popOutVideo: vi.fn(),
  getUserPreferences: vi.fn(),
  saveUserPreferences: vi.fn(),
}

Object.defineProperty(window, 'electronAPI', {
  value: mockElectronAPI,
  writable: true,
})

describe('App', () => {
  it('renders without crashing', () => {
    render(<App />)
    expect(screen.getByText('Sidebar Tools')).toBeInTheDocument()
    expect(screen.getByText('Circular Tab Bar')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter URL or search term...')).toBeInTheDocument()
  })
})