import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './font.css'
import FontTest from './components/FontTest.jsx'
import VideoPlayer from './components/VideoPlayer.jsx'

createRoot(document.getElementById('root')).render(
    <App /> 
    // <VideoPlayer />
    // <FontTest />
)
