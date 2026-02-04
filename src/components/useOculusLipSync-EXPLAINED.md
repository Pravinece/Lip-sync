# useOculusLipSync - Line by Line Explanation

## Overview
This hook analyzes audio frequencies in real-time and converts them to mouth shapes (visemes) for 3D character lip sync.

---

## Code Breakdown

### **Line 1-2: Imports**
```javascript
import { useEffect, useRef } from 'react';
```
- `useEffect`: Runs code when component mounts/updates
- `useRef`: Stores values that persist across re-renders without causing re-renders

---

### **Lines 4-19: VISEME_MAP**
```javascript
const VISEME_MAP = {
  sil: { jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 },
  PP: { jawOpen: 0, mouthFunnel: 0.8, mouthSmileLeft: 0 },
  // ... more visemes
};
```
**What it does:**
- Maps phoneme names (like "PP", "SS", "aa") to 3D mouth shapes
- Each viseme has 3 values (0-1):
  - `jawOpen`: How much to open the jaw (0=closed, 1=fully open)
  - `mouthFunnel`: How much to pucker lips (0=flat, 1=full pucker)
  - `mouthSmileLeft`: How much to smile (0=neutral, 1=full smile)

**Example:**
- `PP` (P sound): jaw closed, lips puckered (0.8)
- `aa` (Ah sound): jaw open (0.5), lips flat

---

### **Lines 21-25: Hook Definition & Refs**
```javascript
export const useOculusLipSync = (audioRef, isPlaying, onMorphUpdate) => {
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const isSetupRef = useRef(false);
```

**Parameters:**
- `audioRef`: Reference to HTML `<audio>` element
- `isPlaying`: Boolean - is audio currently playing?
- `onMorphUpdate`: Callback function to update 3D model's mouth

**Refs (persistent storage):**
- `audioContextRef`: Stores Web Audio API context (audio processing engine)
- `analyserRef`: Stores frequency analyzer (reads audio frequencies)
- `sourceRef`: Connects audio element to analyzer
- `animationFrameRef`: Stores animation loop ID (for cleanup)
- `isSetupRef`: Boolean flag - has audio context been created?

---

### **Lines 27-35: useEffect - Early Exit**
```javascript
useEffect(() => {
  
  if (!audioRef?.current || !isPlaying) {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    return;
  }
```

**What it does:**
1. Checks if audio element exists (`audioRef?.current`)
2. Checks if audio is playing (`isPlaying`)
3. If either is false:
   - Stop the animation loop (`cancelAnimationFrame`)
   - Exit early (`return`)

**Why:** No point analyzing audio if there's no audio or it's not playing

---

### **Line 37: Get Audio Element**
```javascript
const audio = audioRef.current;
```
Store the actual HTML audio element in a variable for easier access

---

### **Lines 39-58: setupAudioContext Function**
```javascript
const setupAudioContext = () => {
  
  if (!isSetupRef.current) {
    try {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
```

**Line 41:** Check if setup already done (prevent duplicate connections)

**Line 44:** Create Web Audio API context
- `AudioContext`: Modern browsers
- `webkitAudioContext`: Safari fallback
- This is the "audio processing engine"

```javascript
sourceRef.current = audioContextRef.current.createMediaElementSource(audio);
```
**Line 45:** Connect HTML audio element to Web Audio API
- Takes audio from `<audio>` tag
- Pipes it into Web Audio processing pipeline

```javascript
analyserRef.current = audioContextRef.current.createAnalyser();
analyserRef.current.fftSize = 512;
```
**Lines 46-47:** Create frequency analyzer
- `createAnalyser()`: Creates analyzer node
- `fftSize = 512`: Analyze 512 samples at a time
  - Result: 256 frequency bins (512/2)
  - Each bin represents a frequency range

```javascript
sourceRef.current.connect(analyserRef.current);
analyserRef.current.connect(audioContextRef.current.destination);
```
**Lines 49-50:** Connect audio pipeline
- `source → analyser`: Audio goes into analyzer
- `analyser → destination`: Audio goes to speakers
- Now audio plays AND gets analyzed simultaneously

```javascript
isSetupRef.current = true;
```
**Line 51:** Mark setup as complete (prevent re-setup)

---

### **Lines 60-61: Create Data Array**
```javascript
const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
```
**What it does:**
- Creates array to store frequency data
- `frequencyBinCount`: 256 (because fftSize=512)
- `Uint8Array`: Array of integers 0-255
- Each index = frequency range, value = loudness (0-255)

**Example:**
```
dataArray[0] = 120   // Low frequency (bass) loudness
dataArray[50] = 200  // Mid frequency loudness
dataArray[200] = 30  // High frequency loudness
```

---

### **Lines 63-116: detectViseme Function**
```javascript
const detectViseme = () => {
  if (!isPlaying) return;
```
**Line 64:** Exit if audio stopped playing

```javascript
analyserRef.current.getByteFrequencyData(dataArray);
```
**Line 66:** Fill dataArray with current audio frequencies
- Happens ~60 times per second
- Gets real-time snapshot of audio

```javascript
const lowFreq = dataArray.slice(0, 10).reduce((a, b) => a + b, 0) / 10;
const midFreq = dataArray.slice(10, 30).reduce((a, b) => a + b, 0) / 20;
const highFreq = dataArray.slice(30, 60).reduce((a, b) => a + b, 0) / 30;
const volume = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
```
**Lines 68-71:** Calculate average loudness for frequency ranges

**Breakdown:**
- `lowFreq`: Average of bins 0-9 (0-430 Hz) → Vowels like "O", "U"
- `midFreq`: Average of bins 10-29 (430-1290 Hz) → Vowels like "E", "I"
- `highFreq`: Average of bins 30-59 (1290-2580 Hz) → Consonants like "S", "F"
- `volume`: Overall loudness (all frequencies)

**How it works:**
```javascript
dataArray.slice(0, 10)           // Get first 10 values
  .reduce((a, b) => a + b, 0)    // Sum them up
  / 10                            // Divide by count = average
```

```javascript
let viseme = 'sil';

if (volume > 30) {
  if (highFreq > 150) {
    viseme = 'SS';
  }
  else if (midFreq > 180 && highFreq > 100) {
    viseme = 'E';
  }
  // ... more conditions
}
```
**Lines 73-101:** Detect which viseme based on frequency patterns

**Logic:**
1. Default to silence (`sil`)
2. If volume > 30 (sound detected):
   - High frequencies dominant → Consonants (SS, FF)
   - Mid frequencies dominant → E/I vowels
   - Low frequencies dominant → O/U vowels

**Example:**
- Speaking "S" → `highFreq = 180` → viseme = 'SS'
- Speaking "O" → `lowFreq = 220` → viseme = 'O'

```javascript
console.log('Morph:', VISEME_MAP[viseme]);
onMorphUpdate(VISEME_MAP[viseme]);
```
**Lines 103-104:** 
- Log the mouth shape values
- Call callback to update 3D model's mouth

**Example:**
```javascript
// If viseme = 'SS'
onMorphUpdate({ jawOpen: 0.1, mouthFunnel: 0, mouthSmileLeft: 0.4 })
// 3D model's mouth moves to this shape
```

```javascript
animationFrameRef.current = requestAnimationFrame(detectViseme);
```
**Line 105:** Schedule next frame
- Calls `detectViseme` again on next frame (~60fps)
- Creates continuous loop

---

### **Lines 108-110: detectViseme Call**
```javascript
detectViseme();
```
Start the animation loop

---

### **Lines 113-115: handlePlay Function**
```javascript
const handlePlay = () => {
  setupAudioContext();
};
```
Wrapper function to call setup when audio plays

---

### **Lines 117-121: Event Listeners**
```javascript
audio.addEventListener('play', handlePlay);

if (!audio.paused) {
  setupAudioContext();
}
```
**Line 117:** Listen for play event (user clicks play)
**Lines 119-121:** If audio already playing, start immediately

---

### **Lines 123-126: Cleanup**
```javascript
return () => {
  audio.removeEventListener('play', handlePlay);
  if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
};
```
**When component unmounts or dependencies change:**
1. Remove event listener (prevent memory leak)
2. Stop animation loop

---

### **Lines 127: useEffect Dependencies**
```javascript
}, [audioRef, isPlaying, onMorphUpdate]);
```
Re-run effect when these values change

---

## Flow Summary

```
1. User clicks play
   ↓
2. setupAudioContext() runs
   ↓
3. Create AudioContext, Analyser, connect audio
   ↓
4. detectViseme() starts looping
   ↓
5. Every frame (~60fps):
   - Read audio frequencies
   - Calculate low/mid/high frequency averages
   - Determine which viseme matches
   - Update 3D model's mouth
   - Schedule next frame
   ↓
6. Loop continues until audio stops
```

---

## Key Concepts

### **Web Audio API Pipeline**
```
<audio> → MediaElementSource → Analyser → Speakers
                                   ↓
                            Frequency Data
                                   ↓
                            Viseme Detection
                                   ↓
                            3D Model Update
```

### **Frequency Ranges**
- **0-430 Hz (Low)**: Bass, vowels like "O", "U"
- **430-1290 Hz (Mid)**: Vowels like "E", "I"
- **1290-2580 Hz (High)**: Consonants like "S", "F"

### **Animation Loop**
```javascript
function loop() {
  // Do work
  requestAnimationFrame(loop); // Call self next frame
}
loop(); // Start
```

---

## Common Issues

### **"Audio element already connected" error**
- Happens when trying to create multiple sources from same audio element
- Fixed with `isSetupRef` flag

### **No lip movement**
- Check if `isPlaying` is true
- Check if audio has sound (not silent)
- Check if `onMorphUpdate` is called

### **Jerky movement**
- Add lerp/smoothing (currently commented out)
- Increase `smoothingTimeConstant`
