import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FileSystemService } from '../services/FileSystemService';
import { PlatformService } from '../services/PlatformService';

// Mock fs/promises
vi.mock('fs/promises', () => ({
  writeFile: vi.fn(),
  readFile: vi.fn(),
  unlink: vi.fn(),
  mkdir: vi.fn(),
  readdir: vi.fn(),
  access: vi.fn(),
  stat: vi.fn()
}));

// Mock path
vi.mock('path', () => ({
  join: vi.fn((...args) => args.join('/')),
  sep: '/',
  resolve: vi.fn((path) => `/resolved/${path}`)
}));

// Mock PlatformService
vi.mock('../services/PlatformService', () => ({
  PlatformService: {
    getInstance: vi.fn(() => ({
      getPlatformInfo: vi.fn(() => ({
        type: 'windows',
        isWindows: true,
        isMacOS: false,
        isLinux: false
      }))
    }))
  }
}));

describe('FileSystemService', () => {
  let fileSystemService: FileSystemService;
  let mockFs: any;

  beforeEach(async () => {
    // Reset singleton instance
    (FileSystemService as any).instance = undefined;
    fileSystemService = FileSystemService.getInstance();
    mockFs = await import('fs/promises');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('getInstance', () => {
    it('should return singleton instance', () => {
      const instance1 = FileSystemService.getInstance();
      const instance2 = FileSystemService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('getCapabilities', () => {
    it('should return Windows file system capabilities', () => {
      const capabilities = fileSystemService.getCapabilities();
      
      expect(capabilities.supportsSymlinks).toBe(true);
      expect(capabilities.caseSensitive).toBe(false);
      expect(capabilities.maxPathLength).toBe(260);
      expect(capabilities.defaultEncoding).toBe('utf8');
      expect(capabilities.supportedFileTypes).toContain('.html');
      expect(capabilities.supportedFileTypes).toContain('.js');
    });

    it('should return macOS file system capabilities', () => {
      const mockPlatformService = vi.mocked(PlatformService.getInstance());
      mockPlatformService.getPlatformInfo.mockReturnValue({
        type: 'macos',
        version: '12.0',
        arch: 'x64',
        isWindows: false,
        isMacOS: true,
        isLinux: false
      });

      (FileSystemService as any).instance = undefined;
      const macFileSystemService = FileSystemService.getInstance();
      const capabilities = macFileSystemService.getCapabilities();
      
      expect(capabilities.caseSensitive).toBe(false);
      expect(capabilities.maxPathLength).toBe(1024);
    });

    it('should return Linux file system capabilities', () => {
      const mockPlatformService = vi.mocked(PlatformService.getInstance());
      mockPlatformService.getPlatformInfo.mockReturnValue({
        type: 'linux',
        version: '5.4.0',
        arch: 'x64',
        isWindows: false,
        isMacOS: false,
        isLinux: true
      });

      (FileSystemService as any).instance = undefined;
      const linuxFileSystemService = FileSystemService.getInstance();
      const capabilities = linuxFileSystemService.getCapabilities();
      
      expect(capabilities.caseSensitive).toBe(true);
      expect(capabilities.maxPathLength).toBe(4096);
    });
  });

  describe('saveFile', () => {
    it('should save file successfully', async () => {
      vi.mocked(mockFs.access).mockRejectedValue({ code: 'ENOENT' });
      vi.mocked(mockFs.mkdir).mockResolvedValue(undefined);
      vi.mocked(mockFs.writeFile).mockResolvedValue(undefined);

      const result = await fileSystemService.saveFile('test content', {
        directory: '/test/dir',
        filename: 'test.txt'
      });

      expect(result).toBe('/test/dir/test.txt');
      expect(mockFs.mkdir).toHaveBeenCalledWith('/test/dir', { recursive: true });
      expect(mockFs.writeFile).toHaveBeenCalledWith('/test/dir/test.txt', 'test content', { encoding: 'utf8' });
    });

    it('should throw error if file exists and overwrite is disabled', async () => {
      vi.mocked(mockFs.access).mockResolvedValue(undefined);

      await expect(fileSystemService.saveFile('test content', {
        directory: '/test/dir',
        filename: 'test.txt',
        overwrite: false
      })).rejects.toThrow('File already exists and overwrite is disabled');
    });

    it('should throw error if path is too long', async () => {
      const longFilename = 'a'.repeat(300);
      
      await expect(fileSystemService.saveFile('test content', {
        directory: '/test/dir',
        filename: longFilename
      })).rejects.toThrow('Path too long for current platform');
    });

    it('should throw error if directory or filename is missing', async () => {
      await expect(fileSystemService.saveFile('test content', {
        directory: '/test/dir'
      } as any)).rejects.toThrow('Directory and filename are required');

      await expect(fileSystemService.saveFile('test content', {
        filename: 'test.txt'
      } as any)).rejects.toThrow('Directory and filename are required');
    });
  });

  describe('readFile', () => {
    it('should read file successfully', async () => {
      const mockBuffer = Buffer.from('test content');
      vi.mocked(mockFs.readFile).mockResolvedValue(mockBuffer);

      const result = await fileSystemService.readFile('/test/file.txt');

      expect(result).toBe(mockBuffer);
      expect(mockFs.readFile).toHaveBeenCalledWith('/test/file.txt');
    });

    it('should throw error if file read fails', async () => {
      vi.mocked(mockFs.readFile).mockRejectedValue(new Error('File not found'));

      await expect(fileSystemService.readFile('/test/file.txt'))
        .rejects.toThrow('Failed to read file: File not found');
    });
  });

  describe('deleteFile', () => {
    it('should delete file successfully', async () => {
      vi.mocked(mockFs.unlink).mockResolvedValue(undefined);

      await fileSystemService.deleteFile('/test/file.txt');

      expect(mockFs.unlink).toHaveBeenCalledWith('/test/file.txt');
    });

    it('should not throw error if file does not exist', async () => {
      vi.mocked(mockFs.unlink).mockRejectedValue({ code: 'ENOENT' });

      await expect(fileSystemService.deleteFile('/test/file.txt')).resolves.not.toThrow();
    });

    it('should throw error for other delete failures', async () => {
      vi.mocked(mockFs.unlink).mockRejectedValue(new Error('Permission denied'));

      await expect(fileSystemService.deleteFile('/test/file.txt'))
        .rejects.toThrow('Failed to delete file: Permission denied');
    });
  });

  describe('sanitizeFilename', () => {
    it('should sanitize Windows filename', () => {
      const result = fileSystemService.sanitizeFilename('test<>:"/\\|?*file.txt');
      expect(result).toBe('test_________file.txt');
    });

    it('should handle reserved Windows names', () => {
      const result = fileSystemService.sanitizeFilename('CON.txt');
      expect(result).toBe('_CON.txt');
    });

    it('should remove trailing dots and spaces on Windows', () => {
      const result = fileSystemService.sanitizeFilename('test. . ');
      expect(result).toBe('test');
    });

    it('should handle empty filename', () => {
      const result = fileSystemService.sanitizeFilename('   ');
      expect(result).toBe('untitled');
    });

    it('should sanitize Unix filename', () => {
      const mockPlatformService = vi.mocked(PlatformService.getInstance());
      mockPlatformService.getPlatformInfo.mockReturnValue({
        type: 'linux',
        version: '5.4.0',
        arch: 'x64',
        isWindows: false,
        isMacOS: false,
        isLinux: true
      });

      (FileSystemService as any).instance = undefined;
      const linuxFileSystemService = FileSystemService.getInstance();
      
      const result = linuxFileSystemService.sanitizeFilename('test/file\0name.txt');
      expect(result).toBe('test_file_name.txt');
    });
  });

  describe('ensureDirectory', () => {
    it('should create directory successfully', async () => {
      vi.mocked(mockFs.mkdir).mockResolvedValue(undefined);

      await fileSystemService.ensureDirectory('/test/dir');

      expect(mockFs.mkdir).toHaveBeenCalledWith('/test/dir', { recursive: true });
    });

    it('should throw error if directory creation fails', async () => {
      vi.mocked(mockFs.mkdir).mockRejectedValue(new Error('Permission denied'));

      await expect(fileSystemService.ensureDirectory('/test/dir'))
        .rejects.toThrow('Failed to create directory: Permission denied');
    });
  });

  describe('listDirectory', () => {
    it('should list directory contents', async () => {
      const mockFiles = ['file1.txt', 'file2.txt', 'subdir'];
      vi.mocked(mockFs.readdir).mockResolvedValue(mockFiles);

      const result = await fileSystemService.listDirectory('/test/dir');

      expect(result).toEqual(mockFiles);
      expect(mockFs.readdir).toHaveBeenCalledWith('/test/dir');
    });

    it('should throw error if directory listing fails', async () => {
      vi.mocked(mockFs.readdir).mockRejectedValue(new Error('Directory not found'));

      await expect(fileSystemService.listDirectory('/test/dir'))
        .rejects.toThrow('Failed to list directory: Directory not found');
    });
  });

  describe('getFileStats', () => {
    it('should return file statistics', async () => {
      const mockStats = {
        size: 1024,
        birthtime: new Date('2023-01-01'),
        mtime: new Date('2023-01-02'),
        isDirectory: () => false,
        isFile: () => true
      };
      vi.mocked(mockFs.stat).mockResolvedValue(mockStats);

      const result = await fileSystemService.getFileStats('/test/file.txt');

      expect(result).toEqual({
        size: 1024,
        created: new Date('2023-01-01'),
        modified: new Date('2023-01-02'),
        isDirectory: false,
        isFile: true
      });
    });

    it('should throw error if stat fails', async () => {
      vi.mocked(mockFs.stat).mockRejectedValue(new Error('File not found'));

      await expect(fileSystemService.getFileStats('/test/file.txt'))
        .rejects.toThrow('Failed to get file stats: File not found');
    });
  });

  describe('utility methods', () => {
    it('should return correct path separator', () => {
      expect(fileSystemService.getPathSeparator()).toBe('/');
    });

    it('should join paths correctly', () => {
      const result = fileSystemService.joinPaths('test', 'dir', 'file.txt');
      expect(result).toBe('test/dir/file.txt');
    });

    it('should resolve path correctly', () => {
      const result = fileSystemService.resolvePath('test/file.txt');
      expect(result).toBe('/resolved/test/file.txt');
    });
  });
});