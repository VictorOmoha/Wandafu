import React, { useState } from 'react'
import styled from 'styled-components'

const DoAgentContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 12px;
  padding: 16px;
  color: white;
`

const Header = styled.div`
  margin-bottom: 20px;
  
  h2 {
    margin: 0 0 8px 0;
    font-size: 18px;
    color: #4CAF50;
  }
  
  p {
    margin: 0;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.7);
  }
`

const InputSection = styled.div`
  margin-bottom: 20px;
`

const TaskInput = styled.textarea`
  width: 100%;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  padding: 12px;
  color: white;
  font-size: 14px;
  resize: vertical;
  min-height: 80px;
  font-family: inherit;
  
  &::placeholder {
    color: rgba(255, 255, 255, 0.6);
  }
  
  &:focus {
    outline: none;
    border-color: #4CAF50;
  }
`

const ButtonGroup = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
`

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' | 'danger' }>`
  background: ${props => {
    switch (props.variant) {
      case 'primary': return '#4CAF50';
      case 'danger': return '#f44336';
      default: return 'rgba(255, 255, 255, 0.1)';
    }
  }};
  border: 1px solid ${props => {
    switch (props.variant) {
      case 'primary': return '#4CAF50';
      case 'danger': return '#f44336';
      default: return 'rgba(255, 255, 255, 0.2)';
    }
  }};
  border-radius: 6px;
  padding: 8px 16px;
  color: white;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover:not(:disabled) {
    background: ${props => {
      switch (props.variant) {
        case 'primary': return '#45a049';
        case 'danger': return '#da190b';
        default: return 'rgba(255, 255, 255, 0.2)';
      }
    }};
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`

const ProgressSection = styled.div`
  margin: 16px 0;
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
`

const ProgressBar = styled.div<{ progress: number }>`
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
  margin: 8px 0;
  position: relative;
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: ${props => props.progress}%;
    height: 100%;
    background: #4CAF50;
    transition: width 0.3s ease;
  }
`

const StatusMessage = styled.div<{ status: string }>`
  font-size: 12px;
  color: ${props => {
    switch (props.status) {
      case 'completed': return '#4CAF50';
      case 'failed': return '#f44336';
      case 'running': return '#2196F3';
      default: return 'rgba(255, 255, 255, 0.8)';
    }
  }};
  margin-bottom: 4px;
`

const SuggestionsSection = styled.div`
  margin-top: 16px;
  
  h4 {
    margin: 0 0 8px 0;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.8);
  }
`

const SuggestionChip = styled.button`
  background: rgba(33, 150, 243, 0.2);
  border: 1px solid rgba(33, 150, 243, 0.4);
  border-radius: 16px;
  padding: 4px 12px;
  color: #2196F3;
  font-size: 11px;
  margin: 4px 4px 4px 0;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: rgba(33, 150, 243, 0.3);
  }
`

const ResultSection = styled.div`
  margin-top: 16px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  
  h4 {
    margin: 0 0 8px 0;
    font-size: 14px;
    color: #4CAF50;
  }
  
  p {
    margin: 0;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.8);
    line-height: 1.4;
  }
  
  ul {
    margin: 8px 0 0 0;
    padding-left: 16px;
    
    li {
      font-size: 12px;
      color: rgba(255, 255, 255, 0.7);
      margin-bottom: 4px;
    }
  }
`

interface DoAgentInterfaceProps {
  onTaskComplete?: (result: any) => void;
}

export const DoAgentInterface: React.FC<DoAgentInterfaceProps> = ({
  onTaskComplete
}) => {
  const [taskInput, setTaskInput] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [result, setResult] = useState<any>(null)

  const suggestions = [
    'Navigate to Google',
    'Search for cats',
    'Take a screenshot',
    'Scroll to bottom',
    'Click first link',
    'Fill out form',
    'Download file'
  ]

  const handleExecuteTask = async () => {
    if (!taskInput.trim() || isProcessing) return

    setIsProcessing(true)
    setProgress(0)
    setStatus('Analyzing task...')
    setResult(null)

    try {
      // Simulate progress
      const progressSteps = [
        { progress: 20, status: 'Understanding task requirements...' },
        { progress: 40, status: 'Preparing automation steps...' },
        { progress: 60, status: 'Executing automation...' },
        { progress: 80, status: 'Verifying results...' },
        { progress: 100, status: 'Task completed successfully!' }
      ]

      for (const step of progressSteps) {
        await new Promise(resolve => setTimeout(resolve, 800))
        setProgress(step.progress)
        setStatus(step.status)
      }

      // Use Electron API if available
      let automationResult
      if (window.electronAPI) {
        automationResult = await window.electronAPI.automateTask(taskInput)
      } else {
        // Fallback simulation
        automationResult = {
          success: true,
          message: `Task "${taskInput}" has been simulated successfully`,
          actions: ['Analyzed task', 'Prepared steps', 'Executed automation']
        }
      }

      setResult(automationResult)
      setStatus('completed')
      
      if (onTaskComplete) {
        onTaskComplete(automationResult)
      }

    } catch (error) {
      console.error('Automation error:', error)
      setStatus('failed')
      setResult({
        success: false,
        message: 'Failed to execute automation task',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    setTaskInput(suggestion)
  }

  const handleClear = () => {
    setTaskInput('')
    setResult(null)
    setProgress(0)
    setStatus('')
  }

  return (
    <DoAgentContainer>
      <Header>
        <h2>🤖 Do Agent</h2>
        <p>Automate web tasks with AI assistance</p>
      </Header>

      <InputSection>
        <TaskInput
          value={taskInput}
          onChange={(e) => setTaskInput(e.target.value)}
          placeholder="Describe what you want me to do... (e.g., 'Navigate to Google and search for cats')"
          disabled={isProcessing}
        />
        
        <ButtonGroup>
          <ActionButton 
            variant="primary" 
            onClick={handleExecuteTask}
            disabled={!taskInput.trim() || isProcessing}
          >
            {isProcessing ? 'Executing...' : 'Execute Task'}
          </ActionButton>
          <ActionButton onClick={handleClear} disabled={isProcessing}>
            Clear
          </ActionButton>
        </ButtonGroup>
      </InputSection>

      {(isProcessing || result) && (
        <ProgressSection>
          {isProcessing && (
            <>
              <StatusMessage status="running">{status}</StatusMessage>
              <ProgressBar progress={progress} />
            </>
          )}
          
          {result && (
            <ResultSection>
              <h4>Automation Result</h4>
              <p>{result.message}</p>
              {result.actions && (
                <ul>
                  {result.actions.map((action: string, index: number) => (
                    <li key={index}>{action}</li>
                  ))}
                </ul>
              )}
            </ResultSection>
          )}
        </ProgressSection>
      )}

      <SuggestionsSection>
        <h4>Quick Actions</h4>
        {suggestions.map((suggestion, index) => (
          <SuggestionChip
            key={index}
            onClick={() => handleSuggestionClick(suggestion)}
            disabled={isProcessing}
          >
            {suggestion}
          </SuggestionChip>
        ))}
      </SuggestionsSection>
    </DoAgentContainer>
  )
}