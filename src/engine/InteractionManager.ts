/**
 * Interaction Manager
 * 
 * Handles all user interactions:
 * - Mouse/touch events for selection
 * - Drag to move assets
 * - Corner handles to scale
 * - Rotation handle to rotate
 * - Efficient event handling to avoid unnecessary updates
 */

import { Asset, Transform, WebGLRenderer } from './WebGLRenderer';
import { CanvasOverlay } from './CanvasOverlay';

interface DragState {
  active: boolean;
  type: 'move' | 'scale-tl' | 'scale-tr' | 'scale-bl' | 'scale-br' | 'rotate';
  assetId: string;
  startX: number;
  startY: number;
  startTransform: Transform;
}

export class InteractionManager {
  private renderer: WebGLRenderer;
  private overlay: CanvasOverlay;
  private canvas: HTMLCanvasElement;
  private selectedAssetId: string | null = null;
  private dragState: DragState | null = null;
  private onSelectionChange?: (assetId: string | null) => void;

  constructor(
    canvas: HTMLCanvasElement,
    renderer: WebGLRenderer,
    overlay: CanvasOverlay
  ) {
    this.canvas = canvas;
    this.renderer = renderer;
    this.overlay = overlay;

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('mouseleave', this.handleMouseUp);

    // Update cursor based on hover
    this.canvas.addEventListener('mousemove', this.updateCursor);
  }

  private handleMouseDown = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicking on a handle of selected asset
    if (this.selectedAssetId) {
      const selectedAsset = this.renderer.getAsset(this.selectedAssetId);
      if (selectedAsset) {
        const handles = this.overlay.getInteractionHandles(selectedAsset);
        const handle = this.overlay.getHandleAt(handles, x, y);

        if (handle) {
          // Start drag on handle
          this.dragState = {
            active: true,
            type: handle.type,
            assetId: this.selectedAssetId,
            startX: x,
            startY: y,
            startTransform: { ...selectedAsset.transform },
          };
          return;
        }
      }
    }

    // Check if clicking on an asset
    const asset = this.renderer.getAssetAt(x, y);

    if (asset) {
      // Select asset and start move drag
      this.selectAsset(asset.id);
      this.dragState = {
        active: true,
        type: 'move',
        assetId: asset.id,
        startX: x,
        startY: y,
        startTransform: { ...asset.transform },
      };
    } else {
      // Deselect
      this.selectAsset(null);
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.dragState || !this.dragState.active) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const dx = x - this.dragState.startX;
    const dy = y - this.dragState.startY;

    const asset = this.renderer.getAsset(this.dragState.assetId);
    if (!asset) return;

    switch (this.dragState.type) {
      case 'move':
        this.handleMove(asset, dx, dy);
        break;
      case 'scale-tl':
      case 'scale-tr':
      case 'scale-bl':
      case 'scale-br':
        this.handleScale(asset, dx, dy, this.dragState.type);
        break;
      case 'rotate':
        this.handleRotate(asset, x, y);
        break;
    }
  };

  private handleMouseUp = (): void => {
    this.dragState = null;
  };

  private handleMove(asset: Asset, dx: number, dy: number): void {
    const { startTransform } = this.dragState!;
    this.renderer.updateAssetTransform(asset.id, {
      x: startTransform.x + dx,
      y: startTransform.y + dy,
    });
  }

  private handleScale(asset: Asset, dx: number, dy: number, corner: string): void {
    const { startTransform } = this.dragState!;
    const { rotation } = startTransform;

    // Rotate delta back to asset's local space
    const cos = Math.cos(-rotation);
    const sin = Math.sin(-rotation);
    const localDx = dx * cos - dy * sin;
    const localDy = dx * sin + dy * cos;

    let scaleX = startTransform.scaleX;
    let scaleY = startTransform.scaleY;

    const scaleFactor = 0.01;

    switch (corner) {
      case 'scale-br':
        scaleX += localDx * scaleFactor;
        scaleY += localDy * scaleFactor;
        break;
      case 'scale-bl':
        scaleX -= localDx * scaleFactor;
        scaleY += localDy * scaleFactor;
        break;
      case 'scale-tr':
        scaleX += localDx * scaleFactor;
        scaleY -= localDy * scaleFactor;
        break;
      case 'scale-tl':
        scaleX -= localDx * scaleFactor;
        scaleY -= localDy * scaleFactor;
        break;
    }

    // Prevent negative or too small scales
    scaleX = Math.max(0.1, scaleX);
    scaleY = Math.max(0.1, scaleY);

    this.renderer.updateAssetTransform(asset.id, { scaleX, scaleY });
  }

  private handleRotate(asset: Asset, mouseX: number, mouseY: number): void {
    const { x, y } = asset.transform;

    // Calculate angle from asset center to mouse
    const angle = Math.atan2(mouseY - y, mouseX - x);

    this.renderer.updateAssetTransform(asset.id, {
      rotation: angle,
    });
  }

  private updateCursor = (e: MouseEvent): void => {
    if (this.dragState?.active) return;

    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let cursor = 'default';

    // Check handles first
    if (this.selectedAssetId) {
      const selectedAsset = this.renderer.getAsset(this.selectedAssetId);
      if (selectedAsset) {
        const handles = this.overlay.getInteractionHandles(selectedAsset);
        const handle = this.overlay.getHandleAt(handles, x, y);

        if (handle) {
          cursor = this.getCursorForHandle(handle.type);
        } else {
          // Check if over asset
          const asset = this.renderer.getAssetAt(x, y);
          if (asset) {
            cursor = 'move';
          }
        }
      }
    } else {
      // Check if over any asset
      const asset = this.renderer.getAssetAt(x, y);
      if (asset) {
        cursor = 'pointer';
      }
    }

    this.canvas.style.cursor = cursor;
  };

  private getCursorForHandle(handleType: string): string {
    switch (handleType) {
      case 'scale-tl':
      case 'scale-br':
        return 'nwse-resize';
      case 'scale-tr':
      case 'scale-bl':
        return 'nesw-resize';
      case 'rotate':
        return 'grab';
      default:
        return 'move';
    }
  }

  public selectAsset(assetId: string | null): void {
    // Deselect previous
    if (this.selectedAssetId) {
      this.renderer.setAssetSelected(this.selectedAssetId, false);
    }

    this.selectedAssetId = assetId;

    // Select new
    if (assetId) {
      this.renderer.setAssetSelected(assetId, true);
    }

    if (this.onSelectionChange) {
      this.onSelectionChange(assetId);
    }
  }

  public getSelectedAssetId(): string | null {
    return this.selectedAssetId;
  }

  public setOnSelectionChange(callback: (assetId: string | null) => void): void {
    this.onSelectionChange = callback;
  }

  public dispose(): void {
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('mouseleave', this.handleMouseUp);
    this.canvas.removeEventListener('mousemove', this.updateCursor);
  }
}
