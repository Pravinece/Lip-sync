import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export default function useLipSync(scene, audioRef, isPlaying) {
  const analyserRef = useRef();
  const headMeshRef = useRef();

  useEffect(() => {
    console.log('scene: ', scene);
    scene.traverse((child) => {
      if(child.isMesh){        
      }
    //   if (child.isMesh && child.morphTargetDictionary) {
    //     headMeshRef.current = child;
    //   }
    });
  }, [scene]);

  // useEffect(() => {
  //   scene.traverse((child) => {
  //     if (child.isMesh) {
  //       console.log('Mesh name:', child.name);
  //       console.log('Has morphTargetDictionary:', child.morphTargetDictionary);
  //       console.log('Has morphTargetInfluences:', child.morphTargetInfluences);
  //     }
  //   });
  // }, [scene]);


  useEffect(() => {
    if (isPlaying && audioRef.current) {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContext.createMediaElementSource(audioRef.current);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      analyserRef.current = analyser;
    }
  }, [isPlaying, audioRef]);

  useFrame(() => {
    if (!headMeshRef.current || !analyserRef.current || !isPlaying) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);
    
    const volume = dataArray.reduce((a, b) => a + b) / dataArray.length / 255;
    const dict = headMeshRef.current.morphTargetDictionary;
    const influences = headMeshRef.current.morphTargetInfluences;

    influences[dict.jawOpen] = Math.min(volume * 2, 1);
    influences[dict.mouthFunnel] = volume * 0.5;
  });
}
