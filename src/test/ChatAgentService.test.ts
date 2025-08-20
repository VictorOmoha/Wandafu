import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ChatAgentService } from '../services/ChatAgentService'
import { WebpageAnalysis, ChatMessage } from '../types'

// Mock the ContentAnalysisService
vi.mock('../services/ContentAnalysisService', () => ({
  contentAnalysisService: {
    extractContent: vi.fn(),
    analyzeWebpage: vi.fn()
  }
}))

describe('ChatAgentService', () => {
  let service: ChatAgentService
  const mockUrl = 'https://example.com/test-page'
  const mockHtml = '<html><body><h1>Test Page</h1><p>Test content</p></body></html>'

  const mockWebpageAnalysis: WebpageAnalysis = {
    summary: 'This is a test page about web development with JavaScript and React.',
    keyTopics: ['web development', 'javascript', 'react', 'programming'],
    sentiment: 'positive',
    readingTime: 3
  }

  const mockContentStructure = {
    headings: ['Test Page', 'JavaScript Basics', 'React Components'],
    paragraphs: [
      'This page covers web development fundamentals including JavaScript programming.',
      'React is a popular library for building user interfaces with components.',
      'Modern web development requires understanding of various technologies.'
    ],
    links: [
      { text: 'JavaScript Guide', url: 'https://example.com/js-guide' },
      { text: 'React Documentation', url: 'https://example.com/react-docs' }
    ],
    images: [
      { alt: 'Code Example', src: 'https://example.com/code.jpg' }
    ],
    metadata: {
      title: 'Web Development Guide',
      description: 'Learn web development with JavaScript and React',
      keywords: ['javascript', 'react', 'web development']
    }
  }

  beforeEach(() => {
    service = new ChatAgentService()
    vi.clearAllMocks()
  })

  describe('analyzeCurrentWebpage', () => {
    it('should analyze webpage and store analysis', async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)

      const result = await service.analyzeCurrentWebpage(mockHtml, mockUrl)

      expect(contentAnalysisService.extractContent).toHaveBeenCalledWith(mockHtml, mockUrl)
      expect(contentAnalysisService.analyzeWebpage).toHaveBeenCalledWith(mockHtml, mockUrl)
      expect(result).toEqual(mockWebpageAnalysis)
      expect(service.getCurrentWebpageAnalysis()).toEqual(mockWebpageAnalysis)
    })

    it('should handle analysis errors gracefully', async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockImplementation(() => {
        throw new Error('Analysis failed')
      })

      await expect(service.analyzeCurrentWebpage(mockHtml, mockUrl)).rejects.toThrow('Failed to analyze webpage content')
    })
  })

  describe('answerQuestion', () => {
    beforeEach(async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)
      
      await service.analyzeCurrentWebpage(mockHtml, mockUrl)
    })

    it('should answer summary questions', async () => {
      const response = await service.answerQuestion('Can you summarize this page?')

      expect(response.message).toContain('test page about web development')
      expect(response.confidence).toBeGreaterThan(0.5)
      expect(response.sources).toContain('Webpage content analysis')
    })

    it('should answer definition questions', async () => {
      const response = await service.answerQuestion('What is React?')

      expect(response.message).toBeTruthy()
      expect(response.confidence).toBeGreaterThan(0)
      // The service should return some sources, even if it's just a fallback
      expect(response.sources).toBeDefined()
    })

    it('should answer general questions about content', async () => {
      const response = await service.answerQuestion('Tell me about JavaScript')

      expect(response.message).toBeTruthy()
      expect(response.confidence).toBeGreaterThan(0)
      expect(response.sources.length).toBeGreaterThan(0)
    })

    it('should handle questions when no content is available', async () => {
      const newService = new ChatAgentService()
      const response = await newService.answerQuestion('What is this page about?')

      expect(response.message).toContain("I don't have any webpage content to analyze")
      expect(response.confidence).toBe(0)
      expect(response.sources).toEqual([])
    })

    it('should handle questions about topics not in content', async () => {
      const response = await service.answerQuestion('What is quantum computing?')

      expect(response.message).toContain("I couldn't find specific information")
      expect(response.confidence).toBeLessThan(0.5)
    })

    it('should handle errors gracefully', async () => {
      // Create a service with content and then force an error
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)
      
      const newService = new ChatAgentService()
      await newService.analyzeCurrentWebpage(mockHtml, mockUrl)
      
      // Now mock the private method to throw an error
      const originalMethod = (newService as any).generateContextualResponse
      ;(newService as any).generateContextualResponse = vi.fn().mockImplementation(() => {
        throw new Error('Test error')
      })

      const response = await newService.answerQuestion('Test question')

      expect(response.message).toContain("I'm sorry, I encountered an error")
      expect(response.confidence).toBe(0)
      expect(response.sources).toEqual([])
    })
  })

  describe('generateSummary', () => {
    it('should generate summary from current analysis', async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)
      
      await service.analyzeCurrentWebpage(mockHtml, mockUrl)

      const response = await service.generateSummary()

      expect(response.message).toBe(mockWebpageAnalysis.summary)
      expect(response.confidence).toBe(0.9)
      expect(response.sources).toContain('Current webpage content')
    })

    it('should handle missing analysis', async () => {
      const response = await service.generateSummary()

      expect(response.message).toBe('No webpage content available to summarize.')
      expect(response.confidence).toBe(0)
      expect(response.sources).toEqual([])
    })

    it('should use provided context', async () => {
      const context = {
        currentTab: null,
        webpageAnalysis: mockWebpageAnalysis,
        conversationHistory: [],
        userQuery: ''
      }

      const response = await service.generateSummary(context)

      expect(response.message).toBe(mockWebpageAnalysis.summary)
      expect(response.confidence).toBe(0.9)
    })
  })

  describe('conversation history management', () => {
    it('should update conversation history', () => {
      const message: ChatMessage = {
        id: 'test-1',
        role: 'user',
        content: 'Test message',
        timestamp: new Date()
      }

      service.updateConversationHistory(message)

      const history = service.getConversationHistory()
      expect(history).toHaveLength(1)
      expect(history[0]).toEqual(message)
    })

    it('should limit conversation history to 20 messages', () => {
      // Add 25 messages
      for (let i = 0; i < 25; i++) {
        const message: ChatMessage = {
          id: `test-${i}`,
          role: i % 2 === 0 ? 'user' : 'assistant',
          content: `Message ${i}`,
          timestamp: new Date()
        }
        service.updateConversationHistory(message)
      }

      const history = service.getConversationHistory()
      expect(history).toHaveLength(20)
      expect(history[0].id).toBe('test-5') // First 5 messages should be removed
      expect(history[19].id).toBe('test-24') // Last message should be preserved
    })

    it('should clear conversation history', () => {
      const message: ChatMessage = {
        id: 'test-1',
        role: 'user',
        content: 'Test message',
        timestamp: new Date()
      }

      service.updateConversationHistory(message)
      expect(service.getConversationHistory()).toHaveLength(1)

      service.clearConversationHistory()
      expect(service.getConversationHistory()).toHaveLength(0)
    })
  })

  describe('question intent analysis', () => {
    beforeEach(async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)
      
      await service.analyzeCurrentWebpage(mockHtml, mockUrl)
    })

    it('should identify summary intent', async () => {
      const questions = [
        'Can you summarize this page?',
        'Give me a summary',
        'Summarize the content'
      ]

      for (const question of questions) {
        const response = await service.answerQuestion(question)
        expect(response.message).toBe(mockWebpageAnalysis.summary)
      }
    })

    it('should identify definition intent', async () => {
      const questions = [
        'What is React?',
        'What are components?'
      ]

      for (const question of questions) {
        const response = await service.answerQuestion(question)
        expect(response.confidence).toBeGreaterThan(0)
      }
    })

    it('should identify explanation intent', async () => {
      const questions = [
        'How does React work?',
        'Explain JavaScript'
      ]

      for (const question of questions) {
        const response = await service.answerQuestion(question)
        expect(response.confidence).toBeGreaterThan(0)
      }
    })
  })

  describe('contextual response generation', () => {
    beforeEach(async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)
      
      await service.analyzeCurrentWebpage(mockHtml, mockUrl)
    })

    it('should provide relevant responses based on content', async () => {
      const response = await service.answerQuestion('Tell me about web development')

      expect(response.message).toBeTruthy()
      expect(response.confidence).toBeGreaterThan(0.3)
      expect(response.sources.length).toBeGreaterThan(0)
    })

    it('should handle questions about topics in key topics', async () => {
      const response = await service.answerQuestion('What about JavaScript?')

      expect(response.confidence).toBeGreaterThanOrEqual(0.5)
      expect(response.message).toContain('javascript')
    })

    it('should provide fallback for unrelated questions', async () => {
      const response = await service.answerQuestion('What is the weather like?')

      expect(response.message).toContain("I couldn't find specific information")
      expect(response.confidence).toBeLessThan(0.5)
    })
  })

  describe('multi-turn conversation management', () => {
    beforeEach(async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)
      
      await service.analyzeCurrentWebpage(mockHtml, mockUrl)
    })

    it('should handle follow-up questions with conversation context', async () => {
      // First question
      const firstResponse = await service.answerQuestion('What is React?')
      service.updateConversationHistory({
        id: 'user-1',
        role: 'user',
        content: 'What is React?',
        timestamp: new Date()
      })
      service.updateConversationHistory({
        id: 'assistant-1',
        role: 'assistant',
        content: firstResponse.message,
        timestamp: new Date()
      })

      // Follow-up question with reference
      const conversationHistory = service.getConversationHistory()
      const context = {
        currentTab: null,
        webpageAnalysis: mockWebpageAnalysis,
        conversationHistory,
        userQuery: 'Can you tell me more about that?'
      }

      const followUpResponse = await service.answerQuestion('Can you tell me more about that?', context)

      expect(followUpResponse.confidence).toBeGreaterThan(0)
      expect(followUpResponse.sources.length).toBeGreaterThan(0)
    })

    it('should handle questions without webpage content but with conversation history', async () => {
      // Add some conversation history
      service.updateConversationHistory({
        id: 'assistant-1',
        role: 'assistant',
        content: 'React is a JavaScript library for building user interfaces.',
        timestamp: new Date()
      })

      // Create new service without webpage content
      const newService = new ChatAgentService()
      newService.updateConversationHistory({
        id: 'assistant-1',
        role: 'assistant',
        content: 'React is a JavaScript library for building user interfaces.',
        timestamp: new Date()
      })

      const conversationHistory = newService.getConversationHistory()
      const context = {
        currentTab: null,
        webpageAnalysis: null,
        conversationHistory,
        userQuery: 'Tell me more about React'
      }

      const response = await newService.answerQuestion('Tell me more about React', context)

      expect(response.message).toContain('previous conversation')
      expect(response.confidence).toBeGreaterThan(0.2)
      expect(response.sources).toContain('Previous conversation context')
    })

    it('should detect conversation references', async () => {
      // Set up conversation history
      service.updateConversationHistory({
        id: 'user-1',
        role: 'user',
        content: 'What is JavaScript?',
        timestamp: new Date()
      })
      service.updateConversationHistory({
        id: 'assistant-1',
        role: 'assistant',
        content: 'JavaScript is a programming language used for web development.',
        timestamp: new Date()
      })

      const conversationHistory = service.getConversationHistory()
      const context = {
        currentTab: null,
        webpageAnalysis: mockWebpageAnalysis,
        conversationHistory,
        userQuery: 'What did you say about that earlier?'
      }

      const response = await service.answerQuestion('What did you say about that earlier?', context)

      expect(response.confidence).toBeGreaterThan(0)
      expect(response.sources.length).toBeGreaterThan(0)
    })

    it('should provide context from recent conversation', async () => {
      // Add multiple conversation turns
      const messages = [
        { role: 'user' as const, content: 'What is React?' },
        { role: 'assistant' as const, content: 'React is a JavaScript library for building user interfaces with components.' },
        { role: 'user' as const, content: 'How do components work?' },
        { role: 'assistant' as const, content: 'Components are reusable pieces of UI that can manage their own state.' },
      ]

      messages.forEach((msg, index) => {
        service.updateConversationHistory({
          id: `msg-${index}`,
          role: msg.role,
          content: msg.content,
          timestamp: new Date()
        })
      })

      const conversationHistory = service.getConversationHistory()
      const context = {
        currentTab: null,
        webpageAnalysis: mockWebpageAnalysis,
        conversationHistory,
        userQuery: 'Can you explain more about components?'
      }

      const response = await service.answerQuestion('Can you explain more about components?', context)

      expect(response.message).toBeTruthy()
      expect(response.confidence).toBeGreaterThan(0.2)
    })
  })

  describe('conversation context integration', () => {
    beforeEach(async () => {
      const { contentAnalysisService } = await import('../services/ContentAnalysisService')
      
      vi.mocked(contentAnalysisService.extractContent).mockReturnValue(mockContentStructure)
      vi.mocked(contentAnalysisService.analyzeWebpage).mockResolvedValue(mockWebpageAnalysis)
      
      await service.analyzeCurrentWebpage(mockHtml, mockUrl)
    })

    it('should combine webpage content with conversation context', async () => {
      // Add conversation history
      service.updateConversationHistory({
        id: 'assistant-1',
        role: 'assistant',
        content: 'React components can be functional or class-based.',
        timestamp: new Date()
      })

      const conversationHistory = service.getConversationHistory()
      const context = {
        currentTab: null,
        webpageAnalysis: mockWebpageAnalysis,
        conversationHistory,
        userQuery: 'Tell me about React components'
      }

      const response = await service.answerQuestion('Tell me about React components', context)

      expect(response.message).toBeTruthy()
      expect(response.confidence).toBeGreaterThan(0.5)
      expect(response.sources).toContain('Webpage content analysis')
    })

    it('should prioritize webpage content over conversation context', async () => {
      // Add potentially conflicting conversation history
      service.updateConversationHistory({
        id: 'assistant-1',
        role: 'assistant',
        content: 'This is about Python programming.',
        timestamp: new Date()
      })

      const conversationHistory = service.getConversationHistory()
      const context = {
        currentTab: null,
        webpageAnalysis: mockWebpageAnalysis,
        conversationHistory,
        userQuery: 'What programming language is this about?'
      }

      const response = await service.answerQuestion('What programming language is this about?', context)

      // Should prioritize webpage content (JavaScript) over conversation (Python)
      expect(response.message.toLowerCase()).toContain('javascript')
      expect(response.sources).toContain('Webpage content analysis')
    })

    it('should handle empty conversation history gracefully', async () => {
      const context = {
        currentTab: null,
        webpageAnalysis: mockWebpageAnalysis,
        conversationHistory: [],
        userQuery: 'What is this page about?'
      }

      const response = await service.answerQuestion('What is this page about?', context)

      expect(response.message).toBeTruthy()
      expect(response.confidence).toBeGreaterThan(0)
      expect(response.sources).toContain('Webpage headings and content')
    })
  })
})