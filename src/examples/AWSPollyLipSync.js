// AWS Polly TTS with Viseme/Phoneme Data Example

import AWS from 'aws-sdk';

// Configure AWS
AWS.config.update({
  accessKeyId: 'YOUR_ACCESS_KEY',
  secretAccessKey: 'YOUR_SECRET_KEY',
  region: 'us-east-1'
});

const polly = new AWS.Polly();

// Function to get speech with viseme data
async function getSpeechWithVisemes(text) {
  const params = {
    Text: text,
    OutputFormat: 'json',
    VoiceId: 'Joanna',
    Engine: 'neural',
    SpeechMarkTypes: ['viseme']
  };

  const visemeData = await polly.synthesizeSpeech(params).promise();
  const visemes = visemeData.AudioStream.toString('utf-8')
    .split('\n')
    .filter(line => line)
    .map(line => JSON.parse(line));

  const audioParams = { ...params, OutputFormat: 'mp3' };
  delete audioParams.SpeechMarkTypes;
  const audioData = await polly.synthesizeSpeech(audioParams).promise();

  return { visemes, audio: audioData.AudioStream };
}

// Example Response
/*
[
  { time: 0, type: 'viseme', value: 'sil' },
  { time: 133, type: 'viseme', value: 'k' },
  { time: 200, type: 'viseme', value: 'E' },
  { time: 267, type: 'viseme', value: 't' },
  { time: 333, type: 'viseme', value: 'o' }
]
*/

// React Component
import React, { useState, useRef, useEffect } from 'react';

const VISEME_MAP = {
  p: { jawOpen: 0, mouthFunnel: 0.8, mouthSmileLeft: 0 },
  f: { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0 },
  t: { jawOpen: 0.3, mouthFunnel: 0, mouthSmileLeft: 0 },
  s: { jawOpen: 0.1, mouthFunnel: 0, mouthSmileLeft: 0.4 },
  k: { jawOpen: 0.3, mouthFunnel: 0, mouthSmileLeft: 0 },
  i: { jawOpen: 0.2, mouthFunnel: 0, mouthSmileLeft: 0.4 },
  u: { jawOpen: 0.2, mouthFunnel: 0.8, mouthSmileLeft: 0 },
  e: { jawOpen: 0.1, mouthFunnel: 0, mouthSmileLeft: 0.4 },
  o: { jawOpen: 0.4, mouthFunnel: 0.7, mouthSmileLeft: 0 },
  a: { jawOpen: 0.5, mouthFunnel: 0, mouthSmileLeft: 0 },
  sil: { jawOpen: 0, mouthFunnel: 0, mouthSmileLeft: 0 }
};

function AWSPollyLipSync({ onMorphUpdate }) {
  const [visemeData, setVisemeData] = useState([]);
  const [audioUrl, setAudioUrl] = useState(null);
  const audioRef = useRef(null);

  const generateSpeech = async (text) => {
    const result = await getSpeechWithVisemes(text);
    const blob = new Blob([result.audio], { type: 'audio/mp3' });
    const url = URL.createObjectURL(blob);
    
    setVisemeData(result.visemes);
    setAudioUrl(url);
  };

  useEffect(() => {
    if (!audioRef.current || visemeData.length === 0) return;

    const audio = audioRef.current;
    let animationFrame;
    let currentIndex = 0;

    const updateViseme = () => {
      const currentTime = audio.currentTime * 1000;
      
      while (
        currentIndex < visemeData.length - 1 &&
        visemeData[currentIndex + 1].time <= currentTime
      ) {
        currentIndex++;
      }

      const viseme = visemeData[currentIndex]?.value || 'sil';
      const morphValues = VISEME_MAP[viseme] || VISEME_MAP.sil;
      
      onMorphUpdate(morphValues);
      
      if (!audio.paused) {
        animationFrame = requestAnimationFrame(updateViseme);
      }
    };

    audio.addEventListener('play', updateViseme);
    
    return () => {
      audio.removeEventListener('play', updateViseme);
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, [visemeData, onMorphUpdate]);

  return (
    <div>
      <button onClick={() => generateSpeech('Hello World')}>
        Generate Speech
      </button>
      {audioUrl && <audio ref={audioRef} src={audioUrl} controls />}
    </div>
  );
}

export default AWSPollyLipSync;
