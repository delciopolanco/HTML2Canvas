/**
 * Main Whiteboard Component
 * 
 * Integrates WebGL renderer, Canvas overlay, and interaction manager
 * Manages the render loop and component lifecycle
 */

import React, { useEffect, useRef, useState } from 'react';
import { WebGLRenderer, Asset } from '../engine/WebGLRenderer';
import { CanvasOverlay } from '../engine/CanvasOverlay';
import { InteractionManager } from '../engine/InteractionManager';

interface WhiteboardProps {
  onSelectionChange?: (assetId: string | null) => void;
  onAssetsChange?: (assets: Asset[]) => void;
}

export const Whiteboard: React.FC<WhiteboardProps> = ({
  onSelectionChange,
  onAssetsChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  
  const rendererRef = useRef<WebGLRenderer | null>(null);
  const overlayRef = useRef<CanvasOverlay | null>(null);
  const interactionManagerRef = useRef<InteractionManager | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize engines
  useEffect(() => {
    if (!webglCanvasRef.current || !overlayCanvasRef.current || !containerRef.current) {
      return;
    }

    const container = containerRef.current;
    const webglCanvas = webglCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;

    // Set canvas size
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    webglCanvas.width = width;
    webglCanvas.height = height;
    webglCanvas.style.width = `${width}px`;
    webglCanvas.style.height = `${height}px`;
    
    overlayCanvas.width = width;
    overlayCanvas.height = height;
    overlayCanvas.style.width = `${width}px`;
    overlayCanvas.style.height = `${height}px`;

    // Initialize engines
    const renderer = new WebGLRenderer(webglCanvas);
    const overlay = new CanvasOverlay(overlayCanvas);
    const interactionManager = new InteractionManager(overlayCanvas, renderer, overlay);

    rendererRef.current = renderer;
    overlayRef.current = overlay;
    interactionManagerRef.current = interactionManager;

    // Setup selection callback
    interactionManager.setOnSelectionChange((assetId) => {
      if (onSelectionChange) {
        onSelectionChange(assetId);
      }
    });

    setIsInitialized(true);

    // Render loop
    const render = () => {
      renderer.render();
      
      // Clear and redraw overlay
      overlay.clear();
      const selectedId = interactionManager.getSelectedAssetId();
      if (selectedId) {
        const asset = renderer.getAsset(selectedId);
        if (asset) {
          overlay.drawSelection(asset);
        }
      }

      // Notify assets change
      if (onAssetsChange) {
        onAssetsChange(renderer.getAllAssets());
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    // Handle resize
    const handleResize = () => {
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      
      renderer.resize(newWidth, newHeight);
      overlay.resize(newWidth, newHeight);
      
      webglCanvas.style.width = `${newWidth}px`;
      webglCanvas.style.height = `${newHeight}px`;
      overlayCanvas.style.width = `${newWidth}px`;
      overlayCanvas.style.height = `${newHeight}px`;
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      interactionManager.dispose();
    };
  }, [onSelectionChange, onAssetsChange]);

  // Expose methods via ref
  useEffect(() => {
    if (!isInitialized || !rendererRef.current) return;

    // Store renderer in window for external access (used by parent component)
    (window as any).__whiteboardRenderer = rendererRef.current;
    (window as any).__whiteboardInteraction = interactionManagerRef.current;

    return () => {
      delete (window as any).__whiteboardRenderer;
      delete (window as any).__whiteboardInteraction;
    };
  }, [isInitialized]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* WebGL Canvas - renders actual assets */}
      <canvas
        ref={webglCanvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          display: 'block',
        }}
      />
      
      {/* Overlay Canvas - renders UI elements */}
      <canvas
        ref={overlayCanvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          display: 'block',
          pointerEvents: 'all',
        }}
      />
    </div>
  );
};
