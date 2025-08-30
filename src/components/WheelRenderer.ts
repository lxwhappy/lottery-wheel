import { Prize, WheelRenderConfig } from '../types';

/**
 * Canvas 转盘渲染器类
 * 负责在 Canvas 上绘制转盘、奖品区域、指针和高亮效果
 */
export class WheelRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: WheelRenderConfig;
  private highlightedPrizeIndex: number = -1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('无法获取 Canvas 2D 渲染上下文');
    }
    this.ctx = ctx;
    
    // 初始化配置
    this.config = this.calculateConfig();
    this.setupCanvas();
  }

  /**
   * 计算渲染配置
   */
  private calculateConfig(): WheelRenderConfig {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 20; // 留出边距

    return {
      canvas: this.canvas,
      width,
      height,
      centerX,
      centerY,
      radius
    };
  }

  /**
   * 设置 Canvas 基础属性
   */
  private setupCanvas(): void {
    // 设置高DPI支持
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
    
    this.ctx.scale(dpr, dpr);
    
    // 重新计算配置
    this.config = this.calculateConfig();
    
    // 设置渲染质量
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
  }

  /**
   * 调整 Canvas 尺寸
   */
  resize(width: number, height: number): void {
    this.canvas.style.width = width + 'px';
    this.canvas.style.height = height + 'px';
    this.setupCanvas();
  }

  /**
   * 清空 Canvas
   */
  clear(): void {
    this.ctx.clearRect(0, 0, this.config.width, this.config.height);
  }

  /**
   * 绘制基本的圆形转盘背景
   */
  private drawWheelBackground(): void {
    const { centerX, centerY, radius } = this.config;
    
    // 绘制外圈阴影
    this.ctx.save();
    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    this.ctx.shadowBlur = 10;
    this.ctx.shadowOffsetX = 0;
    this.ctx.shadowOffsetY = 5;
    
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fill();
    this.ctx.restore();
    
    // 绘制外边框
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    this.ctx.strokeStyle = '#ddd';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  /**
   * 绘制转盘和奖品区域
   */
  drawWheel(prizes: Prize[], currentAngle: number = 0): void {
    if (!prizes || prizes.length === 0) {
      return;
    }

    this.clear();
    this.drawWheelBackground();
    
    const { centerX, centerY, radius } = this.config;
    const anglePerPrize = (Math.PI * 2) / prizes.length;
    
    // 绘制每个奖品扇形区域
    prizes.forEach((prize, index) => {
      const startAngle = index * anglePerPrize + currentAngle;
      const endAngle = (index + 1) * anglePerPrize + currentAngle;
      
      this.drawPrizeSection(prize, index, startAngle, endAngle, centerX, centerY, radius);
    });
    
    // 绘制中心圆
    this.drawCenterCircle();
  }

  /**
   * 绘制单个奖品扇形区域
   */
  private drawPrizeSection(
    prize: Prize, 
    index: number, 
    startAngle: number, 
    endAngle: number, 
    centerX: number, 
    centerY: number, 
    radius: number
  ): void {
    // 绘制扇形背景
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    this.ctx.closePath();
    
    // 如果是高亮奖品，使用高亮颜色
    if (index === this.highlightedPrizeIndex) {
      this.ctx.fillStyle = this.lightenColor(prize.color, 0.3);
    } else {
      this.ctx.fillStyle = prize.color;
    }
    this.ctx.fill();
    
    // 绘制扇形边框
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    this.ctx.restore();
    
    // 绘制奖品名称
    this.drawPrizeText(prize, startAngle, endAngle, centerX, centerY, radius);
  }

  /**
   * 绘制奖品文字
   */
  private drawPrizeText(
    prize: Prize, 
    startAngle: number, 
    endAngle: number, 
    centerX: number, 
    centerY: number, 
    radius: number
  ): void {
    const midAngle = (startAngle + endAngle) / 2;
    const textRadius = radius * 0.7; // 文字距离中心的距离
    
    const textX = centerX + Math.cos(midAngle) * textRadius;
    const textY = centerY + Math.sin(midAngle) * textRadius;
    
    this.ctx.save();
    
    // 计算自适应字体大小
    const angleSpan = endAngle - startAngle;
    const maxTextWidth = radius * 0.4; // 最大文字宽度
    const fontSize = this.calculateOptimalFontSize(prize.name, maxTextWidth, angleSpan);
    
    this.ctx.fillStyle = prize.textColor || '#ffffff';
    this.ctx.font = `bold ${fontSize}px Arial, sans-serif`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    
    // 添加文字阴影以提高可读性
    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    this.ctx.shadowBlur = 2;
    this.ctx.shadowOffsetX = 1;
    this.ctx.shadowOffsetY = 1;
    
    // 如果文字太长，进行换行处理
    this.drawWrappedText(prize.name, textX, textY, maxTextWidth, fontSize);
    
    this.ctx.restore();
  }

  /**
   * 计算最优字体大小
   */
  private calculateOptimalFontSize(text: string, maxWidth: number, angleSpan: number): number {
    const baseFontSize = Math.min(20, this.config.radius / 15);
    const angleFactor = Math.min(1, angleSpan / (Math.PI / 6)); // 基于扇形角度调整
    
    // 测试不同字体大小
    for (let fontSize = baseFontSize * angleFactor; fontSize >= 10; fontSize -= 1) {
      this.ctx.font = `bold ${fontSize}px Arial, sans-serif`;
      const textWidth = this.ctx.measureText(text).width;
      if (textWidth <= maxWidth) {
        return fontSize;
      }
    }
    
    return 10; // 最小字体大小
  }

  /**
   * 绘制自动换行文字
   */
  private drawWrappedText(text: string, x: number, y: number, maxWidth: number, fontSize: number): void {
    const words = text.split('');
    const lines: string[] = [];
    let currentLine = '';
    
    // 如果文字较短，直接绘制
    if (this.ctx.measureText(text).width <= maxWidth) {
      this.ctx.fillText(text, x, y);
      return;
    }
    
    // 按字符分行
    for (const char of words) {
      const testLine = currentLine + char;
      const testWidth = this.ctx.measureText(testLine).width;
      
      if (testWidth > maxWidth && currentLine !== '') {
        lines.push(currentLine);
        currentLine = char;
      } else {
        currentLine = testLine;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    // 绘制多行文字
    const lineHeight = fontSize * 1.2;
    const totalHeight = lines.length * lineHeight;
    const startY = y - totalHeight / 2 + lineHeight / 2;
    
    lines.forEach((line, index) => {
      this.ctx.fillText(line, x, startY + index * lineHeight);
    });
  }

  /**
   * 绘制中心圆
   */
  private drawCenterCircle(): void {
    const { centerX, centerY } = this.config;
    const centerRadius = 30;
    
    // 绘制中心圆背景
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, centerRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = '#333';
    this.ctx.fill();
    
    // 绘制中心圆边框
    this.ctx.strokeStyle = '#fff';
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
    this.ctx.restore();
  }

  /**
   * 绘制指针 (固定在12点钟方向)
   */
  drawPointer(): void {
    const { centerX, centerY, radius } = this.config;
    const pointerLength = radius + 15;
    const pointerWidth = 20;
    
    this.ctx.save();
    
    // 绘制指针阴影
    this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    this.ctx.shadowBlur = 5;
    this.ctx.shadowOffsetX = 2;
    this.ctx.shadowOffsetY = 2;
    
    // 绘制指针主体
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY - pointerLength);
    this.ctx.lineTo(centerX - pointerWidth / 2, centerY - radius + 10);
    this.ctx.lineTo(centerX + pointerWidth / 2, centerY - radius + 10);
    this.ctx.closePath();
    
    // 渐变填充
    const gradient = this.ctx.createLinearGradient(
      centerX - pointerWidth / 2, centerY - pointerLength,
      centerX + pointerWidth / 2, centerY - radius + 10
    );
    gradient.addColorStop(0, '#ff4444');
    gradient.addColorStop(1, '#cc0000');
    
    this.ctx.fillStyle = gradient;
    this.ctx.fill();
    
    // 指针边框
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    
    // 绘制指针中心圆
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fill();
    this.ctx.strokeStyle = '#cc0000';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    
    this.ctx.restore();
  }

  /**
   * 高亮显示中奖区域
   */
  highlightWinner(prizeIndex: number): void {
    this.highlightedPrizeIndex = prizeIndex;
  }

  /**
   * 清除高亮效果
   */
  clearHighlight(): void {
    this.highlightedPrizeIndex = -1;
  }

  /**
   * 绘制中奖高亮效果
   */
  private drawWinnerHighlight(
    startAngle: number, 
    endAngle: number, 
    centerX: number, 
    centerY: number, 
    radius: number
  ): void {
    // 绘制闪烁边框
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.moveTo(centerX, centerY);
    this.ctx.arc(centerX, centerY, radius + 5, startAngle, endAngle);
    this.ctx.closePath();
    
    this.ctx.strokeStyle = '#ffff00';
    this.ctx.lineWidth = 6;
    this.ctx.shadowColor = '#ffff00';
    this.ctx.shadowBlur = 10;
    this.ctx.stroke();
    this.ctx.restore();
  }

  /**
   * 获取当前指针指向的奖品索引
   */
  getPointerTargetIndex(prizes: Prize[], currentAngle: number): number {
    if (!prizes || prizes.length === 0) return -1;
    
    const anglePerPrize = (Math.PI * 2) / prizes.length;
    // 指针指向12点钟方向 (角度为 -π/2)
    const pointerAngle = -Math.PI / 2;
    
    // 计算相对角度
    let relativeAngle = (pointerAngle - currentAngle) % (Math.PI * 2);
    if (relativeAngle < 0) {
      relativeAngle += Math.PI * 2;
    }
    
    // 计算对应的奖品索引
    const index = Math.floor(relativeAngle / anglePerPrize);
    return index % prizes.length;
  }

  /**
   * 完整绘制转盘 (包含指针)
   */
  drawCompleteWheel(prizes: Prize[], currentAngle: number = 0): void {
    this.drawWheel(prizes, currentAngle);
    this.drawPointer();
    
    // 如果有高亮奖品，绘制高亮效果
    if (this.highlightedPrizeIndex >= 0 && prizes && prizes.length > 0) {
      const anglePerPrize = (Math.PI * 2) / prizes.length;
      const startAngle = this.highlightedPrizeIndex * anglePerPrize + currentAngle;
      const endAngle = (this.highlightedPrizeIndex + 1) * anglePerPrize + currentAngle;
      
      this.drawWinnerHighlight(startAngle, endAngle, this.config.centerX, this.config.centerY, this.config.radius);
    }
  }

  /**
   * 颜色变亮函数
   */
  private lightenColor(color: string, amount: number): string {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    const newR = Math.min(255, Math.floor(r + (255 - r) * amount));
    const newG = Math.min(255, Math.floor(g + (255 - g) * amount));
    const newB = Math.min(255, Math.floor(b + (255 - b) * amount));
    
    return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
  }
}