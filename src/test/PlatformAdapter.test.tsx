import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PlatformAdapter, usePlatform } from '../components/platform/PlatformAdapter';
import { PlatformService } from '../services/PlatformService';

// Create mock functions
const mockGetPlatformInfo = vi.fn();
const mockGetUIConfig = vi.fn();
const mockGetKeyboardShortcuts = vi.fn();

// Mock PlatformService
vi.mock('../services/PlatformService', () => ({
  PlatformService: {
    getInstance: vi.fn(() => ({
      getPlatformInfo: mockGetPlatformInfo,
      getUIConfig: mockGetUIConfig,
      getKeyboardShortcuts: mockGetKeyboardShortcuts
    }))
  }
}));

// Mock window.electronAPI
Object.defineProperty(window, 'electronAPI', {
  value: {
    windowControl: vi.fn()
  },
  writable: true
});

// Test component to use the platform context
const TestComponent = () => {
  const { platformType, uiConfig, keyboardShortcuts } = usePlatform();
  return (
    <div>
      <div data-testid="platform-type">{platformType}</div>
      <div data-testid="title-bar-height">{uiConfig.titleBarHeight}</div>
      <div data-testid="window-controls-position">{uiConfig.windowControlsPosition}</div>
      <div data-testid="native-menu-bar">{uiConfig.nativeMenuBar.toString()}</div>
      <div data-testid="new-tab-shortcut">{keyboardShortcuts.newTab}</div>
    </div>
  );
};

describe('PlatformAdapter', () => {
  let mockElectronAPI: any;

  beforeEach(() => {
    mockElectronAPI = window.electronAPI;
    
    // Set default mock implementations
    mockGetPlatformInfo.mockReturnValue({
      type: 'windows',
      version: '10.0.19041',
      arch: 'x64',
      isWindows: true,
      isMacOS: false,
      isLinux: false
    });
    
    mockGetUIConfig.mockReturnValue({
      titleBarHeight: 32,
      windowControlsPosition: 'right',
      nativeMenuBar: false,
      systemTraySupported: true,
      notificationSupported: true
    });
    
    mockGetKeyboardShortcuts.mockReturnValue({
      newTab: 'Ctrl+T',
      closeTab: 'Ctrl+W',
      reopenTab: 'Ctrl+Shift+T',
      refresh: 'Ctrl+R',
      devTools: 'Ctrl+Shift+I',
      fullscreen: 'F11',
      quit: 'Ctrl+Q'
    });
    
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render children with platform context', () => {
      render(
        <PlatformAdapter>
          <TestComponent />
        </PlatformAdapter>
      );

      expect(screen.getByTestId('platform-type')).toHaveTextContent('windows');
      expect(screen.getByTestId('title-bar-height')).toHaveTextContent('32');
      expect(screen.getByTestId('window-controls-position')).toHaveTextContent('right');
      expect(screen.getByTestId('native-menu-bar')).toHaveTextContent('false');
      expect(screen.getByTestId('new-tab-shortcut')).toHaveTextContent('Ctrl+T');
    });

    it('should show loading state initially', () => {
      // Mock platform service to throw error
      mockGetPlatformInfo.mockImplementationOnce(() => {
        throw new Error('Loading...');
      });

      render(
        <PlatformAdapter>
          <TestComponent />
        </PlatformAdapter>
      );

      expect(screen.getByText('Loading platform configuration...')).toBeInTheDocument();
    });
  });

  describe('Windows platform', () => {
    it('should render Windows-style title bar', () => {
      render(
        <PlatformAdapter>
          <div>Test content</div>
        </PlatformAdapter>
      );

      expect(screen.getByText('AI Browser')).toBeInTheDocument();
      expect(screen.getByLabelText('Minimize window')).toBeInTheDocument();
      expect(screen.getByLabelText('Maximize window')).toBeInTheDocument();
      expect(screen.getByLabelText('Close window')).toBeInTheDocument();

      // Check button order (Windows has minimize, maximize, close from left to right)
      const buttons = screen.getAllByRole('button');
      expect(buttons[0]).toHaveTextContent('−'); // minimize
      expect(buttons[1]).toHaveTextContent('□'); // maximize
      expect(buttons[2]).toHaveTextContent('×'); // close
    });

    it('should handle window control clicks', () => {
      render(
        <PlatformAdapter>
          <div>Test content</div>
        </PlatformAdapter>
      );

      const minimizeButton = screen.getByLabelText('Minimize window');
      const maximizeButton = screen.getByLabelText('Maximize window');
      const closeButton = screen.getByLabelText('Close window');

      fireEvent.click(minimizeButton);
      expect(mockElectronAPI.windowControl).toHaveBeenCalledWith('minimize');

      fireEvent.click(maximizeButton);
      expect(mockElectronAPI.windowControl).toHaveBeenCalledWith('maximize');

      fireEvent.click(closeButton);
      expect(mockElectronAPI.windowControl).toHaveBeenCalledWith('close');
    });
  });

  describe('macOS platform', () => {
    beforeEach(() => {
      mockGetPlatformInfo.mockReturnValue({
        type: 'macos',
        version: '12.0',
        arch: 'x64',
        isWindows: false,
        isMacOS: true,
        isLinux: false
      });
      
      mockGetUIConfig.mockReturnValue({
        titleBarHeight: 28,
        windowControlsPosition: 'left',
        nativeMenuBar: true,
        systemTraySupported: true,
        notificationSupported: true
      });
      
      mockGetKeyboardShortcuts.mockReturnValue({
        newTab: 'Cmd+T',
        closeTab: 'Cmd+W',
        reopenTab: 'Cmd+Shift+T',
        refresh: 'Cmd+R',
        devTools: 'Cmd+Option+I',
        fullscreen: 'Ctrl+Cmd+F',
        quit: 'Cmd+Q'
      });
    });

    it('should not render title bar when native menu bar is enabled', () => {
      render(
        <PlatformAdapter>
          <div>Test content</div>
        </PlatformAdapter>
      );

      expect(screen.queryByText('AI Browser')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Close window')).not.toBeInTheDocument();
    });

    it('should render macOS-style controls when native menu bar is disabled', () => {
      mockGetUIConfig.mockReturnValue({
        titleBarHeight: 28,
        windowControlsPosition: 'left',
        nativeMenuBar: false, // Disabled for testing
        systemTraySupported: true,
        notificationSupported: true
      });

      render(
        <PlatformAdapter>
          <div>Test content</div>
        </PlatformAdapter>
      );

      // macOS traffic light buttons don't have text content
      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(3);
      
      // Check that buttons have the correct classes
      expect(buttons[0]).toHaveClass('close');
      expect(buttons[1]).toHaveClass('minimize');
      expect(buttons[2]).toHaveClass('maximize');
    });
  });

  describe('Linux platform', () => {
    beforeEach(() => {
      mockGetPlatformInfo.mockReturnValue({
        type: 'linux',
        version: '5.4.0',
        arch: 'x64',
        isWindows: false,
        isMacOS: false,
        isLinux: true
      });
      
      mockGetUIConfig.mockReturnValue({
        titleBarHeight: 30,
        windowControlsPosition: 'right',
        nativeMenuBar: false,
        systemTraySupported: true,
        notificationSupported: true
      });
      
      mockGetKeyboardShortcuts.mockReturnValue({
        newTab: 'Ctrl+T',
        closeTab: 'Ctrl+W',
        reopenTab: 'Ctrl+Shift+T',
        refresh: 'Ctrl+R',
        devTools: 'Ctrl+Shift+I',
        fullscreen: 'F11',
        quit: 'Ctrl+Q'
      });
    });

    it('should render Linux-style title bar', () => {
      render(
        <PlatformAdapter>
          <div>Test content</div>
        </PlatformAdapter>
      );

      expect(screen.getByText('AI Browser')).toBeInTheDocument();
      
      const buttons = screen.getAllByRole('button');
      expect(buttons[0]).toHaveTextContent('−'); // minimize
      expect(buttons[1]).toHaveTextContent('□'); // maximize
      expect(buttons[2]).toHaveTextContent('×'); // close
    });
  });

  describe('usePlatform hook', () => {
    it('should throw error when used outside PlatformAdapter', () => {
      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        render(<TestComponent />);
      }).toThrow('usePlatform must be used within a PlatformAdapter');
      
      consoleSpy.mockRestore();
    });

    it('should provide platform context when used within PlatformAdapter', () => {
      render(
        <PlatformAdapter>
          <TestComponent />
        </PlatformAdapter>
      );

      expect(screen.getByTestId('platform-type')).toHaveTextContent('windows');
      expect(screen.getByTestId('title-bar-height')).toHaveTextContent('32');
    });
  });

  describe('content area', () => {
    it('should apply correct margin based on title bar height', () => {
      render(
        <PlatformAdapter>
          <div data-testid="content">Test content</div>
        </PlatformAdapter>
      );

      const contentArea = screen.getByTestId('content').parentElement;
      expect(contentArea).toHaveStyle('margin-top: 32px');
    });
  });
});