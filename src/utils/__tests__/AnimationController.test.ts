import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AnimationController, AnimationStatus } from '../AnimationController';
import { WheelRenderer } from '../../components/WheelRenderer';
import { Prize } from '../../types';

// Mock WheelRenderer
vi.mock('../../components/WheelRenderer');

// Mock requestAnimationFrame and cancelAnimationFrame
const mockRequestAnimationFrame = vi.fn();
const mockCancelAnimationFrame = vi.fn();
const mockPerformanceNow = vi.fn();

global.requestAnimationFrame = mockRequestAnimationFrame;
global.cancelAnimationFrame = mockCancelAnimationFrame;
global.performance = { now: mockPerformanceNow } as any;

describe('AnimationController', () => {
  let mockRenderer: WheelRenderer;
  let controller: AnimationController;
  let mockPrizes: Prize[];

  beforeEach(() => {
    vi.clearAllMocks();
    mockPerformanceNow.mockReturnValue(0);

    // 创建 mock renderer
    mockRenderer = {
      drawCompleteWheel: vi.fn(),
      getPointerTargetIndex: vi.fn().mockReturnValue(0),
      highlightWinner: vi.fn(),
      clearHighlight: vi.fn()
    } as any;

    // 创建测试奖品
    mockPrizes = [
      { id: '1', name: '奖品1', color: '#FF0000', weight: 25 },
      { id: '2', name: '奖品2', color: '#00FF00', weight: 25 },
      { id: '3', name: '奖品3', color: '#0000FF', weight: 25 },
      { id: '4', name: '奖品4', color: '#FFFF00', weight: 25 }
    ];

    // 创建控制器
    controller = new AnimationController(mockRenderer, {
      duration: 1000,
      minSpins: 3,
      maxSpins: 6
    });
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('should initialize with idle status', () => {
    expect(controller.getStatus()).toBe(AnimationStatus.IDLE);
    expect(controller.isSpinning()).toBe(false);
    expect(controller.getCurrentAngle()).toBe(0);
  });

  it('should start spinning animation', () => {
    const onStatusChange = vi.fn();
    controller.setOnStatusChange(onStatusChange);

    controller.startSpin(mockPrizes, 0);

    expect(controller.isSpinning()).toBe(true);
    expect(controller.getStatus()).toBe(AnimationStatus.SPINNING);
    expect(onStatusChange).toHaveBeenCalledWith(AnimationStatus.STARTING, undefined);
    expect(onStatusChange).toHaveBeenCalledWith(AnimationStatus.SPINNING, undefined);
    expect(mockRequestAnimationFrame).toHaveBeenCalled();
  });

  it('should stop spinning animation', () => {
    mockRequestAnimationFrame.mockReturnValue(123);
    
    controller.startSpin(mockPrizes, 0);
    expect(controller.isSpinning()).toBe(true);

    controller.stopSpin();
    
    expect(controller.isSpinning()).toBe(false);
    expect(mockCancelAnimationFrame).toHaveBeenCalledWith(123);
  });

  it('should reset animation state', () => {
    const onStatusChange = vi.fn();
    controller.setOnStatusChange(onStatusChange);

    controller.startSpin(mockPrizes, 0);
    controller.reset();

    expect(controller.isSpinning()).toBe(false);
    expect(controller.getCurrentAngle()).toBe(0);
    expect(controller.getStatus()).toBe(AnimationStatus.IDLE);
    expect(mockRenderer.clearHighlight).toHaveBeenCalled();
    expect(onStatusChange).toHaveBeenCalledWith(AnimationStatus.IDLE, undefined);
  });

  it('should update animation config', () => {
    const newConfig = { duration: 2000, minSpins: 5 };
    controller.updateConfig(newConfig);

    const state = controller.getAnimationState();
    // 配置更新后，下次动画应该使用新配置
    expect(controller.getStatus()).toBe(AnimationStatus.IDLE);
  });

  it('should calculate target angle correctly', () => {
    controller.startSpin(mockPrizes, 1);
    
    const targetAngle = controller.getTargetAngle();
    expect(targetAngle).toBeGreaterThan(0);
    // 目标角度应该包含多圈旋转
    expect(targetAngle).toBeGreaterThan(360 * 3); // 至少3圈
  });

  it('should call onComplete callback when animation finishes', () => {
    const onComplete = vi.fn();
    controller.setOnComplete(onComplete);

    // Mock animation frame callback
    let animationCallback: ((time: number) => void) | null = null;
    mockRequestAnimationFrame.mockImplementation((callback) => {
      animationCallback = callback;
      return 1;
    });

    controller.startSpin(mockPrizes, 0);

    // 模拟动画完成
    if (animationCallback) {
      mockPerformanceNow.mockReturnValue(1000); // 动画持续时间结束
      animationCallback(1000);
    }

    expect(onComplete).toHaveBeenCalled();
    expect(mockRenderer.highlightWinner).toHaveBeenCalled();
  });

  it('should update current angle during animation', () => {
    // Mock animation frame callback
    let animationCallback: ((time: number) => void) | null = null;
    mockRequestAnimationFrame.mockImplementation((callback) => {
      animationCallback = callback;
      return 1;
    });

    controller.startSpin(mockPrizes, 0);

    // 模拟动画进行中（50%进度）
    if (animationCallback) {
      mockPerformanceNow.mockReturnValue(500);
      animationCallback(500);
    }

    expect(controller.getCurrentAngle()).toBeGreaterThan(0);
    expect(controller.getProgress()).toBeCloseTo(0.5, 1);
    expect(mockRenderer.drawCompleteWheel).toHaveBeenCalled();
  });

  it('should handle pause and resume', () => {
    mockRequestAnimationFrame.mockReturnValue(123);
    
    controller.startSpin(mockPrizes, 0);
    expect(controller.isSpinning()).toBe(true);

    // 暂停
    controller.pause();
    expect(mockCancelAnimationFrame).toHaveBeenCalledWith(123);

    // 恢复
    controller.resume(mockPrizes);
    expect(mockRequestAnimationFrame).toHaveBeenCalled();
  });

  it('should emit status change events', () => {
    const onStatusChange = vi.fn();
    controller.setOnStatusChange(onStatusChange);

    controller.startSpin(mockPrizes, 0);
    
    expect(onStatusChange).toHaveBeenCalledWith(AnimationStatus.STARTING, undefined);
    expect(onStatusChange).toHaveBeenCalledWith(AnimationStatus.SPINNING, undefined);
  });

  it('should stop previous animation when starting new one', () => {
    mockRequestAnimationFrame.mockReturnValue(123);
    
    // 开始第一个动画
    controller.startSpin(mockPrizes, 0);
    expect(controller.isSpinning()).toBe(true);

    // 开始第二个动画
    controller.startSpin(mockPrizes, 1);
    
    // 应该取消之前的动画
    expect(mockCancelAnimationFrame).toHaveBeenCalledWith(123);
    expect(controller.isSpinning()).toBe(true);
  });

  it('should handle zero duration edge case', () => {
    const controllerZeroDuration = new AnimationController(mockRenderer, {
      duration: 0,
      minSpins: 0,
      maxSpins: 0
    });

    const onComplete = vi.fn();
    controllerZeroDuration.setOnComplete(onComplete);

    // Mock animation frame callback
    let animationCallback: ((time: number) => void) | null = null;
    mockRequestAnimationFrame.mockImplementation((callback) => {
      animationCallback = callback;
      return 1;
    });

    controllerZeroDuration.startSpin(mockPrizes, 0);

    // 立即完成动画
    if (animationCallback) {
      animationCallback(0);
    }

    expect(controllerZeroDuration.isSpinning()).toBe(false);
    expect(onComplete).toHaveBeenCalled();
  });
});