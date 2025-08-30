import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useWheelAnimation } from '../useWheelAnimation';
import { AudioManager } from '../../utils';

// Mock requestAnimationFrame and cancelAnimationFrame
const mockRequestAnimationFrame = vi.fn();
const mockCancelAnimationFrame = vi.fn();
const mockPerformanceNow = vi.fn();

// 设置全局 mock
global.requestAnimationFrame = mockRequestAnimationFrame;
global.cancelAnimationFrame = mockCancelAnimationFrame;
global.performance = { now: mockPerformanceNow } as any;

// Mock AudioManager
const mockAudioManager = {
  playSpinSound: vi.fn().mockResolvedValue(undefined),
  stopSpinSound: vi.fn(),
  playWinSound: vi.fn().mockResolvedValue(undefined),
  isEnabled: vi.fn().mockReturnValue(true),
  setEnabled: vi.fn(),
  getVolume: vi.fn().mockReturnValue(0.5),
  setVolume: vi.fn(),
  isLoaded: vi.fn().mockReturnValue(true),
  destroy: vi.fn()
} as unknown as AudioManager;

describe('useWheelAnimation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPerformanceNow.mockReturnValue(0);
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('should initialize with default state', () => {
    const { result } = renderHook(() => useWheelAnimation());

    expect(result.current.isSpinning).toBe(false);
    expect(result.current.currentAngle).toBe(0);
    expect(typeof result.current.startSpin).toBe('function');
    expect(typeof result.current.stopSpin).toBe('function');
    expect(typeof result.current.resetAngle).toBe('function');
  });

  it('should start spinning when startSpin is called', () => {
    const { result } = renderHook(() => useWheelAnimation());

    act(() => {
      result.current.startSpin(360, 1000);
    });

    expect(result.current.isSpinning).toBe(true);
    expect(mockRequestAnimationFrame).toHaveBeenCalled();
  });

  it('should stop spinning when stopSpin is called', () => {
    const { result } = renderHook(() => useWheelAnimation());

    // Mock requestAnimationFrame to return a frame ID
    mockRequestAnimationFrame.mockReturnValue(123);

    // 开始旋转
    act(() => {
      result.current.startSpin(360, 1000);
    });

    expect(result.current.isSpinning).toBe(true);

    // 停止旋转
    act(() => {
      result.current.stopSpin();
    });

    expect(result.current.isSpinning).toBe(false);
    expect(mockCancelAnimationFrame).toHaveBeenCalledWith(123);
  });

  it('should reset angle to 0', () => {
    const { result } = renderHook(() => useWheelAnimation());

    // 开始旋转
    act(() => {
      result.current.startSpin(360, 1000);
    });

    // 重置角度
    act(() => {
      result.current.resetAngle();
    });

    expect(result.current.isSpinning).toBe(false);
    expect(result.current.currentAngle).toBe(0);
  });

  it('should call onComplete callback when animation finishes', () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() => useWheelAnimation());

    // Mock animation frame callback
    let animationCallback: ((time: number) => void) | null = null;
    mockRequestAnimationFrame.mockImplementation((callback) => {
      animationCallback = callback;
      return 1;
    });

    // 开始旋转
    act(() => {
      result.current.startSpin(360, 1000, onComplete);
    });

    // 模拟动画完成
    if (animationCallback) {
      mockPerformanceNow.mockReturnValue(1000); // 动画持续时间结束
      act(() => {
        animationCallback(1000);
      });
    }

    expect(onComplete).toHaveBeenCalledWith(360);
  });

  it('should update currentAngle during animation', () => {
    const { result } = renderHook(() => useWheelAnimation());

    // Mock animation frame callback
    let animationCallback: ((time: number) => void) | null = null;
    mockRequestAnimationFrame.mockImplementation((callback) => {
      animationCallback = callback;
      return 1;
    });

    // 开始旋转
    act(() => {
      result.current.startSpin(360, 1000);
    });

    // 模拟动画进行中（50%进度）
    if (animationCallback) {
      mockPerformanceNow.mockReturnValue(500);
      act(() => {
        animationCallback(500);
      });
    }

    // 角度应该在0和360之间
    expect(result.current.currentAngle).toBeGreaterThan(0);
    expect(result.current.currentAngle).toBeLessThan(360);
    expect(result.current.isSpinning).toBe(true);
  });

  it('should cancel previous animation when starting new one', () => {
    const { result } = renderHook(() => useWheelAnimation());

    // 开始第一个动画
    act(() => {
      result.current.startSpin(180, 1000);
    });

    const firstCallCount = mockRequestAnimationFrame.mock.calls.length;

    // 开始第二个动画
    act(() => {
      result.current.startSpin(360, 2000);
    });

    // 应该取消之前的动画并开始新的
    expect(mockCancelAnimationFrame).toHaveBeenCalled();
    expect(mockRequestAnimationFrame.mock.calls.length).toBeGreaterThan(firstCallCount);
  });

  it('should handle edge case with zero duration', () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() => useWheelAnimation());

    // Mock animation frame callback
    let animationCallback: ((time: number) => void) | null = null;
    mockRequestAnimationFrame.mockImplementation((callback) => {
      animationCallback = callback;
      return 1;
    });

    // 开始旋转，持续时间为0
    act(() => {
      result.current.startSpin(360, 0, onComplete);
    });

    // 立即完成动画
    if (animationCallback) {
      act(() => {
        animationCallback(0);
      });
    }

    expect(result.current.isSpinning).toBe(false);
    expect(result.current.currentAngle).toBe(360);
    expect(onComplete).toHaveBeenCalledWith(360);
  });

  it('should cleanup animation frame on unmount', () => {
    const { result, unmount } = renderHook(() => useWheelAnimation());

    // 开始旋转
    act(() => {
      result.current.startSpin(360, 1000);
    });

    // 卸载组件
    unmount();

    // 应该取消动画帧
    expect(mockCancelAnimationFrame).toHaveBeenCalled();
  });

  describe('音效集成', () => {
    it('should play spin sound when animation starts', () => {
      const { result } = renderHook(() => useWheelAnimation({ audioManager: mockAudioManager }));

      act(() => {
        result.current.startSpin(360, 1000);
      });

      expect(mockAudioManager.playSpinSound).toHaveBeenCalled();
    });

    it('should stop spin sound when animation stops', () => {
      const { result } = renderHook(() => useWheelAnimation({ audioManager: mockAudioManager }));

      // Mock requestAnimationFrame to return a frame ID
      mockRequestAnimationFrame.mockReturnValue(123);

      // 开始旋转
      act(() => {
        result.current.startSpin(360, 1000);
      });

      // 停止旋转
      act(() => {
        result.current.stopSpin();
      });

      expect(mockAudioManager.stopSpinSound).toHaveBeenCalled();
    });

    it('should play win sound when animation completes', () => {
      const onComplete = vi.fn();
      const { result } = renderHook(() => useWheelAnimation({ audioManager: mockAudioManager }));

      // Mock animation frame callback
      let animationCallback: ((time: number) => void) | null = null;
      mockRequestAnimationFrame.mockImplementation((callback) => {
        animationCallback = callback;
        return 1;
      });

      // 开始旋转
      act(() => {
        result.current.startSpin(360, 1000, onComplete);
      });

      // 模拟动画完成
      if (animationCallback) {
        mockPerformanceNow.mockReturnValue(1000); // 动画持续时间结束
        act(() => {
          animationCallback(1000);
        });
      }

      expect(mockAudioManager.stopSpinSound).toHaveBeenCalled();
      expect(mockAudioManager.playWinSound).toHaveBeenCalled();
      expect(onComplete).toHaveBeenCalledWith(360);
    });

    it('should work without audioManager', () => {
      const { result } = renderHook(() => useWheelAnimation());

      // 应该不抛出错误
      expect(() => {
        act(() => {
          result.current.startSpin(360, 1000);
        });
      }).not.toThrow();

      expect(() => {
        act(() => {
          result.current.stopSpin();
        });
      }).not.toThrow();
    });

    it('should handle audio playback errors gracefully', () => {
      const mockAudioManagerWithError = {
        ...mockAudioManager,
        playSpinSound: vi.fn().mockRejectedValue(new Error('Audio playback failed')),
        playWinSound: vi.fn().mockRejectedValue(new Error('Audio playback failed'))
      } as unknown as AudioManager;

      const { result } = renderHook(() => useWheelAnimation({ audioManager: mockAudioManagerWithError }));

      // 应该不抛出错误，即使音效播放失败
      expect(() => {
        act(() => {
          result.current.startSpin(360, 1000);
        });
      }).not.toThrow();
    });
  });
});