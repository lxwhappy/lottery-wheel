# 设计文档

## 概述

网页版大转盘抽奖程序是一个基于 HTML5 Canvas 的交互式抽奖应用。系统采用模块化架构，包含转盘渲染、动画控制、随机算法、音效管理和配置管理等核心模块。程序支持自定义奖品配置、响应式设计和可选音效功能。

## 架构

### 整体架构
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   用户界面层     │    │   业务逻辑层     │    │   数据层        │
│                │    │                │    │                │
│ - Canvas 渲染   │◄──►│ - 抽奖控制器     │◄──►│ - 奖品配置      │
│ - 用户交互      │    │ - 动画管理器     │    │ - 用户设置      │
│ - 响应式布局    │    │ - 随机算法       │    │                │
│                │    │ - 音效控制       │    │                │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 技术栈
- **前端框架**: 原生 JavaScript (ES6+)
- **图形渲染**: HTML5 Canvas API
- **动画**: requestAnimationFrame + 缓动函数
- **音效**: Web Audio API
- **样式**: CSS3 + 响应式设计
- **构建工具**: 可选 (Webpack/Vite)

## 组件和接口

### 1. 转盘渲染器 (WheelRenderer)

**职责**: 负责转盘的绘制和视觉更新

```javascript
class WheelRenderer {
  constructor(canvas, config)
  drawWheel(prizes, currentAngle)
  drawPointer()
  highlightWinner(prizeIndex)
  resize(width, height)
}
```

**接口**:
- `drawWheel(prizes, currentAngle)`: 绘制转盘和奖品区域
- `drawPointer()`: 绘制中心指针
- `highlightWinner(prizeIndex)`: 高亮中奖区域
- `resize(width, height)`: 响应式尺寸调整

### 2. 动画控制器 (AnimationController)

**职责**: 管理转盘旋转动画和缓动效果

```javascript
class AnimationController {
  constructor(renderer, audioManager)
  startSpin(targetAngle, duration)
  stop()
  isSpinning()
  onSpinComplete(callback)
}
```

**接口**:
- `startSpin(targetAngle, duration)`: 开始旋转动画
- `stop()`: 停止动画
- `isSpinning()`: 检查是否正在旋转
- `onSpinComplete(callback)`: 动画完成回调

### 3. 抽奖控制器 (LotteryController)

**职责**: 核心业务逻辑，协调各个模块

```javascript
class LotteryController {
  constructor(config)
  init()
  startLottery()
  reset()
  updateConfig(newConfig)
}
```

**接口**:
- `init()`: 初始化系统
- `startLottery()`: 开始抽奖流程
- `reset()`: 重置状态
- `updateConfig(newConfig)`: 更新配置

### 4. 随机算法模块 (RandomGenerator)

**职责**: 实现加权随机选择算法

```javascript
class RandomGenerator {
  static weightedRandom(prizes)
  static calculateTargetAngle(prizeIndex, totalPrizes)
  static addRandomSpins(baseAngle)
}
```

**接口**:
- `weightedRandom(prizes)`: 根据权重随机选择奖品
- `calculateTargetAngle(prizeIndex, totalPrizes)`: 计算目标角度
- `addRandomSpins(baseAngle)`: 添加随机旋转圈数

### 5. 音效管理器 (AudioManager)

**职责**: 管理音效播放和用户设置

```javascript
class AudioManager {
  constructor()
  loadSounds()
  playSpinSound()
  playWinSound()
  setEnabled(enabled)
  isEnabled()
}
```

**接口**:
- `loadSounds()`: 加载音效文件
- `playSpinSound()`: 播放旋转音效
- `playWinSound()`: 播放中奖音效
- `setEnabled(enabled)`: 开启/关闭音效

### 6. 配置管理器 (ConfigManager)

**职责**: 管理奖品配置和用户设置

```javascript
class ConfigManager {
  constructor()
  loadConfig()
  saveConfig(config)
  validateConfig(config)
  getDefaultConfig()
}
```

## 数据模型

### 奖品配置模型
```javascript
interface Prize {
  id: string;           // 奖品唯一标识
  name: string;         // 奖品名称
  color: string;        // 显示颜色 (hex)
  weight: number;       // 中奖权重 (1-100)
  textColor?: string;   // 文字颜色 (默认白色)
}
```

### 系统配置模型
```javascript
interface LotteryConfig {
  prizes: Prize[];              // 奖品列表
  wheelSize: number;            // 转盘大小
  spinDuration: number;         // 旋转持续时间 (ms)
  minSpins: number;             // 最小旋转圈数
  maxSpins: number;             // 最大旋转圈数
  audioEnabled: boolean;        // 音效开关
  showConfetti: boolean;        // 庆祝动画开关
}
```

### 动画状态模型
```javascript
interface AnimationState {
  isSpinning: boolean;          // 是否正在旋转
  currentAngle: number;         // 当前角度
  targetAngle: number;          // 目标角度
  startTime: number;            // 开始时间
  duration: number;             // 动画时长
}
```

## 错误处理

### 1. 配置验证错误
- **场景**: 奖品配置无效或为空
- **处理**: 显示错误提示，使用默认配置
- **用户反馈**: 友好的错误消息

### 2. Canvas 渲染错误
- **场景**: 浏览器不支持 Canvas 或渲染失败
- **处理**: 降级到 SVG 或静态图片
- **用户反馈**: 提示浏览器兼容性问题

### 3. 音效加载失败
- **场景**: 音频文件加载失败或浏览器不支持
- **处理**: 静默失败，继续无音效运行
- **用户反馈**: 可选的音效状态指示

### 4. 动画性能问题
- **场景**: 低性能设备动画卡顿
- **处理**: 自动降低动画质量或帧率
- **用户反馈**: 提供性能设置选项

### 5. 移动端兼容性
- **场景**: 移动设备触摸事件或尺寸问题
- **处理**: 响应式适配和触摸事件优化
- **用户反馈**: 确保核心功能可用

## 测试策略

### 1. 单元测试
- **RandomGenerator**: 测试随机算法的分布均匀性
- **ConfigManager**: 测试配置验证和存储
- **AnimationController**: 测试动画状态管理
- **AudioManager**: 测试音效控制逻辑

### 2. 集成测试
- **完整抽奖流程**: 从点击到结果显示的端到端测试
- **配置更新**: 测试动态配置更新功能
- **错误恢复**: 测试各种错误场景的处理

### 3. 视觉测试
- **转盘渲染**: 验证不同奖品数量下的视觉效果
- **动画流畅性**: 测试不同设备上的动画性能
- **响应式布局**: 测试各种屏幕尺寸的适配

### 4. 用户体验测试
- **交互响应**: 测试按钮点击和触摸响应
- **加载性能**: 测试首次加载和资源加载时间
- **可访问性**: 测试键盘导航和屏幕阅读器支持

### 5. 兼容性测试
- **浏览器兼容**: 测试主流浏览器的兼容性
- **移动设备**: 测试 iOS 和 Android 设备
- **性能基准**: 测试低端设备的运行表现

### 6. 随机性测试
- **概率分布**: 长期运行测试验证概率准确性
- **随机性验证**: 确保连续抽奖结果的随机性
- **边界条件**: 测试极端权重配置的行为

## 实现注意事项

### 性能优化
- 使用 Canvas 离屏渲染减少重绘
- 实现对象池避免频繁创建销毁
- 合理使用 requestAnimationFrame 控制帧率

### 用户体验
- 提供视觉反馈确认用户操作
- 实现平滑的加载和过渡动画
- 确保在网络较慢时的优雅降级

### 可维护性
- 模块化设计便于功能扩展
- 详细的代码注释和文档
- 统一的错误处理和日志记录

### 安全性
- 客户端随机算法的透明性
- 防止用户篡改抽奖结果
- 合理的输入验证和清理