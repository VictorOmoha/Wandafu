import React from 'react'
import styled from 'styled-components'
import { useDispatch } from 'react-redux'
import { updateDownload, removeDownload } from '../../store/slices/uiSlice'
import { DownloadManagerState, Download } from '../../types'

const DownloadManagerContainer = styled.div`
  padding: 20px
  color: white
`

const DownloadStats = styled.div`
  display: flex
  justify-content: space-between
  align-items: center
  padding: 12px 16px
  background: rgba(0, 212, 255, 0.1)
  border: 1px solid rgba(0, 212, 255, 0.2)
  border-radius: 8px
  margin-bottom: 16px
`

const StatItem = styled.div`
  text-align: center
`

const StatValue = styled.div`
  font-size: 18px
  font-weight: 600
  color: #00d4ff
`

const StatLabel = styled.div`
  font-size: 11px
  color: rgba(255, 255, 255, 0.6)
  margin-top: 2px
`

const DownloadList = styled.div`
  display: flex
  flex-direction: column
  gap: 12px
`

const DownloadItem = styled.div`
  background: rgba(255, 255, 255, 0.05)
  border: 1px solid rgba(255, 255, 255, 0.1)
  border-radius: 8px
  padding: 12px
  transition: all 0.2s ease

  &:hover {
    background: rgba(255, 255, 255, 0.08)
    border-color: rgba(255, 255, 255, 0.2)
  }
`

const DownloadHeader = styled.div`
  display: flex
  justify-content: space-between
  align-items: flex-start
  margin-bottom: 8px
`

const DownloadInfo = styled.div`
  flex: 1
  min-width: 0
`

const DownloadFilename = styled.div`
  font-size: 14px
  font-weight: 500
  color: white
  margin-bottom: 4px
  word-break: break-all
`

const DownloadUrl = styled.div`
  font-size: 11px
  color: rgba(255, 255, 255, 0.5)
  word-break: break-all
`

const DownloadActions = styled.div`
  display: flex
  gap: 4px
  margin-left: 8px
`

const ActionButton = styled.button`
  background: none
  border: none
  color: rgba(255, 255, 255, 0.6)
  font-size: 12px
  cursor: pointer
  padding: 4px
  border-radius: 4px
  transition: all 0.2s ease

  &:hover {
    color: white
    background: rgba(255, 255, 255, 0.1)
  }

  &:disabled {
    opacity: 0.3
    cursor: not-allowed
  }
`

const ProgressSection = styled.div`
  margin-top: 8px
`

const ProgressBar = styled.div`
  width: 100%
  height: 4px
  background: rgba(255, 255, 255, 0.1)
  border-radius: 2px
  overflow: hidden
  margin-bottom: 6px
`

const ProgressFill = styled.div<{ progress: number; status: string }>`
  height: 100%
  width: ${props => props.progress}%
  background: ${props => {
    switch (props.status) {
      case 'completed': return '#00ff88'
      case 'failed': return '#ff4444'
      case 'paused': return '#ffaa00'
      default: return '#00d4ff'
    }
  }}
  transition: width 0.3s ease
`

const ProgressInfo = styled.div`
  display: flex
  justify-content: space-between
  align-items: center
  font-size: 11px
  color: rgba(255, 255, 255, 0.6)
`

const StatusBadge = styled.span<{ status: string }>`
  padding: 2px 6px
  border-radius: 4px
  font-size: 10px
  font-weight: 500
  background: ${props => {
    switch (props.status) {
      case 'completed': return 'rgba(0, 255, 136, 0.2)'
      case 'failed': return 'rgba(255, 68, 68, 0.2)'
      case 'paused': return 'rgba(255, 170, 0, 0.2)'
      case 'downloading': return 'rgba(0, 212, 255, 0.2)'
      default: return 'rgba(255, 255, 255, 0.1)'
    }
  }};
  color: ${props => {
    switch (props.status) {
      case 'completed': return '#00ff88'
      case 'failed': return '#ff4444'
      case 'paused': return '#ffaa00'
      case 'downloading': return '#00d4ff'
      default: return 'rgba(255, 255, 255, 0.7)'
    }
  }};
`

const EmptyState = styled.div`
  text-align: center
  padding: 40px 20px
  color: rgba(255, 255, 255, 0.5)
`

const EmptyIcon = styled.div`
  font-size: 48px
  margin-bottom: 16px
  opacity: 0.3
`

interface DownloadManagerProps {
  state: DownloadManagerState
}

export const DownloadManager: React.FC<DownloadManagerProps> = ({ state }) => {
  const dispatch = useDispatch()

  const handlePauseResume = (download: Download) => {
    const newStatus = download.status === 'downloading' ? 'paused' : 'downloading'
    dispatch(updateDownload({
      id: download.id,
      updates: { status: newStatus }
    }))
  }

  const handleCancel = (downloadId: string) => {
    dispatch(removeDownload(downloadId))
  }

  const handleRetry = (download: Download) => {
    dispatch(updateDownload({
      id: download.id,
      updates: { 
        status: 'downloading',
        error: undefined,
        progress: 0,
        downloadedSize: 0
      }
    }))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const formatSpeed = (bytesPerSecond: number) => {
    return formatFileSize(bytesPerSecond) + '/s'
  }

  if (state.downloads.length === 0) {
    return (
      <DownloadManagerContainer>
        <DownloadStats>
          <StatItem>
            <StatValue>0</StatValue>
            <StatLabel>Total</StatLabel>
          </StatItem>
          <StatItem>
            <StatValue>0</StatValue>
            <StatLabel>Active</StatLabel>
          </StatItem>
        </DownloadStats>
        
        <EmptyState>
          <EmptyIcon>⬇️</EmptyIcon>
          <div>No downloads yet</div>
          <div style={{ fontSize: '12px', marginTop: '8px', opacity: 0.7 }}>
            Downloads will appear here when you start downloading files
          </div>
        </EmptyState>
      </DownloadManagerContainer>
    )
  }

  return (
    <DownloadManagerContainer>
      <DownloadStats>
        <StatItem>
          <StatValue>{state.totalDownloads}</StatValue>
          <StatLabel>Total</StatLabel>
        </StatItem>
        <StatItem>
          <StatValue>{state.activeDownloads}</StatValue>
          <StatLabel>Active</StatLabel>
        </StatItem>
      </DownloadStats>

      <DownloadList>
        {state.downloads.map(download => (
          <DownloadItem key={download.id}>
            <DownloadHeader>
              <DownloadInfo>
                <DownloadFilename>{download.filename}</DownloadFilename>
                <DownloadUrl>{download.url}</DownloadUrl>
              </DownloadInfo>
              <DownloadActions>
                {download.status === 'downloading' && (
                  <ActionButton 
                    onClick={() => handlePauseResume(download)}
                    title="Pause"
                  >
                    ⏸️
                  </ActionButton>
                )}
                {download.status === 'paused' && (
                  <ActionButton 
                    onClick={() => handlePauseResume(download)}
                    title="Resume"
                  >
                    ▶️
                  </ActionButton>
                )}
                {download.status === 'failed' && (
                  <ActionButton 
                    onClick={() => handleRetry(download)}
                    title="Retry"
                  >
                    🔄
                  </ActionButton>
                )}
                <ActionButton 
                  onClick={() => handleCancel(download.id)}
                  title="Remove"
                >
                  ❌
                </ActionButton>
              </DownloadActions>
            </DownloadHeader>

            <ProgressSection>
              <ProgressBar>
                <ProgressFill 
                  progress={download.progress} 
                  status={download.status}
                />
              </ProgressBar>
              <ProgressInfo>
                <div>
                  {formatFileSize(download.downloadedSize)} / {formatFileSize(download.size)}
                  {download.status === 'downloading' && (
                    <span style={{ marginLeft: '8px' }}>
                      ({Math.round(download.progress)}%)
                    </span>
                  )}
                </div>
                <StatusBadge status={download.status}>
                  {download.status.toUpperCase()}
                </StatusBadge>
              </ProgressInfo>
              {download.error && (
                <div style={{ 
                  fontSize: '11px', 
                  color: '#ff4444', 
                  marginTop: '4px' 
                }}>
                  Error: {download.error}
                </div>
              )}
            </ProgressSection>
          </DownloadItem>
        ))}
      </DownloadList>
    </DownloadManagerContainer>
  )
}