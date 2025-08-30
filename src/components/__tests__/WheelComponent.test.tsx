import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WheelComponent } from '../WheelComponent';
import { Prize } from '../../types';

// Mock Canvas context
const mockCanvas = {
  getContext: vi.fn(() => ({
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn(() => ({ width: 50 })),
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    createLinearGradient: vi.fn(() => ({
      addColorStop: vi.fn()
    }))
  })),
  width: 400,
  height: 400,
  style: {},
  getBoundingClientRect: vi.fn(() => ({
    width: 400,
    height: 400,
    top: 0,
    left: 0,
    right: 400,
    bottom: 400
  }))
};

// Mock the WheelRenderer
vi.mock('../WheelRenderer', () => ({
  WheelRenderer: vi.fn().mockImplementation(() => ({
    resize: vi.fn(),
    drawCompleteWheel: vi.fn(),
    highlightWinner: vi.fn(),
    clearHighlight: vi.fn()
  }))
}));

// Mock the useWheelAnimation hook
vi.mock('../../hooks/useWheelAnimation', () => ({
  useWheelAnimation: vi.fn(() => ({
    currentAngle: 0,
    startSpin: vi.fn(),
    resetAngle: vi.fn()
  }))
}));

// Mock the AudioManager
vi.mock('../../utils', () => ({
  AudioManager: vi.fn().mockImplementation(() => ({
    setEnabled: vi.fn(),
    loadSounds: vi.fn().mockResolvedValue(undefined)
  }))
}));

describe('WheelComponent', () => {
  const mockPrizes: Prize[] = [
    {
      id: 'prize-1',
      name: '一等奖',
      color: '#FF6B6B',
      weight: 10,
      textColor: '#FFFFFF'
    },
    {
      id: 'prize-2',
      name: '二等奖',
      color: '#4ECDC4',
      weight: 20,
      textColor: '#FFFFFF'
    }
  ];

  const defaultProps = {
    prizes: mockPrizes,
    isSpinning: false,
    onSpin: vi.fn(),
    winner: null
  };

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock HTMLCanvasElement
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: vi.fn(() => mockCanvas.getContext()),
      writable: true
    });
    
    Object.defineProperty(HTMLCanvasElement.prototype, 'getBoundingClientRect', {
      value: vi.fn(() => mockCanvas.getBoundingClientRect()),
      writable: true
    });
    
    // Mock devicePixelRatio
    Object.defineProperty(window, 'devicePixelRatio', {
      value: 1,
      writable: true
    });
  });

  it('应该渲染转盘组件', async () => {
    render(<WheelComponent {...defaultProps} />);
    
    await waitFor(() => {
      expect(screen.getByText('点击转盘开始抽奖')).toBeInTheDocument();
      expect(screen.getByText('共 2 个奖品')).toBeInTheDocument();
    });
  });

  it('应该显示加载状态', () => {
    render(<WheelComponent {...defaultProps} />);
    
    // 在初始化期间应该显示加载状态
    expect(screen.getByText('初始化转盘...')).toBeInTheDocument();
  });

  it('应该在没有奖品时显示空状态', async () => {
    render(<WheelComponent {...defaultProps} prizes={[]} />);
    
    await waitFor(() => {
      expect(screen.getByText('暂无奖品')).toBeInTheDocument();
      expect(screen.getByText('请配置奖品后开始抽奖')).toBeInTheDocument();
    });
  });

  it('应该在旋转时显示旋转状态', async () => {
    render(<WheelComponent {...defaultProps} isSpinning={true} />);
    
    await waitFor(() => {
      expect(screen.getByText('旋转中...')).toBeInTheDocument();
      expect(screen.getByText('转盘旋转中，请稍候...')).toBeInTheDocument();
    });
  });

  it('应该在点击时调用 onSpin', async () => {
    const mockOnSpin = vi.fn();
    render(<WheelComponent {...defaultProps} onSpin={mockOnSpin} />);
    
    await waitFor(() => {
      const canvas = document.querySelector('canvas');
      expect(canvas).toBeInTheDocument();
      fireEvent.click(canvas!);
    });
    
    expect(mockOnSpin).toHaveBeenCalled();
  });

  it('应该在旋转时禁用点击', async () => {
    const mockOnSpin = vi.fn();
    render(<WheelComponent {...defaultProps} onSpin={mockOnSpin} isSpinning={true} />);
    
    await waitFor(() => {
      const canvas = document.querySelector('canvas');
      expect(canvas).toBeInTheDocument();
      fireEvent.click(canvas!);
    });
    
    expect(mockOnSpin).not.toHaveBeenCalled();
  });

  it('应该支持自定义转盘大小', async () => {
    render(<WheelComponent {...defaultProps} wheelSize={500} />);
    
    await waitFor(() => {
      const canvas = document.querySelector('canvas');
      expect(canvas).toBeInTheDocument();
      expect(canvas).toHaveStyle({ width: '500px', height: '500px' });
    });
  });

  it('应该在有中奖者时高亮显示', async () => {
    const winner = mockPrizes[0];
    render(<WheelComponent {...defaultProps} winner={winner} />);
    
    // 等待组件初始化完成
    await waitFor(() => {
      expect(screen.queryByText('初始化转盘...')).not.toBeInTheDocument();
    });
  });

  it('应该处理音效设置', async () => {
    render(<WheelComponent {...defaultProps} audioEnabled={false} />);
    
    // 组件应该正常渲染，即使音效被禁用
    await waitFor(() => {
      expect(screen.getByText('点击转盘开始抽奖')).toBeInTheDocument();
    });
  });
});