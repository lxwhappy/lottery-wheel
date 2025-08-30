import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ConfigManager } from '../ConfigManager';
import { LotteryConfig, DEFAULT_CONFIG, Prize } from '../../types';

describe('ConfigManager', () => {
  let configManager: ConfigManager;
  let mockLocalStorage: any;

  beforeEach(() => {
    // Reset localStorage mock
    mockLocalStorage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      writable: true,
    });

    configManager = new ConfigManager();
  });

  describe('loadConfig', () => {
    it('should return default config when no stored config exists', () => {
      mockLocalStorage.getItem.mockReturnValue(null);
      
      const config = configManager.loadConfig();
      
      expect(config).toEqual(DEFAULT_CONFIG);
      expect(mockLocalStorage.getItem).toHaveBeenCalledWith('lottery-wheel-config');
    });

    it('should return stored config when valid config exists', () => {
      const storedConfig: LotteryConfig = {
        ...DEFAULT_CONFIG,
        wheelSize: 500,
        audioEnabled: false,
      };
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify(storedConfig));
      
      const config = configManager.loadConfig();
      
      expect(config).toEqual(storedConfig);
    });

    it('should return default config when stored config is invalid', () => {
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        prizes: [], // Invalid: empty prizes array
      };
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify(invalidConfig));
      
      const config = configManager.loadConfig();
      
      expect(config).toEqual(DEFAULT_CONFIG);
    });

    it('should return default config when JSON parsing fails', () => {
      mockLocalStorage.getItem.mockReturnValue('invalid json');
      
      const config = configManager.loadConfig();
      
      expect(config).toEqual(DEFAULT_CONFIG);
    });
  });

  describe('saveConfig', () => {
    it('should save valid config to localStorage', () => {
      const validConfig: LotteryConfig = {
        ...DEFAULT_CONFIG,
        wheelSize: 500,
      };
      
      configManager.saveConfig(validConfig);
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'lottery-wheel-config',
        JSON.stringify(validConfig)
      );
    });

    it('should throw error when trying to save invalid config', () => {
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        wheelSize: -100, // Invalid: negative wheel size
      } as LotteryConfig;
      
      expect(() => configManager.saveConfig(invalidConfig)).toThrow();
      expect(mockLocalStorage.setItem).not.toHaveBeenCalled();
    });

    it('should handle localStorage errors gracefully', () => {
      const validConfig = { ...DEFAULT_CONFIG };
      mockLocalStorage.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });
      
      expect(() => configManager.saveConfig(validConfig)).toThrow('保存配置失败');
    });
  });

  describe('validateConfig', () => {
    it('should validate correct config', () => {
      const result = configManager.validateConfig(DEFAULT_CONFIG);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject config with empty prizes', () => {
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        prizes: [],
      };
      
      const result = configManager.validateConfig(invalidConfig);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('奖品列表不能为空');
    });

    it('should reject config with invalid wheel size', () => {
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        wheelSize: 100, // Too small
      };
      
      const result = configManager.validateConfig(invalidConfig);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('转盘大小'))).toBe(true);
    });

    it('should reject config with invalid spin duration', () => {
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        spinDuration: 500, // Too short
      };
      
      const result = configManager.validateConfig(invalidConfig);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('旋转持续时间'))).toBe(true);
    });

    it('should reject config with minSpins >= maxSpins', () => {
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        minSpins: 5,
        maxSpins: 3,
      };
      
      const result = configManager.validateConfig(invalidConfig);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('最大旋转圈数必须大于最小旋转圈数'))).toBe(true);
    });

    it('should reject config with duplicate prize IDs', () => {
      const duplicatePrizes: Prize[] = [
        {
          id: 'same-id',
          name: '奖品1',
          color: '#FF0000',
          weight: 50,
        },
        {
          id: 'same-id', // Duplicate ID
          name: '奖品2',
          color: '#00FF00',
          weight: 50,
        },
      ];
      
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        prizes: duplicatePrizes,
      };
      
      const result = configManager.validateConfig(invalidConfig);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('奖品ID必须唯一'))).toBe(true);
    });
  });

  describe('getDefaultConfig', () => {
    it('should return a copy of default config', () => {
      const defaultConfig = configManager.getDefaultConfig();
      
      expect(defaultConfig).toEqual(DEFAULT_CONFIG);
      expect(defaultConfig).not.toBe(DEFAULT_CONFIG); // Should be a copy
    });
  });

  describe('getCurrentConfig', () => {
    it('should return current config', () => {
      mockLocalStorage.getItem.mockReturnValue(null);
      
      const currentConfig = configManager.getCurrentConfig();
      
      expect(currentConfig).toEqual(DEFAULT_CONFIG);
    });
  });

  describe('updateConfig', () => {
    it('should update and save config', () => {
      const newConfig = {
        ...DEFAULT_CONFIG,
        audioEnabled: false,
      };
      
      configManager.updateConfig(newConfig);
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'lottery-wheel-config',
        JSON.stringify(newConfig)
      );
    });
  });

  describe('resetToDefault', () => {
    it('should reset config to default', () => {
      configManager.resetToDefault();
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'lottery-wheel-config',
        JSON.stringify(DEFAULT_CONFIG)
      );
    });
  });

  describe('clearStoredConfig', () => {
    it('should remove config from localStorage', () => {
      configManager.clearStoredConfig();
      
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('lottery-wheel-config');
    });
  });

  describe('hasStoredConfig', () => {
    it('should return true when config exists in storage', () => {
      mockLocalStorage.getItem.mockReturnValue('{}');
      
      const hasConfig = configManager.hasStoredConfig();
      
      expect(hasConfig).toBe(true);
    });

    it('should return false when no config exists in storage', () => {
      mockLocalStorage.getItem.mockReturnValue(null);
      
      const hasConfig = configManager.hasStoredConfig();
      
      expect(hasConfig).toBe(false);
    });
  });

  describe('exportConfig', () => {
    it('should export current config as JSON string', () => {
      const exported = configManager.exportConfig();
      const parsed = JSON.parse(exported);
      
      expect(parsed).toEqual(DEFAULT_CONFIG);
    });
  });

  describe('importConfig', () => {
    it('should import valid JSON config', () => {
      const configToImport = {
        ...DEFAULT_CONFIG,
        wheelSize: 600,
      };
      const jsonString = JSON.stringify(configToImport);
      
      configManager.importConfig(jsonString);
      
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'lottery-wheel-config',
        JSON.stringify(configToImport)
      );
    });

    it('should throw error for invalid JSON', () => {
      const invalidJson = 'invalid json string';
      
      expect(() => configManager.importConfig(invalidJson)).toThrow('导入配置失败：JSON格式无效');
    });

    it('should throw error for invalid config structure', () => {
      const invalidConfig = {
        ...DEFAULT_CONFIG,
        prizes: [], // Invalid
      };
      const jsonString = JSON.stringify(invalidConfig);
      
      expect(() => configManager.importConfig(jsonString)).toThrow();
    });
  });
});