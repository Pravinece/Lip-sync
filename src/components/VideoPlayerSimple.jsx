import React from 'react';

function VideoPlayerSimple() {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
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
      
      {/* Video with Green Screen Removal */}
      <video 
        src="/videoplayback.mp4" 
        autoPlay 
        loop 
        muted
        style={{ 
          position: 'absolute', 
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '80%',
          height: '80%',
          objectFit: 'contain',
          // Multiple blend modes for better green removal
          filter: 'contrast(1.2) saturate(1.1)',
          mixBlendMode: 'lighten',
          // Clip path to remove edges if needed
          clipPath: 'inset(2% 2%)'
        }} 
      />
      
      {/* Overlay to enhance effect */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'radial-gradient(circle, transparent 60%, rgba(0,0,0,0.3) 100%)',
        pointerEvents: 'none'
      }} />
    </div>
  );
}

export default VideoPlayerSimple;
