import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ControlPanel } from '../ControlPanel';

describe('ControlPanel', () => {
  const defaultProps = {
    isSpinning: false,
    onSpin: vi.fn(),
    audioEnabled: true,
    onAudioToggle: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('应该渲染控制面板', () => {
    render(<ControlPanel {...defaultProps} />);
    
    expect(screen.getByText('开始抽奖')).toBeInTheDocument();
    expect(screen.getByText('点击按钮开始抽奖')).toBeInTheDocument();
    expect(screen.getByText('音效:')).toBeInTheDocument();
  });

  it('应该在点击开始按钮时调用 onSpin', () => {
    const mockOnSpin = vi.fn();
    render(<ControlPanel {...defaultProps} onSpin={mockOnSpin} />);
    
    const startButton = screen.getByText('开始抽奖');
    fireEvent.click(startButton);
    
    expect(mockOnSpin).toHaveBeenCalledTimes(1);
  });

  it('应该在旋转时显示旋转状态', () => {
    render(<ControlPanel {...defaultProps} isSpinning={true} />);
    
    expect(screen.getByText('旋转中...')).toBeInTheDocument();
    expect(screen.getByText('转盘正在旋转，请稍候...')).toBeInTheDocument();
    expect(screen.getByText('转盘旋转期间无法进行其他操作')).toBeInTheDocument();
  });

  it('应该在旋转时禁用开始按钮', () => {
    render(<ControlPanel {...defaultProps} isSpinning={true} />);
    
    const button = screen.getByRole('button', { name: '转盘旋转中' });
    expect(button).toBeDisabled();
  });

  it('应该在禁用时显示相应状态', () => {
    render(<ControlPanel {...defaultProps} disabled={true} />);
    
    expect(screen.getByText('请配置奖品后开始抽奖')).toBeInTheDocument();
    
    const button = screen.getByRole('button', { name: '开始抽奖' });
    expect(button).toBeDisabled();
  });

  it('应该显示音效开关状态', () => {
    render(<ControlPanel {...defaultProps} audioEnabled={true} />);
    
    expect(screen.getByText('开启')).toBeInTheDocument();
    
    const audioButton = screen.getByRole('button', { name: '关闭音效' });
    expect(audioButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('应该在点击音效开关时调用 onAudioToggle', () => {
    const mockOnAudioToggle = vi.fn();
    render(<ControlPanel {...defaultProps} onAudioToggle={mockOnAudioToggle} />);
    
    const audioButton = screen.getByRole('button', { name: '关闭音效' });
    fireEvent.click(audioButton);
    
    expect(mockOnAudioToggle).toHaveBeenCalledWith(false);
  });

  it('应该在音效关闭时显示关闭状态', () => {
    render(<ControlPanel {...defaultProps} audioEnabled={false} />);
    
    expect(screen.getByText('关闭')).toBeInTheDocument();
    
    const audioButton = screen.getByRole('button', { name: '开启音效' });
    expect(audioButton).toHaveAttribute('aria-pressed', 'false');
  });

  it('应该显示正确的辅助信息', () => {
    const { rerender } = render(<ControlPanel {...defaultProps} isSpinning={false} />);
    
    expect(screen.getByText('开启音效可以获得更好的抽奖体验')).toBeInTheDocument();
    
    rerender(<ControlPanel {...defaultProps} isSpinning={true} />);
    
    expect(screen.getByText('转盘旋转期间无法进行其他操作')).toBeInTheDocument();
  });

  it('应该有正确的可访问性属性', () => {
    render(<ControlPanel {...defaultProps} />);
    
    const startButton = screen.getByRole('button', { name: '开始抽奖' });
    expect(startButton).toBeInTheDocument();
    
    const audioButton = screen.getByRole('button', { name: '关闭音效' });
    expect(audioButton).toHaveAttribute('aria-pressed');
  });
});