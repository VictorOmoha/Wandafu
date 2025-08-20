import { describe, it, expect, beforeEach, jest, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AccessibilitySettings } from '../components/accessibility/AccessibilitySettings';
import { AccessibilityService } from '../services/AccessibilityService';

// Mock the AccessibilityService
vi.mock('../services/AccessibilityService', () => ({
  AccessibilityService: {
    getInstance: vi.fn(() => ({
      getSettings: vi.fn(() => ({
        keyboardNavigationEnabled: true,
        screenReaderEnabled: false,
        highContrastMode: false,
        colorCustomizations: {
          primaryColor: '#007acc',
          backgroundColor: '#ffffff',
          textColor: '#000000',
          focusColor: '#0078d4'
        },
        fontSize: 'medium',
        reducedMotion: false
      })),
      updateSettings: vi.fn(),
      checkWCAGCompliance: vi.fn(() => ({
        colorContrast: true,
        keyboardNavigation: true,
        screenReaderSupport: false,
        focusManagement: true
      }))
    }))
  }
}));

describe('AccessibilitySettings', () => {
  const mockOnClose = vi.fn();
  let mockAccessibilityService: any;

  beforeEach(() => {
    mockOnClose.mockClear();
    mockAccessibilityService = AccessibilityService.getInstance();
    vi.clearAllMocks();
  });

  it('should render accessibility settings dialog', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Accessibility Settings')).toBeInTheDocument();
  });

  it('should have proper ARIA attributes', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-labelledby', 'accessibility-settings-title');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('should close when close button is clicked', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const closeButton = screen.getByLabelText('Close accessibility settings');
    fireEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should display current settings', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    expect(screen.getByLabelText('Enable keyboard navigation')).toBeChecked();
    expect(screen.getByLabelText('Enable screen reader support')).not.toBeChecked();
    expect(screen.getByLabelText('High contrast mode')).not.toBeChecked();
    expect(screen.getByDisplayValue('medium')).toBeInTheDocument();
  });

  it('should update keyboard navigation setting', async () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const checkbox = screen.getByLabelText('Enable keyboard navigation');
    fireEvent.click(checkbox);
    
    await waitFor(() => {
      expect(mockAccessibilityService.updateSettings).toHaveBeenCalledWith({
        keyboardNavigationEnabled: false
      });
    });
  });

  it('should update screen reader setting', async () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const checkbox = screen.getByLabelText('Enable screen reader support');
    fireEvent.click(checkbox);
    
    await waitFor(() => {
      expect(mockAccessibilityService.updateSettings).toHaveBeenCalledWith({
        screenReaderEnabled: true
      });
    });
  });

  it('should update high contrast mode', async () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const checkbox = screen.getByLabelText('High contrast mode');
    fireEvent.click(checkbox);
    
    await waitFor(() => {
      expect(mockAccessibilityService.updateSettings).toHaveBeenCalledWith({
        highContrastMode: true
      });
    });
  });

  it('should update font size', async () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const select = screen.getByLabelText('Font size');
    fireEvent.change(select, { target: { value: 'large' } });
    
    await waitFor(() => {
      expect(mockAccessibilityService.updateSettings).toHaveBeenCalledWith({
        fontSize: 'large'
      });
    });
  });

  it('should update color customizations', async () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const primaryColorInput = screen.getByLabelText('Primary color');
    fireEvent.change(primaryColorInput, { target: { value: '#ff0000' } });
    
    await waitFor(() => {
      expect(mockAccessibilityService.updateSettings).toHaveBeenCalledWith({
        colorCustomizations: expect.objectContaining({
          primaryColor: '#ff0000'
        })
      });
    });
  });

  it('should display WCAG compliance status', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    expect(screen.getByText('WCAG 2.1 AA Compliance Status')).toBeInTheDocument();
    expect(screen.getByText('Color Contrast')).toBeInTheDocument();
    expect(screen.getByText('Keyboard Navigation')).toBeInTheDocument();
    expect(screen.getByText('Screen Reader Support')).toBeInTheDocument();
    expect(screen.getByText('Focus Management')).toBeInTheDocument();
  });

  it('should show pass/fail status for compliance checks', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    // Should show checkmarks for passing tests
    const passIcons = screen.getAllByText('✓');
    expect(passIcons).toHaveLength(3); // colorContrast, keyboardNavigation, focusManagement
    
    // Should show X for failing tests
    const failIcons = screen.getAllByText('✗');
    expect(failIcons).toHaveLength(1); // screenReaderSupport
  });

  it('should have proper keyboard navigation', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    const firstCheckbox = screen.getByLabelText('Enable keyboard navigation');
    const closeButton = screen.getByLabelText('Close accessibility settings');
    
    // Should be able to tab between elements
    firstCheckbox.focus();
    expect(document.activeElement).toBe(firstCheckbox);
    
    // Close button should be focusable
    closeButton.focus();
    expect(document.activeElement).toBe(closeButton);
  });

  it('should have descriptive text for each setting', () => {
    render(<AccessibilitySettings onClose={mockOnClose} />);
    
    expect(screen.getByText('Navigate the interface using Tab, Arrow keys, Enter, and Escape')).toBeInTheDocument();
    expect(screen.getByText('Provides announcements and proper ARIA labels for screen readers')).toBeInTheDocument();
    expect(screen.getByText('Increases contrast for better visibility')).toBeInTheDocument();
    expect(screen.getByText('Adjust text size throughout the application')).toBeInTheDocument();
  });
});