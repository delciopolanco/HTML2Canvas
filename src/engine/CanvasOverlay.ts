/**
 * Canvas2D Overlay
 * 
 * Handles UI rendering on top of WebGL:
 * - Selection boxes and handles
 * - Bounding boxes for assets
 * - Transformation controls (corners for scaling, edges for rotation)
 * - Hit testing for interaction
 */

import { Asset } from './WebGLRenderer';

export interface InteractionHandle {
  type: 'move' | 'scale-tl' | 'scale-tr' | 'scale-bl' | 'scale-br' | 'rotate';
  x: number;
  y: number;
  size: number;
}

export class CanvasOverlay {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get 2D context');
    }
    this.ctx = ctx;
  }

  /**
   * Clear the overlay
   */
  public clear(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Draw selection box and transformation handles for an asset
   */
  public drawSelection(asset: Asset): void {
    const { transform, width, height } = asset;
    const { x, y, scaleX, scaleY, rotation } = transform;

    const ctx = this.ctx;
    ctx.save();

    // Move to asset center
    ctx.translate(x, y);
    ctx.rotate(rotation);

    const w = width * scaleX;
    const h = height * scaleY;
    const halfW = w / 2;
    const halfH = h / 2;

    // Draw bounding box
    ctx.strokeStyle = '#2196F3';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(-halfW, -halfH, w, h);
    ctx.setLineDash([]);

    // Draw corner handles (for scaling)
    this.drawHandle(ctx, -halfW, -halfH);
    this.drawHandle(ctx, halfW, -halfH);
    this.drawHandle(ctx, -halfW, halfH);
    this.drawHandle(ctx, halfW, halfH);

    // Draw rotation handle (above top edge)
    ctx.beginPath();
    ctx.arc(0, -halfH - 20, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#FF9800';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw line from top edge to rotation handle
    ctx.beginPath();
    ctx.moveTo(0, -halfH);
    ctx.lineTo(0, -halfH - 20);
    ctx.strokeStyle = '#FF9800';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draw a transformation handle
   */
  private drawHandle(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const size = 8;
    ctx.fillStyle = '#2196F3';
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - size / 2, y - size / 2, size, size);
  }

  /**
   * Draw bounding boxes for all assets (debug/info mode)
   */
  public drawAllBounds(assets: Asset[]): void {
    const ctx = this.ctx;

    assets.forEach((asset) => {
      const { transform, width, height } = asset;
      const { x, y, scaleX, scaleY, rotation } = transform;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);

      const w = width * scaleX;
      const h = height * scaleY;

      ctx.strokeStyle = asset.selected ? '#2196F3' : '#999';
      ctx.lineWidth = 1;
      ctx.strokeRect(-w / 2, -h / 2, w, h);

      ctx.restore();
    });
  }

  /**
   * Get interaction handles for a selected asset
   */
  public getInteractionHandles(asset: Asset): InteractionHandle[] {
    const { transform, width, height } = asset;
    const { x, y, scaleX, scaleY, rotation } = transform;

    const w = width * scaleX;
    const h = height * scaleY;
    const halfW = w / 2;
    const halfH = h / 2;

    // Transform corners to screen space
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);

    const transformPoint = (localX: number, localY: number) => ({
      x: x + localX * cos - localY * sin,
      y: y + localX * sin + localY * cos,
    });

    const tl = transformPoint(-halfW, -halfH);
    const tr = transformPoint(halfW, -halfH);
    const bl = transformPoint(-halfW, halfH);
    const br = transformPoint(halfW, halfH);
    const rotateHandle = transformPoint(0, -halfH - 20);

    return [
      { type: 'scale-tl', ...tl, size: 8 },
      { type: 'scale-tr', ...tr, size: 8 },
      { type: 'scale-bl', ...bl, size: 8 },
      { type: 'scale-br', ...br, size: 8 },
      { type: 'rotate', ...rotateHandle, size: 6 },
    ];
  }

  /**
   * Check if a point hits an interaction handle
   */
  public getHandleAt(handles: InteractionHandle[], x: number, y: number): InteractionHandle | null {
    for (const handle of handles) {
      const dx = x - handle.x;
      const dy = y - handle.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance <= handle.size + 4) {
        return handle;
      }
    }
    return null;
  }

  public resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
  }
}
