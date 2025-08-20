import { WebpageAnalysis } from '../types'

export interface ContentStructure {
  headings: string[]
  paragraphs: string[]
  links: { text: string; url: string }[]
  images: { alt: string; src: string }[]
  metadata: {
    title: string
    description: string
    keywords: string[]
  }
}

export interface TextAnalysisResult {
  wordCount: number
  readingTime: number
  keyPhrases: string[]
  sentiment: 'positive' | 'negative' | 'neutral'
  topics: string[]
}

export class ContentAnalysisService {
  /**
   * Extracts structured content from HTML
   */
  extractContent(html: string, url: string): ContentStructure {
    // Create a DOM parser to analyze the HTML
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')

    // Extract headings
    const headings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'))
      .map(h => h.textContent?.trim() || '')
      .filter(text => text.length > 0)

    // Extract paragraphs
    const paragraphs = Array.from(doc.querySelectorAll('p'))
      .map(p => p.textContent?.trim() || '')
      .filter(text => text.length > 20) // Filter out very short paragraphs

    // Extract links
    const links = Array.from(doc.querySelectorAll('a[href]'))
      .map(a => ({
        text: a.textContent?.trim() || '',
        url: this.resolveUrl(a.getAttribute('href') || '', url)
      }))
      .filter(link => link.text.length > 0)

    // Extract images
    const images = Array.from(doc.querySelectorAll('img[src]'))
      .map(img => ({
        alt: img.getAttribute('alt') || '',
        src: this.resolveUrl(img.getAttribute('src') || '', url)
      }))

    // Extract metadata
    const title = doc.querySelector('title')?.textContent?.trim() || ''
    const description = doc.querySelector('meta[name="description"]')?.getAttribute('content') || ''
    const keywordsContent = doc.querySelector('meta[name="keywords"]')?.getAttribute('content') || ''
    const keywords = keywordsContent.split(',').map(k => k.trim()).filter(k => k.length > 0)

    return {
      headings,
      paragraphs,
      links,
      images,
      metadata: {
        title,
        description,
        keywords
      }
    }
  }

  /**
   * Analyzes text content for insights
   */
  analyzeText(content: ContentStructure): TextAnalysisResult {
    const allText = [
      content.metadata.title,
      content.metadata.description,
      ...content.headings,
      ...content.paragraphs
    ].join(' ')

    const wordCount = this.countWords(allText)
    const readingTime = this.calculateReadingTime(wordCount)
    const keyPhrases = this.extractKeyPhrases(allText)
    const sentiment = this.analyzeSentiment(allText)
    const topics = this.extractTopics(content)

    return {
      wordCount,
      readingTime,
      keyPhrases,
      sentiment,
      topics
    }
  }

  /**
   * Generates a summary of the webpage content
   */
  generateSummary(content: ContentStructure, analysis: TextAnalysisResult): string {
    const { metadata, headings, paragraphs } = content
    const { topics, keyPhrases } = analysis

    // Start with title and description if available
    let summary = ''
    
    if (metadata.title) {
      summary += `This page titled "${metadata.title}" `
    }

    if (metadata.description) {
      summary += `${metadata.description} `
    }

    // Add main topics
    if (topics.length > 0) {
      summary += `The main topics covered include: ${topics.slice(0, 3).join(', ')}. `
    }

    // Add key information from headings
    if (headings.length > 0) {
      const mainHeadings = headings.slice(0, 3)
      summary += `Key sections discuss: ${mainHeadings.join(', ')}. `
    }

    // Add reading time
    summary += `This content has approximately ${analysis.wordCount} words and takes about ${analysis.readingTime} minutes to read.`

    return summary.trim()
  }

  /**
   * Main analysis method that combines all analysis steps
   */
  async analyzeWebpage(html: string, url: string): Promise<WebpageAnalysis> {
    try {
      const content = this.extractContent(html, url)
      const textAnalysis = this.analyzeText(content)
      const summary = this.generateSummary(content, textAnalysis)

      return {
        summary,
        keyTopics: textAnalysis.topics,
        sentiment: textAnalysis.sentiment,
        readingTime: textAnalysis.readingTime
      }
    } catch (error) {
      console.error('Error analyzing webpage:', error)
      return {
        summary: 'Unable to analyze webpage content.',
        keyTopics: [],
        sentiment: 'neutral',
        readingTime: 0
      }
    }
  }

  // Private helper methods

  private resolveUrl(href: string, baseUrl: string): string {
    try {
      return new URL(href, baseUrl).href
    } catch {
      return href
    }
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length
  }

  private calculateReadingTime(wordCount: number): number {
    // Average reading speed is 200-250 words per minute
    const wordsPerMinute = 225
    return Math.ceil(wordCount / wordsPerMinute)
  }

  private extractKeyPhrases(text: string): string[] {
    // Simple key phrase extraction based on word frequency
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3)

    const wordFreq: Record<string, number> = {}
    words.forEach(word => {
      wordFreq[word] = (wordFreq[word] || 0) + 1
    })

    // Get top frequent words as key phrases
    return Object.entries(wordFreq)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word)
  }

  private analyzeSentiment(text: string): 'positive' | 'negative' | 'neutral' {
    // Simple sentiment analysis based on positive/negative word lists
    const positiveWords = [
      'good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic',
      'love', 'like', 'enjoy', 'happy', 'pleased', 'satisfied', 'success',
      'best', 'perfect', 'awesome', 'brilliant', 'outstanding'
    ]

    const negativeWords = [
      'bad', 'terrible', 'awful', 'horrible', 'hate', 'dislike',
      'angry', 'sad', 'disappointed', 'frustrated', 'problem', 'issue',
      'error', 'fail', 'worst', 'poor', 'difficult', 'hard'
    ]

    const words = text.toLowerCase().split(/\s+/)
    let positiveCount = 0
    let negativeCount = 0

    words.forEach(word => {
      if (positiveWords.includes(word)) positiveCount++
      if (negativeWords.includes(word)) negativeCount++
    })

    const threshold = 2
    if (positiveCount > negativeCount + threshold) return 'positive'
    if (negativeCount > positiveCount + threshold) return 'negative'
    return 'neutral'
  }

  private extractTopics(content: ContentStructure): string[] {
    // Extract topics from headings, keywords, and frequent terms
    const topics = new Set<string>()

    // Add keywords from metadata
    content.metadata.keywords.forEach(keyword => {
      if (keyword.length > 2) topics.add(keyword.toLowerCase())
    })

    // Extract topics from headings
    content.headings.forEach(heading => {
      const words = heading.toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 3)
      
      words.forEach(word => topics.add(word))
    })

    // Limit to most relevant topics
    return Array.from(topics).slice(0, 8)
  }
}

export const contentAnalysisService = new ContentAnalysisService()