// Toast-style error notification component

import React, { useState, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { AppError, ErrorSeverity } from '../../types/errors';

interface ErrorNotificationProps {
  error: AppError;
  onDismiss: () => void;
  onRetry?: () => void;
  autoHide?: boolean;
  duration?: number;
}

const slideIn = keyframes`
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
`;

const slideOut = keyframes`
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(100%);
    opacity: 0;
  }
`;

const NotificationContainer = styled.div<{ severity: ErrorSeverity; isExiting: boolean }>`
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 10000;
  max-width: 400px;
  min-width: 300px;
  padding: 16px;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  animation: ${props => props.isExiting ? slideOut : slideIn} 0.3s ease-out;
  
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
`;

const NotificationHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
`;

const NotificationTitle = styled.div`
  display: flex;
  align-items: center;
  font-weight: 600;
  font-size: 14px;
`;

const NotificationIcon = styled.span`
  margin-right: 8px;
  font-size: 16px;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  font-size: 18px;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background-color 0.2s ease;
  
  &:hover {
    background-color: rgba(255, 255, 255, 0.2);
  }
`;

const NotificationMessage = styled.div`
  font-size: 13px;
  line-height: 1.4;
  margin-bottom: 12px;
  opacity: 0.95;
`;

const NotificationActions = styled.div`
  display: flex;
  gap: 8px;
  justify-content: flex-end;
`;

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' }>`
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  ${props => props.variant === 'primary' ? `
    background: rgba(255, 255, 255, 0.2);
    color: white;
    border: 1px solid rgba(255, 255, 255, 0.3);
    
    &:hover {
      background: rgba(255, 255, 255, 0.3);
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
`;

const ProgressBar = styled.div<{ duration: number }>`
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 0 0 8px 8px;
  animation: shrink ${props => props.duration}ms linear;
  
  @keyframes shrink {
    from {
      width: 100%;
    }
    to {
      width: 0%;
    }
  }
`;

export const ErrorNotification: React.FC<ErrorNotificationProps> = ({
  error,
  onDismiss,
  onRetry,
  autoHide = true,
  duration = 5000
}) => {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (autoHide && error.severity <= ErrorSeverity.MEDIUM) {
      const timer = setTimeout(() => {
        handleDismiss();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [autoHide, duration, error.severity]);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => {
      onDismiss();
    }, 300);
  };

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    }
    handleDismiss();
  };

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

  const getErrorTitle = (severity: ErrorSeverity): string => {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
        return 'Critical Error';
      case ErrorSeverity.HIGH:
        return 'Error';
      case ErrorSeverity.MEDIUM:
        return 'Warning';
      case ErrorSeverity.LOW:
        return 'Info';
      default:
        return 'Notification';
    }
  };

  return (
    <NotificationContainer severity={error.severity} isExiting={isExiting}>
      <NotificationHeader>
        <NotificationTitle>
          <NotificationIcon>
            {getErrorIcon(error.severity)}
          </NotificationIcon>
          {getErrorTitle(error.severity)}
        </NotificationTitle>
        <CloseButton onClick={handleDismiss}>
          ×
        </CloseButton>
      </NotificationHeader>
      
      <NotificationMessage>
        {error.userMessage}
      </NotificationMessage>
      
      <NotificationActions>
        {onRetry && error.retryable && (
          <ActionButton variant="primary" onClick={handleRetry}>
            Retry
          </ActionButton>
        )}
        <ActionButton variant="secondary" onClick={handleDismiss}>
          Dismiss
        </ActionButton>
      </NotificationActions>
      
      {autoHide && error.severity <= ErrorSeverity.MEDIUM && (
        <ProgressBar duration={duration} />
      )}
    </NotificationContainer>
  );
};

// Notification manager for handling multiple notifications
export class ErrorNotificationManager {
  private notifications: Map<string, AppError> = new Map();
  private listeners: Set<(notifications: AppError[]) => void> = new Set();

  addNotification(error: AppError): void {
    this.notifications.set(error.id, error);
    this.notifyListeners();
  }

  removeNotification(errorId: string): void {
    this.notifications.delete(errorId);
    this.notifyListeners();
  }

  clearAll(): void {
    this.notifications.clear();
    this.notifyListeners();
  }

  subscribe(listener: (notifications: AppError[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    const notifications = Array.from(this.notifications.values());
    this.listeners.forEach(listener => listener(notifications));
  }

  getNotifications(): AppError[] {
    return Array.from(this.notifications.values());
  }
}

// Global notification manager instance
export const globalNotificationManager = new ErrorNotificationManager();