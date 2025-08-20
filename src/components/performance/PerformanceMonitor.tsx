import React, { useState, useEffect } from 'react'
import styled from 'styled-components'
import { performanceMonitor, PerformanceMetrics } from '@/services/PerformanceMonitor'
import { tabSuspensionService } from '@/services/TabSuspensionService'
import { resourceOptimizer } from '@/services/ResourceOptimizer'

interface PerformanceMonitorProps {
  className?: string
}

const Container = styled.div`
  padding: 1rem;
  background: ${props => props.theme.colors.surface};
  border-radius: 8px;
  border: 1px solid ${props => props.theme.colors.border};
`

const Header = styled.div`
  display: flex;
  justify-content: between;
  align-items: center;
  margin-bottom: 1rem;
`

const Title = styled.h3`
  margin: 0;
  color: ${props => props.theme.colors.text};
  font-size: 1.1rem;
  font-weight: 600;
`

const Controls = styled.div`
  display: flex;
  gap: 0.5rem;
`

const Button = styled.button<{ variant?: 'primary' | 'secondary' | 'danger' }>`
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;

  ${props => {
    switch (props.variant) {
      case 'primary':
        return `
          background: ${props.theme.colors.primary};
          color: white;
          &:hover { background: ${props.theme.colors.primaryHover}; }
        `
      case 'danger':
        return `
          background: #dc3545;
          color: white;
          &:hover { background: #c82333; }
        `
      default:
        return `
          background: ${props.theme.colors.background};
          color: ${props.theme.colors.text};
          border: 1px solid ${props.theme.colors.border};
          &:hover { background: ${props.theme.colors.surface}; }
        `
    }
  }}

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`

const MetricsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
`

const MetricCard = styled.div`
  padding: 1rem;
  background: ${props => props.theme.colors.background};
  border-radius: 6px;
  border: 1px solid ${props => props.theme.colors.border};
`

const MetricLabel = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-bottom: 0.5rem;
`

const MetricValue = styled.div<{ status?: 'normal' | 'warning' | 'critical' }>`
  font-size: 1.5rem;
  font-weight: 600;
  color: ${props => {
    switch (props.status) {
      case 'warning': return '#f39c12'
      case 'critical': return '#e74c3c'
      default: return props.theme.colors.text
    }
  }};
`

const MetricSubtext = styled.div`
  font-size: 0.75rem;
  color: ${props => props.theme.colors.textSecondary};
  margin-top: 0.25rem;
`

const ProgressBar = styled.div<{ percentage: number; status?: 'normal' | 'warning' | 'critical' }>`
  width: 100%;
  height: 6px;
  background: ${props => props.theme.colors.border};
  border-radius: 3px;
  overflow: hidden;
  margin-top: 0.5rem;

  &::after {
    content: '';
    display: block;
    width: ${props => props.percentage}%;
    height: 100%;
    background: ${props => {
      switch (props.status) {
        case 'warning': return '#f39c12'
        case 'critical': return '#e74c3c'
        default: return props.theme.colors.primary
      }
    }};
    transition: width 0.3s ease;
  }
`

const SuspendedTabsList = styled.div`
  margin-top: 1rem;
  padding: 1rem;
  background: ${props => props.theme.colors.background};
  border-radius: 6px;
  border: 1px solid ${props => props.theme.colors.border};
`

const SuspendedTab = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid ${props => props.theme.colors.border};

  &:last-child {
    border-bottom: none;
  }
`

const TabInfo = styled.div`
  flex: 1;
`

const TabTitle = styled.div`
  font-size: 0.875rem;
  color: ${props => props.theme.colors.text};
  margin-bottom: 0.25rem;
`

const TabUrl = styled.div`
  font-size: 0.75rem;
  color: ${props => props.theme.colors.textSecondary};
  font-family: monospace;
`

const AlertBanner = styled.div<{ type: 'warning' | 'critical' }>`
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  border-radius: 6px;
  background: ${props => props.type === 'critical' ? '#fee' : '#fff3cd'};
  border: 1px solid ${props => props.type === 'critical' ? '#f5c6cb' : '#ffeaa7'};
  color: ${props => props.type === 'critical' ? '#721c24' : '#856404'};
  font-size: 0.875rem;
`

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({ className }) => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null)
  const [suspendedTabs, setSuspendedTabs] = useState<any[]>([])
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [alerts, setAlerts] = useState<any[]>([])

  useEffect(() => {
    // Start performance monitoring
    performanceMonitor.startMonitoring(5000)

    // Set up event listeners
    const handleMetricsUpdate = (newMetrics: PerformanceMetrics) => {
      setMetrics(newMetrics)
    }

    const handlePerformanceAlert = (alert: any) => {
      setAlerts(prev => [...prev.slice(-4), alert]) // Keep last 5 alerts
    }

    const handleOptimizationStart = () => {
      setIsOptimizing(true)
    }

    const handleOptimizationComplete = () => {
      setIsOptimizing(false)
    }

    const handleTabSuspended = () => {
      updateSuspendedTabs()
    }

    const handleTabResumed = () => {
      updateSuspendedTabs()
    }

    performanceMonitor.on('metricsUpdate', handleMetricsUpdate)
    performanceMonitor.on('performanceAlert', handlePerformanceAlert)
    resourceOptimizer.on('optimizationStarted', handleOptimizationStart)
    resourceOptimizer.on('optimizationCompleted', handleOptimizationComplete)
    tabSuspensionService.on('tabSuspended', handleTabSuspended)
    tabSuspensionService.on('tabResumed', handleTabResumed)

    // Initial data load
    updateSuspendedTabs()

    return () => {
      performanceMonitor.removeListener('metricsUpdate', handleMetricsUpdate)
      performanceMonitor.removeListener('performanceAlert', handlePerformanceAlert)
      resourceOptimizer.removeListener('optimizationStarted', handleOptimizationStart)
      resourceOptimizer.removeListener('optimizationCompleted', handleOptimizationComplete)
      tabSuspensionService.removeListener('tabSuspended', handleTabSuspended)
      tabSuspensionService.removeListener('tabResumed', handleTabResumed)
    }
  }, [])

  const updateSuspendedTabs = () => {
    const tabs = tabSuspensionService.getSuspendedTabs()
    setSuspendedTabs(tabs)
  }

  const handleOptimize = async () => {
    try {
      await resourceOptimizer.forceOptimization()
    } catch (error) {
      console.error('Optimization failed:', error)
    }
  }

  const handleSuspendTabs = async () => {
    try {
      await tabSuspensionService.suspendInactiveTabs(5)
    } catch (error) {
      console.error('Tab suspension failed:', error)
    }
  }

  const handleResumeTab = async (tabId: string) => {
    try {
      await tabSuspensionService.resumeTab(tabId)
    } catch (error) {
      console.error('Tab resume failed:', error)
    }
  }

  const handleResumeAllTabs = async () => {
    try {
      await tabSuspensionService.resumeAllTabs()
    } catch (error) {
      console.error('Resume all tabs failed:', error)
    }
  }

  const getMemoryStatus = (percentage: number) => {
    if (percentage >= 85) return 'critical'
    if (percentage >= 70) return 'warning'
    return 'normal'
  }

  const getCpuStatus = (usage: number) => {
    if (usage >= 80) return 'critical'
    if (usage >= 60) return 'warning'
    return 'normal'
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000)
    const hours = Math.floor(minutes / 60)
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    return `${minutes}m`
  }

  return (
    <Container className={className}>
      <Header>
        <Title>Performance Monitor</Title>
        <Controls>
          <Button onClick={handleSuspendTabs} disabled={isOptimizing}>
            Suspend Tabs
          </Button>
          <Button variant="primary" onClick={handleOptimize} disabled={isOptimizing}>
            {isOptimizing ? 'Optimizing...' : 'Optimize'}
          </Button>
        </Controls>
      </Header>

      {/* Performance Alerts */}
      {alerts.slice(-2).map((alert, index) => (
        <AlertBanner key={index} type={alert.level}>
          {alert.message} ({alert.value.toFixed(1)}% - threshold: {alert.threshold}%)
        </AlertBanner>
      ))}

      {/* Performance Metrics */}
      {metrics && (
        <MetricsGrid>
          <MetricCard>
            <MetricLabel>Memory Usage</MetricLabel>
            <MetricValue status={getMemoryStatus(metrics.memoryUsage.percentage)}>
              {metrics.memoryUsage.percentage.toFixed(1)}%
            </MetricValue>
            <MetricSubtext>
              {formatBytes(metrics.memoryUsage.used)} / {formatBytes(metrics.memoryUsage.total)}
            </MetricSubtext>
            <ProgressBar 
              percentage={metrics.memoryUsage.percentage} 
              status={getMemoryStatus(metrics.memoryUsage.percentage)}
            />
          </MetricCard>

          <MetricCard>
            <MetricLabel>CPU Usage</MetricLabel>
            <MetricValue status={getCpuStatus(metrics.cpuUsage)}>
              {metrics.cpuUsage.toFixed(1)}%
            </MetricValue>
            <MetricSubtext>
              {navigator.hardwareConcurrency || 4} cores available
            </MetricSubtext>
            <ProgressBar 
              percentage={metrics.cpuUsage} 
              status={getCpuStatus(metrics.cpuUsage)}
            />
          </MetricCard>

          <MetricCard>
            <MetricLabel>Active Tabs</MetricLabel>
            <MetricValue>
              {metrics.activeTabs}
            </MetricValue>
            <MetricSubtext>
              {metrics.tabCount} total tabs
            </MetricSubtext>
          </MetricCard>

          <MetricCard>
            <MetricLabel>Suspended Tabs</MetricLabel>
            <MetricValue>
              {metrics.suspendedTabs}
            </MetricValue>
            <MetricSubtext>
              {suspendedTabs.length > 0 && (
                <Button 
                  variant="secondary" 
                  onClick={handleResumeAllTabs}
                  style={{ marginTop: '0.5rem', fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                >
                  Resume All
                </Button>
              )}
            </MetricSubtext>
          </MetricCard>
        </MetricsGrid>
      )}

      {/* Suspended Tabs List */}
      {suspendedTabs.length > 0 && (
        <SuspendedTabsList>
          <MetricLabel style={{ marginBottom: '0.75rem' }}>
            Suspended Tabs ({suspendedTabs.length})
          </MetricLabel>
          {suspendedTabs.map((tab) => (
            <SuspendedTab key={tab.tabId}>
              <TabInfo>
                <TabTitle>{tab.title}</TabTitle>
                <TabUrl>{tab.url}</TabUrl>
                <MetricSubtext>
                  Suspended {formatTime(Date.now() - new Date(tab.suspendedAt).getTime())} ago
                  {tab.memoryFreed > 0 && ` • Freed ${formatBytes(tab.memoryFreed)}`}
                </MetricSubtext>
              </TabInfo>
              <Button 
                variant="secondary" 
                onClick={() => handleResumeTab(tab.tabId)}
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
              >
                Resume
              </Button>
            </SuspendedTab>
          ))}
        </SuspendedTabsList>
      )}
    </Container>
  )
}