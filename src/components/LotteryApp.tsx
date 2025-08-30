import React, { useState, useCallback, useEffect } from 'react';
import { Prize, LotteryConfig } from '../types';
import { ConfigManager, RandomGenerator } from '../utils';
import { WheelComponent } from './WheelComponent';
import { ControlPanel } from './ControlPanel';
import { ResultDisplay } from './ResultDisplay';

/**
 * 主应用组件
 * 集成所有子组件和状态管理，实现完整的抽奖流程控制
 * 需求: 2.1, 2.2, 3.1, 3.4
 */
export const LotteryApp: React.FC = () => {
  // 配置管理器实例
  const [configManager] = useState(() => new ConfigManager());
  const [randomGenerator] = useState(() => new RandomGenerator());

  // 应用状态
  const [config, setConfig] = useState<LotteryConfig>(() => configManager.getCurrentConfig());
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<Prize | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // 动画控制状态
  const [targetAngle, setTargetAngle] = useState<number | undefined>(undefined);
  const [animationKey, setAnimationKey] = useState(0); // 用于强制重新渲染

  /**
   * 更新配置
   * 保存配置到本地存储并更新状态
   */
  const updateConfig = useCallback((newConfig: LotteryConfig) => {
    try {
      configManager.updateConfig(newConfig);
      setConfig(newConfig);
      setError(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '配置更新失败';
      setError(errorMessage);
      console.error('配置更新失败:', err);
    }
  }, [configManager]);

  /**
   * 开始抽奖流程
   * 集成随机算法和动画控制，实现从点击到结果显示的完整流程
   * 需求: 2.1, 2.2, 7.1, 7.2 - 用户点击按钮开始抽奖，转盘开始旋转，使用真随机算法
   */
  const startLottery = useCallback(() => {
    // 防止重复点击
    if (isSpinning) {
      return;
    }

    // 验证奖品配置
    if (!config.prizes || config.prizes.length === 0) {
      setError('请先配置奖品后再开始抽奖');
      return;
    }

    // 验证配置有效性
    const validation = configManager.validateConfig(config);
    if (!validation.isValid) {
      setError(`配置无效: ${validation.errors.join(', ')}`);
      return;
    }

    try {
      // 清除之前的错误和结果
      setError(null);
      setWinner(null);
      setShowResult(false);

      // 生成抽奖结果 - 需求: 7.1, 7.3, 7.4
      const lotteryResult = randomGenerator.generateLotteryResult(config.prizes);
      const selectedPrize = config.prizes[lotteryResult.winnerIndex];

      // 转换角度为度数（转盘组件使用度数）
      const targetAngleDegrees = (lotteryResult.targetAngle * 180) / Math.PI;

      // 设置动画参数并开始旋转
      setTargetAngle(targetAngleDegrees);
      setIsSpinning(true);
      setAnimationKey(prev => prev + 1); // 触发重新渲染

      // 预设中奖者（动画完成后显示）
      setTimeout(() => {
        setWinner(selectedPrize);
      }, config.spinDuration - 100); // 稍早设置，确保动画完成时已准备好

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '抽奖过程中发生错误';
      setError(errorMessage);
      setIsSpinning(false);
      setTargetAngle(undefined);
      console.error('抽奖失败:', err);
    }
  }, [config, configManager, randomGenerator, isSpinning]);

  /**
   * 动画完成回调
   * 需求: 3.1, 3.4 - 确定中奖奖品并重新启用开始按钮
   */
  const handleAnimationComplete = useCallback(() => {
    setIsSpinning(false);
    setShowResult(true);
    setTargetAngle(undefined);
  }, []);

  /**
   * 重新开始抽奖
   * 添加错误处理和状态重置
   * 需求: 3.4 - 重新启用开始按钮允许再次抽奖
   */
  const restartLottery = useCallback(() => {
    try {
      // 重置所有状态
      setWinner(null);
      setShowResult(false);
      setError(null);
      setIsSpinning(false);
      setTargetAngle(undefined);
      setAnimationKey(prev => prev + 1); // 强制重新渲染转盘
    } catch (err) {
      console.error('重置状态失败:', err);
      setError('重置失败，请刷新页面重试');
    }
  }, []);

  /**
   * 关闭结果显示
   * 需求: 3.3 - 显示中奖结果弹窗或提示
   */
  const closeResult = useCallback(() => {
    setShowResult(false);
  }, []);

  /**
   * 紧急停止功能
   * 在出现问题时强制停止所有动画和重置状态
   */
  const emergencyStop = useCallback(() => {
    setIsSpinning(false);
    setShowResult(false);
    setTargetAngle(undefined);
    setError(null);
    setAnimationKey(prev => prev + 1);
  }, []);

  /**
   * 切换音效设置
   * 需求: 6.3, 6.4 - 允许用户开启或关闭音效
   */
  const toggleAudio = useCallback((enabled: boolean) => {
    const newConfig = {
      ...config,
      audioEnabled: enabled
    };
    updateConfig(newConfig);
  }, [config, updateConfig]);

  /**
   * 处理配置错误
   */
  useEffect(() => {
    // 在组件挂载时验证配置
    const validation = configManager.validateConfig(config);
    if (!validation.isValid) {
      console.warn('当前配置存在问题:', validation.errors);
      // 可以选择显示警告或使用默认配置
    }
  }, [config, configManager]);

  /**
   * 错误自动清除和状态监控
   */
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 5000); // 5秒后自动清除错误

      return () => clearTimeout(timer);
    }
  }, [error]);

  /**
   * 状态一致性检查
   * 防止状态不一致导致的问题
   */
  useEffect(() => {
    // 如果旋转状态异常持续，自动重置
    if (isSpinning) {
      const timeout = setTimeout(() => {
        console.warn('检测到异常的旋转状态，自动重置');
        emergencyStop();
        setError('检测到异常状态，已自动重置');
      }, config.spinDuration + 2000); // 比预期时间多2秒

      return () => clearTimeout(timeout);
    }
  }, [isSpinning, config.spinDuration, emergencyStop]);

  /**
   * 配置变更时的状态重置
   */
  useEffect(() => {
    // 当奖品配置发生变化时，重置相关状态
    if (!isSpinning) {
      setWinner(null);
      setShowResult(false);
      setTargetAngle(undefined);
    }
  }, [config.prizes, isSpinning]);

  // 检查是否有可用的奖品
  const hasValidPrizes = config.prizes && config.prizes.length > 0;

  return (
    <div className="lottery-app min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      {/* 头部 */}
      <header className="text-center py-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">
          🎰 大转盘抽奖 🎰
        </h1>
        <p className="text-lg text-gray-600">
          点击开始按钮，转动幸运转盘！
        </p>
      </header>

      {/* 主要内容区域 */}
      <main className="container mx-auto px-4 pb-8">
        <div className="max-w-4xl mx-auto">
          {/* 错误提示 */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-red-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span className="text-red-700 font-medium">错误</span>
                </div>
                <button
                  onClick={emergencyStop}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  重置
                </button>
              </div>
              <p className="text-red-600 mt-1">{error}</p>
            </div>
          )}

          {/* 转盘和控制面板 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* 转盘区域 */}
            <div className="flex justify-center">
              <WheelComponent
                key={animationKey} // 强制重新渲染
                prizes={config.prizes}
                isSpinning={isSpinning}
                onSpin={startLottery}
                winner={winner}
                audioEnabled={config.audioEnabled}
                wheelSize={config.wheelSize}
                targetAngle={targetAngle}
                spinDuration={config.spinDuration}
                onAnimationComplete={handleAnimationComplete}
              />
            </div>

            {/* 控制面板区域 */}
            <div className="flex justify-center">
              <ControlPanel
                isSpinning={isSpinning}
                onSpin={startLottery}
                audioEnabled={config.audioEnabled}
                onAudioToggle={toggleAudio}
                disabled={!hasValidPrizes}
              />
            </div>
          </div>

          {/* 奖品信息展示 */}
          {hasValidPrizes && (
            <div className="mt-12">
              <h2 className="text-2xl font-bold text-gray-800 text-center mb-6">
                🎁 奖品列表 🎁
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {config.prizes.map((prize, index) => (
                  <div
                    key={prize.id}
                    className="bg-white rounded-lg shadow-md p-4 border-2 border-transparent hover:border-gray-200 transition-all duration-200"
                  >
                    <div
                      className="w-full h-12 rounded-lg mb-3 flex items-center justify-center text-white font-bold"
                      style={{ backgroundColor: prize.color }}
                    >
                      {prize.name}
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <div>权重: <span className="font-semibold">{prize.weight}</span></div>
                      <div>概率: <span className="font-semibold">
                        {((prize.weight / config.prizes.reduce((sum, p) => sum + p.weight, 0)) * 100).toFixed(1)}%
                      </span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 无奖品提示 */}
          {!hasValidPrizes && (
            <div className="mt-12 text-center">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8">
                <div className="text-yellow-600 text-6xl mb-4">⚠️</div>
                <h3 className="text-xl font-bold text-yellow-800 mb-2">
                  暂无可用奖品
                </h3>
                <p className="text-yellow-700">
                  请先配置奖品信息后再开始抽奖
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* 结果显示弹窗 */}
      <ResultDisplay
        winner={winner}
        isVisible={showResult}
        onClose={closeResult}
        onRestart={restartLottery}
        showConfetti={config.showConfetti}
      />

      {/* 页脚信息 */}
      <footer className="text-center py-6 text-gray-500 text-sm">
        <p>🍀 祝您好运！🍀</p>
      </footer>
    </div>
  );
};

export default LotteryApp;