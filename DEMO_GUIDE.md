# Demo & Testing Guide

## Quick Start Demo

### 1. Installation & Launch
```bash
npm install
npm run dev
```
Open http://localhost:3000

### 2. Testing Core Features

#### Test 1: Load Multiple Images (5+)
1. Click "📷 Add Image" button 5-6 times
2. **Expected**: Images appear instantly at random positions
3. **Verify**: No lag, smooth 60 FPS

#### Test 2: Load Multiple Videos (3+)
1. Click "🎥 Add Video" button 3-4 times
2. **Expected**: Videos start playing automatically
3. **Verify**: All videos play simultaneously, no stuttering

#### Test 3: Move Assets
1. Click any image or video to select
2. Drag to move
3. **Expected**: Smooth dragging, blue bounding box visible
4. **Verify**: Selected asset highlighted with brightness

#### Test 4: Scale Assets
1. Select an asset
2. Drag any corner handle (blue squares)
3. **Expected**: Asset scales smoothly from corner
4. **Verify**: Maintains quality, no pixelation

#### Test 5: Rotate Assets
1. Select an asset
2. Drag the orange circle handle above the asset
3. **Expected**: Asset rotates around center
4. **Verify**: Smooth rotation, videos continue playing

#### Test 6: Selection & Layer Info
1. Click different assets
2. **Expected**: Sidebar shows selected asset info
3. **Verify**: 
   - Position updates as you move
   - Scale shows in real-time
   - Rotation angle displays correctly

#### Test 7: Delete Assets
1. Select an asset
2. Click "🗑️ Delete Asset" button
3. **Expected**: Asset removed, texture cleaned up
4. **Verify**: Videos stop playing, no memory leak

### 3. Performance Testing

#### Stress Test 1: Many Images
1. Add 10+ images rapidly
2. **Expected**: All render without lag
3. **Verify**: Smooth interaction, no frame drops

#### Stress Test 2: Many Videos
1. Add 5+ videos
2. **Expected**: All play simultaneously
3. **Verify**: 60 FPS maintained, no audio issues

#### Stress Test 3: Heavy Transformations
1. Add 3-4 videos and 5+ images
2. Rapidly move, scale, rotate multiple assets
3. **Expected**: No lag during transformations
4. **Verify**: Videos continue playing smoothly during transforms

### 4. WebGL Verification

Open browser DevTools:

#### Chrome DevTools
1. Press F12
2. Go to "Performance" tab
3. Click record
4. Interact with whiteboard
5. Stop recording
6. **Verify**: 
   - GPU process shows activity
   - 60 FPS maintained
   - No long tasks

#### WebGL Inspector (Optional)
Install [Spector.js](https://spector.babylonjs.com/) extension:
1. Capture frame
2. **Verify**:
   - See texture uploads (images/videos)
   - See shader programs
   - See draw calls (6 vertices per asset)
   - See uniform updates (transformation matrices)

### 5. Visual Verification Checklist

- [ ] All images render with correct aspect ratio
- [ ] All videos play in sync with audio
- [ ] Selection boxes are visible and accurate
- [ ] Corner handles appear at correct positions
- [ ] Rotation handle (orange circle) visible above selected asset
- [ ] Brightness effect visible on selected assets
- [ ] No visual glitches or tearing
- [ ] Smooth animations at 60 FPS

### 6. Edge Cases to Test

#### Multiple Selections
1. Click asset A
2. Click asset B
3. **Expected**: Only B is selected, A deselects

#### Overlapping Assets
1. Add 2 images
2. Move them to overlap
3. Click overlapping region
4. **Expected**: Top asset gets selected

#### Canvas Bounds
1. Drag asset to edge of canvas
2. **Expected**: Asset can be partially off-canvas

#### Rapid Operations
1. Rapidly click "Add Image" 10 times
2. **Expected**: All images load, no crashes
3. **Verify**: Memory usage reasonable (~200 MB)

### 7. Browser Compatibility

Test in:
- [ ] Chrome/Edge (Chromium) - Best performance
- [ ] Firefox - Good performance
- [ ] Safari - Good performance (requires CORS-compatible images)

### 8. Known Limitations

1. **CORS**: Some images may not load due to CORS policies
   - Use images from CORS-enabled domains
   - Current demo uses Picsum (CORS-enabled)

2. **Video Autoplay**: Requires muted videos
   - Solved: Videos are muted by default

3. **Mobile Touch**: Not implemented
   - Desktop mouse/trackpad only

4. **Large Assets**: 4K+ videos may impact performance
   - Tested: Up to 1080p works smoothly

## Performance Metrics

### Expected Results

| Metric | Target | Acceptable | Poor |
|--------|--------|-----------|------|
| FPS with 5 images | 60 | 55-60 | <55 |
| FPS with 3 videos | 60 | 55-60 | <55 |
| FPS with 10 images + 5 videos | 60 | 50-60 | <50 |
| Image load time | <500ms | <1s | >1s |
| Video load time | <2s | <5s | >5s |
| Memory usage (10 assets) | <200 MB | <500 MB | >500 MB |

### How to Measure

#### FPS Counter (Chrome)
1. Press Shift+Cmd+P (Mac) or Shift+Ctrl+P (Windows)
2. Type "Show frames per second (FPS) meter"
3. Press Enter
4. **Verify**: Green bar stays near 60 FPS

#### Memory Usage
1. Open DevTools (F12)
2. Go to "Memory" tab
3. Click "Take heap snapshot"
4. Add 10 assets
5. Take another snapshot
6. **Verify**: Heap size increase is reasonable (~20-30 MB per asset)

## Demo Script for Presentation

### 1-Minute Demo
```
1. "This is a WebGL-powered whiteboard" [show empty canvas]
2. "Let's add some images" [click Add Image 3x]
3. "And multiple videos playing simultaneously" [click Add Video 2x]
4. "All assets are rendered as GPU textures" [point to videos playing]
5. "Smooth transformations with WebGL shaders" [drag, scale, rotate]
6. "Check the FPS counter - solid 60 FPS" [show FPS meter]
```

### 3-Minute Deep Dive
```
1. Architecture overview [show dual-canvas setup]
2. WebGL renderer demo [open ARCHITECTURE.md, show shader code]
3. Performance testing [add 10+ assets, show smooth interaction]
4. Code walkthrough [show WebGLRenderer.ts key methods]
5. Extensibility [show how to add new shaders in ARCHITECTURE.md]
```

## Troubleshooting

### Issue: Images not loading
**Solution**: Check browser console for CORS errors. Use CORS-enabled image URLs.

### Issue: Videos not playing
**Solution**: Videos must be muted for autoplay. Check browser autoplay policies.

### Issue: Low FPS
**Solution**: 
- Close other GPU-intensive apps
- Reduce number of videos (try 2-3)
- Check GPU is not thermal throttling

### Issue: Blank canvas
**Solution**:
- Check browser console for WebGL errors
- Verify WebGL is enabled: Visit https://get.webgl.org/
- Try different browser

### Issue: Transformations feel laggy
**Solution**:
- Reduce number of assets
- Check CPU usage (should be <20%)
- Disable browser extensions

## Success Criteria

The demo is successful if:
1. ✅ 5+ images render simultaneously at 60 FPS
2. ✅ 3+ videos play simultaneously without stuttering
3. ✅ All transformations (move/scale/rotate) are smooth
4. ✅ Selection and UI feedback work correctly
5. ✅ WebGL is clearly being used (via DevTools verification)
6. ✅ Memory usage is reasonable (<500 MB for 10 assets)
7. ✅ No visual glitches or crashes

## Next Steps After Demo

If this were a real project:
1. Add touch support for tablets
2. Implement undo/redo
3. Add more shader effects (blur, filters)
4. Export functionality (save as image/video)
5. Collaborative editing (WebSocket)
6. Accessibility improvements
7. Performance monitoring dashboard
8. Asset library/management
9. Keyboard shortcuts
10. Mobile responsiveness

---

**Ready to demo! 🚀**
