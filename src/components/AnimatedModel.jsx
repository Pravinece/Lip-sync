import { useAnimations, useGLTF } from '@react-three/drei'
import { useEffect } from 'react';
import useMorphTargets from './useMorphTargets';


function AnimatedModel({ url, isPlaying, visible, animationUrl, morphValues }) {
  useGLTF.preload(url);
  const { scene } = useGLTF(url, true);
  
  const { animations } = useGLTF(animationUrl);
  const { actions } = useAnimations(animations, scene);
  
  useMorphTargets(scene, morphValues);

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
    if (actions) {
      if (isPlaying) {
        actions["idle"]?.fadeOut(0.5);
        actions["talk"]?.reset().fadeIn(0.5).play();
      } else {
        actions["talk"]?.fadeOut(0.5);
        actions["idle"]?.reset().fadeIn(0.5).play();
      }
    }
  }, [isPlaying, actions]);

  useEffect(() => {
    actions["idle"]?.play();
  }, [actions]);

  return <primitive 
    name={url} object={scene} visible={visible} position={[0, -0.85, 0]} scale={0.5} />;
}

export default AnimatedModel
