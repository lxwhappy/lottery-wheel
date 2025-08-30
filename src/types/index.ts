// 奖品配置模型
export interface Prize {
  id: string;           // 奖品唯一标识
  name: string;         // 奖品名称
  color: string;        // 显示颜色 (hex)
  weight: number;       // 中奖权重 (1-100)
  textColor?: string;   // 文字颜色 (默认白色)
}

// 系统配置模型
export interface LotteryConfig {
  prizes: Prize[];              // 奖品列表
  wheelSize: number;            // 转盘大小
  spinDuration: number;         // 旋转持续时间 (ms)
  minSpins: number;             // 最小旋转圈数
  maxSpins: number;             // 最大旋转圈数
  audioEnabled: boolean;        // 音效开关
  showConfetti: boolean;        // 庆祝动画开关
}

// 动画状态模型
export interface AnimationState {
  isSpinning: boolean;          // 是否正在旋转
  currentAngle: number;         // 当前角度
  targetAngle: number;          // 目标角度
  startTime: number;            // 开始时间
  duration: number;             // 动画时长
}

// 转盘渲染器配置
export interface WheelRenderConfig {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  radius: number;
}

// 音效管理器接口
export interface AudioManagerInterface {
  loadSounds(): Promise<void>;
  playSpinSound(): void;
  playWinSound(): void;
  setEnabled(enabled: boolean): void;
  isEnabled(): boolean;
}

// 随机生成器接口
export interface RandomGeneratorInterface {
  weightedRandom(prizes: Prize[]): number;
  calculateTargetAngle(prizeIndex: number, totalPrizes: number): number;
  addRandomSpins(baseAngle: number): number;
}

// 配置管理器接口
export interface ConfigManagerInterface {
  loadConfig(): LotteryConfig;
  saveConfig(config: LotteryConfig): void;
  validateConfig(config: LotteryConfig): boolean;
  getDefaultConfig(): LotteryConfig;
}

// 配置验证结果
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// 默认奖品配置
export const DEFAULT_PRIZES: Prize[] = [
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
  },
  {
    id: 'prize-3',
    name: '三等奖',
    color: '#45B7D1',
    weight: 30,
    textColor: '#FFFFFF'
  },
  {
    id: 'prize-4',
    name: '参与奖',
    color: '#96CEB4',
    weight: 40,
    textColor: '#FFFFFF'
  }
];

// 默认系统配置
export const DEFAULT_CONFIG: LotteryConfig = {
  prizes: DEFAULT_PRIZES,
  wheelSize: 400,
  spinDuration: 3000,
  minSpins: 3,
  maxSpins: 6,
  audioEnabled: true,
  showConfetti: true
};

// 配置验证函数
export const validatePrize = (prize: Prize): ValidationResult => {
  const errors: string[] = [];

  if (!prize.id || typeof prize.id !== 'string') {
    errors.push('奖品ID必须是非空字符串');
  }

  if (!prize.name || typeof prize.name !== 'string') {
    errors.push('奖品名称必须是非空字符串');
  }

  if (!prize.color || typeof prize.color !== 'string') {
    errors.push('奖品颜色必须是非空字符串');
  } else if (!/^#[0-9A-Fa-f]{6}$/.test(prize.color)) {
    errors.push('奖品颜色必须是有效的十六进制颜色值 (例如: #FF0000)');
  }

  if (typeof prize.weight !== 'number' || prize.weight <= 0 || prize.weight > 100) {
    errors.push('奖品权重必须是1-100之间的数字');
  }

  if (prize.textColor && !/^#[0-9A-Fa-f]{6}$/.test(prize.textColor)) {
    errors.push('文字颜色必须是有效的十六进制颜色值 (例如: #FFFFFF)');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateLotteryConfig = (config: LotteryConfig): ValidationResult => {
  const errors: string[] = [];

  // 验证奖品列表
  if (!Array.isArray(config.prizes) || config.prizes.length === 0) {
    errors.push('奖品列表不能为空');
  } else {
    // 验证每个奖品
    config.prizes.forEach((prize, index) => {
      const prizeValidation = validatePrize(prize);
      if (!prizeValidation.isValid) {
        errors.push(`奖品 ${index + 1}: ${prizeValidation.errors.join(', ')}`);
      }
    });

    // 检查奖品ID唯一性
    const ids = config.prizes.map(p => p.id);
    const uniqueIds = new Set(ids);
    if (ids.length !== uniqueIds.size) {
      errors.push('奖品ID必须唯一');
    }
  }

  // 验证转盘大小
  if (typeof config.wheelSize !== 'number' || config.wheelSize < 200 || config.wheelSize > 800) {
    errors.push('转盘大小必须是200-800之间的数字');
  }

  // 验证旋转持续时间
  if (typeof config.spinDuration !== 'number' || config.spinDuration < 1000 || config.spinDuration > 10000) {
    errors.push('旋转持续时间必须是1000-10000毫秒之间的数字');
  }

  // 验证最小旋转圈数
  if (typeof config.minSpins !== 'number' || config.minSpins < 1 || config.minSpins > 10) {
    errors.push('最小旋转圈数必须是1-10之间的数字');
  }

  // 验证最大旋转圈数
  if (typeof config.maxSpins !== 'number' || config.maxSpins < 1 || config.maxSpins > 10) {
    errors.push('最大旋转圈数必须是1-10之间的数字');
  }

  // 验证最小和最大旋转圈数的关系
  if (config.minSpins >= config.maxSpins) {
    errors.push('最大旋转圈数必须大于最小旋转圈数');
  }

  // 验证布尔值
  if (typeof config.audioEnabled !== 'boolean') {
    errors.push('音效开关必须是布尔值');
  }

  if (typeof config.showConfetti !== 'boolean') {
    errors.push('庆祝动画开关必须是布尔值');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

// 动画状态验证函数
export const validateAnimationState = (state: AnimationState): ValidationResult => {
  const errors: string[] = [];

  if (typeof state.isSpinning !== 'boolean') {
    errors.push('旋转状态必须是布尔值');
  }

  if (typeof state.currentAngle !== 'number' || state.currentAngle < 0) {
    errors.push('当前角度必须是非负数');
  }

  if (typeof state.targetAngle !== 'number' || state.targetAngle < 0) {
    errors.push('目标角度必须是非负数');
  }

  if (typeof state.startTime !== 'number' || state.startTime < 0) {
    errors.push('开始时间必须是非负数');
  }

  if (typeof state.duration !== 'number' || state.duration <= 0) {
    errors.push('动画时长必须是正数');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};