/**
 * Sidebar Component
 * 
 * Displays controls and information about selected assets
 */

import React from 'react';
import { Asset } from '../engine/WebGLRenderer';

interface SidebarProps {
  selectedAsset: Asset | null;
  assets: Asset[];
  onAddImage: () => void;
  onAddVideo: () => void;
  onDeleteAsset: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  selectedAsset,
  assets,
  onAddImage,
  onAddVideo,
  onDeleteAsset,
}) => {
  return (
    <div style={styles.sidebar}>
      <h2 style={styles.title}>WebGL Whiteboard</h2>
      
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Add Assets</h3>
        <button style={styles.button} onClick={onAddImage}>
          📷 Add Image
        </button>
        <button style={styles.button} onClick={onAddVideo}>
          🎥 Add Video
        </button>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>
          Layers ({assets.length})
        </h3>
        <div style={styles.layerList}>
          {assets.length === 0 && (
            <p style={styles.emptyText}>No assets yet</p>
          )}
          {assets.map((asset) => (
            <div
              key={asset.id}
              style={{
                ...styles.layerItem,
                ...(asset.selected ? styles.layerItemSelected : {}),
              }}
            >
              <span style={styles.layerIcon}>
                {asset.type === 'image' ? '📷' : '🎥'}
              </span>
              <span style={styles.layerName}>
                {asset.type} {asset.id.slice(0, 6)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {selectedAsset && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>Selected Asset</h3>
          <div style={styles.propertyList}>
            <div style={styles.property}>
              <span style={styles.propertyLabel}>Type:</span>
              <span style={styles.propertyValue}>{selectedAsset.type}</span>
            </div>
            <div style={styles.property}>
              <span style={styles.propertyLabel}>Position:</span>
              <span style={styles.propertyValue}>
                {Math.round(selectedAsset.transform.x)}, {Math.round(selectedAsset.transform.y)}
              </span>
            </div>
            <div style={styles.property}>
              <span style={styles.propertyLabel}>Scale:</span>
              <span style={styles.propertyValue}>
                {selectedAsset.transform.scaleX.toFixed(2)} × {selectedAsset.transform.scaleY.toFixed(2)}
              </span>
            </div>
            <div style={styles.property}>
              <span style={styles.propertyLabel}>Rotation:</span>
              <span style={styles.propertyValue}>
                {Math.round(selectedAsset.transform.rotation * 180 / Math.PI)}°
              </span>
            </div>
            <div style={styles.property}>
              <span style={styles.propertyLabel}>Size:</span>
              <span style={styles.propertyValue}>
                {selectedAsset.width} × {selectedAsset.height}
              </span>
            </div>
          </div>
          <button
            style={{ ...styles.button, ...styles.deleteButton }}
            onClick={onDeleteAsset}
          >
            🗑️ Delete Asset
          </button>
        </div>
      )}

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Performance Stats</h3>
        <div style={styles.propertyList}>
          <div style={styles.property}>
            <span style={styles.propertyLabel}>Images:</span>
            <span style={styles.propertyValue}>
              {assets.filter(a => a.type === 'image').length}
            </span>
          </div>
          <div style={styles.property}>
            <span style={styles.propertyLabel}>Videos:</span>
            <span style={styles.propertyValue}>
              {assets.filter(a => a.type === 'video').length}
            </span>
          </div>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Controls</h3>
        <ul style={styles.helpList}>
          <li>Click to select an asset</li>
          <li>Drag to move</li>
          <li>Drag corners to scale</li>
          <li>Drag circle handle to rotate</li>
        </ul>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: '300px',
    height: '100%',
    backgroundColor: '#2c3e50',
    color: '#ecf0f1',
    padding: '20px',
    overflowY: 'auto',
    boxShadow: '2px 0 10px rgba(0,0,0,0.1)',
  },
  title: {
    margin: '0 0 20px 0',
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#3498db',
  },
  section: {
    marginBottom: '25px',
    paddingBottom: '20px',
    borderBottom: '1px solid #34495e',
  },
  sectionTitle: {
    margin: '0 0 12px 0',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#95a5a6',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  button: {
    width: '100%',
    padding: '12px',
    marginBottom: '8px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  deleteButton: {
    backgroundColor: '#e74c3c',
    marginTop: '10px',
  },
  layerList: {
    maxHeight: '200px',
    overflowY: 'auto',
  },
  layerItem: {
    padding: '10px',
    marginBottom: '5px',
    backgroundColor: '#34495e',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    fontSize: '13px',
  },
  layerItemSelected: {
    backgroundColor: '#3498db',
    fontWeight: 'bold',
  },
  layerIcon: {
    marginRight: '8px',
    fontSize: '16px',
  },
  layerName: {
    flex: 1,
  },
  propertyList: {
    fontSize: '13px',
  },
  property: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #34495e',
  },
  propertyLabel: {
    color: '#95a5a6',
  },
  propertyValue: {
    color: '#ecf0f1',
    fontWeight: '600',
  },
  helpList: {
    margin: 0,
    paddingLeft: '20px',
    fontSize: '13px',
    lineHeight: '1.8',
    color: '#95a5a6',
  },
  emptyText: {
    color: '#95a5a6',
    fontSize: '13px',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: '20px 0',
  },
};
