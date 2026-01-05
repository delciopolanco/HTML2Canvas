import { useState, useCallback } from 'react';
import { Whiteboard } from './components/Whiteboard';
import { Sidebar } from './components/Sidebar';
import { Asset, WebGLRenderer } from './engine/WebGLRenderer';
import { InteractionManager } from './engine/InteractionManager';
import './App.css';

// Local asset paths - put your images/videos in public/assets/
// Using online URLs as fallback for testing
const SAMPLE_IMAGES = [
  'https://picsum.photos/400/300?random=1',
  'https://picsum.photos/500/400?random=2',
  'https://picsum.photos/450/350?random=3',
  'https://picsum.photos/600/400?random=4',
  'https://picsum.photos/400/500?random=5',
  'https://picsum.photos/550/350?random=6',
];

const SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
];

let imageCounter = 0;
let videoCounter = 0;

function App() {
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  const handleSelectionChange = useCallback((assetId: string | null) => {
    setSelectedAssetId(assetId);
  }, []);

  const handleAssetsChange = useCallback((newAssets: Asset[]) => {
    setAssets(newAssets);
  }, []);

  const handleAddImage = async () => {
    const renderer = (window as any).__whiteboardRenderer as WebGLRenderer;
    if (!renderer) {
      console.error('Renderer not initialized yet');
      return;
    }

    const imageUrl = SAMPLE_IMAGES[imageCounter % SAMPLE_IMAGES.length];
    console.log('Attempting to load image:', imageUrl);
    imageCounter++;

    setLoading('Loading image...');
    try {
      const asset = await renderer.addImage(`img-${Date.now()}`, imageUrl);
      console.log('✅ Image added successfully:', asset.id);
      setLoading(null);
    } catch (error) {
      console.error('Failed to load image:', error);
      alert('Failed to load image. Make sure the file exists in public/assets/images/');
      setLoading(null);
    }
  };

  const handleAddVideo = async () => {
    const renderer = (window as any).__whiteboardRenderer as WebGLRenderer;
    if (!renderer) {
      console.error('Renderer not initialized yet');
      return;
    }

    const videoUrl = SAMPLE_VIDEOS[videoCounter % SAMPLE_VIDEOS.length];
    console.log('Attempting to load video:', videoUrl);
    videoCounter++;

    setLoading('Loading video...');
    try {
      const asset = await renderer.addVideo(`vid-${Date.now()}`, videoUrl);
      console.log('✅ Video added successfully:', asset.id);
      setLoading(null);
    } catch (error) {
      console.error('Failed to load video:', error);
      alert('Failed to load video. Make sure the file exists in public/assets/videos/');
      setLoading(null);
    }
  };

  const handleDeleteAsset = () => {
    if (!selectedAssetId) return;

    const renderer = (window as any).__whiteboardRenderer as WebGLRenderer;
    const interaction = (window as any).__whiteboardInteraction as InteractionManager;
    
    if (renderer && interaction) {
      renderer.deleteAsset(selectedAssetId);
      interaction.selectAsset(null);
      setSelectedAssetId(null);
    }
  };

  const selectedAsset = assets.find(a => a.id === selectedAssetId) || null;

  return (
    <div className="app">
      <Sidebar
        selectedAsset={selectedAsset}
        assets={assets}
        onAddImage={handleAddImage}
        onAddVideo={handleAddVideo}
        onDeleteAsset={handleDeleteAsset}
      />
      <div className="whiteboard-container">
        <Whiteboard
          onSelectionChange={handleSelectionChange}
          onAssetsChange={handleAssetsChange}
        />
        {loading && (
          <div className="loading-overlay">
            <div className="loading-spinner">{loading}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
