import { useState, useCallback, useRef, useEffect } from 'react';
import { AnimationState } from '../types';
import { AudioManager } from '../utils';

// 缓动函数 - 三次贝塞尔曲线实现逐渐减速效果
const easeOutCubic = (t: number): number => {
  return 1 - Math.pow(1 - t, 3);
};

// 动画完成回调类型
type AnimationCompleteCallback = (finalAngle: number) => void;

// Hook 参数接口
interface UseWheelAnimationOptions {
  audioManager?: AudioManager;
}

// Hook 返回值接口
interface UseWheelAnimationReturn {
  isSpinning: boolean;
  currentAngle: number;
  startSpin: (targetAngle: number, duration: number, onComplete?: AnimationCompleteCallback) => void;
  stopSpin: () => void;
  resetAngle: () => void;
}

/**
 * 转盘动画控制 Hook
 * 使用 requestAnimationFrame 管理动画循环，实现平滑的旋转动画效果
 * 集成音效管理，在动画开始和结束时播放相应音效
 */
export const useWheelAnimation = (options: UseWheelAnimationOptions = {}): UseWheelAnimationReturn => {
  const { audioManager } = options;
  // 动画状态
  const [animationState, setAnimationState] = useState<AnimationState>({
    isSpinning: false,
    currentAngle: 0,
    targetAngle: 0,
    startTime: 0,
    duration: 0
  });

  // 动画帧ID引用，用于取消动画
  const animationFrameRef = useRef<number | null>(null);
  
  // 动画完成回调引用
  const onCompleteRef = useRef<AnimationCompleteCallback | undefined>();

  /**
   * 动画循环函数
   * 使用 requestAnimationFrame 实现平滑动画
   */
  const animationLoop = useCallback((currentTime: number) => {
    setAnimationState(prevState => {
      if (!prevState.isSpinning) {
        return prevState;
      }

      const elapsed = currentTime - prevState.startTime;
      const progress = Math.min(elapsed / prevState.duration, 1);

      // 使用缓动函数计算当前角度
      const easedProgress = easeOutCubic(progress);
      const currentAngle = prevState.targetAngle * easedProgress;

      // 检查动画是否完成
      if (progress >= 1) {
        // 停止旋转音效
        if (audioManager) {
          audioManager.stopSpinSound();
        }

        // 动画完成，调用回调函数
        if (onCompleteRef.current) {
          onCompleteRef.current(prevState.targetAngle);
        }

        // 播放中奖音效
        if (audioManager) {
          audioManager.playWinSound().catch(error => {
            console.warn('中奖音效播放失败:', error);
          });
        }

        return {
          ...prevState,
          isSpinning: false,
          currentAngle: prevState.targetAngle
        };
      }

      // 继续动画
      animationFrameRef.current = requestAnimationFrame(animationLoop);

      return {
        ...prevState,
        currentAngle
      };
    });
  }, []);

  /**
   * 开始旋转动画
   * @param targetAngle 目标角度（度数）
   * @param duration 动画持续时间（毫秒）
   * @param onComplete 动画完成回调函数
   */
  const startSpin = useCallback((
    targetAngle: number, 
    duration: number, 
    onComplete?: AnimationCompleteCallback
  ) => {
    // 如果已经在旋转，先停止当前动画
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // 保存回调函数
    onCompleteRef.current = onComplete;

    // 处理零持续时间的特殊情况
    if (duration <= 0) {
      setAnimationState({
        isSpinning: false,
        currentAngle: targetAngle,
        targetAngle,
        startTime: performance.now(),
        duration: 0
      });
      
      // 立即调用完成回调
      if (onComplete) {
        onComplete(targetAngle);
      }
      return;
    }

    // 设置新的动画状态
    const startTime = performance.now();
    setAnimationState({
      isSpinning: true,
      currentAngle: 0, // 从0度开始
      targetAngle,
      startTime,
      duration
    });

    // 播放旋转音效
    if (audioManager) {
      audioManager.playSpinSound().catch(error => {
        console.warn('旋转音效播放失败:', error);
      });
    }

    // 开始动画循环
    animationFrameRef.current = requestAnimationFrame(animationLoop);
  }, [animationLoop, audioManager]);

  /**
   * 停止旋转动画
   */
  const stopSpin = useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // 停止旋转音效
    if (audioManager) {
      audioManager.stopSpinSound();
    }

    setAnimationState(prevState => ({
      ...prevState,
      isSpinning: false
    }));
  }, [audioManager]);

  /**
   * 重置角度到初始状态
   */
  const resetAngle = useCallback(() => {
    // 先停止动画
    stopSpin();

    // 重置状态
    setAnimationState({
      isSpinning: false,
      currentAngle: 0,
      targetAngle: 0,
      startTime: 0,
      duration: 0
    });
  }, [stopSpin]);

  // 组件卸载时清理动画
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return {
    isSpinning: animationState.isSpinning,
    currentAngle: animationState.currentAngle,
    startSpin,
    stopSpin,
    resetAngle
  };
};