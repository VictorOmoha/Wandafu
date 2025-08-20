import { describe, it, expect, beforeEach } from 'vitest'
import { ContentAnalysisService } from '../services/ContentAnalysisService'

describe('ContentAnalysisService', () => {
  let service: ContentAnalysisService
  const mockUrl = 'https://example.com/test-page'

  beforeEach(() => {
    service = new ContentAnalysisService()
  })

  describe('extractContent', () => {
    it('should extract headings from HTML', () => {
      const html = `
        <html>
          <head><title>Test Page</title></head>
          <body>
            <h1>Main Heading</h1>
            <h2>Sub Heading</h2>
            <h3>Sub Sub Heading</h3>
          </body>
        </html>
      `

      const result = service.extractContent(html, mockUrl)

      expect(result.headings).toEqual([
        'Main Heading',
        'Sub Heading',
        'Sub Sub Heading'
      ])
    })

    it('should extract paragraphs from HTML', () => {
      const html = `
        <html>
          <body>
            <p>This is a long paragraph with enough content to be included in the analysis.</p>
            <p>Another substantial paragraph with meaningful content for testing purposes.</p>
            <p>Short</p>
          </body>
        </html>
      `

      const result = service.extractContent(html, mockUrl)

      expect(result.paragraphs).toHaveLength(2)
      expect(result.paragraphs[0]).toContain('This is a long paragraph')
      expect(result.paragraphs[1]).toContain('Another substantial paragraph')
    })

    it('should extract links with resolved URLs', () => {
      const html = `
        <html>
          <body>
            <a href="/relative-link">Relative Link</a>
            <a href="https://external.com">External Link</a>
            <a href="#anchor">Anchor Link</a>
          </body>
        </html>
      `

      const result = service.extractContent(html, mockUrl)

      expect(result.links).toHaveLength(3)
      expect(result.links[0]).toEqual({
        text: 'Relative Link',
        url: 'https://example.com/relative-link'
      })
      expect(result.links[1]).toEqual({
        text: 'External Link',
        url: 'https://external.com'
      })
      expect(result.links[2]).toEqual({
        text: 'Anchor Link',
        url: 'https://example.com/test-page#anchor'
      })
    })

    it('should extract images with resolved URLs', () => {
      const html = `
        <html>
          <body>
            <img src="/image1.jpg" alt="Image 1" />
            <img src="https://external.com/image2.jpg" alt="Image 2" />
            <img src="image3.jpg" />
          </body>
        </html>
      `

      const result = service.extractContent(html, mockUrl)

      expect(result.images).toHaveLength(3)
      expect(result.images[0]).toEqual({
        alt: 'Image 1',
        src: 'https://example.com/image1.jpg'
      })
      expect(result.images[1]).toEqual({
        alt: 'Image 2',
        src: 'https://external.com/image2.jpg'
      })
      expect(result.images[2]).toEqual({
        alt: '',
        src: 'https://example.com/image3.jpg'
      })
    })

    it('should extract metadata from HTML', () => {
      const html = `
        <html>
          <head>
            <title>Test Page Title</title>
            <meta name="description" content="This is a test page description" />
            <meta name="keywords" content="test, page, keywords, analysis" />
          </head>
          <body></body>
        </html>
      `

      const result = service.extractContent(html, mockUrl)

      expect(result.metadata.title).toBe('Test Page Title')
      expect(result.metadata.description).toBe('This is a test page description')
      expect(result.metadata.keywords).toEqual(['test', 'page', 'keywords', 'analysis'])
    })
  })

  describe('analyzeText', () => {
    it('should calculate word count correctly', () => {
      const content = {
        headings: ['Test Heading'],
        paragraphs: ['This is a test paragraph with ten words total.'],
        links: [],
        images: [],
        metadata: {
          title: 'Test Title',
          description: 'Test description with words',
          keywords: []
        }
      }

      const result = service.analyzeText(content)

      expect(result.wordCount).toBe(17) // Title(2) + Description(4) + Heading(2) + Paragraph(9)
    })

    it('should calculate reading time correctly', () => {
      const content = {
        headings: [],
        paragraphs: [Array(225).fill('word').join(' ')], // 225 words = 1 minute
        links: [],
        images: [],
        metadata: {
          title: '',
          description: '',
          keywords: []
        }
      }

      const result = service.analyzeText(content)

      expect(result.readingTime).toBe(1)
    })

    it('should extract key phrases', () => {
      const content = {
        headings: ['JavaScript Programming'],
        paragraphs: ['JavaScript is a programming language. Programming with JavaScript is fun.'],
        links: [],
        images: [],
        metadata: {
          title: 'JavaScript Guide',
          description: 'Learn JavaScript programming',
          keywords: []
        }
      }

      const result = service.analyzeText(content)

      expect(result.keyPhrases).toContain('javascript')
      expect(result.keyPhrases).toContain('programming')
    })

    it('should analyze sentiment correctly', () => {
      const positiveContent = {
        headings: ['Amazing Results'],
        paragraphs: ['This is excellent and wonderful. Great success and fantastic outcomes.'],
        links: [],
        images: [],
        metadata: { title: 'Great News', description: 'Awesome content', keywords: [] }
      }

      const negativeContent = {
        headings: ['Terrible Problems'],
        paragraphs: ['This is awful and horrible. Bad results and terrible outcomes.'],
        links: [],
        images: [],
        metadata: { title: 'Bad News', description: 'Disappointing content', keywords: [] }
      }

      const neutralContent = {
        headings: ['Regular Information'],
        paragraphs: ['This is standard information about the topic.'],
        links: [],
        images: [],
        metadata: { title: 'Information', description: 'Standard content', keywords: [] }
      }

      expect(service.analyzeText(positiveContent).sentiment).toBe('positive')
      expect(service.analyzeText(negativeContent).sentiment).toBe('negative')
      expect(service.analyzeText(neutralContent).sentiment).toBe('neutral')
    })

    it('should extract topics from content', () => {
      const content = {
        headings: ['Machine Learning Algorithms', 'Data Science Methods'],
        paragraphs: ['Content about artificial intelligence and data analysis.'],
        links: [],
        images: [],
        metadata: {
          title: 'AI Guide',
          description: 'Learn about AI',
          keywords: ['artificial intelligence', 'machine learning', 'data science']
        }
      }

      const result = service.analyzeText(content)

      expect(result.topics).toContain('artificial intelligence')
      expect(result.topics).toContain('machine learning')
      expect(result.topics).toContain('data science')
    })
  })

  describe('generateSummary', () => {
    it('should generate a comprehensive summary', () => {
      const content = {
        headings: ['Introduction to AI', 'Machine Learning Basics'],
        paragraphs: ['AI is transforming technology.', 'Machine learning enables computers to learn.'],
        links: [],
        images: [],
        metadata: {
          title: 'AI Guide',
          description: 'Complete guide to artificial intelligence',
          keywords: ['AI', 'machine learning']
        }
      }

      const analysis = {
        wordCount: 50,
        readingTime: 1,
        keyPhrases: ['artificial', 'intelligence', 'machine', 'learning'],
        sentiment: 'neutral' as const,
        topics: ['artificial intelligence', 'machine learning', 'technology']
      }

      const summary = service.generateSummary(content, analysis)

      expect(summary).toContain('AI Guide')
      expect(summary).toContain('Complete guide to artificial intelligence')
      expect(summary).toContain('artificial intelligence, machine learning, technology')
      expect(summary).toContain('Introduction to AI, Machine Learning Basics')
      expect(summary).toContain('50 words')
      expect(summary).toContain('1 minutes')
    })
  })

  describe('analyzeWebpage', () => {
    it('should perform complete webpage analysis', async () => {
      const html = `
        <html>
          <head>
            <title>Complete Test Page</title>
            <meta name="description" content="A comprehensive test page for analysis" />
            <meta name="keywords" content="test, analysis, webpage" />
          </head>
          <body>
            <h1>Main Topic: Web Analysis</h1>
            <h2>Content Analysis Methods</h2>
            <p>This is a comprehensive paragraph about web content analysis techniques and methodologies used in modern applications.</p>
            <p>Another detailed paragraph discussing the importance of content extraction and text processing in web applications.</p>
            <a href="/related-page">Related Information</a>
            <img src="/diagram.jpg" alt="Analysis Diagram" />
          </body>
        </html>
      `

      const result = await service.analyzeWebpage(html, mockUrl)

      expect(result.summary).toBeTruthy()
      expect(result.summary).toContain('Complete Test Page')
      expect(result.keyTopics).toBeInstanceOf(Array)
      expect(result.keyTopics.length).toBeGreaterThan(0)
      expect(result.sentiment).toMatch(/positive|negative|neutral/)
      expect(result.readingTime).toBeGreaterThan(0)
    })

    it('should handle malformed HTML gracefully', async () => {
      const malformedHtml = '<html><body><h1>Broken HTML<p>Missing closing tags'

      const result = await service.analyzeWebpage(malformedHtml, mockUrl)

      expect(result.summary).toBeTruthy()
      expect(result.keyTopics).toBeInstanceOf(Array)
      expect(result.sentiment).toMatch(/positive|negative|neutral/)
      expect(result.readingTime).toBeGreaterThanOrEqual(0)
    })

    it('should handle empty HTML', async () => {
      const emptyHtml = '<html><head></head><body></body></html>'

      const result = await service.analyzeWebpage(emptyHtml, mockUrl)

      expect(result.summary).toBeTruthy()
      expect(result.keyTopics).toBeInstanceOf(Array)
      expect(result.sentiment).toBe('neutral')
      expect(result.readingTime).toBe(0)
    })

    it('should handle analysis errors gracefully', async () => {
      // Test with invalid input that might cause errors
      const result = await service.analyzeWebpage('', '')

      expect(result.summary).toContain('approximately 0 words')
      expect(result.keyTopics).toEqual([])
      expect(result.sentiment).toBe('neutral')
      expect(result.readingTime).toBe(0)
    })
  })
})