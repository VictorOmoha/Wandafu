import { ChatMessage, WebpageAnalysis, Tab } from '../types'
import { contentAnalysisService, ContentStructure } from './ContentAnalysisService'

export interface ChatContext {
  currentTab: Tab | null
  webpageAnalysis: WebpageAnalysis | null
  conversationHistory: ChatMessage[]
  userQuery: string
}

export interface ChatResponse {
  message: string
  confidence: number
  sources: string[]
}

export class ChatAgentService {
  private conversationHistory: ChatMessage[] = []
  private currentWebpageAnalysis: WebpageAnalysis | null = null
  private currentTabContent: ContentStructure | null = null

  /**
   * Analyzes the current webpage and updates context
   */
  async analyzeCurrentWebpage(html: string, url: string): Promise<WebpageAnalysis> {
    try {
      // Extract content structure
      this.currentTabContent = contentAnalysisService.extractContent(html, url)
      
      // Perform analysis
      this.currentWebpageAnalysis = await contentAnalysisService.analyzeWebpage(html, url)
      
      return this.currentWebpageAnalysis
    } catch (error) {
      console.error('Error analyzing webpage for chat:', error)
      throw new Error('Failed to analyze webpage content')
    }
  }

  /**
   * Processes a user question and generates a response based on webpage content and conversation history
   */
  async answerQuestion(question: string, context?: ChatContext): Promise<ChatResponse> {
    try {
      // Use provided context or current state
      const webpageAnalysis = context?.webpageAnalysis || this.currentWebpageAnalysis
      const tabContent = this.currentTabContent
      const conversationHistory = context?.conversationHistory || this.conversationHistory

      if (!webpageAnalysis || !tabContent) {
        // Check if this is a follow-up question that might reference previous context
        if (conversationHistory.length > 0) {
          return this.handleFollowUpQuestion(question, conversationHistory)
        }
        
        return {
          message: "I don't have any webpage content to analyze. Please navigate to a webpage first.",
          confidence: 0,
          sources: []
        }
      }

      // Analyze the question to determine intent
      const questionIntent = this.analyzeQuestionIntent(question)
      
      // Check for conversation references (pronouns, "that", "it", etc.)
      const hasConversationReference = this.hasConversationReference(question, conversationHistory)
      
      // Generate response based on intent, content, and conversation context
      const response = this.generateContextualResponse(
        question, 
        questionIntent, 
        webpageAnalysis, 
        tabContent,
        hasConversationReference ? conversationHistory : []
      )
      
      return response
    } catch (error) {
      console.error('Error answering question:', error)
      return {
        message: "I'm sorry, I encountered an error while processing your question. Please try again.",
        confidence: 0,
        sources: []
      }
    }
  }

  /**
   * Generates a summary of the current webpage
   */
  async generateSummary(context?: ChatContext): Promise<ChatResponse> {
    const webpageAnalysis = context?.webpageAnalysis || this.currentWebpageAnalysis
    
    if (!webpageAnalysis) {
      return {
        message: "No webpage content available to summarize.",
        confidence: 0,
        sources: []
      }
    }

    return {
      message: webpageAnalysis.summary,
      confidence: 0.9,
      sources: ['Current webpage content']
    }
  }

  /**
   * Maintains conversation context across multiple interactions
   */
  updateConversationHistory(message: ChatMessage): void {
    this.conversationHistory.push(message)
    
    // Keep only last 20 messages to manage memory
    if (this.conversationHistory.length > 20) {
      this.conversationHistory = this.conversationHistory.slice(-20)
    }
  }

  /**
   * Gets the current conversation history
   */
  getConversationHistory(): ChatMessage[] {
    return [...this.conversationHistory]
  }

  /**
   * Clears the conversation history
   */
  clearConversationHistory(): void {
    this.conversationHistory = []
  }

  /**
   * Gets the current webpage analysis
   */
  getCurrentWebpageAnalysis(): WebpageAnalysis | null {
    return this.currentWebpageAnalysis
  }

  // Private helper methods

  private handleFollowUpQuestion(question: string, conversationHistory: ChatMessage[]): ChatResponse {
    // Look for context in recent conversation
    const recentMessages = conversationHistory.slice(-6) // Last 3 exchanges
    const contextClues = recentMessages
      .filter(msg => msg.role === 'assistant')
      .map(msg => msg.content)
      .join(' ')

    if (contextClues.length > 0) {
      return {
        message: `Based on our previous conversation: ${contextClues.substring(0, 200)}... However, I'd need current webpage content to provide more specific information.`,
        confidence: 0.4,
        sources: ['Previous conversation context']
      }
    }

    return {
      message: "I don't have current webpage content to analyze. Please navigate to a webpage, and I'll be able to help you better.",
      confidence: 0.2,
      sources: []
    }
  }

  private hasConversationReference(question: string, conversationHistory: ChatMessage[]): boolean {
    const referenceWords = ['that', 'it', 'this', 'they', 'them', 'those', 'these', 'what you said', 'mentioned', 'earlier']
    const questionLower = question.toLowerCase()
    
    return referenceWords.some(word => questionLower.includes(word)) && conversationHistory.length > 0
  }

  private analyzeQuestionIntent(question: string): string {
    const lowerQuestion = question.toLowerCase()
    
    if (lowerQuestion.includes('summary') || lowerQuestion.includes('summarize')) {
      return 'summary'
    }
    
    if (lowerQuestion.includes('what is') || lowerQuestion.includes('what are')) {
      return 'definition'
    }
    
    if (lowerQuestion.includes('how') || lowerQuestion.includes('explain')) {
      return 'explanation'
    }
    
    if (lowerQuestion.includes('why') || lowerQuestion.includes('reason')) {
      return 'reasoning'
    }
    
    if (lowerQuestion.includes('when') || lowerQuestion.includes('time')) {
      return 'temporal'
    }
    
    if (lowerQuestion.includes('where') || lowerQuestion.includes('location')) {
      return 'location'
    }
    
    if (lowerQuestion.includes('who') || lowerQuestion.includes('person')) {
      return 'person'
    }
    
    return 'general'
  }

  private generateContextualResponse(
    question: string,
    intent: string,
    analysis: WebpageAnalysis,
    content: ContentStructure,
    conversationHistory: ChatMessage[] = []
  ): ChatResponse {
    const questionLower = question.toLowerCase()
    
    switch (intent) {
      case 'summary':
        return {
          message: analysis.summary,
          confidence: 0.9,
          sources: ['Webpage content analysis']
        }
      
      case 'definition':
      case 'explanation':
        return this.findDefinitionOrExplanation(questionLower, content, conversationHistory)
      
      case 'general':
      default:
        return this.searchContentForAnswer(questionLower, content, analysis, conversationHistory)
    }
  }

  private findDefinitionOrExplanation(question: string, content: ContentStructure, conversationHistory: ChatMessage[] = []): ChatResponse {
    // Extract key terms from the question
    const keyTerms = question
      .replace(/what is|what are|explain|how does|how do/g, '')
      .trim()
      .split(/\s+/)
      .filter(term => term.length > 2)

    // Search in headings and paragraphs for relevant content
    const relevantContent: string[] = []
    
    // Check headings first
    content.headings.forEach(heading => {
      if (keyTerms.some(term => heading.toLowerCase().includes(term))) {
        relevantContent.push(heading)
      }
    })

    // Check paragraphs
    content.paragraphs.forEach(paragraph => {
      if (keyTerms.some(term => paragraph.toLowerCase().includes(term))) {
        relevantContent.push(paragraph.substring(0, 200) + '...')
      }
    })

    if (relevantContent.length > 0) {
      let response = `Based on the webpage content: ${relevantContent.slice(0, 2).join(' ')}`
      
      // Add conversation context if available
      if (conversationHistory.length > 0) {
        const recentContext = this.getRelevantConversationContext(keyTerms, conversationHistory)
        if (recentContext) {
          response += ` Additionally, from our conversation: ${recentContext}`
        }
      }
      
      return {
        message: response,
        confidence: 0.7,
        sources: ['Webpage headings and content', ...(conversationHistory.length > 0 ? ['Conversation context'] : [])]
      }
    }

    // Check conversation history for relevant information
    if (conversationHistory.length > 0) {
      const conversationContext = this.getRelevantConversationContext(keyTerms, conversationHistory)
      if (conversationContext) {
        return {
          message: `From our previous conversation: ${conversationContext}`,
          confidence: 0.5,
          sources: ['Previous conversation']
        }
      }
    }

    return {
      message: `I couldn't find specific information about "${keyTerms.join(' ')}" in the current webpage content or our conversation history.`,
      confidence: 0.3,
      sources: []
    }
  }

  private searchContentForAnswer(question: string, content: ContentStructure, analysis: WebpageAnalysis, conversationHistory: ChatMessage[] = []): ChatResponse {
    // Extract keywords from the question
    const questionWords = question
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)

    // Search for relevant content
    const relevantSections: string[] = []
    let confidence = 0.3

    // Check if question relates to main topics
    const topicMatches = analysis.keyTopics.filter(topic => 
      questionWords.some(word => topic.includes(word) || word.includes(topic))
    )

    if (topicMatches.length > 0) {
      confidence = 0.6
      relevantSections.push(`This page covers topics related to: ${topicMatches.join(', ')}.`)
    }

    // Search paragraphs for relevant content
    const matchingParagraphs = content.paragraphs.filter(paragraph =>
      questionWords.some(word => paragraph.toLowerCase().includes(word))
    )

    if (matchingParagraphs.length > 0) {
      confidence = Math.max(confidence, 0.5)
      relevantSections.push(matchingParagraphs[0].substring(0, 300) + '...')
    }

    // If no specific matches, provide general information
    if (relevantSections.length === 0) {
      // Check conversation history for context
      if (conversationHistory.length > 0) {
        const conversationContext = this.getRelevantConversationContext(questionWords, conversationHistory)
        if (conversationContext) {
          return {
            message: `While I don't see specific information about your question in the current webpage, from our conversation: ${conversationContext}. The current page summary: ${analysis.summary}`,
            confidence: 0.4,
            sources: ['Previous conversation', 'General webpage summary']
          }
        }
      }
      
      return {
        message: `I don't see specific information about your question in the current webpage. However, ${analysis.summary}`,
        confidence: 0.3,
        sources: ['General webpage summary']
      }
    }

    return {
      message: relevantSections.join(' '),
      confidence,
      sources: ['Webpage content analysis']
    }
  }

  private getRelevantConversationContext(keywords: string[], conversationHistory: ChatMessage[]): string | null {
    // Look through recent assistant messages for relevant context
    const recentAssistantMessages = conversationHistory
      .filter(msg => msg.role === 'assistant')
      .slice(-3) // Last 3 assistant responses
      .reverse() // Most recent first

    for (const message of recentAssistantMessages) {
      const messageContent = message.content.toLowerCase()
      if (keywords.some(keyword => messageContent.includes(keyword))) {
        return message.content.substring(0, 150) + '...'
      }
    }

    return null
  }
}

export const chatAgentService = new ChatAgentService()