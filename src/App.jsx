import { useState, useRef, useEffect } from 'react';
import { animate } from 'framer-motion';
import HeroCanvas from './components/HeroCanvas';
import LoadingScreen from './components/LoadingScreen';

export default function App() {
  const [phase, setPhase] = useState('loading'); // loading -> transitioning -> done
  const [progress, setProgress] = useState(0); 
  const bgmRef = useRef(null);

  useEffect(() => {
    bgmRef.current = new Audio('/bgm.mp3');
    bgmRef.current.loop = true;
    bgmRef.current.volume = 0.5;
  }, []);

  // JALAN OTOMATIS PAS TOMBOL START DIKLIK
  const handleStart = () => {
    setPhase('transitioning');
    
    // Play BGM
    if (bgmRef.current) {
      bgmRef.current.play().catch(e => console.log(e));
    }

    // Animasi durasi 4.5 detik
    animate(0, 1, {
      duration: 4.5,
      ease: "easeInOut",
      onUpdate: (latest) => setProgress(latest),
      onComplete: () => setPhase('done')
    });
  };

  return (
    <div className="relative w-full h-screen bg-[#050508] overflow-hidden font-sans">
      
      {/* 1. HERO CANVAS (Zoom in & Fade in otomatis) */}
      <div 
        className="absolute inset-0 z-0 origin-center"
        style={{
          transform: `scale(${0.5 + (progress * 0.5)})`, // Zoom dari 0.5 ke 1.0
          opacity: progress, // Dari gelap ke terang
        }}
      >
        {phase !== 'loading' && <HeroCanvas />}
      </div>

      {/* 2. LOADING SCREEN */}
      {phase !== 'done' && (
        <LoadingScreen 
          phase={phase} 
          progress={progress} 
          onStart={handleStart} 
        />
      )}
      
    </div>
  );
}