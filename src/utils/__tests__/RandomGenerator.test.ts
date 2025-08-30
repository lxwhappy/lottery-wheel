import { describe, it, expect, beforeEach } from 'vitest';
import { RandomGenerator } from '../RandomGenerator';
import { Prize } from '../../types';

describe('RandomGenerator', () => {
  let randomGenerator: RandomGenerator;
  let testPrizes: Prize[];

  beforeEach(() => {
    randomGenerator = new RandomGenerator();
    testPrizes = [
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
  });

  describe('weightedRandom', () => {
    it('应该返回有效的奖品索引', () => {
      const result = randomGenerator.weightedRandom(testPrizes);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(testPrizes.length);
      expect(Number.isInteger(result)).toBe(true);
    });

    it('应该在空奖品列表时抛出错误', () => {
      expect(() => randomGenerator.weightedRandom([])).toThrow('奖品列表不能为空');
      expect(() => randomGenerator.weightedRandom(null as any)).toThrow('奖品列表不能为空');
      expect(() => randomGenerator.weightedRandom(undefined as any)).toThrow('奖品列表不能为空');
    });

    it('应该在权重无效时抛出错误', () => {
      const invalidPrizes = [
        { ...testPrizes[0], weight: 0 },
        { ...testPrizes[1], weight: -5 },
        { ...testPrizes[2], weight: 'invalid' as any }
      ];

      expect(() => randomGenerator.weightedRandom([invalidPrizes[0]])).toThrow('权重必须是正数');
      expect(() => randomGenerator.weightedRandom([invalidPrizes[1]])).toThrow('权重必须是正数');
      expect(() => randomGenerator.weightedRandom([invalidPrizes[2]])).toThrow('权重必须是正数');
    });

    it('应该根据权重分布选择奖品', () => {
      // 使用极端权重测试分布
      const extremePrizes: Prize[] = [
        { id: '1', name: '高权重', color: '#FF0000', weight: 90 },
        { id: '2', name: '低权重', color: '#00FF00', weight: 10 }
      ];

      const results: number[] = [];
      const iterations = 10000;

      // 运行大量测试以验证概率分布
      for (let i = 0; i < iterations; i++) {
        results.push(randomGenerator.weightedRandom(extremePrizes));
      }

      // 统计结果
      const highWeightCount = results.filter(r => r === 0).length;
      const lowWeightCount = results.filter(r => r === 1).length;

      // 验证分布接近期望值（允许5%的误差）
      const expectedHighRatio = 0.9;
      const actualHighRatio = highWeightCount / iterations;
      const tolerance = 0.05;

      expect(actualHighRatio).toBeGreaterThan(expectedHighRatio - tolerance);
      expect(actualHighRatio).toBeLessThan(expectedHighRatio + tolerance);
    });

    it('应该在单个奖品时总是返回索引0', () => {
      const singlePrize = [testPrizes[0]];
      
      for (let i = 0; i < 100; i++) {
        expect(randomGenerator.weightedRandom(singlePrize)).toBe(0);
      }
    });

    it('应该处理相等权重的情况', () => {
      const equalWeightPrizes: Prize[] = [
        { id: '1', name: '奖品1', color: '#FF0000', weight: 25 },
        { id: '2', name: '奖品2', color: '#00FF00', weight: 25 },
        { id: '3', name: '奖品3', color: '#0000FF', weight: 25 },
        { id: '4', name: '奖品4', color: '#FFFF00', weight: 25 }
      ];

      const results: number[] = [];
      const iterations = 10000;

      for (let i = 0; i < iterations; i++) {
        results.push(randomGenerator.weightedRandom(equalWeightPrizes));
      }

      // 验证每个奖品的选中次数大致相等（允许10%的误差）
      const expectedCount = iterations / 4;
      const tolerance = expectedCount * 0.1;

      for (let i = 0; i < 4; i++) {
        const count = results.filter(r => r === i).length;
        expect(count).toBeGreaterThan(expectedCount - tolerance);
        expect(count).toBeLessThan(expectedCount + tolerance);
      }
    });
  });

  describe('calculateTargetAngle', () => {
    it('应该返回有效的角度值', () => {
      const angle = randomGenerator.calculateTargetAngle(0, 4);
      expect(typeof angle).toBe('number');
      expect(angle).toBeGreaterThanOrEqual(0);
      expect(angle).toBeLessThan(2 * Math.PI);
    });

    it('应该在无效参数时抛出错误', () => {
      expect(() => randomGenerator.calculateTargetAngle(0, 0)).toThrow('奖品总数必须大于0');
      expect(() => randomGenerator.calculateTargetAngle(0, -1)).toThrow('奖品总数必须大于0');
      expect(() => randomGenerator.calculateTargetAngle(-1, 4)).toThrow('奖品索引 -1 超出范围');
      expect(() => randomGenerator.calculateTargetAngle(4, 4)).toThrow('奖品索引 4 超出范围');
    });

    it('应该为不同奖品返回不同的角度范围', () => {
      const totalPrizes = 4;
      const anglePerPrize = (2 * Math.PI) / totalPrizes;

      for (let i = 0; i < totalPrizes; i++) {
        const angle = randomGenerator.calculateTargetAngle(i, totalPrizes);
        const expectedCenter = i * anglePerPrize;
        const tolerance = anglePerPrize * 0.5; // 允许在奖品区域内

        // 处理角度归一化后的边界情况
        let minExpected = expectedCenter - tolerance;
        let maxExpected = expectedCenter + tolerance;
        
        if (minExpected < 0) {
          // 如果最小期望值小于0，检查角度是否在 [0, maxExpected] 或 [2π + minExpected, 2π) 范围内
          const isInLowerRange = angle >= 0 && angle <= maxExpected;
          const isInUpperRange = angle >= (2 * Math.PI + minExpected) && angle < 2 * Math.PI;
          expect(isInLowerRange || isInUpperRange).toBe(true);
        } else if (maxExpected >= 2 * Math.PI) {
          // 如果最大期望值大于等于2π，检查角度是否在 [minExpected, 2π) 或 [0, maxExpected - 2π] 范围内
          const isInLowerRange = angle >= minExpected && angle < 2 * Math.PI;
          const isInUpperRange = angle >= 0 && angle <= (maxExpected - 2 * Math.PI);
          expect(isInLowerRange || isInUpperRange).toBe(true);
        } else {
          // 正常情况，角度应该在期望范围内
          expect(angle).toBeGreaterThanOrEqual(minExpected);
          expect(angle).toBeLessThanOrEqual(maxExpected);
        }
      }
    });

    it('应该在同一奖品区域内产生不同的角度', () => {
      const angles: number[] = [];
      const prizeIndex = 0;
      const totalPrizes = 4;

      // 生成多个角度
      for (let i = 0; i < 100; i++) {
        angles.push(randomGenerator.calculateTargetAngle(prizeIndex, totalPrizes));
      }

      // 验证角度有变化（不是所有角度都相同）
      const uniqueAngles = new Set(angles);
      expect(uniqueAngles.size).toBeGreaterThan(1);
    });
  });

  describe('addRandomSpins', () => {
    it('应该返回大于基础角度的值', () => {
      const baseAngle = Math.PI / 4; // 45度
      const result = randomGenerator.addRandomSpins(baseAngle);
      
      expect(result).toBeGreaterThan(baseAngle);
      expect(typeof result).toBe('number');
    });

    it('应该在无效输入时抛出错误', () => {
      expect(() => randomGenerator.addRandomSpins('invalid' as any)).toThrow('基础角度必须是数字');
      expect(() => randomGenerator.addRandomSpins(null as any)).toThrow('基础角度必须是数字');
      expect(() => randomGenerator.addRandomSpins(undefined as any)).toThrow('基础角度必须是数字');
    });

    it('应该添加合理范围的旋转圈数', () => {
      const baseAngle = 0;
      const result = randomGenerator.addRandomSpins(baseAngle);
      
      // 应该添加3-6圈的旋转（18.85 - 37.7弧度）
      const minExpected = 3 * 2 * Math.PI;
      const maxExpected = 6 * 2 * Math.PI;
      
      expect(result).toBeGreaterThanOrEqual(minExpected);
      expect(result).toBeLessThanOrEqual(maxExpected);
    });

    it('应该产生不同的随机旋转值', () => {
      const baseAngle = Math.PI;
      const results: number[] = [];

      for (let i = 0; i < 100; i++) {
        results.push(randomGenerator.addRandomSpins(baseAngle));
      }

      // 验证结果有变化
      const uniqueResults = new Set(results);
      expect(uniqueResults.size).toBeGreaterThan(1);
    });
  });

  describe('generateLotteryResult', () => {
    it('应该返回有效的抽奖结果', () => {
      const result = randomGenerator.generateLotteryResult(testPrizes);
      
      expect(result).toHaveProperty('winnerIndex');
      expect(result).toHaveProperty('targetAngle');
      expect(result.winnerIndex).toBeGreaterThanOrEqual(0);
      expect(result.winnerIndex).toBeLessThan(testPrizes.length);
      expect(typeof result.targetAngle).toBe('number');
      expect(result.targetAngle).toBeGreaterThan(0);
    });

    it('应该产生不同的抽奖结果', () => {
      const results: Array<{ winnerIndex: number; targetAngle: number }> = [];

      for (let i = 0; i < 100; i++) {
        results.push(randomGenerator.generateLotteryResult(testPrizes));
      }

      // 验证有不同的中奖者
      const uniqueWinners = new Set(results.map(r => r.winnerIndex));
      expect(uniqueWinners.size).toBeGreaterThan(1);

      // 验证有不同的角度
      const uniqueAngles = new Set(results.map(r => r.targetAngle));
      expect(uniqueAngles.size).toBeGreaterThan(1);
    });
  });

  describe('静态工具方法', () => {
    describe('normalizeAngle', () => {
      it('应该将角度标准化到 [0, 2π) 范围', () => {
        expect(RandomGenerator.normalizeAngle(0)).toBe(0);
        expect(RandomGenerator.normalizeAngle(Math.PI)).toBe(Math.PI);
        expect(RandomGenerator.normalizeAngle(2 * Math.PI)).toBe(0);
        expect(RandomGenerator.normalizeAngle(3 * Math.PI)).toBeCloseTo(Math.PI);
        expect(RandomGenerator.normalizeAngle(-Math.PI)).toBeCloseTo(Math.PI);
      });
    });

    describe('radiansToDegrees', () => {
      it('应该正确转换弧度到角度', () => {
        expect(RandomGenerator.radiansToDegrees(0)).toBe(0);
        expect(RandomGenerator.radiansToDegrees(Math.PI)).toBe(180);
        expect(RandomGenerator.radiansToDegrees(2 * Math.PI)).toBe(360);
        expect(RandomGenerator.radiansToDegrees(Math.PI / 2)).toBe(90);
      });
    });

    describe('degreesToRadians', () => {
      it('应该正确转换角度到弧度', () => {
        expect(RandomGenerator.degreesToRadians(0)).toBe(0);
        expect(RandomGenerator.degreesToRadians(180)).toBeCloseTo(Math.PI);
        expect(RandomGenerator.degreesToRadians(360)).toBeCloseTo(2 * Math.PI);
        expect(RandomGenerator.degreesToRadians(90)).toBeCloseTo(Math.PI / 2);
      });
    });
  });

  describe('长期概率准确性测试', () => {
    it('应该在大量运行中保持准确的概率分布', () => {
      // 使用已知权重的奖品进行长期测试
      const testPrizesForDistribution: Prize[] = [
        { id: '1', name: '10%奖品', color: '#FF0000', weight: 10 },
        { id: '2', name: '20%奖品', color: '#00FF00', weight: 20 },
        { id: '3', name: '30%奖品', color: '#0000FF', weight: 30 },
        { id: '4', name: '40%奖品', color: '#FFFF00', weight: 40 }
      ];

      const totalWeight = testPrizesForDistribution.reduce((sum, prize) => sum + prize.weight, 0);
      const expectedRatios = testPrizesForDistribution.map(prize => prize.weight / totalWeight);
      
      const results: number[] = [];
      const iterations = 50000; // 大量测试以确保统计显著性

      for (let i = 0; i < iterations; i++) {
        results.push(randomGenerator.weightedRandom(testPrizesForDistribution));
      }

      // 验证每个奖品的实际分布接近期望分布
      for (let i = 0; i < testPrizesForDistribution.length; i++) {
        const count = results.filter(r => r === i).length;
        const actualRatio = count / iterations;
        const expectedRatio = expectedRatios[i];
        const tolerance = 0.02; // 2% 的误差容忍度

        expect(actualRatio).toBeGreaterThan(expectedRatio - tolerance);
        expect(actualRatio).toBeLessThan(expectedRatio + tolerance);
      }
    });
  });

  describe('边界条件和极端配置测试', () => {
    it('应该处理极小权重值', () => {
      const extremelySmallWeightPrizes: Prize[] = [
        { id: '1', name: '极小权重', color: '#FF0000', weight: 0.001 },
        { id: '2', name: '正常权重', color: '#00FF00', weight: 99.999 }
      ];

      // 应该能正常运行而不抛出错误
      expect(() => {
        for (let i = 0; i < 1000; i++) {
          const result = randomGenerator.weightedRandom(extremelySmallWeightPrizes);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThan(2);
        }
      }).not.toThrow();
    });

    it('应该处理大量奖品', () => {
      const manyPrizes: Prize[] = [];
      for (let i = 0; i < 100; i++) {
        manyPrizes.push({
          id: `prize-${i}`,
          name: `奖品${i}`,
          color: '#FF0000',
          weight: 1
        });
      }

      // 应该能正常处理大量奖品
      expect(() => {
        for (let i = 0; i < 1000; i++) {
          const result = randomGenerator.weightedRandom(manyPrizes);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThan(100);
        }
      }).not.toThrow();
    });

    it('应该处理极大权重值', () => {
      const extremelyLargeWeightPrizes: Prize[] = [
        { id: '1', name: '极大权重', color: '#FF0000', weight: 999999 },
        { id: '2', name: '正常权重', color: '#00FF00', weight: 1 }
      ];

      // 应该能正常运行
      expect(() => {
        for (let i = 0; i < 1000; i++) {
          const result = randomGenerator.weightedRandom(extremelyLargeWeightPrizes);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(result).toBeLessThan(2);
        }
      }).not.toThrow();
    });
  });
});