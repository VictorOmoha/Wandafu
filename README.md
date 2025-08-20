# AI Browser

A modern, AI-powered browser application built with Electron, React, and TypeScript.

## Features

- 🌐 **Native Web Browsing** - Full website support using Electron's webview
- 🤖 **AI Integration** - Chat, automation, and content generation capabilities
- 📱 **Modern UI** - Clean, responsive interface with tab management
- 🔧 **Developer Tools** - Built-in debugging and development features
- 📸 **Screenshots** - Capture and manage webpage screenshots
- 🎥 **Video Pop-out** - Detach videos to separate windows
- ⚡ **Performance** - Optimized for speed and resource management
- 🎨 **Customizable** - Themes, settings, and user preferences
- 🔒 **Secure** - Built with security best practices

## Tech Stack

- **Frontend**: React 18, TypeScript, Styled Components
- **Backend**: Electron, Node.js
- **State Management**: Redux Toolkit
- **Build Tools**: Vite, ESBuild
- **Testing**: Vitest, React Testing Library

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Git

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/ai-browser.git
cd ai-browser
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

This will start both the React development server and the Electron application.

### Available Scripts

- `npm run dev` - Start development mode (React + Electron)
- `npm run build` - Build the application for production
- `npm run test` - Run the test suite
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking

## Project Structure

```
src/
├── components/          # React components
│   ├── browser/        # Browser-specific components (WebView, TabManager)
│   ├── ai/            # AI interface components
│   ├── layout/        # Layout and UI components
│   └── ...
├── services/          # Business logic and services
├── store/            # Redux store and slices
├── types/            # TypeScript type definitions
├── styles/           # Global styles and themes
└── utils/            # Utility functions
```

## Key Components

### Browser Engine
- **WebView**: Native website rendering using Electron's webview tag
- **TabManager**: Multi-tab browsing with Redux state management
- **Navigation**: URL handling, search, and browser controls

### AI Features
- **Chat Interface**: Conversational AI for web assistance
- **Do Agent**: Automated task execution and browser automation
- **Make Agent**: Content generation and website creation

### Media Features
- **Screenshot Service**: Capture, organize, and export screenshots
- **Video Detection**: Automatic video detection and pop-out functionality
- **Media Management**: Gallery and organization tools

## Development

### Architecture

The application follows a modular architecture with clear separation of concerns:

- **Main Process** (`src/main.ts`): Electron main process handling window management and system integration
- **Renderer Process** (`src/App.tsx`): React application running in the browser window
- **Preload Script** (`src/preload.ts`): Secure communication bridge between main and renderer
- **Services**: Business logic abstracted into reusable services
- **Components**: Reusable UI components with TypeScript interfaces

### State Management

Uses Redux Toolkit for predictable state management:
- `tabsSlice`: Browser tab state and operations
- `uiSlice`: UI state and preferences
- `aiSlice`: AI service state and responses

### Testing

Comprehensive testing setup with:
- Unit tests for components and services
- Integration tests for workflows
- E2E tests for critical user paths

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Built with [Electron](https://electronjs.org/)
- UI powered by [React](https://reactjs.org/)
- Styled with [Styled Components](https://styled-components.com/)
- State management by [Redux Toolkit](https://redux-toolkit.js.org/)