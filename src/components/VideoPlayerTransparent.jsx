import React from 'react';

// Use this with a pre-processed transparent video (WebM with alpha channel)
function VideoPlayerTransparent() {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      {/* Background Image */}
      <img 
        src="/bckg.png" 
        alt="Background" 
        style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%', 
          objectFit: 'cover' 
        }} 
      />
      
      {/* Transparent Video (WebM with alpha) */}
      <video 
        src="/videoplayback_transparent.webm" 
        autoPlay 
        loop 
        muted
        style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%', 
          objectFit: 'contain'
        }} 
      />
    </div>
  );
}

export default VideoPlayerTransparent;

/* 
  To create transparent video with FFmpeg:
  
  ffmpeg -i videoplayback.mp4 -vf "chromakey=0x00FF00:0.1:0.2" -c:v vp9 -pix_fmt yuva420p output_transparent.webm
  
  Adjust parameters:
  - 0x00FF00: Green color (change if different shade)
  - 0.1: Similarity threshold (lower = stricter)
  - 0.2: Blend (smoothness of edges)
*/
