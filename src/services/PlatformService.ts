// Browser-compatible platform service
// Platform info will be detected through browser APIs
import * as os from 'os'
import * as path from 'path'
import { app } from 'electron'

export type PlatformType = 'windows' | 'macos' | 'linux';

export interface PlatformInfo {
  type: PlatformType;
  version: string;
  arch: string;
  isWindows: boolean;
  isMacOS: boolean;
  isLinux: boolean;
}

export interface PlatformPaths {
  userData: string;
  documents: string;
  downloads: string;
  pictures: string;
  desktop: string;
  temp: string;
}

export interface PlatformUIConfig {
  titleBarHeight: number;
  windowControlsPosition: 'left' | 'right';
  nativeMenuBar: boolean;
  systemTraySupported: boolean;
  notificationSupported: boolean;
}

export class PlatformService {
  private static instance: PlatformService;
  private platformInfo: PlatformInfo;
  private platformPaths: PlatformPaths;
  private uiConfig: PlatformUIConfig;

  private constructor() {
    this.platformInfo = this.detectPlatform();
    this.platformPaths = this.initializePaths();
    this.uiConfig = this.initializeUIConfig();
  }

  public static getInstance(): PlatformService {
    if (!PlatformService.instance) {
      PlatformService.instance = new PlatformService();
    }
    return PlatformService.instance;
  }

  public getPlatformInfo(): PlatformInfo {
    return this.platformInfo;
  }

  public getPlatformPaths(): PlatformPaths {
    return this.platformPaths;
  }

  public getUIConfig(): PlatformUIConfig {
    return this.uiConfig;
  }

  private detectPlatform(): PlatformInfo {
    const platform = os.platform();
    const version = os.release();
    const arch = os.arch();

    let type: PlatformType;
    switch (platform) {
      case 'win32':
        type = 'windows';
        break;
      case 'darwin':
        type = 'macos';
        break;
      case 'linux':
        type = 'linux';
        break;
      default:
        type = 'linux'; // Default fallback
    }

    return {
      type,
      version,
      arch,
      isWindows: type === 'windows',
      isMacOS: type === 'macos',
      isLinux: type === 'linux'
    };
  }

  private initializePaths(): PlatformPaths {
    const userDataPath = app.getPath('userData');
    const documentsPath = app.getPath('documents');
    const downloadsPath = app.getPath('downloads');
    const picturesPath = app.getPath('pictures');
    const desktopPath = app.getPath('desktop');
    const tempPath = app.getPath('temp');

    return {
      userData: userDataPath,
      documents: documentsPath,
      downloads: downloadsPath,
      pictures: picturesPath,
      desktop: desktopPath,
      temp: tempPath
    };
  }

  private initializeUIConfig(): PlatformUIConfig {
    const { type } = this.platformInfo;

    switch (type) {
      case 'macos':
        return {
          titleBarHeight: 28,
          windowControlsPosition: 'left',
          nativeMenuBar: true,
          systemTraySupported: true,
          notificationSupported: true
        };
      case 'windows':
        return {
          titleBarHeight: 32,
          windowControlsPosition: 'right',
          nativeMenuBar: false,
          systemTraySupported: true,
          notificationSupported: true
        };
      case 'linux':
        return {
          titleBarHeight: 30,
          windowControlsPosition: 'right',
          nativeMenuBar: false,
          systemTraySupported: true,
          notificationSupported: true
        };
      default:
        return {
          titleBarHeight: 30,
          windowControlsPosition: 'right',
          nativeMenuBar: false,
          systemTraySupported: false,
          notificationSupported: false
        };
    }
  }

  public getDefaultSavePath(type: 'screenshots' | 'downloads' | 'generated-content'): string {
    const { downloads, pictures, documents } = this.platformPaths;
    
    switch (type) {
      case 'screenshots':
        return path.join(pictures, 'AI Browser Screenshots');
      case 'downloads':
        return downloads;
      case 'generated-content':
        return path.join(documents, 'AI Browser Generated');
      default:
        return downloads;
    }
  }

  public getKeyboardShortcuts(): Record<string, string> {
    const { isMacOS } = this.platformInfo;
    const cmdOrCtrl = isMacOS ? 'Cmd' : 'Ctrl';
    
    return {
      newTab: `${cmdOrCtrl}+T`,
      closeTab: `${cmdOrCtrl}+W`,
      reopenTab: `${cmdOrCtrl}+Shift+T`,
      refresh: `${cmdOrCtrl}+R`,
      devTools: isMacOS ? 'Cmd+Option+I' : 'Ctrl+Shift+I',
      fullscreen: isMacOS ? 'Ctrl+Cmd+F' : 'F11',
      quit: isMacOS ? 'Cmd+Q' : 'Ctrl+Q'
    };
  }

  public async checkSystemRequirements(): Promise<{
    meets: boolean;
    issues: string[];
    recommendations: string[];
  }> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Check memory
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const memoryGB = totalMemory / (1024 * 1024 * 1024);
    
    if (memoryGB < 4) {
      issues.push('Insufficient RAM: At least 4GB recommended');
    } else if (memoryGB < 8) {
      recommendations.push('Consider upgrading to 8GB+ RAM for better AI performance');
    }

    // Check available disk space
    try {
      const stats = await import('fs').then(fs => fs.promises.stat(this.platformPaths.userData));
      // This is a simplified check - in production you'd want more sophisticated disk space checking
    } catch (error) {
      recommendations.push('Unable to check disk space - ensure sufficient storage available');
    }

    return {
      meets: issues.length === 0,
      issues,
      recommendations
    };
  }
}