import React, { useState, useEffect, useRef, Suspense, useCallback } from "react";
import { Html, Loader } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import styles from "./App.module.css";
import { Button, Input, Select } from "antd";
import Chair from "./components/Chair";
import Character from "./components/Character";
import Lights from "./components/Lights";
import useAudioLipSync from "./components/useAudioLipSync";
import CameraController from "./components/CameraController";
import axios from 'axios';

const chair = [{ id: "https://app.migotoai.com/file/uploads/other/20251111112542_2b59d285.glb" }];

function App() {
  const [filter, setFilter] = useState("Body");
  const [text, setText] = useState("");
  const [animationClips, setAnimationClips] = useState(null);
  const [play, setPlay] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioReload, setAudioReload] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lang, setLang] = useState(null);
  const audioRef = useRef(new Audio());
  const [morphValues, setMorphValues] = useState({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
  const lipSyncIntervalRef = useRef(null);

  // const handleMorphUpdate = useCallback((values) => {
  //   setMorphValues(values);
  // }, []);

  // Audio-based lip sync (commented out)
  // useAudioLipSync(audioRef, isPlaying, handleMorphUpdate);

  // Text-based lip sync
  const visemeMap = {
    'a': { jawOpen: 0.6, mouthFunnel: 0, mouthSmileLeft: 0 },
    'e': { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0.4 },
    'i': { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0.3 },
    'o': { jawOpen: 0.3, mouthFunnel: 0.6, mouthSmileLeft: 0 },
    'u': { jawOpen: 0.2, mouthFunnel: 0.7, mouthSmileLeft: 0 },
    // 'v': { jawOpen: 0.3, mouthFunnel: 0, mouthSmileLeft: 0.5 },
    // 'f': { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0 },
    // 's': { jawOpen: 0.1, mouthFunnel: 0, mouthSmileLeft: 0.3 },
    // 'r': { jawOpen: 0.3, mouthFunnel: 0.4, mouthSmileLeft: 0 },
    // 't': { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0 },
    // 'd': { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0 },
    // 'l': { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0 },
    // 'n': { jawOpen: 0.1, mouthFunnel: 0, mouthSmileLeft: 0 },
  };

  // Vowel + last character lip sync with punctuation pauses
  const startTextLipSync = (text) => {
    const tokens = text.match(/[a-zA-Z]+|[.!?;,]/g) || [];
    const audioDuration = audioRef.current?.duration || tokens.length * 0.5;
    const totalTokens = tokens.length;
    let tokenIndex = 0;
    
    const processToken = () => {
      if (tokenIndex >= totalTokens) {
        setMorphValues({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
        return;
      }
      
      const token = tokens[tokenIndex];
      
      // Handle punctuation - add pause
      if (['.', '!', '?', ';', ','].includes(token)) {
        setMorphValues({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
        tokenIndex++;
        const pauseDuration = ['.', '!', '?'].includes(token) ? 600 : 200;
        console.log('pauseDuration: ', pauseDuration);
        setTimeout(processToken, pauseDuration);
        return;
      }
      
      // Process word
      const word = token.toLowerCase();
      const vowels = ['a', 'e', 'i', 'o', 'u'];
      
      const importantChars = [];
      for (let char of word) {
        if (vowels.includes(char)) importantChars.push(char);
      }
      const lastChar = word[word.length - 1];
      if (!importantChars.includes(lastChar)) importantChars.push(lastChar);
      
      if (importantChars.length === 1 && importantChars[0] === lastChar) {
        importantChars.unshift(word[0]);
      }
      
      const wordDuration = (audioDuration * 1000) / totalTokens;
      const charDuration = wordDuration / importantChars.length;
      let charIndex = 0;
      
      const animateChar = () => {
        if (charIndex >= importantChars.length) {
          tokenIndex++;
          setTimeout(processToken, 50);
          return;
        }
        
        const char = importantChars[charIndex];
        const viseme = visemeMap[char] || { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0.1 };
        setMorphValues(viseme);
        
        charIndex++;
        setTimeout(animateChar, 120);
      };
      
      animateChar();
    };
    
    processToken();
  };

  const stopTextLipSync = () => {
    // Clear any pending timeouts by resetting mouth
    setMorphValues({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
  };

  const avatars = {
    persona_id: [{ name: "Trainer" }],
    glb: [
      // {
      //   file: "/Character/Da_Body_B1.glb",
      //   thumbnail: "string",
      //   name: "body",
      // },
      // {
      //   file: "/Character/Da_Pant_Pt3.glb",
      //   thumbnail: "string",
      //   name: "pant",
      // },
      // {
      //   file: "/Character/Da_Shirt_St1.glb",
      //   thumbnail: "string",
      //   name: "shirt",
      // },
      // {
      //   file: "/Character/Da_Hair_Hr1.glb",
      //   thumbnail: "string",
      //   name: "hair",
      // },
      {
        file: "/Character/omar.glb",
        thumbnail: "string",
        name: "hair",
      },
    ],
    animation: "/Character/omar.glb",
  };
    
  const handleTTS = async () => {
        setIsPlaying(true);
        
        const formData = new FormData();
        formData.append("message", text);
        formData.append("voice_id", "en-IN-PrabhatNeural");
        try {
          const response = await axios.post("https://meta.novactech.in:7225/speech/tts", formData,{
              headers: {
                  "Content-Type": "multipart/form-data",
                  authorization: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2NmUwZWQ5ZC0yNTY0LTRhZjUtYjJiNi1kMDNhODk4NGNkZjYiLCJyb2xlIjoiYWRtaW4iLCJjb21wYW55X2lkIjoiZDRiMmMyZmYtYzU4YS00OTgxLWE0YTAtNTRiMDRhNzFlM2I0IiwiZXhwIjoxNzcwMTg5NTM5fQ.sstvI-wEy3seOziEVoRbVM-QWHZ7jHVrvJ35QgOB5uo"
                },
              responseType: "arraybuffer"});

          // Clean up previous audio URL
          if (audioRef.current.src) {
            URL.revokeObjectURL(audioRef.current.src);
          }

          const audioBlob = new Blob([response.data], { type: "audio/wav" });
          const audioUrl = URL.createObjectURL(audioBlob);
    
          // Create new audio element to avoid range request issues
          audioRef.current = new Audio();
          audioRef.current.src = audioUrl;
          audioRef.current.preload = "auto";
          
          audioRef.current.oncanplaythrough = () => {
            audioRef.current.play().catch(err => console.error("Play error:", err));
          };
    
          audioRef.current.onplay = () => {
            setAudioReload(true);
            startTextLipSync(text); // Start text-based lip sync
          };
          audioRef.current.onended = () => {
            stopTextLipSync(); // Stop text-based lip sync
            URL.revokeObjectURL(audioUrl);
            setAudioReload(false);
            setIsPlaying(false);
            setIsLoading(false);
            setLang(null);
          };
        } catch (err) {
          console.error("TTS error:", err);
          setIsPlaying(false);
          setIsLoading(false);
          stopTextLipSync();
        }
  };

  return (
    <div className={styles.modelContainer}>
      <div className={styles.sceneContainer}>
        <Canvas
          gl={{ preserveDrawingBuffer: true, logarithmicDepthBuffer: true }}
          camera={{ position: [0, 1, 2], fov: 45 }}
          shadows
        >
          <Lights />
          <Suspense
            fallback={
              <Html>
                <Loader
                  containerStyles={{
                    backgroundColor: "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  innerStyles={{}} // optional custom styles
                  barStyles={{ backgroundColor: "#0085db" }} // change bar color
                  dataStyles={{ color: "#0085db" }} // change text color
                  dataInterpolation={(p) => `Loading ${p.toFixed(2)}%`}
                  initialState={(active) => active}
                />
              </Html>
            }>
            <Character
              modelConfigs={avatars}
              isPlaying={isPlaying}
              morphValues={morphValues}
            />
            <Chair chair={chair} />
          </Suspense>
          <OrbitControls enablePan={true} makeDefault />
          <CameraController filter={filter} />
        </Canvas>
      </div>
      <div className={styles.footer}>
        <div className={styles.container}>
          <Button onClick={() => setMorphValues({ jawOpen: 1, mouthFunnel: 0, mouthSmileLeft: 0 })}>A</Button>
          <Button onClick={() => setMorphValues({ jawOpen: 0, mouthFunnel: 1, mouthSmileLeft: 0 })}>O</Button>
          <Button onClick={() => setMorphValues({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 1 })}>E</Button>
          <Button onClick={() => setMorphValues({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 })}>Reset</Button>
        </div>
        <div className={styles.container}>
          <Input
            placeholder="Enter Text..."
            value={text}
            onChange={(e) => {
              setText(e.target.value);
            }}
          ></Input>
          <Button
            type="primary"
            onClick={() => {handleTTS()}}
          >
            Speak
          </Button>
        </div>
      </div>
    </div>
  );
}

export default App;
