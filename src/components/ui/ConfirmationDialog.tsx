import React from 'react';
import styled from 'styled-components';
import { ConfirmationDialog as ConfirmationDialogType } from '../../services/BrowserAutomationService';

const DialogOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  backdrop-filter: blur(4px);
`;

const DialogContainer = styled.div<{ type: string }>`
  background: #1a1a1a;
  border-radius: 12px;
  padding: 24px;
  max-width: 400px;
  width: 90%;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
  border: 1px solid ${props => {
    switch (props.type) {
      case 'warning': return '#ff9800';
      case 'danger': return '#f44336';
      default: return 'rgba(255, 255, 255, 0.2)';
    }
  }};
`;

const DialogHeader = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 16px;
`;

const DialogIcon = styled.div<{ type: string }>`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  margin-right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: bold;
  background: ${props => {
    switch (props.type) {
      case 'warning': return '#ff9800';
      case 'danger': return '#f44336';
      default: return '#2196F3';
    }
  }};
  color: white;
`;

const DialogTitle = styled.h3`
  margin: 0;
  color: white;
  font-size: 16px;
  font-weight: 600;
`;

const DialogMessage = styled.p`
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.5;
  margin: 0 0 12px 0;
`;

const DialogDetails = styled.p`
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  line-height: 1.4;
  margin: 0 0 20px 0;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  font-family: monospace;
`;

const DialogActions = styled.div`
  display: flex;
  gap: 12px;
  justify-content: flex-end;
`;

const DialogButton = styled.button<{ variant: 'primary' | 'secondary' }>`
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid;
  
  ${props => props.variant === 'primary' ? `
    background: #4CAF50;
    border-color: #4CAF50;
    color: white;
    
    &:hover {
      background: #45a049;
      border-color: #45a049;
    }
  ` : `
    background: transparent;
    border-color: rgba(255, 255, 255, 0.3);
    color: rgba(255, 255, 255, 0.8);
    
    &:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 255, 255, 0.5);
      color: white;
    }
  `}
  
  &:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.3);
  }
`;

interface ConfirmationDialogProps {
  dialog: ConfirmationDialogType;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  dialog,
  onConfirm,
  onCancel
}) => {
  const getIcon = (type: string) => {
    switch (type) {
      case 'warning': return '⚠';
      case 'danger': return '⚠';
      default: return 'ℹ';
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onCancel();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel();
    } else if (e.key === 'Enter') {
      onConfirm();
    }
  };

  return (
    <DialogOverlay onClick={handleOverlayClick} onKeyDown={handleKeyDown} tabIndex={-1}>
      <DialogContainer type={dialog.type}>
        <DialogHeader>
          <DialogIcon type={dialog.type}>
            {getIcon(dialog.type)}
          </DialogIcon>
          <DialogTitle>{dialog.title}</DialogTitle>
        </DialogHeader>
        
        <DialogMessage>{dialog.message}</DialogMessage>
        
        {dialog.details && (
          <DialogDetails>{dialog.details}</DialogDetails>
        )}
        
        <DialogActions>
          <DialogButton variant="secondary" onClick={onCancel}>
            {dialog.cancelText || 'Cancel'}
          </DialogButton>
          <DialogButton variant="primary" onClick={onConfirm}>
            {dialog.confirmText || 'Confirm'}
          </DialogButton>
        </DialogActions>
      </DialogContainer>
    </DialogOverlay>
  );
};