import React from 'react';

interface ControlPanelProps {
  isSpinning: boolean;
  onSpin: () => void;
  audioEnabled: boolean;
  onAudioToggle: (enabled: boolean) => void;
  disabled?: boolean;
}

/**
 * 控制面板组件
 * 创建开始按钮和状态显示，实现按钮的启用/禁用逻辑，添加音效开关控件
 * 需求: 2.1, 2.2, 6.3, 6.4
 */
export const ControlPanel: React.FC<ControlPanelProps> = ({
  isSpinning,
  onSpin,
  audioEnabled,
  onAudioToggle,
  disabled = false
}) => {
  // 按钮是否应该被禁用
  const isButtonDisabled = isSpinning || disabled;

  return (
    <div className="control-panel flex flex-col items-center space-y-4 p-4">
      {/* 主要控制按钮 */}
      <div className="main-controls">
        <button
          onClick={onSpin}
          disabled={isButtonDisabled}
          className={`
            px-8 py-4 text-lg font-bold rounded-lg transition-all duration-200 transform
            ${isButtonDisabled
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl'
            }
          `}
          aria-label={isSpinning ? '转盘旋转中' : '开始抽奖'}
        >
          {isSpinning ? (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>旋转中...</span>
            </div>
          ) : (
            '开始抽奖'
          )}
        </button>
      </div>

      {/* 状态显示 */}
      <div className="status-display text-center">
        {isSpinning ? (
          <div className="text-blue-600 font-medium">
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-pulse w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>转盘正在旋转，请稍候...</span>
            </div>
          </div>
        ) : (
          <div className="text-gray-600">
            {disabled ? '请配置奖品后开始抽奖' : '点击按钮开始抽奖'}
          </div>
        )}
      </div>

      {/* 音效控制 */}
      <div className="audio-controls flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-700 font-medium">音效:</span>
          <button
            onClick={() => onAudioToggle(!audioEnabled)}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              ${audioEnabled ? 'bg-blue-600' : 'bg-gray-300'}
            `}
            aria-label={`${audioEnabled ? '关闭' : '开启'}音效`}
            aria-pressed={audioEnabled}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200
                ${audioEnabled ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
          <span className={`text-sm font-medium ${audioEnabled ? 'text-blue-600' : 'text-gray-500'}`}>
            {audioEnabled ? '开启' : '关闭'}
          </span>
        </div>

        {/* 音效图标 */}
        <div className="ml-2">
          {audioEnabled ? (
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.793L4.617 14H2a1 1 0 01-1-1V7a1 1 0 011-1h2.617l3.766-2.793a1 1 0 01.617-.207zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.983 5.983 0 01-1.757 4.243 1 1 0 01-1.415-1.414A3.983 3.983 0 0013 10a3.983 3.983 0 00-1.172-2.829 1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.617.793L4.617 14H2a1 1 0 01-1-1V7a1 1 0 011-1h2.617l3.766-2.793a1 1 0 01.617-.207zM12.22 6.22a1 1 0 011.414 0l2.829 2.83a1 1 0 010 1.414L13.634 13.3a1 1 0 01-1.414-1.414l2.121-2.121-2.121-2.122a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          )}
        </div>
      </div>

      {/* 辅助信息 */}
      <div className="help-text text-xs text-gray-500 text-center max-w-xs">
        {isSpinning ? (
          '转盘旋转期间无法进行其他操作'
        ) : (
          '开启音效可以获得更好的抽奖体验'
        )}
      </div>
    </div>
  );
};

export default ControlPanel;