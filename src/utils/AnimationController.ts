import { Prize, AnimationState } from '../types';
import { WheelRenderer } from '../components/WheelRenderer';

// 动画状态枚举
export enum AnimationStatus {
  IDLE = 'idle',
  STARTING = 'starting',
  SPINNING = 'spinning',
  STOPPING = 'stopping',
  COMPLETED = 'completed'
}

// 动画事件回调类型
export type AnimationEventCallback = (status: AnimationStatus, data?: any) => void;

// 动画配置接口
export interface AnimationConfig {
  duration: number;           // 动画持续时间 (ms)
  minSpins: number;          // 最小旋转圈数
  maxSpins: number;          // 最大旋转圈数
  easeFunction?: (t: number) => number; // 缓动函数
}

/**
 * 转盘动画控制器
 * 集成旋转动画逻辑，管理动画状态和回调机制
 */
export class AnimationController {
  private renderer: WheelRenderer;
  private animationState: AnimationState;
  private animationFrameId: number | null = null;
  private onStatusChange?: AnimationEventCallback;
  private onComplete?: (winnerIndex: number, finalAngle: number) => void;
  private config: AnimationConfig;

  constructor(renderer: WheelRenderer, config: AnimationConfig) {
    this.renderer = renderer;
    this.config = config;
    this.animationState = {
      isSpinning: false,
      currentAngle: 0,
      targetAngle: 0,
      startTime: 0,
      duration: 0
    };
  }

  /**
   * 设置状态变化回调
   */
  setOnStatusChange(callback: AnimationEventCallback): void {
    this.onStatusChange = callback;
  }

  /**
   * 设置动画完成回调
   */
  setOnComplete(callback: (winnerIndex: number, finalAngle: number) => void): void {
    this.onComplete = callback;
  }

  /**
   * 更新动画配置
   */
  updateConfig(config: Partial<AnimationConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 获取当前动画状态
   */
  getAnimationState(): AnimationState {
    return { ...this.animationState };
  }

  /**
   * 获取当前动画状态枚举
   */
  getStatus(): AnimationStatus {
    if (!this.animationState.isSpinning) {
      return this.animationState.currentAngle > 0 ? AnimationStatus.COMPLETED : AnimationStatus.IDLE;
    }
    return AnimationStatus.SPINNING;
  }

  /**
   * 开始旋转动画
   */
  startSpin(prizes: Prize[], targetPrizeIndex: number): void {
    if (this.animationState.isSpinning) {
      this.stopSpin();
    }

    // 触发开始状态
    this.emitStatusChange(AnimationStatus.STARTING);

    // 计算目标角度
    const targetAngle = this.calculateTargetAngle(prizes.length, targetPrizeIndex);
    
    // 处理零持续时间的特殊情况
    if (this.config.duration <= 0) {
      this.animationState = {
        isSpinning: false,
        currentAngle: targetAngle,
        targetAngle,
        startTime: performance.now(),
        duration: 0
      };
      
      // 立即完成动画
      this.completeAnimation(prizes);
      return;
    }
    
    // 设置动画状态
    this.animationState = {
      isSpinning: true,
      currentAngle: 0,
      targetAngle,
      startTime: performance.now(),
      duration: this.config.duration
    };

    // 触发旋转状态
    this.emitStatusChange(AnimationStatus.SPINNING);

    // 开始动画循环
    this.startAnimationLoop(prizes);
  }

  /**
   * 停止旋转动画
   */
  stopSpin(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    this.animationState.isSpinning = false;
    this.emitStatusChange(AnimationStatus.COMPLETED);
  }

  /**
   * 重置动画状态
   */
  reset(): void {
    this.stopSpin();
    this.animationState = {
      isSpinning: false,
      currentAngle: 0,
      targetAngle: 0,
      startTime: 0,
      duration: 0
    };
    this.renderer.clearHighlight();
    this.emitStatusChange(AnimationStatus.IDLE);
  }

  /**
   * 计算目标角度
   */
  private calculateTargetAngle(prizeCount: number, targetPrizeIndex: number): number {
    // 每个奖品的角度
    const anglePerPrize = 360 / prizeCount;
    
    // 目标奖品的中心角度
    const prizeAngle = targetPrizeIndex * anglePerPrize + anglePerPrize / 2;
    
    // 添加随机旋转圈数
    const randomSpins = this.config.minSpins + 
      Math.random() * (this.config.maxSpins - this.config.minSpins);
    const totalRotation = randomSpins * 360;
    
    // 计算最终角度 (需要反向计算，因为指针固定，转盘旋转)
    const finalAngle = totalRotation + (360 - prizeAngle);
    
    return finalAngle;
  }

  /**
   * 开始动画循环
   */
  private startAnimationLoop(prizes: Prize[]): void {
    const animate = (currentTime: number) => {
      if (!this.animationState.isSpinning) {
        return;
      }

      const elapsed = currentTime - this.animationState.startTime;
      const progress = Math.min(elapsed / this.animationState.duration, 1);

      // 使用缓动函数计算当前角度
      const easeFunction = this.config.easeFunction || this.defaultEaseFunction;
      const easedProgress = easeFunction(progress);
      const currentAngle = this.animationState.targetAngle * easedProgress;

      // 更新当前角度
      this.animationState.currentAngle = currentAngle;

      // 将角度转换为弧度并绘制转盘
      const angleInRadians = (currentAngle * Math.PI) / 180;
      this.renderer.drawCompleteWheel(prizes, angleInRadians);

      // 检查动画是否完成
      if (progress >= 1) {
        this.completeAnimation(prizes);
        return;
      }

      // 继续动画
      this.animationFrameId = requestAnimationFrame(animate);
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  /**
   * 完成动画
   */
  private completeAnimation(prizes: Prize[]): void {
    this.animationState.isSpinning = false;
    
    // 触发停止状态
    this.emitStatusChange(AnimationStatus.STOPPING);

    // 计算最终的中奖奖品索引
    const finalAngleInRadians = (this.animationState.currentAngle * Math.PI) / 180;
    const winnerIndex = this.renderer.getPointerTargetIndex(prizes, finalAngleInRadians);

    // 高亮中奖区域
    this.renderer.highlightWinner(winnerIndex);
    
    // 重新绘制以显示高亮效果
    this.renderer.drawCompleteWheel(prizes, finalAngleInRadians);

    // 触发完成状态
    this.emitStatusChange(AnimationStatus.COMPLETED, { winnerIndex, finalAngle: this.animationState.currentAngle });

    // 调用完成回调
    if (this.onComplete) {
      this.onComplete(winnerIndex, this.animationState.currentAngle);
    }
  }

  /**
   * 默认缓动函数 (三次贝塞尔曲线 - 逐渐减速)
   */
  private defaultEaseFunction(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  /**
   * 触发状态变化事件
   */
  private emitStatusChange(status: AnimationStatus, data?: any): void {
    if (this.onStatusChange) {
      this.onStatusChange(status, data);
    }
  }

  /**
   * 检查是否正在旋转
   */
  isSpinning(): boolean {
    return this.animationState.isSpinning;
  }

  /**
   * 获取当前角度 (度数)
   */
  getCurrentAngle(): number {
    return this.animationState.currentAngle;
  }

  /**
   * 获取目标角度 (度数)
   */
  getTargetAngle(): number {
    return this.animationState.targetAngle;
  }

  /**
   * 获取动画进度 (0-1)
   */
  getProgress(): number {
    if (!this.animationState.isSpinning || this.animationState.duration === 0) {
      return this.animationState.currentAngle > 0 ? 1 : 0;
    }

    const elapsed = performance.now() - this.animationState.startTime;
    return Math.min(elapsed / this.animationState.duration, 1);
  }

  /**
   * 暂停动画
   */
  pause(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * 恢复动画
   */
  resume(prizes: Prize[]): void {
    if (this.animationState.isSpinning && this.animationFrameId === null) {
      // 调整开始时间以补偿暂停的时间
      const elapsed = performance.now() - this.animationState.startTime;
      this.animationState.startTime = performance.now() - elapsed;
      this.startAnimationLoop(prizes);
    }
  }
}