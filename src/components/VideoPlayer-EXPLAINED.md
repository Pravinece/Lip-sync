# VideoPlayer.jsx - Line by Line Explanation

## Overview
This component plays a video with green screen removal and displays it over a background image.

---

## Line 1: Imports
```javascript
import React, { useRef, useEffect, useState } from 'react';
```
- `React`: Core React library
- `useRef`: Store references to DOM elements (video, canvas) without re-rendering
- `useEffect`: Run code when component mounts (setup video processing)
- `useState`: Track play/pause state

---

## Lines 3-6: Component Setup
```javascript
function VideoPlayer() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
```

**Line 4:** `videoRef` - Reference to the `<video>` element
- Allows us to control video (play/pause) and read frames

**Line 5:** `canvasRef` - Reference to the `<canvas>` element
- Where we draw the processed video (with green removed)

**Line 6:** `isPlaying` - State to track if video is playing
- `false` initially (video starts paused)
- Used to show correct button text (Play/Pause)

---

## Lines 8-47: useEffect - Video Processing Setup
```javascript
useEffect(() => {
```
Runs once when component mounts (empty dependency array `[]` at line 47)

### Lines 9-11: Get References
```javascript
const video = videoRef.current;
const canvas = canvasRef.current;
if (!video || !canvas) return;
```
- Get actual DOM elements from refs
- Exit if elements don't exist yet

### Line 13: Get Canvas Context
```javascript
const ctx = canvas.getContext('2d', { willReadFrequently: true });
```
- `ctx`: Canvas drawing tool (like a paintbrush)
- `'2d'`: 2D drawing mode
- `willReadFrequently: true`: Optimization hint (we read pixels often)

---

## Lines 15-39: processFrame Function
```javascript
const processFrame = () => {
```
This function runs ~60 times per second to process each video frame

### Line 16: Check if Video Playing
```javascript
if (video.paused || video.ended) return;
```
Stop processing if video is paused or finished

### Lines 18-19: Set Canvas Size
```javascript
canvas.width = video.videoWidth || 1920;
canvas.height = video.videoHeight || 1080;
```
- Match canvas size to video resolution
- Fallback to 1920x1080 if video not loaded yet

### Line 21: Draw Video Frame to Canvas
```javascript
ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
```
- Copy current video frame onto canvas
- `(0, 0)`: Start at top-left corner
- `canvas.width, canvas.height`: Fill entire canvas

### Lines 23-24: Get Pixel Data
```javascript
const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
const data = imageData.data;
```
- `imageData`: Object containing all pixel data
- `data`: Array of pixel values [R, G, B, A, R, G, B, A, ...]
  - Every 4 values = 1 pixel
  - R = Red (0-255)
  - G = Green (0-255)
  - B = Blue (0-255)
  - A = Alpha/Transparency (0-255)

**Example:**
```javascript
// First pixel
data[0] = 255  // Red
data[1] = 0    // Green
data[2] = 0    // Blue
data[3] = 255  // Alpha (fully opaque)

// Second pixel
data[4] = 0    // Red
data[5] = 255  // Green (GREEN PIXEL!)
data[6] = 0    // Blue
data[7] = 255  // Alpha
```

### Lines 27-35: Remove Green Screen
```javascript
for (let i = 0; i < data.length; i += 4) {
```
Loop through every pixel (jump by 4 because each pixel = 4 values)

```javascript
const r = data[i];
const g = data[i + 1];
const b = data[i + 2];
```
Get RGB values for current pixel

```javascript
if (g > 100 && g > r * 1.5 && g > b * 1.5) {
  data[i + 3] = 0;
}
```
**Green Detection Logic:**
- `g > 100`: Green value must be at least 100 (not too dark)
- `g > r * 1.5`: Green must be 1.5x more than Red
- `g > b * 1.5`: Green must be 1.5x more than Blue
- If all true → Set alpha to 0 (make transparent)

**Example:**
```javascript
// Green screen pixel
r = 50, g = 200, b = 50
g > 100 ✓ (200 > 100)
g > r * 1.5 ✓ (200 > 75)
g > b * 1.5 ✓ (200 > 75)
→ Make transparent!

// Red object pixel
r = 200, g = 50, b = 50
g > 100 ✗ (50 < 100)
→ Keep visible!
```

### Line 37: Put Processed Data Back
```javascript
ctx.putImageData(imageData, 0, 0);
```
Draw the modified pixel data (with green removed) back to canvas

### Line 38: Schedule Next Frame
```javascript
requestAnimationFrame(processFrame);
```
Call `processFrame` again on next frame (~60fps)
Creates continuous loop

---

## Lines 41-42: Start Processing
```javascript
video.addEventListener('play', processFrame);
if (!video.paused) processFrame();
```
- **Line 41:** When video plays, start processing frames
- **Line 42:** If video already playing, start immediately

---

## Lines 44-46: Cleanup
```javascript
return () => {
  video.removeEventListener('play', processFrame);
};
```
When component unmounts, remove event listener (prevent memory leak)

---

## Lines 49-60: Play/Pause Handler
```javascript
const handlePlayPause = () => {
  const video = videoRef.current;
  if (!video) return;
```
Function called when button is clicked

```javascript
if (video.paused) {
  video.play();
  setIsPlaying(true);
```
If video is paused → Play it and update state

```javascript
} else {
  video.pause();
  setIsPlaying(false);
}
```
If video is playing → Pause it and update state

---

## Lines 62-125: JSX Render

### Lines 63-76: Background Image
```javascript
<img 
  src="/bckg.png" 
  style={{ 
    position: 'absolute',  // Position over entire screen
    top: 0, left: 0,
    width: '100%', height: '100%',
    objectFit: 'cover'     // Fill screen, crop if needed
  }} 
/>
```
Background image layer (bottom)

### Lines 78-86: Hidden Video Element
```javascript
<video 
  ref={videoRef}              // Connect to videoRef
  src="/videoplayback.mp4"    // Video file
  loop                        // Restart when finished
  muted                       // No sound
  crossOrigin="anonymous"     // Allow reading pixels
  style={{ display: 'none' }} // Hide (we show canvas instead)
/>
```
- Video plays but is hidden
- We read frames from it and draw to canvas

### Lines 88-99: Canvas (Processed Video)
```javascript
<canvas 
  ref={canvasRef}
  style={{ 
    position: 'absolute',
    top: 0, left: 0,
    width: '100%', height: '100%',
    objectFit: 'contain'  // Fit inside, maintain aspect ratio
  }} 
/>
```
Shows the processed video (with green removed)

### Lines 101-119: Play/Pause Button
```javascript
<button
  onClick={handlePlayPause}  // Call function when clicked
  style={{
    position: 'absolute',
    bottom: '40px',          // 40px from bottom
    left: '50%',             // Center horizontally
    transform: 'translateX(-50%)',  // Adjust for true center
    // ... styling
  }}
>
  {isPlaying ? '⏸ Pause' : '▶ Play'}
</button>
```
- Shows "▶ Play" when paused
- Shows "⏸ Pause" when playing
- Centered at bottom of screen

---

## Flow Summary

```
1. Component mounts
   ↓
2. useEffect runs → Setup video processing
   ↓
3. User clicks Play button
   ↓
4. handlePlayPause() → video.play()
   ↓
5. 'play' event fires → processFrame() starts
   ↓
6. Every frame (~60fps):
   - Draw video frame to canvas
   - Read all pixels
   - Find green pixels
   - Make green pixels transparent
   - Draw back to canvas
   - Schedule next frame
   ↓
7. User sees: Background image + Video (no green)
   ↓
8. User clicks Pause → video.pause() → processFrame stops
```

---

## Key Concepts

### Canvas Pixel Array Structure
```javascript
[R, G, B, A, R, G, B, A, R, G, B, A, ...]
 └─ Pixel 1 ─┘ └─ Pixel 2 ─┘ └─ Pixel 3 ─┘
```

### Green Screen Detection
```
Is pixel green?
├─ Green value high? (g > 100)
├─ Green > Red? (g > r * 1.5)
└─ Green > Blue? (g > b * 1.5)
   ├─ YES → Make transparent (alpha = 0)
   └─ NO → Keep visible
```

### Layering
```
┌─────────────────────┐
│   Play/Pause Button │ ← Top (z-index: 10)
├─────────────────────┤
│   Canvas (Video)    │ ← Middle (transparent green)
├─────────────────────┤
│   Background Image  │ ← Bottom
└─────────────────────┘
```

---

## Adjusting Green Removal

**More sensitive (remove lighter greens):**
```javascript
if (g > 80 && g > r * 1.3 && g > b * 1.3)
```

**Less sensitive (only bright greens):**
```javascript
if (g > 150 && g > r * 2 && g > b * 2)
```

**Remove specific green shade:**
```javascript
// Target specific RGB values
const targetR = 0, targetG = 255, targetB = 0;
const threshold = 100;

const diff = Math.abs(r - targetR) + Math.abs(g - targetG) + Math.abs(b - targetB);
if (diff < threshold) {
  data[i + 3] = 0; // Make transparent
}
```
