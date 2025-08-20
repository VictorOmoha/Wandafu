import React, { useRef, useEffect, useState } from 'react'
import styled from 'styled-components'
import { useDispatch, useSelector } from 'react-redux'
import { setVideoPlayerState } from '../../store/slices/uiSlice'
import { VideoPlayerState, VideoData } from '../../types'
import { RootState } from '../../store'

const VideoPlayerContainer = styled.div`
  padding: 20px
  color: white
`

const VideoWrapper = styled.div`
  position: relative
  width: 100%
  background: #000
  border-radius: 8px
  overflow: hidden
  margin-bottom: 16px
`

const VideoElement = styled.video`
  width: 100%
  height: auto
  max-height: 200px
  display: block
`

const VideoPlaceholder = styled.div`
  width: 100%
  height: 120px
  background: linear-gradient(45deg, #1a1a2e, #16213e)
  display: flex
  align-items: center
  justify-content: center
  color: rgba(255, 255, 255, 0.5)
  font-size: 14px
  text-align: center
  border-radius: 8px
`

const VideoControls = styled.div`
  display: flex
  align-items: center
  gap: 12px
  padding: 12px
  background: rgba(0, 0, 0, 0.8)
  border-radius: 0 0 8px 8px
`

const ControlButton = styled.button`
  background: none
  border: none
  color: white
  font-size: 16px
  cursor: pointer
  padding: 4px
  border-radius: 4px
  transition: background 0.2s ease

  &:hover {
    background: rgba(255, 255, 255, 0.1)
  }

  &:disabled {
    opacity: 0.5
    cursor: not-allowed
  }
`

const VolumeSlider = styled.input`
  flex: 1
  height: 4px
  background: rgba(255, 255, 255, 0.2)
  border-radius: 2px
  outline: none
  
  &::-webkit-slider-thumb {
    appearance: none
    width: 12px
    height: 12px
    background: #00d4ff
    border-radius: 50%
    cursor: pointer
  }
`

const TimeDisplay = styled.span`
  font-size: 12px
  color: rgba(255, 255, 255, 0.7)
  min-width: 80px
  text-align: right
`

const VideoInfo = styled.div`
  margin-bottom: 16px
`

const VideoTitle = styled.h3`
  margin: 0 0 8px 0
  font-size: 16px
  font-weight: 600
  color: white
  line-height: 1.3
`

const VideoSource = styled.p`
  margin: 0
  font-size: 12px
  color: rgba(255, 255, 255, 0.6)
`

const ActionButtons = styled.div`
  display: flex
  gap: 8px
  margin-top: 16px
`

const ActionButton = styled.button`
  flex: 1
  padding: 8px 12px
  background: rgba(0, 212, 255, 0.1)
  border: 1px solid rgba(0, 212, 255, 0.3)
  color: #00d4ff
  border-radius: 6px
  font-size: 12px
  cursor: pointer
  transition: all 0.2s ease

  &:hover {
    background: rgba(0, 212, 255, 0.2)
    border-color: rgba(0, 212, 255, 0.5)
  }
`

const VideoSelector = styled.div`
  margin-bottom: 16px
`

const VideoSelectorTitle = styled.h4`
  margin: 0 0 8px 0
  font-size: 14px
  color: rgba(255, 255, 255, 0.8)
  font-weight: 500
`

const VideoList = styled.div`
  display: flex
  flex-direction: column
  gap: 4px
  max-height: 120px
  overflow-y: auto
`

const VideoItem = styled.button<{ isActive: boolean }>`
  display: flex
  align-items: center
  gap: 8px
  padding: 8px
  background: ${props => props.isActive ? 'rgba(0, 212, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)'}
  border: 1px solid ${props => props.isActive ? 'rgba(0, 212, 255, 0.5)' : 'rgba(255, 255, 255, 0.1)'}
  border-radius: 4px
  color: white
  font-size: 12px
  cursor: pointer
  text-align: left
  transition: all 0.2s ease

  &:hover {
    background: rgba(0, 212, 255, 0.1)
    border-color: rgba(0, 212, 255, 0.3)
  }
`

const VideoItemTitle = styled.span`
  flex: 1
  white-space: nowrap
  overflow: hidden
  text-overflow: ellipsis
`

const VideoItemIcon = styled.span`
  font-size: 16px
`

interface VideoPlayerProps {
  state: VideoPlayerState
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ state }) => {
  const dispatch = useDispatch()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [detectedVideos, setDetectedVideos] = useState<VideoData[]>([])
  const currentTabId = useSelector((state: RootState) => state.browser.activeTabId)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !state.currentVideo) return

    const handleTimeUpdate = () => {
      dispatch(setVideoPlayerState({
        currentTime: video.currentTime,
        duration: video.duration || 0
      }))
    }

    const handlePlay = () => {
      dispatch(setVideoPlayerState({ isPlaying: true }))
    }

    const handlePause = () => {
      dispatch(setVideoPlayerState({ isPlaying: false }))
    }

    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('play', handlePlay)
    video.addEventListener('pause', handlePause)

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('play', handlePlay)
      video.removeEventListener('pause', handlePause)
    }
  }, [state.currentVideo, dispatch])

  const handlePlayPause = () => {
    const video = videoRef.current
    if (!video) return

    if (state.isPlaying) {
      video.pause()
    } else {
      video.play()
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const volume = parseFloat(e.target.value)
    dispatch(setVideoPlayerState({ volume }))
    
    if (videoRef.current) {
      videoRef.current.volume = volume
    }
  }

  const handlePopOut = async () => {
    if (state.currentVideo) {
      try {
        const result = await window.electronAPI?.popOutVideo(state.currentVideo)
        if (result?.success) {
          console.log('Video popped out successfully:', result.windowId)
        } else {
          console.error('Failed to pop out video:', result?.error)
        }
      } catch (error) {
        console.error('Error popping out video:', error)
      }
    }
  }

  // Load detected videos for current tab
  useEffect(() => {
    const loadDetectedVideos = async () => {
      if (currentTabId && window.electronAPI?.getTabVideos) {
        try {
          const videos = await window.electronAPI.getTabVideos(currentTabId)
          setDetectedVideos(videos)
          
          // If no current video is playing and we have detected videos, select the first one
          if (!state.currentVideo && videos.length > 0) {
            dispatch(setVideoPlayerState({ currentVideo: videos[0] }))
          }
        } catch (error) {
          console.error('Failed to load detected videos:', error)
        }
      }
    }

    loadDetectedVideos()
  }, [currentTabId, dispatch, state.currentVideo])

  // Sync video state changes with pop-out windows
  useEffect(() => {
    if (state.currentVideo && window.electronAPI?.syncVideoState) {
      window.electronAPI.syncVideoState(state.currentVideo.id, {
        currentTime: state.currentTime,
        isPlaying: state.isPlaying,
        volume: state.volume
      })
    }
  }, [state.currentTime, state.isPlaying, state.volume, state.currentVideo])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleVideoSelect = (video: VideoData) => {
    dispatch(setVideoPlayerState({ currentVideo: video }))
  }

  if (!state.currentVideo && detectedVideos.length === 0) {
    return (
      <VideoPlayerContainer>
        <VideoWrapper>
          <VideoPlaceholder>
            <div>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>🎥</div>
              <div>No video playing</div>
              <div style={{ fontSize: '12px', marginTop: '4px', opacity: 0.7 }}>
                Videos will appear here when detected on webpages
              </div>
            </div>
          </VideoPlaceholder>
        </VideoWrapper>
      </VideoPlayerContainer>
    )
  }

  if (!state.currentVideo && detectedVideos.length > 0) {
    return (
      <VideoPlayerContainer>
        <VideoSelector>
          <VideoSelectorTitle>Detected Videos</VideoSelectorTitle>
          <VideoList>
            {detectedVideos.map((video) => (
              <VideoItem
                key={video.id}
                isActive={false}
                onClick={() => handleVideoSelect(video)}
              >
                <VideoItemIcon>🎥</VideoItemIcon>
                <VideoItemTitle>{video.title}</VideoItemTitle>
              </VideoItem>
            ))}
          </VideoList>
        </VideoSelector>
      </VideoPlayerContainer>
    )
  }

  return (
    <VideoPlayerContainer>
      {detectedVideos.length > 1 && (
        <VideoSelector>
          <VideoSelectorTitle>Available Videos</VideoSelectorTitle>
          <VideoList>
            {detectedVideos.map((video) => (
              <VideoItem
                key={video.id}
                isActive={video.id === state.currentVideo?.id}
                onClick={() => handleVideoSelect(video)}
              >
                <VideoItemIcon>🎥</VideoItemIcon>
                <VideoItemTitle>{video.title}</VideoItemTitle>
              </VideoItem>
            ))}
          </VideoList>
        </VideoSelector>
      )}

      <VideoInfo>
        <VideoTitle>{state.currentVideo.title}</VideoTitle>
        <VideoSource>
          {state.currentVideo.source === 'webpage' ? 'From webpage' : 'Local file'}
        </VideoSource>
      </VideoInfo>

      <VideoWrapper>
        <VideoElement
          ref={videoRef}
          src={state.currentVideo.url}
          poster={state.currentVideo.thumbnail}
        />
        <VideoControls>
          <ControlButton 
            onClick={handlePlayPause}
            aria-label={state.isPlaying ? 'Pause' : 'Play'}
          >
            {state.isPlaying ? '⏸️' : '▶️'}
          </ControlButton>
          
          <VolumeSlider
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={state.volume}
            onChange={handleVolumeChange}
            aria-label="Volume"
          />
          
          <TimeDisplay>
            {formatTime(state.currentTime)} / {formatTime(state.duration)}
          </TimeDisplay>
        </VideoControls>
      </VideoWrapper>

      <ActionButtons>
        <ActionButton onClick={handlePopOut}>
          Pop Out
        </ActionButton>
        <ActionButton onClick={() => dispatch(setVideoPlayerState({ isFullscreen: !state.isFullscreen }))}>
          {state.isFullscreen ? 'Exit Full' : 'Fullscreen'}
        </ActionButton>
      </ActionButtons>
    </VideoPlayerContainer>
  )
}