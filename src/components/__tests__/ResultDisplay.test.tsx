import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ResultDisplay } from '../ResultDisplay';
import { Prize } from '../../types';

describe('ResultDisplay', () => {
  const mockWinner: Prize = {
    id: 'prize-1',
    name: '一等奖',
    color: '#FF6B6B',
    weight: 10,
    textColor: '#FFFFFF'
  };

  const defaultProps = {
    winner: mockWinner,
    isVisible: true,
    onClose: vi.fn(),
    onRestart: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('应该在可见时渲染结果显示', () => {
    render(<ResultDisplay {...defaultProps} />);
    
    expect(screen.getByText('🎊 恭喜中奖！🎊')).toBeInTheDocument();
    expect(screen.getByText('您获得了')).toBeInTheDocument();
    expect(screen.getByText('一等奖')).toBeInTheDocument();
  });

  it('应该在不可见时不渲染', () => {
    render(<ResultDisplay {...defaultProps} isVisible={false} />);
    
    expect(screen.queryByText('🎊 恭喜中奖！🎊')).not.toBeInTheDocument();
  });

  it('应该在没有中奖者时不渲染', () => {
    render(<ResultDisplay {...defaultProps} winner={null} />);
    
    expect(screen.queryByText('🎊 恭喜中奖！🎊')).not.toBeInTheDocument();
  });

  it('应该显示中奖奖品的详细信息', () => {
    render(<ResultDisplay {...defaultProps} />);
    
    expect(screen.getByText('一等奖')).toBeInTheDocument();
    expect(screen.getByText('prize-1')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  it('应该在点击确认按钮时调用 onClose', () => {
    const mockOnClose = vi.fn();
    render(<ResultDisplay {...defaultProps} onClose={mockOnClose} />);
    
    const confirmButton = screen.getByText('确认');
    fireEvent.click(confirmButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('应该在点击再来一次按钮时调用 onRestart', () => {
    const mockOnRestart = vi.fn();
    render(<ResultDisplay {...defaultProps} onRestart={mockOnRestart} />);
    
    const restartButton = screen.getByText('再来一次');
    fireEvent.click(restartButton);
    
    expect(mockOnRestart).toHaveBeenCalledTimes(1);
  });

  it('应该在点击关闭按钮时调用 onClose', () => {
    const mockOnClose = vi.fn();
    render(<ResultDisplay {...defaultProps} onClose={mockOnClose} />);
    
    const closeButton = screen.getByRole('button', { name: '关闭结果窗口' });
    fireEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('应该在点击背景遮罩时调用 onClose', () => {
    const mockOnClose = vi.fn();
    render(<ResultDisplay {...defaultProps} onClose={mockOnClose} />);
    
    const overlay = screen.getByText('🎊 恭喜中奖！🎊').closest('.fixed');
    fireEvent.click(overlay!);
    
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('应该在点击弹窗内容时不调用 onClose', () => {
    const mockOnClose = vi.fn();
    render(<ResultDisplay {...defaultProps} onClose={mockOnClose} />);
    
    const modal = screen.getByText('🎊 恭喜中奖！🎊').closest('.bg-white');
    fireEvent.click(modal!);
    
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('应该使用奖品颜色作为背景色', () => {
    render(<ResultDisplay {...defaultProps} />);
    
    const prizeElement = screen.getByText('一等奖');
    expect(prizeElement).toHaveStyle({ backgroundColor: '#FF6B6B' });
  });

  it('应该支持禁用庆祝动画', () => {
    render(<ResultDisplay {...defaultProps} showConfetti={false} />);
    
    // 组件应该正常渲染，但不包含庆祝动画
    expect(screen.getByText('🎊 恭喜中奖！🎊')).toBeInTheDocument();
  });

  it('应该有正确的可访问性属性', () => {
    render(<ResultDisplay {...defaultProps} />);
    
    const closeButton = screen.getByRole('button', { name: '关闭结果窗口' });
    expect(closeButton).toBeInTheDocument();
    
    const confirmButton = screen.getByRole('button', { name: '确认' });
    expect(confirmButton).toBeInTheDocument();
    
    const restartButton = screen.getByRole('button', { name: '再来一次' });
    expect(restartButton).toBeInTheDocument();
  });
});