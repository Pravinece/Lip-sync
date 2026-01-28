import { useEffect, useRef } from 'react';

export default function useAudioLipSync(audioRef, isPlaying, onMorphUpdate) {
  const analyserRef = useRef(null);
  const audioContextRef = useRef(null);
  const animationFrameRef = useRef(null);

  useEffect(() => {
    if (isPlaying && audioRef.current && !audioRef.current.paused) {
      try {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioContextRef.current.createMediaElementSource(audioRef.current);
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        
        source.connect(analyserRef.current);
        analyserRef.current.connect(audioContextRef.current.destination);

        const analyze = () => {
          if (!analyserRef.current || !isPlaying) return;

          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);

          const volume = dataArray.reduce((a, b) => a + b) / dataArray.length / 255;
          
          onMorphUpdate({
            jawOpen: Math.min(volume * 3, 1),
            mouthFunnel: volume * 0.5,
            mouthSmileLeft: 0
          });

          animationFrameRef.current = requestAnimationFrame(analyze);
        };

        analyze();
      } catch (err) {
        console.error('Audio context error:', err);
      }
    } else {
      onMorphUpdate({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [isPlaying, audioRef, onMorphUpdate]);
}
