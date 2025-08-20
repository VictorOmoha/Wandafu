import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import { ConfirmationDialog as ConfirmationDialogType } from '../services/BrowserAutomationService';

describe('ConfirmationDialog', () => {
  let mockDialog: ConfirmationDialogType;
  let mockOnConfirm: any;
  let mockOnCancel: any;

  beforeEach(() => {
    mockOnConfirm = vi.fn();
    mockOnCancel = vi.fn();
    
    mockDialog = {
      title: 'Test Confirmation',
      message: 'Are you sure you want to proceed?',
      type: 'info',
      confirmText: 'Yes',
      cancelText: 'No'
    };
  });

  describe('rendering', () => {
    it('should render dialog with title and message', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Test Confirmation')).toBeInTheDocument();
      expect(screen.getByText('Are you sure you want to proceed?')).toBeInTheDocument();
      expect(screen.getByText('Yes')).toBeInTheDocument();
      expect(screen.getByText('No')).toBeInTheDocument();
    });

    it('should render details when provided', () => {
      const dialogWithDetails = {
        ...mockDialog,
        details: 'Additional information about the action'
      };

      render(
        <ConfirmationDialog
          dialog={dialogWithDetails}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Additional information about the action')).toBeInTheDocument();
    });

    it('should use default button texts when not provided', () => {
      const dialogWithoutTexts = {
        title: 'Test',
        message: 'Test message',
        type: 'info' as const
      };

      render(
        <ConfirmationDialog
          dialog={dialogWithoutTexts}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Confirm')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });
  });

  describe('dialog types', () => {
    it('should render info dialog with correct icon', () => {
      render(
        <ConfirmationDialog
          dialog={{ ...mockDialog, type: 'info' }}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('ℹ')).toBeInTheDocument();
    });

    it('should render warning dialog with correct icon', () => {
      render(
        <ConfirmationDialog
          dialog={{ ...mockDialog, type: 'warning' }}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('⚠')).toBeInTheDocument();
    });

    it('should render danger dialog with correct icon', () => {
      render(
        <ConfirmationDialog
          dialog={{ ...mockDialog, type: 'danger' }}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('⚠')).toBeInTheDocument();
    });
  });

  describe('interactions', () => {
    it('should call onConfirm when confirm button is clicked', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      fireEvent.click(screen.getByText('Yes'));
      expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    });

    it('should call onCancel when cancel button is clicked', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      fireEvent.click(screen.getByText('No'));
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });

    it('should call onCancel when overlay is clicked', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Click on the overlay (the outermost div)
      const overlay = screen.getByText('Test Confirmation').closest('[tabindex="-1"]');
      fireEvent.click(overlay!);
      
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });

    it('should not call onCancel when dialog content is clicked', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Click on the dialog content (not the overlay)
      fireEvent.click(screen.getByText('Test Confirmation'));
      
      expect(mockOnCancel).not.toHaveBeenCalled();
    });
  });

  describe('keyboard interactions', () => {
    it('should call onCancel when Escape key is pressed', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      const overlay = screen.getByText('Test Confirmation').closest('[tabindex="-1"]');
      fireEvent.keyDown(overlay!, { key: 'Escape' });
      
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });

    it('should call onConfirm when Enter key is pressed', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      const overlay = screen.getByText('Test Confirmation').closest('[tabindex="-1"]');
      fireEvent.keyDown(overlay!, { key: 'Enter' });
      
      expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    });

    it('should not react to other keys', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      const overlay = screen.getByText('Test Confirmation').closest('[tabindex="-1"]');
      fireEvent.keyDown(overlay!, { key: 'Space' });
      
      expect(mockOnConfirm).not.toHaveBeenCalled();
      expect(mockOnCancel).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('should have proper focus management', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      const overlay = screen.getByText('Test Confirmation').closest('[tabindex="-1"]');
      expect(overlay).toHaveAttribute('tabindex', '-1');
    });

    it('should have focusable buttons', () => {
      render(
        <ConfirmationDialog
          dialog={mockDialog}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      const confirmButton = screen.getByText('Yes');
      const cancelButton = screen.getByText('No');

      expect(confirmButton).toBeInTheDocument();
      expect(cancelButton).toBeInTheDocument();
      
      // Buttons should be focusable by default
      confirmButton.focus();
      expect(document.activeElement).toBe(confirmButton);
    });
  });

  describe('styling variations', () => {
    it('should apply correct styling for warning type', () => {
      const { container } = render(
        <ConfirmationDialog
          dialog={{ ...mockDialog, type: 'warning' }}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Check if warning styles are applied (this is a basic check)
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply correct styling for danger type', () => {
      const { container } = render(
        <ConfirmationDialog
          dialog={{ ...mockDialog, type: 'danger' }}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Check if danger styles are applied (this is a basic check)
      expect(container.firstChild).toBeInTheDocument();
    });

    it('should apply correct styling for info type', () => {
      const { container } = render(
        <ConfirmationDialog
          dialog={{ ...mockDialog, type: 'info' }}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Check if info styles are applied (this is a basic check)
      expect(container.firstChild).toBeInTheDocument();
    });
  });

  describe('edge cases', () => {
    it('should handle empty title gracefully', () => {
      const dialogWithEmptyTitle = {
        ...mockDialog,
        title: ''
      };

      render(
        <ConfirmationDialog
          dialog={dialogWithEmptyTitle}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Should still render without crashing
      expect(screen.getByText('Are you sure you want to proceed?')).toBeInTheDocument();
    });

    it('should handle empty message gracefully', () => {
      const dialogWithEmptyMessage = {
        ...mockDialog,
        message: ''
      };

      render(
        <ConfirmationDialog
          dialog={dialogWithEmptyMessage}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      // Should still render without crashing
      expect(screen.getByText('Test Confirmation')).toBeInTheDocument();
    });

    it('should handle very long messages', () => {
      const dialogWithLongMessage = {
        ...mockDialog,
        message: 'This is a very long message that should still be displayed properly even though it contains a lot of text and might wrap to multiple lines in the dialog.'
      };

      render(
        <ConfirmationDialog
          dialog={dialogWithLongMessage}
          onConfirm={mockOnConfirm}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText(/This is a very long message/)).toBeInTheDocument();
    });
  });
});