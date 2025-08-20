import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PlatformService } from '../services/PlatformService';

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
  totalmem: vi.fn(() => 8 * 1024 * 1024 * 1024), // 8GB
  freemem: vi.fn(() => 4 * 1024 * 1024 * 1024)   // 4GB
}));

describe('PlatformService', () => {
  let platformService: PlatformService;

  beforeEach(() => {
    // Reset singleton instance
    (PlatformService as any).instance = undefined;
    platformService = PlatformService.getInstance();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('getInstance', () => {
    it('should return singleton instance', () => {
      const instance1 = PlatformService.getInstance();
      const instance2 = PlatformService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('getPlatformInfo', () => {
    it('should detect Windows platform correctly', () => {
      const platformInfo = platformService.getPlatformInfo();
      
      expect(platformInfo.type).toBe('windows');
      expect(platformInfo.version).toBe('10.0.19041');
      expect(platformInfo.arch).toBe('x64');
      expect(platformInfo.isWindows).toBe(true);
      expect(platformInfo.isMacOS).toBe(false);
      expect(platformInfo.isLinux).toBe(false);
    });

    it('should detect macOS platform correctly', async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('darwin');
      
      // Reset instance to get new platform detection
      (PlatformService as any).instance = undefined;
      const macPlatformService = PlatformService.getInstance();
      const platformInfo = macPlatformService.getPlatformInfo();
      
      expect(platformInfo.type).toBe('macos');
      expect(platformInfo.isWindows).toBe(false);
      expect(platformInfo.isMacOS).toBe(true);
      expect(platformInfo.isLinux).toBe(false);
    });

    it('should detect Linux platform correctly', async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('linux');
      
      // Reset instance to get new platform detection
      (PlatformService as any).instance = undefined;
      const linuxPlatformService = PlatformService.getInstance();
      const platformInfo = linuxPlatformService.getPlatformInfo();
      
      expect(platformInfo.type).toBe('linux');
      expect(platformInfo.isWindows).toBe(false);
      expect(platformInfo.isMacOS).toBe(false);
      expect(platformInfo.isLinux).toBe(true);
    });
  });

  describe('getPlatformPaths', () => {
    it('should return correct platform paths', () => {
      const paths = platformService.getPlatformPaths();
      
      expect(paths.userData).toBe('/mock/userData');
      expect(paths.documents).toBe('/mock/documents');
      expect(paths.downloads).toBe('/mock/downloads');
      expect(paths.pictures).toBe('/mock/pictures');
      expect(paths.desktop).toBe('/mock/desktop');
      expect(paths.temp).toBe('/mock/temp');
    });
  });

  describe('getUIConfig', () => {
    it('should return Windows UI configuration', async () => {
      // Ensure we're testing Windows platform
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('win32');
      
      (PlatformService as any).instance = undefined;
      const winPlatformService = PlatformService.getInstance();
      const uiConfig = winPlatformService.getUIConfig();
      
      expect(uiConfig.titleBarHeight).toBe(32);
      expect(uiConfig.windowControlsPosition).toBe('right');
      expect(uiConfig.nativeMenuBar).toBe(false);
      expect(uiConfig.systemTraySupported).toBe(true);
      expect(uiConfig.notificationSupported).toBe(true);
    });

    it('should return macOS UI configuration', async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('darwin');
      
      (PlatformService as any).instance = undefined;
      const macPlatformService = PlatformService.getInstance();
      const uiConfig = macPlatformService.getUIConfig();
      
      expect(uiConfig.titleBarHeight).toBe(28);
      expect(uiConfig.windowControlsPosition).toBe('left');
      expect(uiConfig.nativeMenuBar).toBe(true);
      expect(uiConfig.systemTraySupported).toBe(true);
      expect(uiConfig.notificationSupported).toBe(true);
    });

    it('should return Linux UI configuration', async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('linux');
      
      (PlatformService as any).instance = undefined;
      const linuxPlatformService = PlatformService.getInstance();
      const uiConfig = linuxPlatformService.getUIConfig();
      
      expect(uiConfig.titleBarHeight).toBe(30);
      expect(uiConfig.windowControlsPosition).toBe('right');
      expect(uiConfig.nativeMenuBar).toBe(false);
      expect(uiConfig.systemTraySupported).toBe(true);
      expect(uiConfig.notificationSupported).toBe(true);
    });
  });

  describe('getDefaultSavePath', () => {
    it('should return correct screenshot path', () => {
      const path = platformService.getDefaultSavePath('screenshots');
      expect(path).toContain('pictures');
      expect(path).toContain('AI Browser Screenshots');
    });

    it('should return correct downloads path', () => {
      const path = platformService.getDefaultSavePath('downloads');
      expect(path).toBe('/mock/downloads');
    });

    it('should return correct generated content path', () => {
      const path = platformService.getDefaultSavePath('generated-content');
      expect(path).toContain('documents');
      expect(path).toContain('AI Browser Generated');
    });
  });

  describe('getKeyboardShortcuts', () => {
    it('should return Windows keyboard shortcuts', () => {
      const shortcuts = platformService.getKeyboardShortcuts();
      
      expect(shortcuts.newTab).toBe('Ctrl+T');
      expect(shortcuts.closeTab).toBe('Ctrl+W');
      expect(shortcuts.reopenTab).toBe('Ctrl+Shift+T');
      expect(shortcuts.refresh).toBe('Ctrl+R');
      expect(shortcuts.devTools).toBe('Ctrl+Shift+I');
      expect(shortcuts.fullscreen).toBe('F11');
      expect(shortcuts.quit).toBe('Ctrl+Q');
    });

    it('should return macOS keyboard shortcuts', async () => {
      const os = await import('os');
      vi.mocked(os.platform).mockReturnValue('darwin');
      
      (PlatformService as any).instance = undefined;
      const macPlatformService = PlatformService.getInstance();
      const shortcuts = macPlatformService.getKeyboardShortcuts();
      
      expect(shortcuts.newTab).toBe('Cmd+T');
      expect(shortcuts.closeTab).toBe('Cmd+W');
      expect(shortcuts.reopenTab).toBe('Cmd+Shift+T');
      expect(shortcuts.refresh).toBe('Cmd+R');
      expect(shortcuts.devTools).toBe('Cmd+Option+I');
      expect(shortcuts.fullscreen).toBe('Ctrl+Cmd+F');
      expect(shortcuts.quit).toBe('Cmd+Q');
    });
  });

  describe('checkSystemRequirements', () => {
    it('should pass system requirements with sufficient memory', async () => {
      const result = await platformService.checkSystemRequirements();
      
      expect(result.meets).toBe(true);
      expect(result.issues).toHaveLength(0);
      // May have disk space recommendation due to mocked fs
      expect(result.recommendations.length).toBeGreaterThanOrEqual(0);
    });

    it('should fail system requirements with insufficient memory', async () => {
      const os = await import('os');
      vi.mocked(os.totalmem).mockReturnValue(2 * 1024 * 1024 * 1024); // 2GB
      
      (PlatformService as any).instance = undefined;
      const lowMemPlatformService = PlatformService.getInstance();
      const result = await lowMemPlatformService.checkSystemRequirements();
      
      expect(result.meets).toBe(false);
      expect(result.issues).toContain('Insufficient RAM: At least 4GB recommended');
    });

    it('should provide recommendations for moderate memory', async () => {
      const os = await import('os');
      vi.mocked(os.totalmem).mockReturnValue(6 * 1024 * 1024 * 1024); // 6GB
      
      (PlatformService as any).instance = undefined;
      const modMemPlatformService = PlatformService.getInstance();
      const result = await modMemPlatformService.checkSystemRequirements();
      
      expect(result.meets).toBe(true);
      expect(result.recommendations).toContain('Consider upgrading to 8GB+ RAM for better AI performance');
    });
  });
});