import { VideoData } from '../types'

export interface VideoDetectionResult {
  videos: VideoData[]
  hasVideos: boolean
}

export class VideoDetectionService {
  private static instance: VideoDetectionService
  private detectedVideos: Map<string, VideoData[]> = new Map()

  static getInstance(): VideoDetectionService {
    if (!VideoDetectionService.instance) {
      VideoDetectionService.instance = new VideoDetectionService()
    }
    return VideoDetectionService.instance
  }

  /**
   * Detect videos in a webpage by analyzing the DOM
   */
  async detectVideosInPage(tabId: string, webContents: any): Promise<VideoDetectionResult> {
    try {
      // Execute script in the renderer process to find video elements
      const videoElements = await webContents.executeJavaScript(`
        (function() {
          const videos = Array.from(document.querySelectorAll('video'));
          const videoData = [];
          
          videos.forEach((video, index) => {
            // Skip if video is too small (likely ads or thumbnails)
            if (video.offsetWidth < 200 || video.offsetHeight < 150) {
              return;
            }
            
            // Get video metadata
            const rect = video.getBoundingClientRect();
            const isVisible = rect.top >= 0 && rect.left >= 0 && 
                            rect.bottom <= window.innerHeight && 
                            rect.right <= window.innerWidth;
            
            if (isVisible || video.duration > 30) { // Include if visible or longer than 30s
              videoData.push({
                id: tabId + '_video_' + index,
                url: video.src || video.currentSrc,
                title: video.title || document.title || 'Untitled Video',
                thumbnail: video.poster || '',
                source: 'webpage',
                originalTabId: tabId,
                duration: video.duration || 0,
                currentTime: video.currentTime || 0,
                width: video.offsetWidth,
                height: video.offsetHeight,
                isPlaying: !video.paused,
                volume: video.volume
              });
            }
          });
          
          return videoData;
        })();
      `)

      const videos: VideoData[] = videoElements.map((video: any) => ({
        id: video.id,
        url: video.url,
        title: video.title,
        thumbnail: video.thumbnail,
        source: 'webpage' as const,
        originalTabId: video.originalTabId
      }))

      // Store detected videos for this tab
      this.detectedVideos.set(tabId, videos)

      return {
        videos,
        hasVideos: videos.length > 0
      }
    } catch (error) {
      console.error('Error detecting videos:', error)
      return {
        videos: [],
        hasVideos: false
      }
    }
  }

  /**
   * Get videos detected for a specific tab
   */
  getVideosForTab(tabId: string): VideoData[] {
    return this.detectedVideos.get(tabId) || []
  }

  /**
   * Clear detected videos for a tab (when tab is closed)
   */
  clearVideosForTab(tabId: string): void {
    this.detectedVideos.delete(tabId)
  }

  /**
   * Get all detected videos across all tabs
   */
  getAllDetectedVideos(): VideoData[] {
    const allVideos: VideoData[] = []
    this.detectedVideos.forEach(videos => {
      allVideos.push(...videos)
    })
    return allVideos
  }

  /**
   * Extract video metadata from a video element
   */
  async extractVideoMetadata(tabId: string, videoId: string, webContents: any): Promise<VideoData | null> {
    try {
      const metadata = await webContents.executeJavaScript(`
        (function() {
          const video = document.querySelector('video[data-video-id="${videoId}"]') || 
                       document.querySelectorAll('video')[${videoId.split('_').pop()}];
          
          if (!video) return null;
          
          return {
            duration: video.duration || 0,
            currentTime: video.currentTime || 0,
            volume: video.volume || 1,
            isPlaying: !video.paused,
            width: video.videoWidth || video.offsetWidth,
            height: video.videoHeight || video.offsetHeight,
            poster: video.poster || '',
            src: video.src || video.currentSrc
          };
        })();
      `)

      if (!metadata) return null

      const videos = this.getVideosForTab(tabId)
      const video = videos.find(v => v.id === videoId)
      
      if (video) {
        return {
          ...video,
          url: metadata.src || video.url
        }
      }

      return null
    } catch (error) {
      console.error('Error extracting video metadata:', error)
      return null
    }
  }
}

export const videoDetectionService = VideoDetectionService.getInstance()