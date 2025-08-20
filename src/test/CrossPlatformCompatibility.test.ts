import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PlatformService } from '../services/PlatformService';
import { FileSystemService } from '../services/FileSystemService';
import { KeyboardShortcutService } from '../services/KeyboardShortcutService';

// Mock electron and os modules
vi.mock('electron', () => ({
  app: {
    getPath: vi.fn((path: string) => {
      const paths: Record<string, string> = {
        userData: '/mock/userData',
        documents: '/mock/documents',
        downloads: '/mock/downloads',
        pictures: '/mock/pictures',
        desktop: '/mock/desktop',
        temp: '/mock/temp'
      };
      return paths[path] || '/mock/default';
    })
  }
}));

vi.mock('os', () => ({
  platform: vi.fn(() => 'win32'),
  release: vi.fn(() => '10.0.19041'),
  arch: vi.fn(() => 'x64'),
  totalmem: vi.fn(() => 8 * 1024 * 1024 * 1024),
  freemem: vi.fn(() => 4 * 1024 * 1024 * 1024)
}));

vi.mock('fs/promises', () => ({
  writeFile: vi.fn(),
  readFile: vi.fn(),
  unlink: vi.fn(),
  mkdir: vi.fn(),
  readdir: vi.fn(),
  access: vi.fn(),
  stat: vi.fn()
}));

vi.mock('path', () => ({
  join: vi.fn((...args) => args.join('/')),
  sep: '/',
  resolve: vi.fn((path) => `/resolved/${path}`)
}));

// Mock window.electronAPI
Object.defineProperty(window, 'electronAPI', {
  value: {
    createNewTab: vi.fn(),
    closeCurrentTab: vi.fn(),
    reopenLastClosedTab: vi.fn(),
    refreshCurrentTab: vi.fn(),
    toggleAIChat: vi.fn(),
    summarizeCurrentPage: vi.fn(),
    takeScreenshot: vi.fn(),
    popOutVideo: vi.fn(),
    toggleFullscreen: vi.fn(),
    openSettings: vi.fn(),
    hasActiveTabs: vi.fn(() => true),
    windowControl: vi.fn()
  },
  writable: true
});

describe('Cross-Platform Compatibility', () => {
  let platformService: PlatformService;
  let fileSystemService: FileSystemService;
  let keyboardShortcutService: KeyboardShortcutService;

  beforeEach(() => {
    // Reset singleton instances
    (PlatformService as any).instance = undefined;
    (FileSystemService as any).instance = undefined;
    (KeyboardShortcutService as any).instance = undefined;
    
    platformService = PlatformService.getInstance();
    fileSystemService = FileSystemService.getInstance();
    keyboardShortcutService = KeyboardShortcutService.getInstance();
  });

  afterEach(() => {
    vi.clearAllMocks();
    keyboardShortcutService.destroy();
  });

  describe('Windows Platform Compatibility', () => {
    beforeEach(async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('win32');
      vi.mocked(os.release).mockReturnValue('10.0.19041');
      vi.mocked(os.arch).mockReturnValue('x64');
    });

    it('should detect Windows platform correctly', () => {
      const platformInfo = platformService.getPlatformInfo();
      
      expect(platformInfo.type).toBe('windows');
      expect(platformInfo.isWindows).toBe(true);
      expect(platformInfo.isMacOS).toBe(false);
      expect(platformInfo.isLinux).toBe(false);
    });

    it('should provide Windows-specific UI configuration', () => {
      const uiConfig = platformService.getUIConfig();
      
      expect(uiConfig.titleBarHeight).toBe(32);
      expect(uiConfig.windowControlsPosition).toBe('right');
      expect(uiConfig.nativeMenuBar).toBe(false);
      expect(uiConfig.systemTraySupported).toBe(true);
    });

    it('should provide Windows keyboard shortcuts', () => {
      const shortcuts = platformService.getKeyboardShortcuts();
      
      expect(shortcuts.newTab).toBe('Ctrl+T');
      expect(shortcuts.closeTab).toBe('Ctrl+W');
      expect(shortcuts.devTools).toBe('Ctrl+Shift+I');
      expect(shortcuts.fullscreen).toBe('F11');
    });

    it('should handle Windows file system constraints', () => {
      const capabilities = fileSystemService.getCapabilities();
      
      expect(capabilities.caseSensitive).toBe(false);
      expect(capabilities.maxPathLength).toBe(260);
      expect(capabilities.supportsSymlinks).toBe(true);
    });

    it('should sanitize Windows filenames correctly', () => {
      const invalidFilename = 'test<>:"/\\|?*file.txt';
      const sanitized = fileSystemService.sanitizeFilename(invalidFilename);
      
      expect(sanitized).toBe('test_________file.txt');
      expect(sanitized).not.toMatch(/[<>:"/\\|?*]/);
    });

    it('should handle Windows reserved names', () => {
      const reservedName = 'CON.txt';
      const sanitized = fileSystemService.sanitizeFilename(reservedName);
      
      expect(sanitized).toBe('_CON.txt');
    });

    it('should provide correct Windows default paths', () => {
      const screenshotPath = platformService.getDefaultSavePath('screenshots');
      const downloadPath = platformService.getDefaultSavePath('downloads');
      
      expect(screenshotPath).toContain('pictures');
      expect(screenshotPath).toContain('AI Browser Screenshots');
      expect(downloadPath).toBe('/mock/downloads');
    });
  });

  describe('macOS Platform Compatibility', () => {
    beforeEach(async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('darwin');
      vi.mocked(os.release).mockReturnValue('21.0.0');
      vi.mocked(os.arch).mockReturnValue('arm64');
      
      // Reset services to pick up new platform
      (PlatformService as any).instance = undefined;
      (FileSystemService as any).instance = undefined;
      (KeyboardShortcutService as any).instance = undefined;
      
      platformService = PlatformService.getInstance();
      fileSystemService = FileSystemService.getInstance();
      keyboardShortcutService = KeyboardShortcutService.getInstance();
    });

    it('should detect macOS platform correctly', () => {
      const platformInfo = platformService.getPlatformInfo();
      
      expect(platformInfo.type).toBe('macos');
      expect(platformInfo.isWindows).toBe(false);
      expect(platformInfo.isMacOS).toBe(true);
      expect(platformInfo.isLinux).toBe(false);
      expect(platformInfo.arch).toBe('arm64');
    });

    it('should provide macOS-specific UI configuration', () => {
      const uiConfig = platformService.getUIConfig();
      
      expect(uiConfig.titleBarHeight).toBe(28);
      expect(uiConfig.windowControlsPosition).toBe('left');
      expect(uiConfig.nativeMenuBar).toBe(true);
      expect(uiConfig.systemTraySupported).toBe(true);
    });

    it('should provide macOS keyboard shortcuts', () => {
      const shortcuts = platformService.getKeyboardShortcuts();
      
      expect(shortcuts.newTab).toBe('Cmd+T');
      expect(shortcuts.closeTab).toBe('Cmd+W');
      expect(shortcuts.devTools).toBe('Cmd+Option+I');
      expect(shortcuts.fullscreen).toBe('Ctrl+Cmd+F');
    });

    it('should handle macOS file system constraints', () => {
      const capabilities = fileSystemService.getCapabilities();
      
      expect(capabilities.caseSensitive).toBe(false); // Default HFS+/APFS
      expect(capabilities.maxPathLength).toBe(1024);
      expect(capabilities.supportsSymlinks).toBe(true);
    });

    it('should sanitize macOS filenames correctly', () => {
      const invalidFilename = 'test/file\0name.txt';
      const sanitized = fileSystemService.sanitizeFilename(invalidFilename);
      
      expect(sanitized).toBe('test_file_name.txt');
      expect(sanitized).not.toMatch(/[/\0]/);
    });

    it('should register macOS-specific shortcuts', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      const aiChatShortcut = shortcuts.find(s => s.id === 'toggle-ai-chat');
      
      expect(aiChatShortcut?.defaultShortcut).toBe('Cmd+Shift+A');
    });
  });

  describe('Linux Platform Compatibility', () => {
    beforeEach(async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('linux');
      vi.mocked(os.release).mockReturnValue('5.4.0-74-generic');
      vi.mocked(os.arch).mockReturnValue('x64');
      
      // Reset services to pick up new platform
      (PlatformService as any).instance = undefined;
      (FileSystemService as any).instance = undefined;
      (KeyboardShortcutService as any).instance = undefined;
      
      platformService = PlatformService.getInstance();
      fileSystemService = FileSystemService.getInstance();
      keyboardShortcutService = KeyboardShortcutService.getInstance();
    });

    it('should detect Linux platform correctly', () => {
      const platformInfo = platformService.getPlatformInfo();
      
      expect(platformInfo.type).toBe('linux');
      expect(platformInfo.isWindows).toBe(false);
      expect(platformInfo.isMacOS).toBe(false);
      expect(platformInfo.isLinux).toBe(true);
    });

    it('should provide Linux-specific UI configuration', () => {
      const uiConfig = platformService.getUIConfig();
      
      expect(uiConfig.titleBarHeight).toBe(30);
      expect(uiConfig.windowControlsPosition).toBe('right');
      expect(uiConfig.nativeMenuBar).toBe(false);
      expect(uiConfig.systemTraySupported).toBe(true);
    });

    it('should provide Linux keyboard shortcuts', () => {
      const shortcuts = platformService.getKeyboardShortcuts();
      
      expect(shortcuts.newTab).toBe('Ctrl+T');
      expect(shortcuts.closeTab).toBe('Ctrl+W');
      expect(shortcuts.devTools).toBe('Ctrl+Shift+I');
      expect(shortcuts.fullscreen).toBe('F11');
    });

    it('should handle Linux file system constraints', () => {
      const capabilities = fileSystemService.getCapabilities();
      
      expect(capabilities.caseSensitive).toBe(true);
      expect(capabilities.maxPathLength).toBe(4096);
      expect(capabilities.supportsSymlinks).toBe(true);
    });

    it('should sanitize Linux filenames correctly', () => {
      const invalidFilename = 'test/file\0name.txt';
      const sanitized = fileSystemService.sanitizeFilename(invalidFilename);
      
      expect(sanitized).toBe('test_file_name.txt');
      expect(sanitized).not.toMatch(/[/\0]/);
    });
  });

  describe('System Requirements Validation', () => {
    it('should pass requirements with sufficient resources', async () => {
      const result = await platformService.checkSystemRequirements();
      
      expect(result.meets).toBe(true);
      expect(result.issues).toHaveLength(0);
    });

    it('should fail requirements with insufficient memory', async () => {
      const os = await import('os');
      vi.mocked(os.totalmem).mockReturnValue(2 * 1024 * 1024 * 1024); // 2GB
      
      (PlatformService as any).instance = undefined;
      const lowMemPlatformService = PlatformService.getInstance();
      const result = await lowMemPlatformService.checkSystemRequirements();
      
      expect(result.meets).toBe(false);
      expect(result.issues).toContain('Insufficient RAM: At least 4GB recommended');
    });

    it('should provide recommendations for moderate resources', async () => {
      const os = await import('os');
      vi.mocked(os.totalmem).mockReturnValue(6 * 1024 * 1024 * 1024); // 6GB
      
      (PlatformService as any).instance = undefined;
      const modMemPlatformService = PlatformService.getInstance();
      const result = await modMemPlatformService.checkSystemRequirements();
      
      expect(result.meets).toBe(true);
      expect(result.recommendations).toContain('Consider upgrading to 8GB+ RAM for better AI performance');
    });
  });

  describe('File System Integration', () => {
    it('should handle platform-specific path operations', () => {
      const joined = fileSystemService.joinPaths('test', 'dir', 'file.txt');
      const resolved = fileSystemService.resolvePath('test/file.txt');
      const separator = fileSystemService.getPathSeparator();
      
      expect(joined).toBe('test/dir/file.txt');
      expect(resolved).toBe('/resolved/test/file.txt');
      expect(separator).toBe('/');
    });

    it('should validate file extensions across platforms', () => {
      const capabilities = fileSystemService.getCapabilities();
      
      expect(capabilities.supportedFileTypes).toContain('.html');
      expect(capabilities.supportedFileTypes).toContain('.js');
      expect(capabilities.supportedFileTypes).toContain('.png');
      expect(capabilities.supportedFileTypes).toContain('.mp4');
    });

    it('should handle empty filename gracefully', () => {
      const sanitized = fileSystemService.sanitizeFilename('   ');
      expect(sanitized).toBe('untitled');
    });
  });

  describe('Keyboard Shortcut Compatibility', () => {
    it('should register platform-appropriate shortcuts', () => {
      const shortcuts = keyboardShortcutService.getShortcuts();
      
      expect(shortcuts.length).toBeGreaterThan(0);
      expect(shortcuts.some(s => s.id === 'new-tab')).toBe(true);
      expect(shortcuts.some(s => s.id === 'close-tab')).toBe(true);
      expect(shortcuts.some(s => s.id === 'toggle-ai-chat')).toBe(true);
    });

    it('should categorize shortcuts correctly', () => {
      const tabShortcuts = keyboardShortcutService.getShortcutsByCategory('tabs');
      const aiShortcuts = keyboardShortcutService.getShortcutsByCategory('ai');
      const mediaShortcuts = keyboardShortcutService.getShortcutsByCategory('media');
      
      expect(tabShortcuts.length).toBeGreaterThan(0);
      expect(aiShortcuts.length).toBeGreaterThan(0);
      expect(mediaShortcuts.length).toBeGreaterThan(0);
      
      expect(tabShortcuts.every(s => s.category === 'tabs')).toBe(true);
      expect(aiShortcuts.every(s => s.category === 'ai')).toBe(true);
      expect(mediaShortcuts.every(s => s.category === 'media')).toBe(true);
    });

    it('should allow shortcut customization', () => {
      const originalShortcuts = keyboardShortcutService.getShortcuts();
      const testShortcut = originalShortcuts.find(s => s.id === 'new-tab');
      const originalKey = testShortcut?.defaultShortcut;
      
      keyboardShortcutService.updateShortcut('new-tab', 'Ctrl+Shift+N');
      
      const updatedShortcuts = keyboardShortcutService.getShortcuts();
      const updatedShortcut = updatedShortcuts.find(s => s.id === 'new-tab');
      
      expect(updatedShortcut?.defaultShortcut).toBe('Ctrl+Shift+N');
      expect(updatedShortcut?.defaultShortcut).not.toBe(originalKey);
    });
  });

  describe('Platform-Specific Optimizations', () => {
    it('should provide appropriate default save paths', () => {
      const screenshotPath = platformService.getDefaultSavePath('screenshots');
      const downloadPath = platformService.getDefaultSavePath('downloads');
      const contentPath = platformService.getDefaultSavePath('generated-content');
      
      expect(screenshotPath).toBeTruthy();
      expect(downloadPath).toBeTruthy();
      expect(contentPath).toBeTruthy();
      
      expect(screenshotPath).toContain('Screenshot');
      expect(contentPath).toContain('Generated');
    });

    it('should handle unknown platform gracefully', async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('unknown' as any);
      
      (PlatformService as any).instance = undefined;
      const unknownPlatformService = PlatformService.getInstance();
      const platformInfo = unknownPlatformService.getPlatformInfo();
      
      expect(platformInfo.type).toBe('linux'); // Default fallback
    });
  });

  describe('Integration Testing', () => {
    it('should integrate all platform services correctly', () => {
      // Test that all services can be instantiated and work together
      expect(platformService).toBeDefined();
      expect(fileSystemService).toBeDefined();
      expect(keyboardShortcutService).toBeDefined();
      
      // Test cross-service compatibility
      const platformInfo = platformService.getPlatformInfo();
      const capabilities = fileSystemService.getCapabilities();
      const shortcuts = keyboardShortcutService.getShortcuts();
      
      expect(platformInfo.type).toBeTruthy();
      expect(capabilities.maxPathLength).toBeGreaterThan(0);
      expect(shortcuts.length).toBeGreaterThan(0);
    });

    it('should maintain consistent behavior across platform switches', async () => {
      // Test Windows
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('win32');
      
      (PlatformService as any).instance = undefined;
      const winPlatform = PlatformService.getInstance();
      const winInfo = winPlatform.getPlatformInfo();
      
      expect(winInfo.type).toBe('windows');
      
      // Test macOS
      vi.mocked(os.platform).mockReturnValue('darwin');
      
      (PlatformService as any).instance = undefined;
      const macPlatform = PlatformService.getInstance();
      const macInfo = macPlatform.getPlatformInfo();
      
      expect(macInfo.type).toBe('macos');
      
      // Test Linux
      vi.mocked(os.platform).mockReturnValue('linux');
      
      (PlatformService as any).instance = undefined;
      const linuxPlatform = PlatformService.getInstance();
      const linuxInfo = linuxPlatform.getPlatformInfo();
      
      expect(linuxInfo.type).toBe('linux');
    });
  });
});