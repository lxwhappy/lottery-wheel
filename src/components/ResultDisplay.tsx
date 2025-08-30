import React, { useEffect, useState } from 'react';
import { Prize } from '../types';

interface ResultDisplayProps {
  winner: Prize | null;
  isVisible: boolean;
  onClose: () => void;
  onRestart: () => void;
  showConfetti?: boolean;
}

/**
 * 结果显示组件
 * 实现中奖结果的弹窗或提示显示，添加庆祝动画效果，实现结果确认和重新开始功能
 * 需求: 3.1, 3.3, 3.4
 */
export const ResultDisplay: React.FC<ResultDisplayProps> = ({
  winner,
  isVisible,
  onClose,
  onRestart,
  showConfetti = true
}) => {
  const [showAnimation, setShowAnimation] = useState(false);

  // 当结果显示时触发动画
  useEffect(() => {
    if (isVisible && winner) {
      setShowAnimation(true);
      // 3秒后自动隐藏动画
      const timer = setTimeout(() => {
        setShowAnimation(false);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [isVisible, winner]);

  // 如果不可见或没有中奖者，不渲染
  if (!isVisible || !winner) {
    return null;
  }

  return (
    <>
      {/* 背景遮罩 */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeIn"
        onClick={onClose}
      >
        {/* 结果弹窗 */}
        <div 
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform animate-slideUp"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 头部 */}
          <div className="relative p-6 text-center">
            {/* 关闭按钮 */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="关闭结果窗口"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* 庆祝图标 */}
            <div className="mb-4">
              <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full ${showAnimation ? 'animate-bounce' : ''}`}>
                <div 
                  className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold"
                  style={{ backgroundColor: winner.color }}
                >
                  🎉
                </div>
              </div>
            </div>

            {/* 恭喜文字 */}
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              🎊 恭喜中奖！🎊
            </h2>
            
            {/* 中奖奖品 */}
            <div className="mb-6">
              <div className="text-lg text-gray-600 mb-2">您获得了</div>
              <div 
                className="inline-block px-6 py-3 rounded-lg text-white font-bold text-xl shadow-lg transform transition-transform hover:scale-105"
                style={{ backgroundColor: winner.color }}
              >
                {winner.name}
              </div>
            </div>

            {/* 奖品详情 */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="text-sm text-gray-600 space-y-1">
                <div>奖品ID: <span className="font-mono text-gray-800">{winner.id}</span></div>
                <div>中奖权重: <span className="font-semibold text-gray-800">{winner.weight}</span></div>
              </div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="px-6 pb-6 flex space-x-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
            >
              确认
            </button>
            <button
              onClick={onRestart}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium hover:from-blue-600 hover:to-purple-700 transition-all transform hover:scale-105"
            >
              再来一次
            </button>
          </div>
        </div>
      </div>

      {/* 庆祝动画效果 */}
      {showConfetti && showAnimation && (
        <div className="fixed inset-0 pointer-events-none z-40">
          {/* 彩带动画 */}
          <div className="absolute inset-0 overflow-hidden">
            {Array.from({ length: 50 }).map((_, i) => (
              <div
                key={i}
                className="absolute animate-confetti"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 3}s`,
                  animationDuration: `${3 + Math.random() * 2}s`
                }}
              >
                <div
                  className="w-2 h-6 opacity-80"
                  style={{
                    backgroundColor: `hsl(${Math.random() * 360}, 70%, 60%)`,
                    transform: `rotate(${Math.random() * 360}deg)`
                  }}
                />
              </div>
            ))}
          </div>

          {/* 闪烁星星 */}
          <div className="absolute inset-0">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={`star-${i}`}
                className="absolute animate-twinkle text-yellow-400 text-2xl"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 2}s`
                }}
              >
                ⭐
              </div>
            ))}
          </div>
        </div>
      )}


    </>
  );
};

export default ResultDisplay;