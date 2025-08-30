import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Prize } from '../types';
import { WheelRenderer } from './WheelRenderer';
import { useWheelAnimation } from '../hooks/useWheelAnimation';
import { AudioManager } from '../utils';

interface WheelComponentProps {
  prizes: Prize[];
  isSpinning: boolean;
  onSpin: () => void;
  winner: Prize | null;
  audioEnabled?: boolean;
  wheelSize?: number;
  onAnimationComplete?: () => void;
  targetAngle?: number;
  spinDuration?: number;
}

/**
 * 转盘主组件
 * 集成 Canvas 渲染器和动画 Hook，处理组件生命周期和 Canvas 管理
 * 需求: 1.1, 1.2, 1.3, 1.4
 */
export const WheelComponent: React.FC<WheelComponentProps> = ({
  prizes,
  isSpinning,
  onSpin,
  winner,
  audioEnabled = true,
  wheelSize = 400,
  onAnimationComplete,
  targetAngle,
  spinDuration = 3000
}) => {
  // Canvas 引用
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // 渲染器引用
  const rendererRef = useRef<WheelRenderer | null>(null);
  
  // 音效管理器引用
  const audioManagerRef = useRef<AudioManager | null>(null);
  
  // 组件内部状态
  const [isInitialized, setIsInitialized] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // 初始化音效管理器
  useEffect(() => {
    if (audioEnabled && !audioManagerRef.current) {
      try {
        audioManagerRef.current = new AudioManager();
        audioManagerRef.current.setEnabled(audioEnabled);
        audioManagerRef.current.loadSounds().catch(error => {
          console.warn('音效加载失败，将静音运行:', error);
        });
      } catch (error) {
        console.warn('音效管理器初始化失败:', error);
      }
    }
  }, [audioEnabled]);

  // 动画 Hook
  const { currentAngle, startSpin, resetAngle } = useWheelAnimation({
    audioManager: audioManagerRef.current || undefined
  });

  // 处理外部动画控制
  useEffect(() => {
    if (isSpinning && targetAngle !== undefined) {
      startSpin(targetAngle, spinDuration, onAnimationComplete);
    }
  }, [isSpinning, targetAngle, spinDuration, startSpin, onAnimationComplete]);

  // 初始化 Canvas 和渲染器
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      // 设置 Canvas 尺寸
      canvas.width = wheelSize;
      canvas.height = wheelSize;
      canvas.style.width = `${wheelSize}px`;
      canvas.style.height = `${wheelSize}px`;

      // 创建渲染器
      rendererRef.current = new WheelRenderer(canvas);
      setIsInitialized(true);
      setRenderError(null);
    } catch (error) {
      console.error('Canvas 初始化失败:', error);
      setRenderError('Canvas 渲染器初始化失败，请检查浏览器兼容性');
      setIsInitialized(false);
    }
  }, [wheelSize]);

  // 处理窗口大小变化
  useEffect(() => {
    const handleResize = () => {
      if (rendererRef.current) {
        rendererRef.current.resize(wheelSize, wheelSize);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [wheelSize]);

  // 渲染转盘
  useEffect(() => {
    if (!isInitialized || !rendererRef.current || !prizes.length) {
      return;
    }

    try {
      // 转换角度为弧度
      const angleInRadians = (currentAngle * Math.PI) / 180;
      
      // 绘制完整转盘
      rendererRef.current.drawCompleteWheel(prizes, angleInRadians);
    } catch (error) {
      console.error('转盘渲染失败:', error);
      setRenderError('转盘渲染失败');
    }
  }, [isInitialized, prizes, currentAngle]);

  // 处理中奖高亮
  useEffect(() => {
    if (!rendererRef.current || !winner) {
      return;
    }

    try {
      // 找到中奖奖品的索引
      const winnerIndex = prizes.findIndex(prize => prize.id === winner.id);
      if (winnerIndex >= 0) {
        rendererRef.current.highlightWinner(winnerIndex);
        
        // 重新绘制以显示高亮效果
        const angleInRadians = (currentAngle * Math.PI) / 180;
        rendererRef.current.drawCompleteWheel(prizes, angleInRadians);
      }
    } catch (error) {
      console.error('高亮显示失败:', error);
    }
  }, [winner, prizes, currentAngle]);

  // 清除高亮效果
  const clearHighlight = useCallback(() => {
    if (rendererRef.current) {
      rendererRef.current.clearHighlight();
    }
  }, []);

  // 处理点击事件
  const handleCanvasClick = useCallback(() => {
    if (!isSpinning && prizes.length > 0) {
      clearHighlight();
      onSpin();
    }
  }, [isSpinning, prizes.length, onSpin, clearHighlight]);

  // 开始旋转动画的方法（供父组件调用）
  const spin = useCallback((targetAngle: number, duration: number, onComplete?: () => void) => {
    startSpin(targetAngle, duration, onComplete);
  }, [startSpin]);

  // 重置转盘
  const reset = useCallback(() => {
    resetAngle();
    clearHighlight();
  }, [resetAngle, clearHighlight]);

  // 暴露方法给父组件 (通过 props 而不是 ref)
  React.useEffect(() => {
    // 这些方法可以通过 props 传递给父组件
  }, [spin, reset, clearHighlight]);

  // 渲染错误状态
  if (renderError) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-red-50 border border-red-200 rounded-lg">
        <div className="text-red-600 text-lg font-semibold mb-2">
          渲染错误
        </div>
        <div className="text-red-500 text-sm text-center">
          {renderError}
        </div>
        <div className="text-gray-500 text-xs mt-2">
          请尝试使用现代浏览器或更新您的浏览器版本
        </div>
      </div>
    );
  }

  // 加载状态
  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center" style={{ width: wheelSize, height: wheelSize }}>
        <div className="text-gray-500">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-2"></div>
          <div className="text-sm">初始化转盘...</div>
        </div>
      </div>
    );
  }

  // 空奖品状态
  if (!prizes.length) {
    return (
      <div 
        className="flex items-center justify-center bg-gray-100 border-2 border-dashed border-gray-300 rounded-full"
        style={{ width: wheelSize, height: wheelSize }}
      >
        <div className="text-gray-500 text-center">
          <div className="text-lg font-semibold mb-1">暂无奖品</div>
          <div className="text-sm">请配置奖品后开始抽奖</div>
        </div>
      </div>
    );
  }

  return (
    <div className="wheel-container flex flex-col items-center">
      {/* 转盘 Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          className={`
            rounded-full shadow-lg cursor-pointer transition-all duration-200
            ${isSpinning ? 'cursor-not-allowed' : 'hover:shadow-xl'}
          `}
          onClick={handleCanvasClick}
          style={{
            maxWidth: '100%',
            height: 'auto'
          }}
        />
        
        {/* 旋转状态指示器 */}
        {isSpinning && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm font-semibold">
              旋转中...
            </div>
          </div>
        )}
      </div>

      {/* 转盘信息 */}
      <div className="mt-4 text-center">
        <div className="text-sm text-gray-600">
          {isSpinning ? '转盘旋转中，请稍候...' : '点击转盘开始抽奖'}
        </div>
        {prizes.length > 0 && (
          <div className="text-xs text-gray-500 mt-1">
            共 {prizes.length} 个奖品
          </div>
        )}
      </div>
    </div>
  );
};

export default WheelComponent;