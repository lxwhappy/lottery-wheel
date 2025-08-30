/**
 * AudioManager - 管理音效播放和用户设置
 * 
 * 职责:
 * - 加载和管理音效文件
 * - 控制音效的播放和停止
 * - 管理音效开关状态
 * - 提供优雅的降级处理
 */

export interface AudioConfig {
  enabled: boolean;
  volume: number; // 0-1
  spinSoundUrl?: string;
  winSoundUrl?: string;
}

export class AudioManager {
  private enabled: boolean = true;
  private volume: number = 0.5;
  private spinSound: HTMLAudioElement | null = null;
  private winSound: HTMLAudioElement | null = null;
  private loaded: boolean = false;
  private loadPromise: Promise<void> | null = null;

  constructor(config?: Partial<AudioConfig>) {
    this.enabled = config?.enabled ?? true;
    this.volume = config?.volume ?? 0.5;
    
    // 如果提供了音效URL，则加载音效
    if (config?.spinSoundUrl || config?.winSoundUrl) {
      this.loadSounds(config.spinSoundUrl, config.winSoundUrl);
    }
  }

  /**
   * 加载音效文件
   * @param spinSoundUrl 旋转音效URL
   * @param winSoundUrl 中奖音效URL
   */
  public async loadSounds(spinSoundUrl?: string, winSoundUrl?: string): Promise<void> {
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = this._loadSoundsInternal(spinSoundUrl, winSoundUrl);
    return this.loadPromise;
  }

  private async _loadSoundsInternal(spinSoundUrl?: string, winSoundUrl?: string): Promise<void> {
    try {
      const loadPromises: Promise<void>[] = [];

      // 加载旋转音效
      if (spinSoundUrl) {
        const spinPromise = this._loadAudioFile(spinSoundUrl).then(audio => {
          this.spinSound = audio;
          this.spinSound.loop = true; // 旋转音效循环播放
        });
        loadPromises.push(spinPromise);
      }

      // 加载中奖音效
      if (winSoundUrl) {
        const winPromise = this._loadAudioFile(winSoundUrl).then(audio => {
          this.winSound = audio;
        });
        loadPromises.push(winPromise);
      }

      await Promise.all(loadPromises);
      this.loaded = true;
    } catch (error) {
      console.warn('音效加载失败，将以静音模式运行:', error);
      this.loaded = false;
    }
  }

  /**
   * 加载单个音频文件
   */
  private _loadAudioFile(url: string): Promise<HTMLAudioElement> {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      
      audio.addEventListener('canplaythrough', () => {
        resolve(audio);
      });
      
      audio.addEventListener('error', (e) => {
        reject(new Error(`音频文件加载失败: ${url}`));
      });

      // 设置音频属性
      audio.preload = 'auto';
      audio.volume = this.volume;
      audio.src = url;
    });
  }

  /**
   * 播放旋转音效
   */
  public async playSpinSound(): Promise<void> {
    if (!this.enabled || !this.spinSound || !this.loaded) {
      return;
    }

    try {
      // 重置音频到开始位置
      this.spinSound.currentTime = 0;
      this.spinSound.volume = this.volume;
      await this.spinSound.play();
    } catch (error) {
      console.warn('旋转音效播放失败:', error);
    }
  }

  /**
   * 停止旋转音效
   */
  public stopSpinSound(): void {
    if (this.spinSound) {
      this.spinSound.pause();
      this.spinSound.currentTime = 0;
    }
  }

  /**
   * 播放中奖音效
   */
  public async playWinSound(): Promise<void> {
    if (!this.enabled || !this.winSound || !this.loaded) {
      return;
    }

    try {
      // 重置音频到开始位置
      this.winSound.currentTime = 0;
      this.winSound.volume = this.volume;
      await this.winSound.play();
    } catch (error) {
      console.warn('中奖音效播放失败:', error);
    }
  }

  /**
   * 设置音效开关状态
   */
  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    
    // 如果禁用音效，停止当前播放的音效
    if (!enabled) {
      this.stopSpinSound();
    }
  }

  /**
   * 获取音效开关状态
   */
  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * 设置音量 (0-1)
   */
  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    
    if (this.spinSound) {
      this.spinSound.volume = this.volume;
    }
    if (this.winSound) {
      this.winSound.volume = this.volume;
    }
  }

  /**
   * 获取当前音量
   */
  public getVolume(): number {
    return this.volume;
  }

  /**
   * 检查音效是否已加载
   */
  public isLoaded(): boolean {
    return this.loaded;
  }

  /**
   * 销毁音效管理器，释放资源
   */
  public destroy(): void {
    this.stopSpinSound();
    
    if (this.spinSound) {
      this.spinSound.src = '';
      this.spinSound = null;
    }
    
    if (this.winSound) {
      this.winSound.src = '';
      this.winSound = null;
    }
    
    this.loaded = false;
    this.loadPromise = null;
  }
}

// 创建默认的音效管理器实例
export const audioManager = new AudioManager();