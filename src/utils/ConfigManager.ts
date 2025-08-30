import { 
  LotteryConfig, 
  ConfigManagerInterface, 
  ValidationResult,
  DEFAULT_CONFIG,
  validateLotteryConfig 
} from '../types';

/**
 * 配置管理器类
 * 负责加载、保存、验证和管理抽奖配置
 */
export class ConfigManager implements ConfigManagerInterface {
  private static readonly STORAGE_KEY = 'lottery-wheel-config';
  private currentConfig: LotteryConfig;

  constructor() {
    this.currentConfig = this.loadConfig();
  }

  /**
   * 从本地存储加载配置
   * 如果加载失败或配置无效，则返回默认配置
   */
  loadConfig(): LotteryConfig {
    try {
      const stored = localStorage.getItem(ConfigManager.STORAGE_KEY);
      if (!stored) {
        return { ...DEFAULT_CONFIG };
      }

      const parsed = JSON.parse(stored) as LotteryConfig;
      const validation = this.validateConfig(parsed);
      
      if (validation.isValid) {
        return parsed;
      } else {
        console.warn('存储的配置无效，使用默认配置:', validation.errors);
        return { ...DEFAULT_CONFIG };
      }
    } catch (error) {
      console.error('加载配置失败，使用默认配置:', error);
      return { ...DEFAULT_CONFIG };
    }
  }

  /**
   * 保存配置到本地存储
   * 保存前会进行配置验证
   */
  saveConfig(config: LotteryConfig): void {
    const validation = this.validateConfig(config);
    
    if (!validation.isValid) {
      throw new Error(`配置验证失败: ${validation.errors.join(', ')}`);
    }

    try {
      localStorage.setItem(ConfigManager.STORAGE_KEY, JSON.stringify(config));
      this.currentConfig = { ...config };
    } catch (error) {
      console.error('保存配置失败:', error);
      throw new Error('保存配置失败，可能是存储空间不足');
    }
  }

  /**
   * 验证配置的有效性
   */
  validateConfig(config: LotteryConfig): ValidationResult {
    return validateLotteryConfig(config);
  }

  /**
   * 获取默认配置
   */
  getDefaultConfig(): LotteryConfig {
    return { ...DEFAULT_CONFIG };
  }

  /**
   * 获取当前配置
   */
  getCurrentConfig(): LotteryConfig {
    return { ...this.currentConfig };
  }

  /**
   * 更新当前配置
   * 会自动保存到本地存储
   */
  updateConfig(config: LotteryConfig): void {
    this.saveConfig(config);
  }

  /**
   * 重置为默认配置
   */
  resetToDefault(): void {
    this.saveConfig(this.getDefaultConfig());
  }

  /**
   * 清除存储的配置
   */
  clearStoredConfig(): void {
    try {
      localStorage.removeItem(ConfigManager.STORAGE_KEY);
      this.currentConfig = this.getDefaultConfig();
    } catch (error) {
      console.error('清除配置失败:', error);
    }
  }

  /**
   * 检查是否有存储的配置
   */
  hasStoredConfig(): boolean {
    return localStorage.getItem(ConfigManager.STORAGE_KEY) !== null;
  }

  /**
   * 导出配置为JSON字符串
   */
  exportConfig(): string {
    return JSON.stringify(this.currentConfig, null, 2);
  }

  /**
   * 从JSON字符串导入配置
   */
  importConfig(jsonString: string): void {
    try {
      const config = JSON.parse(jsonString) as LotteryConfig;
      this.saveConfig(config);
    } catch (error) {
      throw new Error('导入配置失败：JSON格式无效');
    }
  }
}

// 创建单例实例
export const configManager = new ConfigManager();