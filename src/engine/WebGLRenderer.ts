/**
 * WebGL Rendering Engine
 * 
 * Architecture:
 * - Uses WebGL for rendering all images and videos as GPU textures
 * - Implements custom shaders for transformations and effects
 * - Manages texture lifecycle and memory
 * - Supports multiple simultaneous video playback with efficient texture updates
 */

export interface Transform {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
}

export interface Asset {
  id: string;
  type: 'image' | 'video';
  element: HTMLImageElement | HTMLVideoElement;
  transform: Transform;
  selected: boolean;
  texture: WebGLTexture | null;
  width: number;
  height: number;
}

export class WebGLRenderer {
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private assets: Map<string, Asset> = new Map();
  private positionBuffer: WebGLBuffer | null = null;
  private texCoordBuffer: WebGLBuffer | null = null;
  
  // Shader attribute/uniform locations
  private positionLocation: number = -1;
  private texCoordLocation: number = -1;
  private matrixLocation: WebGLUniformLocation | null = null;
  private textureLocation: WebGLUniformLocation | null = null;
  private brightnessLocation: WebGLUniformLocation | null = null;
  private lastLogTime: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: false, // Better performance
    });

    if (!gl) {
      throw new Error('WebGL not supported');
    }

    this.gl = gl;
    this.program = this.createShaderProgram();
    this.setupBuffers();
    this.setupAttributesAndUniforms();

    // Enable blending for transparency
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  /**
   * Vertex shader with transformation matrix support
   */
  private getVertexShader(): string {
    return `
      attribute vec2 a_position;
      attribute vec2 a_texCoord;
      uniform mat3 u_matrix;
      varying vec2 v_texCoord;

      void main() {
        vec3 position = u_matrix * vec3(a_position, 1.0);
        gl_Position = vec4(position.xy, 0.0, 1.0);
        v_texCoord = a_texCoord;
      }
    `;
  }

  /**
   * Fragment shader with brightness control (simple shader effect)
   */
  private getFragmentShader(): string {
    return `
      precision mediump float;
      varying vec2 v_texCoord;
      uniform sampler2D u_texture;
      uniform float u_brightness;

      void main() {
        vec4 color = texture2D(u_texture, v_texCoord);
        // Apply brightness adjustment
        color.rgb += u_brightness;
        gl_FragColor = color;
      }
    `;
  }

  private createShaderProgram(): WebGLProgram {
    const gl = this.gl;
    
    // Compile vertex shader
    const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertexShader, this.getVertexShader());
    gl.compileShader(vertexShader);

    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      throw new Error('Vertex shader compilation failed: ' + gl.getShaderInfoLog(vertexShader));
    }

    // Compile fragment shader
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, this.getFragmentShader());
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      throw new Error('Fragment shader compilation failed: ' + gl.getShaderInfoLog(fragmentShader));
    }

    // Link program
    const program = gl.createProgram()!;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error('Program linking failed: ' + gl.getProgramInfoLog(program));
    }

    return program;
  }

  private setupBuffers(): void {
    const gl = this.gl;

    // Position buffer (rectangle vertices in unit square: 0 to 1)
    this.positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    const positions = new Float32Array([
      -0.5, -0.5,
       0.5, -0.5,
      -0.5,  0.5,
      -0.5,  0.5,
       0.5, -0.5,
       0.5,  0.5,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    // Texture coordinate buffer
    this.texCoordBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    const texCoords = new Float32Array([
      0, 0,
      1, 0,
      0, 1,
      0, 1,
      1, 0,
      1, 1,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW);
  }

  private setupAttributesAndUniforms(): void {
    const gl = this.gl;
    gl.useProgram(this.program);

    this.positionLocation = gl.getAttribLocation(this.program, 'a_position');
    this.texCoordLocation = gl.getAttribLocation(this.program, 'a_texCoord');
    this.matrixLocation = gl.getUniformLocation(this.program, 'u_matrix');
    this.textureLocation = gl.getUniformLocation(this.program, 'u_texture');
    this.brightnessLocation = gl.getUniformLocation(this.program, 'u_brightness');
  }

  /**
   * Add an image asset to be rendered
   */
  public addImage(id: string, imageUrl: string): Promise<Asset> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      // Only set crossOrigin for remote URLs
      if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
        img.crossOrigin = 'anonymous';
      }
      
      img.onload = () => {
        // Position images in visible area (center of typical viewport)
        const canvas = this.gl.canvas as HTMLCanvasElement;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const offsetX = (Math.random() - 0.5) * 200;
        const offsetY = (Math.random() - 0.5) * 200;
        
        const asset: Asset = {
          id,
          type: 'image',
          element: img,
          transform: {
            x: centerX + offsetX,
            y: centerY + offsetY,
            scaleX: 1.0,
            scaleY: 1.0,
            rotation: 0,
          },
          selected: false,
          texture: this.createTexture(img),
          width: img.width,
          height: img.height,
        };
        
        console.log('Image loaded:', id, 'at position:', asset.transform.x, asset.transform.y, 'canvas size:', canvas.width, 'x', canvas.height);
        console.log('Image size:', img.width, 'x', img.height, 'scaled to:', asset.transform.scaleX);

        this.assets.set(id, asset);
        console.log('Total assets now:', this.assets.size);
        resolve(asset);
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = imageUrl;
    });
  }

  /**
   * Add a video asset to be rendered
   */
  public addVideo(id: string, videoUrl: string): Promise<Asset> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      // Only set crossOrigin for remote URLs
      if (videoUrl.startsWith('http://') || videoUrl.startsWith('https://')) {
        video.crossOrigin = 'anonymous';
      }
      video.loop = true;
      video.muted = true; // Required for autoplay
      video.playsInline = true;

      video.onloadedmetadata = () => {
        // Position videos in visible area (center of typical viewport)
        const canvas = this.gl.canvas as HTMLCanvasElement;
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const offsetX = (Math.random() - 0.5) * 400;
        const offsetY = (Math.random() - 0.5) * 300;
        
        const asset: Asset = {
          id,
          type: 'video',
          element: video,
          transform: {
            x: centerX + offsetX,
            y: centerY + offsetY,
            scaleX: 0.5,
            scaleY: 0.5,
            rotation: 0,
          },
          selected: false,
          texture: this.createTexture(video),
          width: video.videoWidth,
          height: video.videoHeight,
        };
        
        console.log('Video loaded:', id, 'at position:', asset.transform.x, asset.transform.y);

        this.assets.set(id, asset);
        video.play().catch(console.error);
        resolve(asset);
      };

      video.onerror = () => reject(new Error('Failed to load video'));
      video.src = videoUrl;
    });
  }

  /**
   * Create a WebGL texture from an image or video element
   */
  private createTexture(source: HTMLImageElement | HTMLVideoElement): WebGLTexture {
    const gl = this.gl;
    const texture = gl.createTexture();
    
    if (!texture) {
      console.error('Failed to create WebGL texture');
      throw new Error('Failed to create texture');
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    
    // Set texture parameters for non-power-of-2 textures
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    try {
      // Upload the image/video to the texture
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      
      // Check for WebGL errors
      const error = gl.getError();
      if (error !== gl.NO_ERROR) {
        console.error('WebGL error during texture upload:', error);
      } else {
        console.log('✓ Texture uploaded successfully for', source instanceof HTMLImageElement ? 'image' : 'video');
      }
    } catch (e) {
      console.error('Failed to upload texture data:', e);
      throw e;
    }

    return texture;
  }

  /**
   * Update video textures (called every frame for video assets)
   */
  private updateVideoTextures(): void {
    const gl = this.gl;

    this.assets.forEach((asset) => {
      if (asset.type === 'video' && asset.texture) {
        const video = asset.element as HTMLVideoElement;
        
        // Only update if video is playing and has new frame
        if (video.readyState >= video.HAVE_CURRENT_DATA) {
          gl.bindTexture(gl.TEXTURE_2D, asset.texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
        }
      }
    });
  }

  /**
   * Create transformation matrix for an asset
   */
  private createTransformMatrix(asset: Asset, canvasWidth: number, canvasHeight: number): Float32Array {
    const { x, y, scaleX, scaleY, rotation } = asset.transform;
    const { width, height } = asset;

    // Calculate final dimensions
    const finalWidth = width * scaleX;
    const finalHeight = height * scaleY;

    // Convert to clip space (-1 to 1)
    const x1 = (x - finalWidth / 2) * 2 / canvasWidth - 1;
    const y1 = -((y - finalHeight / 2) * 2 / canvasHeight - 1);
    const x2 = (x + finalWidth / 2) * 2 / canvasWidth - 1;
    const y2 = -((y + finalHeight / 2) * 2 / canvasHeight - 1);

    // For now, ignore rotation to simplify
    // Create simple scale and translation matrix
    const sx = (x2 - x1);
    const sy = (y2 - y1);
    const tx = (x1 + x2) / 2;
    const ty = (y1 + y2) / 2;

    const matrix = new Float32Array(9);
    matrix[0] = sx;
    matrix[1] = 0;
    matrix[2] = 0;
    matrix[3] = 0;
    matrix[4] = sy;
    matrix[5] = 0;
    matrix[6] = tx;
    matrix[7] = ty;
    matrix[8] = 1;

    return matrix;
  }

  /**
   * Main render loop - efficiently renders all assets
   */
  public render(): void {
    const gl = this.gl;
    const canvas = gl.canvas as HTMLCanvasElement;

    // Clear the canvas
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.95, 0.95, 0.95, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Update video textures
    this.updateVideoTextures();

    if (this.assets.size === 0) {
      return; // No assets to render
    }

    gl.useProgram(this.program);

    // Enable vertex attributes
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.enableVertexAttribArray(this.positionLocation);
    gl.vertexAttribPointer(this.positionLocation, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    gl.enableVertexAttribArray(this.texCoordLocation);
    gl.vertexAttribPointer(this.texCoordLocation, 2, gl.FLOAT, false, 0, 0);

    // Render each asset
    let renderedCount = 0;
    this.assets.forEach((asset) => {
      if (!asset.texture) {
        console.warn('Asset has no texture:', asset.id);
        return;
      }
      renderedCount++;

      // Bind texture
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, asset.texture);
      gl.uniform1i(this.textureLocation, 0);

      // Set transformation matrix
      const matrix = this.createTransformMatrix(asset, canvas.width, canvas.height);
      gl.uniformMatrix3fv(this.matrixLocation, false, matrix);

      // Set brightness (slightly brighter for selected assets)
      const brightness = asset.selected ? 0.1 : 0.0;
      gl.uniform1f(this.brightnessLocation, brightness);

      // Check if texture is properly bound
      const boundTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);
      if (!boundTexture) {
        console.error('No texture bound for asset:', asset.id);
      }

      // Draw
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      
      // Check for WebGL errors after drawing
      const drawError = gl.getError();
      if (drawError !== gl.NO_ERROR) {
        console.error('WebGL error after drawing asset', asset.id, ':', drawError);
      }
    });
    
    // Log once per second to avoid spam
    if (!this.lastLogTime || Date.now() - this.lastLogTime > 1000) {
      if (renderedCount > 0) {
        console.log('Rendered', renderedCount, 'assets. Canvas:', canvas.width, 'x', canvas.height);
      }
      this.lastLogTime = Date.now();
    }
  }

  /**
   * Get asset at specific position (for selection)
   */
  public getAssetAt(x: number, y: number): Asset | null {
    // Iterate in reverse order (top to bottom)
    const assetsArray = Array.from(this.assets.values()).reverse();

    for (const asset of assetsArray) {
      if (this.isPointInAsset(x, y, asset)) {
        return asset;
      }
    }

    return null;
  }

  private isPointInAsset(x: number, y: number, asset: Asset): boolean {
    const { transform, width, height } = asset;
    const { x: ax, y: ay, scaleX, scaleY, rotation } = transform;

    // Transform point to asset's local space
    const dx = x - ax;
    const dy = y - ay;

    // Apply inverse rotation
    const cos = Math.cos(-rotation);
    const sin = Math.sin(-rotation);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;

    // Check if point is within bounds
    const halfWidth = (width * scaleX) / 2;
    const halfHeight = (height * scaleY) / 2;

    return localX >= -halfWidth && localX <= halfWidth &&
           localY >= -halfHeight && localY <= halfHeight;
  }

  public getAsset(id: string): Asset | undefined {
    return this.assets.get(id);
  }

  public getAllAssets(): Asset[] {
    return Array.from(this.assets.values());
  }

  public updateAssetTransform(id: string, transform: Partial<Transform>): void {
    const asset = this.assets.get(id);
    if (asset) {
      asset.transform = { ...asset.transform, ...transform };
    }
  }

  public setAssetSelected(id: string, selected: boolean): void {
    const asset = this.assets.get(id);
    if (asset) {
      asset.selected = selected;
    }
  }

  public deleteAsset(id: string): void {
    const asset = this.assets.get(id);
    if (asset) {
      // Clean up texture
      if (asset.texture) {
        this.gl.deleteTexture(asset.texture);
      }

      // Stop video if it's playing
      if (asset.type === 'video') {
        const video = asset.element as HTMLVideoElement;
        video.pause();
        video.src = '';
      }

      this.assets.delete(id);
    }
  }

  /**
   * Clean up all WebGL resources
   */
  public dispose(): void {
    const gl = this.gl;

    // Delete all textures
    this.assets.forEach((asset) => {
      if (asset.texture) {
        gl.deleteTexture(asset.texture);
      }
      if (asset.type === 'video') {
        const video = asset.element as HTMLVideoElement;
        video.pause();
        video.src = '';
      }
    });

    // Delete buffers
    if (this.positionBuffer) gl.deleteBuffer(this.positionBuffer);
    if (this.texCoordBuffer) gl.deleteBuffer(this.texCoordBuffer);

    // Delete program
    gl.deleteProgram(this.program);

    this.assets.clear();
  }

  public resize(width: number, height: number): void {
    const canvas = this.gl.canvas as HTMLCanvasElement;
    canvas.width = width;
    canvas.height = height;
    this.gl.viewport(0, 0, width, height);
  }
}
