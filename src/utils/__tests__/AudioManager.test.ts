import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AudioManager, AudioConfig } from '../AudioManager';

// Mock HTMLAudioElement
class MockAudio {
  public src: string = '';
  public volume: number = 1;
  public currentTime: number = 0;
  public loop: boolean = false;
  public preload: string = 'none';
  private listeners: { [key: string]: Function[] } = {};

  constructor() {
    // 模拟异步加载完成
    setTimeout(() => {
      this.dispatchEvent('canplaythrough');
    }, 10);
  }

  addEventListener(event: string, callback: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  removeEventListener(event: string, callback: Function) {
    if (this.listeners[event]) {
      const index = this.listeners[event].indexOf(callback);
      if (index > -1) {
        this.listeners[event].splice(index, 1);
      }
    }
  }

  dispatchEvent(event: string) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback());
    }
  }

  async play(): Promise<void> {
    return Promise.resolve();
  }

  pause(): void {
    // Mock pause
  }
}

// Mock global Audio constructor
global.Audio = MockAudio as any;

describe('AudioManager', () => {
  let audioManager: AudioManager;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (audioManager) {
      audioManager.destroy();
    }
  });

  describe('构造函数和初始化', () => {
    it('应该使用默认配置创建实例', () => {
      audioManager = new AudioManager();
      
      expect(audioManager.isEnabled()).toBe(true);
      expect(audioManager.getVolume()).toBe(0.5);
      expect(audioManager.isLoaded()).toBe(false);
    });

    it('应该使用自定义配置创建实例', () => {
      const config: AudioConfig = {
        enabled: false,
        volume: 0.8
      };
      
      audioManager = new AudioManager(config);
      
      expect(audioManager.isEnabled()).toBe(false);
      expect(audioManager.getVolume()).toBe(0.8);
    });
  });

  describe('音效加载', () => {
    it('应该成功加载音效文件', async () => {
      audioManager = new AudioManager();
      
      await audioManager.loadSounds('spin.mp3', 'win.mp3');
      
      expect(audioManager.isLoaded()).toBe(true);
    });

    it('应该处理音效加载失败的情况', async () => {
      // Mock Audio constructor to throw error
      const originalAudio = global.Audio;
      global.Audio = class {
        public src: string = '';
        public volume: number = 1;
        public currentTime: number = 0;
        public loop: boolean = false;
        public preload: string = 'none';
        private listeners: { [key: string]: Function[] } = {};

        constructor() {
          // 模拟加载失败
          setTimeout(() => {
            this.dispatchEvent('error');
          }, 10);
        }

        addEventListener(event: string, callback: Function) {
          if (!this.listeners[event]) {
            this.listeners[event] = [];
          }
          this.listeners[event].push(callback);
        }

        removeEventListener(event: string, callback: Function) {
          if (this.listeners[event]) {
            const index = this.listeners[event].indexOf(callback);
            if (index > -1) {
              this.listeners[event].splice(index, 1);
            }
          }
        }

        dispatchEvent(event: string) {
          if (this.listeners[event]) {
            this.listeners[event].forEach(callback => callback());
          }
        }

        async play(): Promise<void> {
          return Promise.resolve();
        }

        pause(): void {
          // Mock pause
        }
      } as any;

      audioManager = new AudioManager();
      
      // 应该不抛出异常，而是优雅降级
      await audioManager.loadSounds('invalid.mp3');
      
      expect(audioManager.isLoaded()).toBe(false);
      
      // 恢复原始 Audio
      global.Audio = originalAudio;
    });

    it('应该避免重复加载', async () => {
      audioManager = new AudioManager();
      
      const promise1 = audioManager.loadSounds('spin.mp3');
      const promise2 = audioManager.loadSounds('spin.mp3');
      
      // 两次调用应该返回同一个 Promise 实例
      expect(promise1).toStrictEqual(promise2);
      
      await promise1;
      expect(audioManager.isLoaded()).toBe(true);
    });
  });

  describe('音效播放控制', () => {
    beforeEach(async () => {
      audioManager = new AudioManager();
      await audioManager.loadSounds('spin.mp3', 'win.mp3');
    });

    it('应该播放旋转音效', async () => {
      const playSpy = vi.spyOn(MockAudio.prototype, 'play');
      
      await audioManager.playSpinSound();
      
      expect(playSpy).toHaveBeenCalled();
    });

    it('应该播放中奖音效', async () => {
      const playSpy = vi.spyOn(MockAudio.prototype, 'play');
      
      await audioManager.playWinSound();
      
      expect(playSpy).toHaveBeenCalled();
    });

    it('应该停止旋转音效', () => {
      const pauseSpy = vi.spyOn(MockAudio.prototype, 'pause');
      
      audioManager.stopSpinSound();
      
      expect(pauseSpy).toHaveBeenCalled();
    });

    it('当音效被禁用时不应该播放', async () => {
      audioManager.setEnabled(false);
      const playSpy = vi.spyOn(MockAudio.prototype, 'play');
      
      await audioManager.playSpinSound();
      await audioManager.playWinSound();
      
      expect(playSpy).not.toHaveBeenCalled();
    });

    it('当音效未加载时不应该播放', async () => {
      const unloadedManager = new AudioManager();
      const playSpy = vi.spyOn(MockAudio.prototype, 'play');
      
      await unloadedManager.playSpinSound();
      await unloadedManager.playWinSound();
      
      expect(playSpy).not.toHaveBeenCalled();
      
      unloadedManager.destroy();
    });
  });

  describe('音效开关控制', () => {
    beforeEach(async () => {
      audioManager = new AudioManager();
      await audioManager.loadSounds('spin.mp3', 'win.mp3');
    });

    it('应该正确设置和获取音效开关状态', () => {
      expect(audioManager.isEnabled()).toBe(true);
      
      audioManager.setEnabled(false);
      expect(audioManager.isEnabled()).toBe(false);
      
      audioManager.setEnabled(true);
      expect(audioManager.isEnabled()).toBe(true);
    });

    it('禁用音效时应该停止当前播放的音效', () => {
      const stopSpy = vi.spyOn(audioManager, 'stopSpinSound');
      
      audioManager.setEnabled(false);
      
      expect(stopSpy).toHaveBeenCalled();
    });
  });

  describe('音量控制', () => {
    beforeEach(async () => {
      audioManager = new AudioManager();
      await audioManager.loadSounds('spin.mp3', 'win.mp3');
    });

    it('应该正确设置和获取音量', () => {
      expect(audioManager.getVolume()).toBe(0.5);
      
      audioManager.setVolume(0.8);
      expect(audioManager.getVolume()).toBe(0.8);
    });

    it('应该限制音量范围在0-1之间', () => {
      audioManager.setVolume(-0.5);
      expect(audioManager.getVolume()).toBe(0);
      
      audioManager.setVolume(1.5);
      expect(audioManager.getVolume()).toBe(1);
    });
  });

  describe('资源管理', () => {
    it('应该正确销毁资源', async () => {
      audioManager = new AudioManager();
      await audioManager.loadSounds('spin.mp3', 'win.mp3');
      
      expect(audioManager.isLoaded()).toBe(true);
      
      audioManager.destroy();
      
      expect(audioManager.isLoaded()).toBe(false);
    });
  });

  describe('错误处理', () => {
    it('播放音效失败时应该优雅处理', async () => {
      audioManager = new AudioManager();
      await audioManager.loadSounds('spin.mp3', 'win.mp3');
      
      // Mock play method to throw error
      vi.spyOn(MockAudio.prototype, 'play').mockRejectedValue(new Error('播放失败'));
      
      // 应该不抛出异常
      await expect(audioManager.playSpinSound()).resolves.toBeUndefined();
      await expect(audioManager.playWinSound()).resolves.toBeUndefined();
    });
  });
});