import { Prize, RandomGeneratorInterface } from '../types';

/**
 * 随机生成器类
 * 实现加权随机选择算法和角度计算功能
 */
export class RandomGenerator implements RandomGeneratorInterface {
  /**
   * 基于权重的随机选择算法
   * 使用累积权重分布进行随机选择
   * 
   * @param prizes 奖品列表
   * @returns 选中奖品的索引
   */
  weightedRandom(prizes: Prize[]): number {
    if (!prizes || prizes.length === 0) {
      throw new Error('奖品列表不能为空');
    }

    // 验证所有奖品都有有效的权重
    for (let i = 0; i < prizes.length; i++) {
      const weight = prizes[i].weight;
      if (typeof weight !== 'number' || weight <= 0) {
        throw new Error(`奖品 "${prizes[i].name}" 的权重必须是正数`);
      }
    }

    // 计算总权重
    const totalWeight = prizes.reduce((sum, prize) => sum + prize.weight, 0);
    
    // 生成 0 到 totalWeight 之间的随机数
    const randomValue = Math.random() * totalWeight;
    
    // 使用累积权重找到对应的奖品
    let cumulativeWeight = 0;
    for (let i = 0; i < prizes.length; i++) {
      cumulativeWeight += prizes[i].weight;
      if (randomValue <= cumulativeWeight) {
        return i;
      }
    }
    
    // 理论上不应该到达这里，但为了安全返回最后一个奖品
    return prizes.length - 1;
  }

  /**
   * 计算目标角度
   * 根据奖品索引和总奖品数量计算转盘应该停止的角度
   * 
   * @param prizeIndex 中奖奖品的索引
   * @param totalPrizes 总奖品数量
   * @returns 目标角度（弧度）
   */
  calculateTargetAngle(prizeIndex: number, totalPrizes: number): number {
    if (totalPrizes <= 0) {
      throw new Error('奖品总数必须大于0');
    }
    
    if (prizeIndex < 0 || prizeIndex >= totalPrizes) {
      throw new Error(`奖品索引 ${prizeIndex} 超出范围 [0, ${totalPrizes - 1}]`);
    }

    // 每个奖品占据的角度（弧度）
    const anglePerPrize = (2 * Math.PI) / totalPrizes;
    
    // 计算奖品中心角度
    // 注意：索引0对应12点钟方向，顺时针递增
    const prizeAngle = prizeIndex * anglePerPrize;
    
    // 在奖品区域内随机选择一个角度，确保指针指向该奖品
    const randomOffset = (Math.random() - 0.5) * anglePerPrize * 0.8; // 80%的区域内随机
    
    const targetAngle = prizeAngle + randomOffset;
    
    // 确保角度在 [0, 2π) 范围内
    return RandomGenerator.normalizeAngle(targetAngle);
  }

  /**
   * 添加随机旋转圈数
   * 在基础角度上添加随机的完整旋转圈数，增加视觉效果
   * 
   * @param baseAngle 基础目标角度
   * @returns 添加随机旋转后的最终角度
   */
  addRandomSpins(baseAngle: number): number {
    if (typeof baseAngle !== 'number') {
      throw new Error('基础角度必须是数字');
    }

    // 随机生成3-6圈的额外旋转
    const minSpins = 3;
    const maxSpins = 6;
    const randomSpins = Math.random() * (maxSpins - minSpins) + minSpins;
    
    // 将随机圈数转换为弧度并添加到基础角度
    const additionalAngle = randomSpins * 2 * Math.PI;
    
    return baseAngle + additionalAngle;
  }

  /**
   * 生成完整的抽奖结果
   * 结合加权随机选择和角度计算，生成完整的抽奖结果
   * 
   * @param prizes 奖品列表
   * @returns 包含中奖索引和目标角度的结果对象
   */
  generateLotteryResult(prizes: Prize[]): { winnerIndex: number; targetAngle: number } {
    // 使用加权随机选择中奖奖品
    const winnerIndex = this.weightedRandom(prizes);
    
    // 计算基础目标角度
    const baseAngle = this.calculateTargetAngle(winnerIndex, prizes.length);
    
    // 添加随机旋转圈数
    const targetAngle = this.addRandomSpins(baseAngle);
    
    return {
      winnerIndex,
      targetAngle
    };
  }

  /**
   * 角度标准化
   * 将角度标准化到 [0, 2π) 范围内
   * 
   * @param angle 输入角度（弧度）
   * @returns 标准化后的角度
   */
  static normalizeAngle(angle: number): number {
    const twoPi = 2 * Math.PI;
    return ((angle % twoPi) + twoPi) % twoPi;
  }

  /**
   * 弧度转角度
   * 
   * @param radians 弧度值
   * @returns 角度值
   */
  static radiansToDegrees(radians: number): number {
    return (radians * 180) / Math.PI;
  }

  /**
   * 角度转弧度
   * 
   * @param degrees 角度值
   * @returns 弧度值
   */
  static degreesToRadians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
}

// 导出单例实例
export const randomGenerator = new RandomGenerator();