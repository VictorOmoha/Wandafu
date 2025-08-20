import { GeneratedContent, ContentType, DesignStyle, GameParameters, OfflineFallback } from '../types/ai';

export class OfflineFallbackService {
  private templates: Map<ContentType, OfflineFallback[]> = new Map();

  constructor() {
    this.initializeTemplates();
  }

  private initializeTemplates(): void {
    // Website templates
    this.templates.set('website', [
      {
        type: 'website',
        template: this.getBasicWebsiteTemplate(),
        customizable: true
      }
    ]);

    // Game templates
    this.templates.set('game', [
      {
        type: 'game',
        template: this.getBasicGameTemplate(),
        customizable: true
      }
    ]);

    // Component templates
    this.templates.set('component', [
      {
        type: 'component',
        template: this.getBasicComponentTemplate(),
        customizable: true
      }
    ]);
  }

  generateOfflineWebsite(prompt: string, style: DesignStyle): GeneratedContent {
    const template = this.templates.get('website')?.[0];
    if (!template) {
      throw new Error('No offline website template available');
    }

    const customizedContent = this.customizeWebsiteTemplate(template.template, prompt, style);
    
    return {
      id: `offline-website-${Date.now()}`,
      type: 'website',
      content: customizedContent.html,
      styles: customizedContent.css,
      scripts: customizedContent.js,
      metadata: {
        title: this.extractTitleFromPrompt(prompt) || 'Offline Generated Website',
        description: 'Generated using offline templates',
        createdAt: new Date(),
        tags: ['offline', 'template']
      }
    };
  }

  generateOfflineGame(gameType: string, parameters: GameParameters): GeneratedContent {
    const template = this.templates.get('game')?.[0];
    if (!template) {
      throw new Error('No offline game template available');
    }

    const customizedContent = this.customizeGameTemplate(template.template, gameType, parameters);
    
    return {
      id: `offline-game-${Date.now()}`,
      type: 'game',
      content: customizedContent.html,
      styles: customizedContent.css,
      scripts: customizedContent.js,
      metadata: {
        title: `${gameType} Game (Offline)`,
        description: 'Generated using offline game templates',
        createdAt: new Date(),
        tags: ['offline', 'game', gameType]
      }
    };
  }

  generateOfflineContent(type: ContentType, specifications: any): GeneratedContent {
    const template = this.templates.get(type)?.[0];
    if (!template) {
      throw new Error(`No offline template available for type: ${type}`);
    }

    return {
      id: `offline-${type}-${Date.now()}`,
      type,
      content: template.template,
      metadata: {
        title: `Offline ${type}`,
        description: 'Generated using offline templates',
        createdAt: new Date(),
        tags: ['offline', type]
      }
    };
  }

  private customizeWebsiteTemplate(template: string, prompt: string, style: DesignStyle): {
    html: string;
    css: string;
    js: string;
  } {
    const title = this.extractTitleFromPrompt(prompt) || 'My Website';
    const content = this.extractContentFromPrompt(prompt) || 'Welcome to my website!';
    
    const html = template
      .replace('{{TITLE}}', title)
      .replace('{{CONTENT}}', content)
      .replace('{{THEME}}', style.theme);

    const css = this.generateStylesForTheme(style);
    const js = this.generateBasicInteractivity();

    return { html, css, js };
  }

  private customizeGameTemplate(template: string, gameType: string, parameters: GameParameters): {
    html: string;
    css: string;
    js: string;
  } {
    const html = template
      .replace('{{GAME_TYPE}}', gameType)
      .replace('{{DIFFICULTY}}', parameters.difficulty)
      .replace('{{CONTROLS}}', parameters.controls);

    const css = this.generateGameStyles(parameters);
    const js = this.generateGameLogic(gameType, parameters);

    return { html, css, js };
  }

  private getBasicWebsiteTemplate(): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{TITLE}}</title>
    <style id="generated-styles"></style>
</head>
<body class="{{THEME}}">
    <header>
        <h1>{{TITLE}}</h1>
        <nav>
            <ul>
                <li><a href="#home">Home</a></li>
                <li><a href="#about">About</a></li>
                <li><a href="#contact">Contact</a></li>
            </ul>
        </nav>
    </header>
    <main>
        <section id="home">
            <h2>Welcome</h2>
            <p>{{CONTENT}}</p>
        </section>
        <section id="about">
            <h2>About</h2>
            <p>This website was generated offline using AI Browser templates.</p>
        </section>
        <section id="contact">
            <h2>Contact</h2>
            <p>Get in touch with us!</p>
        </section>
    </main>
    <footer>
        <p>&copy; 2024 Generated Website. Created with AI Browser.</p>
    </footer>
    <script id="generated-scripts"></script>
</body>
</html>`;
  }

  private getBasicGameTemplate(): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{GAME_TYPE}} Game</title>
    <style id="game-styles"></style>
</head>
<body>
    <div id="game-container">
        <header>
            <h1>{{GAME_TYPE}} Game</h1>
            <div id="game-info">
                <span>Difficulty: {{DIFFICULTY}}</span>
                <span>Controls: {{CONTROLS}}</span>
            </div>
        </header>
        <div id="game-area">
            <canvas id="game-canvas" width="800" height="600"></canvas>
        </div>
        <div id="game-controls">
            <button id="start-btn">Start Game</button>
            <button id="pause-btn">Pause</button>
            <button id="reset-btn">Reset</button>
        </div>
        <div id="score">Score: <span id="score-value">0</span></div>
    </div>
    <script id="game-logic"></script>
</body>
</html>`;
  }

  private getBasicComponentTemplate(): string {
    return `
<div class="generated-component">
    <h3>Generated Component</h3>
    <p>This is a basic component template generated offline.</p>
    <button onclick="handleClick()">Click Me</button>
</div>

<style>
.generated-component {
    padding: 20px;
    border: 1px solid #ccc;
    border-radius: 8px;
    margin: 10px;
}
</style>

<script>
function handleClick() {
    alert('Component clicked!');
}
</script>`;
  }

  private generateStylesForTheme(style: DesignStyle): string {
    const baseStyles = `
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; line-height: 1.6; }
      header { padding: 1rem; }
      nav ul { list-style: none; display: flex; gap: 1rem; }
      nav a { text-decoration: none; }
      main { padding: 2rem; }
      section { margin-bottom: 2rem; }
      footer { padding: 1rem; text-align: center; }
    `;

    const themeStyles = {
      modern: `
        body { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; }
        header { background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); }
        nav a { color: white; }
      `,
      classic: `
        body { background: #f4f4f4; color: #333; }
        header { background: #333; color: white; }
        nav a { color: white; }
      `,
      minimal: `
        body { background: white; color: #333; }
        header { border-bottom: 1px solid #eee; }
        nav a { color: #666; }
      `,
      futuristic: `
        body { background: #0a0a0a; color: #00ff00; font-family: 'Courier New', monospace; }
        header { background: #111; border: 1px solid #00ff00; }
        nav a { color: #00ff00; }
      `,
      retro: `
        body { background: #ff6b6b; color: #fff; font-family: 'Comic Sans MS', cursive; }
        header { background: #4ecdc4; }
        nav a { color: white; }
      `
    };

    return baseStyles + (themeStyles[style.theme] || themeStyles.modern);
  }

  private generateGameStyles(parameters: GameParameters): string {
    return `
      body { margin: 0; padding: 0; background: #222; color: white; font-family: Arial, sans-serif; }
      #game-container { max-width: 1000px; margin: 0 auto; padding: 20px; }
      header { text-align: center; margin-bottom: 20px; }
      #game-info { display: flex; justify-content: space-between; margin-top: 10px; }
      #game-area { text-align: center; margin: 20px 0; }
      #game-canvas { border: 2px solid #fff; background: #000; }
      #game-controls { text-align: center; margin: 20px 0; }
      button { padding: 10px 20px; margin: 0 10px; font-size: 16px; }
      #score { text-align: center; font-size: 24px; font-weight: bold; }
    `;
  }

  private generateGameLogic(gameType: string, parameters: GameParameters): string {
    return `
      const canvas = document.getElementById('game-canvas');
      const ctx = canvas.getContext('2d');
      let gameRunning = false;
      let score = 0;

      function startGame() {
        gameRunning = true;
        gameLoop();
      }

      function pauseGame() {
        gameRunning = false;
      }

      function resetGame() {
        gameRunning = false;
        score = 0;
        updateScore();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      function gameLoop() {
        if (!gameRunning) return;
        
        // Basic game loop
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw simple placeholder content
        ctx.fillStyle = 'white';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('${gameType} Game Running...', canvas.width/2, canvas.height/2);
        
        requestAnimationFrame(gameLoop);
      }

      function updateScore() {
        document.getElementById('score-value').textContent = score;
      }

      // Event listeners
      document.getElementById('start-btn').addEventListener('click', startGame);
      document.getElementById('pause-btn').addEventListener('click', pauseGame);
      document.getElementById('reset-btn').addEventListener('click', resetGame);

      // Initialize
      updateScore();
    `;
  }

  private generateBasicInteractivity(): string {
    return `
      // Basic smooth scrolling
      document.querySelectorAll('nav a').forEach(link => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const target = document.querySelector(link.getAttribute('href'));
          if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
          }
        });
      });

      // Simple fade-in animation
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
          }
        });
      });

      document.querySelectorAll('section').forEach(section => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'opacity 0.6s, transform 0.6s';
        observer.observe(section);
      });
    `;
  }

  private extractTitleFromPrompt(prompt: string): string | null {
    const titleMatch = prompt.match(/title[:\s]+([^.!?]+)/i);
    return titleMatch ? titleMatch[1].trim() : null;
  }

  private extractContentFromPrompt(prompt: string): string | null {
    // Simple content extraction - in a real implementation this would be more sophisticated
    const sentences = prompt.split(/[.!?]+/).filter(s => s.trim().length > 10);
    return sentences.length > 0 ? sentences[0].trim() : null;
  }

  isAvailable(): boolean {
    return true; // Offline templates are always available
  }

  getAvailableTemplates(type: ContentType): OfflineFallback[] {
    return this.templates.get(type) || [];
  }
}