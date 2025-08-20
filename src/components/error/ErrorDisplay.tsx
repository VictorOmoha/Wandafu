// User-friendly error display component

import React from 'react';
import styled from 'styled-components';
import { AppError, ErrorSeverity } from '../../types/errors';

interface ErrorDisplayProps {
  error: AppError | null;
  onRetry?: () => void;
  onReload?: () => void;
  onDismiss?: () => void;
  level?: 'global' | 'component' | 'feature';
  compact?: boolean;
}

const ErrorContainer = styled.div<{ severity: ErrorSeverity; compact?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: ${props => props.compact ? '16px' : '32px'};
  background: ${props => {
    switch (props.severity) {
      case ErrorSeverity.CRITICAL:
        return 'linear-gradient(135deg, #ff4757 0%, #ff3742 100%)';
      case ErrorSeverity.HIGH:
        return 'linear-gradient(135deg, #ff6b35 0%, #ff5722 100%)';
      case ErrorSeverity.MEDIUM:
        return 'linear-gradient(135deg, #ffa726 0%, #ff9800 100%)';
      case ErrorSeverity.LOW:
        return 'linear-gradient(135deg, #42a5f5 0%, #2196f3 100%)';
      default:
        return 'linear-gradient(135deg, #78909c 0%, #607d8b 100%)';
    }
  }};
  color: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  min-height: ${props => props.compact ? 'auto' : '200px'};
  max-width: 600px;
  margin: 0 auto;
`;

const ErrorIcon = styled.div<{ severity: ErrorSeverity }>`
  font-size: ${props => props.severity === ErrorSeverity.CRITICAL ? '64px' : '48px'};
  margin-bottom: 16px;
  opacity: 0.9;
`;

const ErrorTitle = styled.h2`
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 12px 0;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
`;

const ErrorMessage = styled.p`
  font-size: 16px;
  line-height: 1.5;
  margin: 0 0 24px 0;
  opacity: 0.9;
  max-width: 400px;
`;

const ErrorDetails = styled.details`
  margin-top: 16px;
  width: 100%;
  max-width: 500px;
`;

const ErrorSummary = styled.summary`
  cursor: pointer;
  font-size: 14px;
  opacity: 0.8;
  margin-bottom: 8px;
  
  &:hover {
    opacity: 1;
  }
`;

const ErrorCode = styled.pre`
  background: rgba(0, 0, 0, 0.2);
  padding: 12px;
  border-radius: 6px;
  font-size: 12px;
  text-align: left;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
`;

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' }>`
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  ${props => props.variant === 'primary' ? `
    background: rgba(255, 255, 255, 0.2);
    color: white;
    border: 1px solid rgba(255, 255, 255, 0.3);
    
    &:hover {
      background: rgba(255, 255, 255, 0.3);
      transform: translateY(-1px);
    }
  ` : `
    background: transparent;
    color: rgba(255, 255, 255, 0.8);
    border: 1px solid rgba(255, 255, 255, 0.3);
    
    &:hover {
      background: rgba(255, 255, 255, 0.1);
      color: white;
    }
  `}
  
  &:active {
    transform: translateY(0);
  }
`;

const CompactErrorContainer = styled.div<{ severity: ErrorSeverity }>`
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: ${props => {
    switch (props.severity) {
      case ErrorSeverity.CRITICAL:
        return 'rgba(255, 71, 87, 0.1)';
      case ErrorSeverity.HIGH:
        return 'rgba(255, 107, 53, 0.1)';
      case ErrorSeverity.MEDIUM:
        return 'rgba(255, 167, 38, 0.1)';
      case ErrorSeverity.LOW:
        return 'rgba(66, 165, 245, 0.1)';
      default:
        return 'rgba(120, 144, 156, 0.1)';
    }
  }};
  border-left: 4px solid ${props => {
    switch (props.severity) {
      case ErrorSeverity.CRITICAL:
        return '#ff4757';
      case ErrorSeverity.HIGH:
        return '#ff6b35';
      case ErrorSeverity.MEDIUM:
        return '#ffa726';
      case ErrorSeverity.LOW:
        return '#42a5f5';
      default:
        return '#78909c';
    }
  }};
  border-radius: 4px;
  margin: 8px 0;
`;

const CompactErrorMessage = styled.span`
  flex: 1;
  font-size: 14px;
  color: #333;
  margin-right: 12px;
`;

const CompactButtonGroup = styled.div`
  display: flex;
  gap: 8px;
`;

const CompactButton = styled.button`
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: white;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: #f5f5f5;
    border-color: #ccc;
  }
`;

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  error,
  onRetry,
  onReload,
  onDismiss,
  level = 'component',
  compact = false
}) => {
  if (!error) {
    return null;
  }

  const getErrorIcon = (severity: ErrorSeverity): string => {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
        return '💥';
      case ErrorSeverity.HIGH:
        return '⚠️';
      case ErrorSeverity.MEDIUM:
        return '⚡';
      case ErrorSeverity.LOW:
        return 'ℹ️';
      default:
        return '❓';
    }
  };

  const getErrorTitle = (severity: ErrorSeverity, level: string): string => {
    if (level === 'global') {
      return 'Application Error';
    }
    
    switch (severity) {
      case ErrorSeverity.CRITICAL:
        return 'Critical Error';
      case ErrorSeverity.HIGH:
        return 'Error Occurred';
      case ErrorSeverity.MEDIUM:
        return 'Something Went Wrong';
      case ErrorSeverity.LOW:
        return 'Minor Issue';
      default:
        return 'Unexpected Error';
    }
  };

  if (compact) {
    return (
      <CompactErrorContainer severity={error.severity}>
        <CompactErrorMessage>
          {getErrorIcon(error.severity)} {error.userMessage}
        </CompactErrorMessage>
        <CompactButtonGroup>
          {onRetry && error.retryable && (
            <CompactButton onClick={onRetry}>
              Retry
            </CompactButton>
          )}
          {onDismiss && (
            <CompactButton onClick={onDismiss}>
              Dismiss
            </CompactButton>
          )}
        </CompactButtonGroup>
      </CompactErrorContainer>
    );
  }

  return (
    <ErrorContainer severity={error.severity} compact={compact}>
      <ErrorIcon severity={error.severity}>
        {getErrorIcon(error.severity)}
      </ErrorIcon>
      
      <ErrorTitle>
        {getErrorTitle(error.severity, level)}
      </ErrorTitle>
      
      <ErrorMessage>
        {error.userMessage}
      </ErrorMessage>
      
      <ButtonGroup>
        {onRetry && error.retryable && (
          <ActionButton variant="primary" onClick={onRetry}>
            Try Again
          </ActionButton>
        )}
        
        {onReload && error.severity >= ErrorSeverity.HIGH && (
          <ActionButton variant="primary" onClick={onReload}>
            Reload Page
          </ActionButton>
        )}
        
        {onDismiss && error.severity <= ErrorSeverity.MEDIUM && (
          <ActionButton variant="secondary" onClick={onDismiss}>
            Dismiss
          </ActionButton>
        )}
      </ButtonGroup>
      
      {process.env.NODE_ENV === 'development' && (
        <ErrorDetails>
          <ErrorSummary>Technical Details</ErrorSummary>
          <ErrorCode>
            Error ID: {error.id}
            {'\n'}Category: {error.category}
            {'\n'}Severity: {error.severity}
            {'\n'}Technical Message: {error.technicalMessage}
            {'\n'}Timestamp: {error.context.timestamp.toISOString()}
            {error.stack && `\n\nStack Trace:\n${error.stack}`}
          </ErrorCode>
        </ErrorDetails>
      )}
    </ErrorContainer>
  );
};