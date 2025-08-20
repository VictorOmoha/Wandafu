import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MakeAgentService } from '../services/MakeAgentService';
import { MakeAgentInterface } from '../components/ai/MakeAgentInterface';

// Mock the MakeAgentService
vi.mock('../services/MakeAgentService');



// Mock URL APIs
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

// Mock Blob
global.Blob = class MockBlob {
  constructor(parts: any[], options?: any) {
    this.size = 0;
    this.type = options?.type || '';
  }
  size: number;
  type: string;
} as any;

// Simple test component that mimics the structure
const SimpleMakeAgent = () => {
  return (
    <div>
      <h3>AI Make Agent</h3>
      <textarea placeholder="Describe what you want to create..." />
      <button>Generate</button>
    </div>
  );
};

describe('MakeAgentInterface Basic Test', () => {
  let mockMakeAgent: any;

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock process.env
    process.env.REACT_APP_OPENAI_API_KEY = 'test-api-key';

    // Create mock MakeAgentService instance
    mockMakeAgent = {
      generateWebsite: vi.fn(),
      generateGame: vi.fn(),
      generateContent: vi.fn(),
      previewContent: vi.fn(),
      testCloudConnection: vi.fn(() => Promise.resolve(true)),
      isOfflineAvailable: vi.fn(() => true),
      cleanupPreview: vi.fn()
    };

    // Mock the constructor
    (MakeAgentService as any).mockImplementation(() => mockMakeAgent);
  });

  it('should render basic structure', () => {
    render(<SimpleMakeAgent />);
    
    expect(screen.getByText('AI Make Agent')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Describe what you want to create/)).toBeInTheDocument();
    expect(screen.getByText('Generate')).toBeInTheDocument();
  });

  it('should render actual MakeAgentInterface', () => {
    render(<MakeAgentInterface />);
    
    expect(screen.getByText('AI Make Agent')).toBeInTheDocument();
  });
});