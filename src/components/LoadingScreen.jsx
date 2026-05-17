import { useMemo, useRef } from 'react';
import { useProgress } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { motion } from 'framer-motion';
import * as THREE from 'three';

// ==========================================
// SHADER MAGIC: 1000 PARTIKEL GALAKSI
// ==========================================
const GalaxyParticles = ({ progress }) => {
  const pointsRef = useRef();
  const count = 1000; // Pas 1000 partikel sesuai request
  
  // Setup Posisi & Warna Partikel
  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    
    const colorCyan = new THREE.Color('#00ffff'); // Cyan
    const colorBlue = new THREE.Color('#87cefa'); // Biru Muda

    for(let i = 0; i < count; i++) {
      // Bikin pola spiral galaksi
      const radius = Math.random() * 5 + 0.5;
      const theta = Math.random() * 2 * Math.PI;
      const spiralAngle = theta + radius * 2.0;

      pos[i*3] = Math.cos(spiralAngle) * radius;
      pos[i*3+1] = Math.sin(spiralAngle) * radius;
      pos[i*3+2] = (Math.random() - 0.5) * 2; // Ketebalan galaksi

      // Mix warna Cyan & Biru Muda
      const mixedColor = colorCyan.clone().lerp(colorBlue, Math.random());
      col[i*3] = mixedColor.r;
      col[i*3+1] = mixedColor.g;
      col[i*3+2] = mixedColor.b;
    }
    return [pos, col];
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    // Putar galaksinya
    pointsRef.current.rotation.z = state.clock.elapsedTime * 0.5;
    
    // Pudar dan membesar pelan-pelan seiring progress
    pointsRef.current.material.opacity = 1.0 - progress;
    pointsRef.current.scale.setScalar(1.0 + progress * 1.5);
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial 
        size={0.06} 
        vertexColors={true} 
        transparent={true} 
        depthWrite={false} 
        blending={THREE.AdditiveBlending} // Efek glowing
      />
    </points>
  );
};

// ==========================================
// MESIN UTAMA LOADING SCREEN
// ==========================================
export default function LoadingScreen({ phase, progress, onStart }) {
  const { progress: loadProgress } = useProgress();

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#050508] pointer-events-auto">
      
      {/* 1. VIDEO BACKGROUND - Hanya ada saat fase loading awal! */}
      {phase === 'loading' && (
        <video
          src="/bg-loading.mp4"
          autoPlay loop muted playsInline
          className="absolute inset-0 w-full h-full object-cover z-0 opacity-80"
        />
      )}

      {/* 2. CANVAS GALAKSI - Muncul setelah tombol diklik, di atas layar hitam pekat */}
      {phase === 'transitioning' && (
        <div className="absolute inset-0 z-20 pointer-events-none">
          <Canvas camera={{ position: [0, 0, 10] }}>
            <GalaxyParticles progress={progress} />
          </Canvas>
        </div>
      )}

      {/* 3. TOMBOL START */}
      {phase === 'loading' && (
        <motion.div 
          className="absolute inset-0 flex flex-col items-center justify-center z-40"
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <p className="text-zinc-400 font-mono tracking-[0.5em] mb-12 text-xs drop-shadow-md">
            {loadProgress < 100 ? `FORGING... ${Math.round(loadProgress)}%` : 'BLADE READY'}
          </p>
          
          {loadProgress === 100 && (
            <motion.p 
              onClick={onStart}
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-cyan-400 font-mono tracking-[0.4em] text-sm drop-shadow-[0_0_10px_rgba(0,255,255,0.8)] cursor-pointer bg-black/60 px-8 py-3 rounded-full border border-cyan-500/50 hover:bg-cyan-900/40 transition-colors"
            >
              [ START ]
            </motion.p>
          )}
        </motion.div>
      )}

    </div>
  );
}