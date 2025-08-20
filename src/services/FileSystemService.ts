import * as fs from 'fs/promises';
import * as path from 'path';
import { PlatformService } from './PlatformService';

export interface FileSystemCapabilities {
  supportsSymlinks: boolean;
  caseSensitive: boolean;
  maxPathLength: number;
  supportedFileTypes: string[];
  defaultEncoding: string;
}

export interface SaveOptions {
  directory?: string;
  filename?: string;
  overwrite?: boolean;
  createDirectories?: boolean;
}

export class FileSystemService {
  private static instance: FileSystemService;
  private platformService: PlatformService;
  private capabilities: FileSystemCapabilities;

  private constructor() {
    this.platformService = PlatformService.getInstance();
    this.capabilities = this.initializeCapabilities();
  }

  public static getInstance(): FileSystemService {
    if (!FileSystemService.instance) {
      FileSystemService.instance = new FileSystemService();
    }
    return FileSystemService.instance;
  }

  private initializeCapabilities(): FileSystemCapabilities {
    const { type } = this.platformService.getPlatformInfo();

    switch (type) {
      case 'windows':
        return {
          supportsSymlinks: true, // Windows 10+ with developer mode
          caseSensitive: false,
          maxPathLength: 260, // Can be extended with long path support
          supportedFileTypes: ['.html', '.css', '.js', '.json', '.png', '.jpg', '.gif', '.webp', '.mp4', '.webm'],
          defaultEncoding: 'utf8'
        };
      case 'macos':
        return {
          supportsSymlinks: true,
          caseSensitive: false, // By default, can be case-sensitive
          maxPathLength: 1024,
          supportedFileTypes: ['.html', '.css', '.js', '.json', '.png', '.jpg', '.gif', '.webp', '.mp4', '.webm'],
          defaultEncoding: 'utf8'
        };
      case 'linux':
        return {
          supportsSymlinks: true,
          caseSensitive: true,
          maxPathLength: 4096,
          supportedFileTypes: ['.html', '.css', '.js', '.json', '.png', '.jpg', '.gif', '.webp', '.mp4', '.webm'],
          defaultEncoding: 'utf8'
        };
      default:
        return {
          supportsSymlinks: false,
          caseSensitive: true,
          maxPathLength: 255,
          supportedFileTypes: ['.html', '.css', '.js', '.json', '.png', '.jpg'],
          defaultEncoding: 'utf8'
        };
    }
  }

  public getCapabilities(): FileSystemCapabilities {
    return this.capabilities;
  }

  public async saveFile(data: Buffer | string, options: SaveOptions): Promise<string> {
    const { directory, filename, overwrite = false, createDirectories = true } = options;
    
    if (!directory || !filename) {
      throw new Error('Directory and filename are required');
    }

    // Sanitize filename for current platform
    const sanitizedFilename = this.sanitizeFilename(filename);
    const fullPath = path.join(directory, sanitizedFilename);

    // Check path length
    if (fullPath.length > this.capabilities.maxPathLength) {
      throw new Error(`Path too long for current platform (max: ${this.capabilities.maxPathLength})`);
    }

    // Create directories if needed
    if (createDirectories) {
      await this.ensureDirectory(directory);
    }

    // Check if file exists
    if (!overwrite) {
      try {
        await fs.access(fullPath);
        throw new Error('File already exists and overwrite is disabled');
      } catch (error) {
        // File doesn't exist, which is what we want
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          throw error;
        }
      }
    }

    // Write file
    await fs.writeFile(fullPath, data, { encoding: this.capabilities.defaultEncoding as BufferEncoding });
    return fullPath;
  }

  public async readFile(filePath: string): Promise<Buffer> {
    try {
      return await fs.readFile(filePath);
    } catch (error) {
      throw new Error(`Failed to read file: ${(error as Error).message}`);
    }
  }

  public async deleteFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new Error(`Failed to delete file: ${(error as Error).message}`);
      }
    }
  }

  public async ensureDirectory(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      throw new Error(`Failed to create directory: ${(error as Error).message}`);
    }
  }

  public async listDirectory(dirPath: string): Promise<string[]> {
    try {
      return await fs.readdir(dirPath);
    } catch (error) {
      throw new Error(`Failed to list directory: ${(error as Error).message}`);
    }
  }

  public sanitizeFilename(filename: string): string {
    const { type } = this.platformService.getPlatformInfo();
    
    // Remove or replace invalid characters based on platform
    let sanitized = filename;
    
    if (type === 'windows') {
      // Windows has more restrictive filename rules
      sanitized = sanitized.replace(/[<>:"/\\|?*]/g, '_');
      // Remove trailing dots and spaces
      sanitized = sanitized.replace(/[. ]+$/, '');
      // Check for reserved names
      const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
      if (reservedNames.includes(sanitized.toUpperCase())) {
        sanitized = `_${sanitized}`;
      }
    } else {
      // Unix-like systems (macOS, Linux)
      sanitized = sanitized.replace(/[/\0]/g, '_');
    }

    // Ensure filename isn't empty
    if (!sanitized.trim()) {
      sanitized = 'untitled';
    }

    return sanitized;
  }

  public getPathSeparator(): string {
    return path.sep;
  }

  public joinPaths(...paths: string[]): string {
    return path.join(...paths);
  }

  public resolvePath(filePath: string): string {
    return path.resolve(filePath);
  }

  public async getFileStats(filePath: string): Promise<{
    size: number;
    created: Date;
    modified: Date;
    isDirectory: boolean;
    isFile: boolean;
  }> {
    try {
      const stats = await fs.stat(filePath);
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        isDirectory: stats.isDirectory(),
        isFile: stats.isFile()
      };
    } catch (error) {
      throw new Error(`Failed to get file stats: ${(error as Error).message}`);
    }
  }
}