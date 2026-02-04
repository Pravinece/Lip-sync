import { useEffect, useRef } from 'react';

// Oculus viseme mapping to morph targets
const VISEME_MAP = {
  sil: { jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 },
  PP: { jawOpen: 0, mouthFunnel: 0.8, mouthSmileLeft: 0 },
  FF: { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0 },
  TH: { jawOpen: 0.3, mouthFunnel: 0, mouthSmileLeft: 0 },
  DD: { jawOpen: 0.3, mouthFunnel: 0, mouthSmileLeft: 0 },
  kk: { jawOpen: 0.3, mouthFunnel: 0, mouthSmileLeft: 0 },
  CH: { jawOpen: 0.3, mouthFunnel: 0, mouthSmileLeft: 0.3 },
  SS: { jawOpen: 0.1, mouthFunnel: 0, mouthSmileLeft: 0.4 },
  nn: { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0 },
  RR: { jawOpen: 0.2, mouthFunnel: 0.3, mouthSmileLeft: 0 },
  aa: { jawOpen: 0.5, mouthFunnel: 0, mouthSmileLeft: 0 },
  E: { jawOpen: 0.1, mouthFunnel: 0, mouthSmileLeft: 0.4 },
  I: { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0.4 },
  O: { jawOpen: 0.4, mouthFunnel: 0.7, mouthSmileLeft: 0 },
  U: { jawOpen: 0.2, mouthFunnel: 0.8, mouthSmileLeft: 0 },
};

export const useOculusLipSync = (audioRef, isPlaying, onMorphUpdate) => {
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const isSetupRef = useRef(false);
  const currentMorphRef = useRef({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });

  useEffect(() => {
    if (!audioRef?.current || !isPlaying) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const audio = audioRef.current;

    const setupAudioContext = () => {
      
      if (!isSetupRef.current) {
        try {
          audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
          sourceRef.current = audioContextRef.current.createMediaElementSource(audio);
          analyserRef.current = audioContextRef.current.createAnalyser();
          analyserRef.current.fftSize = 512;
          analyserRef.current.smoothingTimeConstant = 0.8;

          sourceRef.current.connect(analyserRef.current);
          analyserRef.current.connect(audioContextRef.current.destination);
          isSetupRef.current = true;
          console.log('✅ Audio context created successfully');
        } catch (error) {
          console.error('❌ Audio context error:', error);
          return;
        }
      }

      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

      const detectViseme = () => {
        if (!isPlaying) return;
        
        analyserRef.current.getByteFrequencyData(dataArray);
        
        const lowFreq = dataArray.slice(0, 10).reduce((a, b) => a + b, 0) / 10;
        console.log('lowFreq: ', lowFreq);
        const midFreq = dataArray.slice(10, 30).reduce((a, b) => a + b, 0) / 20;
        console.log('midFreq: ', midFreq);
        const highFreq = dataArray.slice(30, 60).reduce((a, b) => a + b, 0) / 30;
        console.log('highFreq: ', highFreq);
        const volume = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        console.log('volume: ', volume);

        let viseme = 'sil';
        
        if (volume > 30) {
          // High frequencies dominant = consonants
          if (highFreq > 150) {
            viseme = 'SS';
          }
          // Mid frequencies dominant = E/I sounds
          else if (midFreq > 180 && highFreq > 100) {
            viseme = 'E';
          }
          else if (midFreq > 150) {
            viseme = 'I';
          }
          // Low frequencies dominant = vowels
          else if (lowFreq > 200 && highFreq < 100) {
            viseme = 'O';
          }
          else if (lowFreq > 180 && highFreq < 120) {
            viseme = 'U';
          }
          else if (lowFreq > 150) {
            viseme = 'aa';
          }
          else {
            viseme = 'DD';
          }
        }

        console.log('Morph:', VISEME_MAP[viseme]);
        
        // Lerp smoothing
        const lerpFactor = 0.19;
        currentMorphRef.current.jawOpen += (VISEME_MAP[viseme].jawOpen - currentMorphRef.current.jawOpen) * lerpFactor;
        currentMorphRef.current.mouthFunnel += (VISEME_MAP[viseme].mouthFunnel - currentMorphRef.current.mouthFunnel) * lerpFactor;
        currentMorphRef.current.mouthSmileLeft += (VISEME_MAP[viseme].mouthSmileLeft - currentMorphRef.current.mouthSmileLeft) * lerpFactor;
        
        onMorphUpdate({ ...currentMorphRef.current });
        animationFrameRef.current = requestAnimationFrame(detectViseme);
      };

      detectViseme();
    };

    const handlePlay = () => {
      setupAudioContext();
    };

    audio.addEventListener('play', handlePlay);
    
    if (!audio.paused) {
      setupAudioContext();
    }

    return () => {
      audio.removeEventListener('play', handlePlay);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [audioRef, isPlaying, onMorphUpdate]);
};

export const animateViseme = (viseme, onMorphUpdate) => {
  const morphValues = VISEME_MAP[viseme] || VISEME_MAP.sil;
  onMorphUpdate(morphValues);
};