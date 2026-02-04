import React, { useState, useEffect, useRef, Suspense } from "react";
import { Html, Loader } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import styles from "./App.module.css";
import { Button, Input, Select } from "antd";
import Chair from "./components/Chair";
import Character from "./components/Character";
import Lights from "./components/Lights";
import { useOculusLipSync, animateViseme } from "./components/useOculusLipSync";
import CameraController from "./components/CameraController";
import axios from 'axios';

const chair = [{ id: "https://app.migotoai.com/file/uploads/other/20251111112542_2b59d285.glb" }];

function App() {
  const [filter, setFilter] = useState("Body");
  const [text, setText] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioReload, setAudioReload] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lang, setLang] = useState(null);
  const audioRef = useRef(new Audio());
  const [morphValues, setMorphValues] = useState({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });

  useOculusLipSync(audioRef, isPlaying, setMorphValues);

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

          if (audioRef.current.src) {
            URL.revokeObjectURL(audioRef.current.src);
          }

          const audioBlob = new Blob([response.data], { type: "audio/wav" });
          const audioUrl = URL.createObjectURL(audioBlob);
    
          audioRef.current.src = audioUrl;
          audioRef.current.load();
          
          audioRef.current.oncanplaythrough = () => {
            setIsPlaying(true);
            audioRef.current.play().catch(err => console.error("Play error:", err));
          };
    
          audioRef.current.onplay = () => {
            setAudioReload(true);
          };
          audioRef.current.onended = () => {
            URL.revokeObjectURL(audioUrl);
            setAudioReload(false);
            setIsPlaying(false);
            setIsLoading(false);
            setLang(null);
            setMorphValues({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
          };
        } catch (err) {
          console.error("TTS error:", err);
          setIsPlaying(false);
          setIsLoading(false);
          setMorphValues({ jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 });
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
          <Button onClick={() => animateViseme('aa', setMorphValues)}>A</Button>
          <Button onClick={() => animateViseme('E', setMorphValues)}>E</Button>
          <Button onClick={() => animateViseme('O', setMorphValues)}>O</Button>
          <Button onClick={() => animateViseme('sil', setMorphValues)}>Reset</Button>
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
