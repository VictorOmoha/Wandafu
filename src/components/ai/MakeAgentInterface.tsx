import React, { useState } from 'react'
import styled from 'styled-components'
import { useDispatch } from 'react-redux'
import { addTab } from '@/store/slices/tabsSlice'

const MakeAgentContainer = styled.div`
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
    color: #FF6B35;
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

const PromptInput = styled.textarea`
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
    border-color: #FF6B35;
  }
`

const TypeSelector = styled.div`
  margin: 12px 0;
  
  label {
    display: block;
    margin-bottom: 8px;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.8);
  }
`

const Select = styled.select`
  width: 100%;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  padding: 8px 12px;
  color: white;
  font-size: 14px;
  
  &:focus {
    outline: none;
    border-color: #FF6B35;
  }
  
  option {
    background: #333;
    color: white;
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
      case 'primary': return '#FF6B35';
      case 'danger': return '#f44336';
      default: return 'rgba(255, 255, 255, 0.1)';
    }
  }};
  border: 1px solid ${props => {
    switch (props.variant) {
      case 'primary': return '#FF6B35';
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
        case 'primary': return '#E55A2B';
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
    background: #FF6B35;
    transition: width 0.3s ease;
  }
`

const StatusMessage = styled.div<{ status: string }>`
  font-size: 12px;
  color: ${props => {
    switch (props.status) {
      case 'completed': return '#4CAF50';
      case 'failed': return '#f44336';
      case 'generating': return '#FF6B35';
      default: return 'rgba(255, 255, 255, 0.8)';
    }
  }};
  margin-bottom: 4px;
`

const ResultSection = styled.div`
  margin-top: 16px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  
  h4 {
    margin: 0 0 8px 0;
    font-size: 14px;
    color: #FF6B35;
  }
  
  p {
    margin: 0 0 12px 0;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.8);
    line-height: 1.4;
  }
`

const PreviewButton = styled.button`
  background: #4CAF50;
  border: none;
  border-radius: 6px;
  padding: 8px 16px;
  color: white;
  font-size: 12px;
  cursor: pointer;
  margin-right: 8px;
  
  &:hover {
    background: #45a049;
  }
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
  background: rgba(255, 107, 53, 0.2);
  border: 1px solid rgba(255, 107, 53, 0.4);
  border-radius: 16px;
  padding: 4px 12px;
  color: #FF6B35;
  font-size: 11px;
  margin: 4px 4px 4px 0;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: rgba(255, 107, 53, 0.3);
  }
`

interface MakeAgentInterfaceProps {
  onContentGenerated?: (result: any) => void;
}

export const MakeAgentInterface: React.FC<MakeAgentInterfaceProps> = ({
  onContentGenerated
}) => {
  const dispatch = useDispatch()
  const [promptInput, setPromptInput] = useState('')
  const [contentType, setContentType] = useState('website')
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('')
  const [result, setResult] = useState<any>(null)

  const suggestions = [
    'Create a landing page for a coffee shop',
    'Build a simple calculator app',
    'Make a portfolio website',
    'Create a to-do list app',
    'Build a weather dashboard',
    'Make a photo gallery',
    'Create a blog template'
  ]

  const handleGenerateContent = async () => {
    if (!promptInput.trim() || isGenerating) return

    setIsGenerating(true)
    setProgress(0)
    setStatus('Analyzing your request...')
    setResult(null)

    try {
      // Simulate progress
      const progressSteps = [
        { progress: 20, status: 'Understanding requirements...' },
        { progress: 40, status: 'Designing structure...' },
        { progress: 60, status: 'Generating content...' },
        { progress: 80, status: 'Adding styling...' },
        { progress: 100, status: 'Content generated successfully!' }
      ]

      for (const step of progressSteps) {
        await new Promise(resolve => setTimeout(resolve, 1000))
        setProgress(step.progress)
        setStatus(step.status)
      }

      // Use Electron API if available
      let generationResult
      if (window.electronAPI) {
        generationResult = await window.electronAPI.generateContent(promptInput, contentType)
      } else {
        // Fallback simulation
        generationResult = {
          success: true,
          content: `Generated ${contentType} content for: ${promptInput}`,
          type: contentType,
          prompt: promptInput
        }
      }

      setResult(generationResult)
      setStatus('completed')
      
      if (onContentGenerated) {
        onContentGenerated(generationResult)
      }

    } catch (error) {
      console.error('Content generation error:', error)
      setStatus('failed')
      setResult({
        success: false,
        message: 'Failed to generate content',
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePreviewContent = () => {
    if (!result || !result.content) return

    // Create a new tab with the generated content
    const blob = new Blob([result.content], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    
    dispatch(addTab({
      url: url,
      title: `Generated: ${result.prompt || 'Content'}`,
      favicon: '',
      usageWeight: 1,
      isActive: true
    }))
  }

  const handleSuggestionClick = (suggestion: string) => {
    setPromptInput(suggestion)
  }

  const handleClear = () => {
    setPromptInput('')
    setResult(null)
    setProgress(0)
    setStatus('')
  }

  return (
    <MakeAgentContainer>
      <Header>
        <h2>🎨 Make Agent</h2>
        <p>Generate websites, apps, and content with AI</p>
      </Header>

      <InputSection>
        <PromptInput
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          placeholder="Describe what you want me to create... (e.g., 'Create a landing page for a coffee shop with a modern design')"
          disabled={isGenerating}
        />
        
        <TypeSelector>
          <label>Content Type:</label>
          <Select 
            value={contentType} 
            onChange={(e) => setContentType(e.target.value)}
            disabled={isGenerating}
          >
            <option value="website">Website</option>
            <option value="game">Interactive Game</option>
            <option value="app">Web Application</option>
            <option value="component">UI Component</option>
          </Select>
        </TypeSelector>
        
        <ButtonGroup>
          <ActionButton 
            variant="primary" 
            onClick={handleGenerateContent}
            disabled={!promptInput.trim() || isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Generate Content'}
          </ActionButton>
          <ActionButton onClick={handleClear} disabled={isGenerating}>
            Clear
          </ActionButton>
        </ButtonGroup>
      </InputSection>

      {(isGenerating || result) && (
        <ProgressSection>
          {isGenerating && (
            <>
              <StatusMessage status="generating">{status}</StatusMessage>
              <ProgressBar progress={progress} />
            </>
          )}
          
          {result && (
            <ResultSection>
              <h4>Generation Result</h4>
              <p>
                {result.success 
                  ? `Successfully generated ${result.type} content!`
                  : result.message || 'Generation failed'
                }
              </p>
              {result.success && result.content && (
                <div>
                  <PreviewButton onClick={handlePreviewContent}>
                    Open in New Tab
                  </PreviewButton>
                  <span style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)' }}>
                    Content size: {Math.round(result.content.length / 1024)}KB
                  </span>
                </div>
              )}
            </ResultSection>
          )}
        </ProgressSection>
      )}

      <SuggestionsSection>
        <h4>Content Ideas</h4>
        {suggestions.map((suggestion, index) => (
          <SuggestionChip
            key={index}
            onClick={() => handleSuggestionClick(suggestion)}
            disabled={isGenerating}
          >
            {suggestion}
          </SuggestionChip>
        ))}
      </SuggestionsSection>
    </MakeAgentContainer>
  )
}