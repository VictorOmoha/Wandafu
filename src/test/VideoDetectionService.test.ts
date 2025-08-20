import { describe, it, expect, vi, beforeEach } from 'vitest'
import { VideoDetectionService } from '../services/VideoDetectionService'
import { VideoData } from '../types'

describe('VideoDetectionService', () => {
  let service: VideoDetectionService
  let mockWebContents: any

  beforeEach(() => {
    service = VideoDetectionService.getInstance()
    mockWebContents = {
      executeJavaScript: vi.fn()
    }
  })

  describe('detectVideosInPage', () => {
    it('should detect videos on a webpage', async () => {
      const mockVideoData = [
        {
          id: 'tab1_video_0',
          url: 'https://example.com/video.mp4',
          title: 'Test Video',
          thumbnail: 'https://example.com/thumb.jpg',
          source: 'webpage',
          originalTabId: 'tab1',
          duration: 120,
          currentTime: 0,
          width: 640,
          height: 480,
          isPlaying: false,
          volume: 1
        }
      ]

      mockWebContents.executeJavaScript.mockResolvedValue(mockVideoData)

      const result = await service.detectVideosInPage('tab1', mockWebContents)

      expect(result.hasVideos).toBe(true)
      expect(result.videos).toHaveLength(1)
      expect(result.videos[0]).toMatchObject({
        id: 'tab1_video_0',
        url: 'https://example.com/video.mp4',
        title: 'Test Video',
        source: 'webpage'
      })
    })

    it('should return empty result when no videos found', async () => {
      mockWebContents.executeJavaScript.mockResolvedValue([])

      const result = await service.detectVideosInPage('tab1', mockWebContents)

      expect(result.hasVideos).toBe(false)
      expect(result.videos).toHaveLength(0)
    })

    it('should handle errors gracefully', async () => {
      mockWebContents.executeJavaScript.mockRejectedValue(new Error('Script execution failed'))

      const result = await service.detectVideosInPage('tab1', mockWebContents)

      expect(result.hasVideos).toBe(false)
      expect(result.videos).toHaveLength(0)
    })
  })

  describe('getVideosForTab', () => {
    it('should return videos for a specific tab', async () => {
      const mockVideoData = [
        {
          id: 'tab1_video_0',
          url: 'https://example.com/video.mp4',
          title: 'Test Video',
          thumbnail: '',
          source: 'webpage',
          originalTabId: 'tab1'
        }
      ]

      mockWebContents.executeJavaScript.mockResolvedValue(mockVideoData)
      await service.detectVideosInPage('tab1', mockWebContents)

      const videos = service.getVideosForTab('tab1')
      expect(videos).toHaveLength(1)
      expect(videos[0].id).toBe('tab1_video_0')
    })

    it('should return empty array for tab with no videos', () => {
      const videos = service.getVideosForTab('nonexistent-tab')
      expect(videos).toHaveLength(0)
    })
  })

  describe('clearVideosForTab', () => {
    it('should clear videos for a specific tab', async () => {
      const mockVideoData = [
        {
          id: 'tab1_video_0',
          url: 'https://example.com/video.mp4',
          title: 'Test Video',
          thumbnail: '',
          source: 'webpage',
          originalTabId: 'tab1'
        }
      ]

      mockWebContents.executeJavaScript.mockResolvedValue(mockVideoData)
      await service.detectVideosInPage('tab1', mockWebContents)

      expect(service.getVideosForTab('tab1')).toHaveLength(1)

      service.clearVideosForTab('tab1')
      expect(service.getVideosForTab('tab1')).toHaveLength(0)
    })
  })

  describe('getAllDetectedVideos', () => {
    it('should return all videos across all tabs', async () => {
      const mockVideoData1 = [
        {
          id: 'tab1_video_0',
          url: 'https://example.com/video1.mp4',
          title: 'Video 1',
          thumbnail: '',
          source: 'webpage',
          originalTabId: 'tab1'
        }
      ]

      const mockVideoData2 = [
        {
          id: 'tab2_video_0',
          url: 'https://example.com/video2.mp4',
          title: 'Video 2',
          thumbnail: '',
          source: 'webpage',
          originalTabId: 'tab2'
        }
      ]

      mockWebContents.executeJavaScript
        .mockResolvedValueOnce(mockVideoData1)
        .mockResolvedValueOnce(mockVideoData2)

      await service.detectVideosInPage('tab1', mockWebContents)
      await service.detectVideosInPage('tab2', mockWebContents)

      const allVideos = service.getAllDetectedVideos()
      expect(allVideos).toHaveLength(2)
      expect(allVideos.map(v => v.id)).toContain('tab1_video_0')
      expect(allVideos.map(v => v.id)).toContain('tab2_video_0')
    })
  })

  describe('extractVideoMetadata', () => {
    it('should extract metadata for a specific video', async () => {
      const mockMetadata = {
        duration: 120,
        currentTime: 30,
        volume: 0.8,
        isPlaying: true,
        width: 1920,
        height: 1080,
        poster: 'https://example.com/poster.jpg',
        src: 'https://example.com/video.mp4'
      }

      // First detect videos
      const mockVideoData = [
        {
          id: 'tab1_video_0',
          url: 'https://example.com/video.mp4',
          title: 'Test Video',
          thumbnail: '',
          source: 'webpage',
          originalTabId: 'tab1'
        }
      ]

      mockWebContents.executeJavaScript
        .mockResolvedValueOnce(mockVideoData)
        .mockResolvedValueOnce(mockMetadata)

      await service.detectVideosInPage('tab1', mockWebContents)
      const result = await service.extractVideoMetadata('tab1', 'tab1_video_0', mockWebContents)

      expect(result).toMatchObject({
        id: 'tab1_video_0',
        url: 'https://example.com/video.mp4',
        title: 'Test Video',
        source: 'webpage'
      })
    })

    it('should return null when video not found', async () => {
      mockWebContents.executeJavaScript.mockResolvedValue(null)

      const result = await service.extractVideoMetadata('tab1', 'nonexistent', mockWebContents)
      expect(result).toBeNull()
    })
  })
})