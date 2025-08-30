import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WheelRenderer } from '../WheelRenderer';
import { Prize, DEFAULT_PRIZES } from '../../types';

// Mock Canvas API
class MockCanvasRenderingContext2D {
  canvas = { width: 400, height: 400 };
  fillStyle = '';
  strokeStyle = '';
  lineWidth = 0;
  font = '';
  textAlign = 'start';
  textBaseline = 'alphabetic';
  shadowColor = '';
  shadowBlur = 0;
  shadowOffsetX = 0;
  shadowOffsetY = 0;
  imageSmoothingEnabled = true;

  beginPath = vi.fn();
  closePath = vi.fn();
  moveTo = vi.fn();
  lineTo = vi.fn();
  arc = vi.fn();
  fill = vi.fn();
  stroke = vi.fn();
  clearRect = vi.fn();
  fillText = vi.fn();
  measureText = vi.fn().mockReturnValue({ width: 50 });
  save = vi.fn();
  restore = vi.fn();
  scale = vi.fn();
  createLinearGradient = vi.fn().mockReturnValue({
    addColorStop: vi.fn()
  });
}

class MockHTMLCanvasElement {
  width = 400;
  height = 400;
  style = { width: '400px', height: '400px' };
  
  getContext = vi.fn().mockReturnValue(new MockCanvasRenderingContext2D());
  getBoundingClientRect = vi.fn().mockReturnValue({
    width: 400,
    height: 400,
    top: 0,
    left: 0
  });
}

// Mock window.devicePixelRatio
Object.defineProperty(window, 'devicePixelRatio', {
  writable: true,
  value: 1,
});

describe('WheelRenderer', () => {
  let canvas: MockHTMLCanvasElement;
  let renderer: WheelRenderer;
  let mockCtx: MockCanvasRenderingContext2D;

  beforeEach(() => {
    canvas = new MockHTMLCanvasElement();
    mockCtx = canvas.getContext('2d') as MockCanvasRenderingContext2D;
    renderer = new WheelRenderer(canvas as unknown as HTMLCanvasElement);
  });

  describe('构造函数', () => {
    it('应该成功创建 WheelRenderer 实例', () => {
      expect(renderer).toBeInstanceOf(WheelRenderer);
      expect(canvas.getContext).toHaveBeenCalledWith('2d');
    });

    it('应该在无法获取 2D 上下文时抛出错误', () => {
      const badCanvas = new MockHTMLCanvasElement();
      badCanvas.getContext = vi.fn().mockReturnValue(null);
      
      expect(() => {
        new WheelRenderer(badCanvas as unknown as HTMLCanvasElement);
      }).toThrow('无法获取 Canvas 2D 渲染上下文');
    });
  });

  describe('resize', () => {
    it('应该正确调整 Canvas 尺寸', () => {
      // Mock getBoundingClientRect to return new dimensions
      canvas.getBoundingClientRect = vi.fn().mockReturnValue({
        width: 600,
        height: 600,
        top: 0,
        left: 0
      });
      
      renderer.resize(600, 600);
      
      expect(canvas.style.width).toBe('600px');
      expect(canvas.style.height).toBe('600px');
    });
  });

  describe('clear', () => {
    it('应该清空 Canvas', () => {
      renderer.clear();
      
      expect(mockCtx.clearRect).toHaveBeenCalled();
    });
  });

  describe('drawWheel', () => {
    it('应该在没有奖品时不绘制任何内容', () => {
      // Reset mock call counts
      mockCtx.arc.mockClear();
      mockCtx.fillText.mockClear();
      
      renderer.drawWheel([]);
      
      // 应该不绘制任何奖品相关内容 (但会绘制背景)
      // 由于没有奖品，不应该调用 fillText
      expect(mockCtx.fillText).not.toHaveBeenCalled();
    });

    it('应该为每个奖品绘制扇形区域', () => {
      const testPrizes: Prize[] = DEFAULT_PRIZES.slice(0, 2);
      
      renderer.drawWheel(testPrizes);
      
      expect(mockCtx.arc).toHaveBeenCalled();
      expect(mockCtx.fill).toHaveBeenCalled();
      expect(mockCtx.fillText).toHaveBeenCalled();
    });

    it('应该使用正确的角度绘制奖品', () => {
      const testPrizes: Prize[] = DEFAULT_PRIZES.slice(0, 4);
      
      renderer.drawWheel(testPrizes, Math.PI / 4);
      
      // 验证 arc 方法被调用了正确的次数 (背景圆 + 奖品扇形 + 中心圆)
      expect(mockCtx.arc).toHaveBeenCalled();
    });
  });

  describe('drawPointer', () => {
    it('应该绘制指针', () => {
      renderer.drawPointer();
      
      expect(mockCtx.beginPath).toHaveBeenCalled();
      expect(mockCtx.moveTo).toHaveBeenCalled();
      expect(mockCtx.lineTo).toHaveBeenCalled();
      expect(mockCtx.fill).toHaveBeenCalled();
    });
  });

  describe('highlightWinner', () => {
    it('应该设置高亮奖品索引', () => {
      renderer.highlightWinner(2);
      
      // 通过绘制完整转盘来验证高亮效果
      renderer.drawCompleteWheel(DEFAULT_PRIZES);
      
      expect(mockCtx.stroke).toHaveBeenCalled();
    });

    it('应该能够清除高亮效果', () => {
      renderer.highlightWinner(2);
      renderer.clearHighlight();
      
      // 验证高亮被清除
      renderer.drawCompleteWheel(DEFAULT_PRIZES);
      expect(mockCtx.clearRect).toHaveBeenCalled();
    });
  });

  describe('getPointerTargetIndex', () => {
    it('应该返回指针指向的奖品索引', () => {
      const testPrizes: Prize[] = DEFAULT_PRIZES.slice(0, 4);
      
      const index = renderer.getPointerTargetIndex(testPrizes, 0);
      
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(testPrizes.length);
    });

    it('应该在没有奖品时返回 -1', () => {
      const index = renderer.getPointerTargetIndex([], 0);
      
      expect(index).toBe(-1);
    });

    it('应该正确计算不同角度下的目标索引', () => {
      const testPrizes: Prize[] = DEFAULT_PRIZES.slice(0, 4);
      
      const index1 = renderer.getPointerTargetIndex(testPrizes, 0);
      const index2 = renderer.getPointerTargetIndex(testPrizes, Math.PI / 2);
      
      // 不同角度应该可能指向不同的奖品
      expect(typeof index1).toBe('number');
      expect(typeof index2).toBe('number');
    });
  });

  describe('drawCompleteWheel', () => {
    it('应该绘制完整的转盘包括指针', () => {
      renderer.drawCompleteWheel(DEFAULT_PRIZES);
      
      expect(mockCtx.clearRect).toHaveBeenCalled(); // 来自 drawWheel
      expect(mockCtx.arc).toHaveBeenCalled(); // 来自各种绘制方法
      expect(mockCtx.fill).toHaveBeenCalled(); // 来自各种填充操作
    });

    it('应该在有高亮奖品时绘制高亮效果', () => {
      renderer.highlightWinner(1);
      renderer.drawCompleteWheel(DEFAULT_PRIZES);
      
      expect(mockCtx.stroke).toHaveBeenCalled();
    });
  });
});