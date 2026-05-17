import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, createPortal } from '@react-three/fiber';
import { OrbitControls, Environment, useFBX, useAnimations, useGLTF, ScrollControls, useScroll } from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';

// ==========================================
// 1. MODEL GERBANG TORII
// ==========================================
const ToriiGate = () => {
  const { scene } = useGLTF('/gerbang.glb');
  return <primitive object={scene} scale={8} position={[0, -2, -20]} rotation={[0, 0, 0]} />;
};
useGLTF.preload('/gerbang.glb');

// ==========================================
// 2. MODEL KATANA
// ==========================================
const KatanaSword = (props) => {
  const { nodes, materials } = useGLTF('/katana.glb');
  return (
    <group {...props} dispose={null}>
      <group scale={0.01}>
        <mesh geometry={nodes.edge_low_katana_0.geometry} material={materials.katana} position={[0, -16.071, -1182.983]} rotation={[-Math.PI / 2, 0, 0]} scale={100} />
        <mesh geometry={nodes.egde_bottom_low_katana_0.geometry} material={materials.katana} position={[0, -48.682, -1039.919]} rotation={[-Math.PI / 2, 0, 0]} scale={100} />
        <mesh geometry={nodes.holder_back_low_katana_0.geometry} material={materials.katana} position={[0, 166.631, 873.889]} rotation={[-1.692, 0, 0]} scale={106.395} />
        <mesh geometry={nodes.holder_circle_low_katana_0.geometry} material={materials.katana} position={[0, -48.499, -956.907]} rotation={[-Math.PI / 2, 0, 0]} scale={100} />
        <mesh geometry={nodes.holder_knots_low_katana_0.geometry} material={materials.katana} position={[0, -60.19, -1126.246]} rotation={[1.459, 0, 0]} scale={101.418} />
        <mesh geometry={nodes.holder_low_katana_0.geometry} material={materials.katana} position={[0, 69.77, 3.851]} rotation={[-0.113, 0, 0]} scale={[63.642, 100.925, 723.311]} />
        <mesh geometry={nodes.holder_ornament_low_katana_0.geometry} material={materials.katana} position={[0, -45.323, -958.286]} rotation={[3.063, 0, 0]} scale={272.566} />
        <mesh geometry={nodes.holder_top_low_katana_0.geometry} material={materials.katana} position={[-0.112, -38.972, -848.315]} rotation={[-Math.PI / 2, 0, 0]} scale={100} />
      </group>
    </group>
  );
};
useGLTF.preload('/katana.glb');

// ==========================================
// 3. SAMURAI DI BUMI
// ==========================================
const SamuraiScene = () => {
  const fbx = useFBX('/Thrust Slash.fbx'); 
  const { actions, names } = useAnimations(fbx.animations, fbx);

  const rightHand = useMemo(() => {
    let handBone = null;
    fbx.traverse((child) => {
      if (child.isBone && child.name.includes('RightHand')) handBone = child;
    });
    return handBone;
  }, [fbx]);

  useEffect(() => {
    if (names.length > 0) actions[names[0]].reset().play();
  }, [actions, names]);
  
  return (
    <group>
      <primitive object={fbx} scale={0.01} position={[0, -50, 0]} />
      {rightHand && createPortal(
        <KatanaSword scale={3} position={[0, 0.08, 0.15]} rotation={[Math.PI / 1.5, -Math.PI / 1, -Math.PI / 1.1]} />, 
        rightHand
      )}
    </group>
  );
};

// ==========================================
// 4. ANIMASI JATUH ATMOSFER (METEOR LINES)
// ==========================================
const MeteorSpeedLines = () => {
  const scroll = useScroll();
  const linesRef = useRef();

  // Bikin 40 garis api yang bakal melesat ke atas (biar kita berasa jatuh ke bawah)
  const lines = useMemo(() => Array.from({ length: 40 }).map(() => ({
    x: (Math.random() - 0.5) * 15,
    y: (Math.random() - 0.5) * 20,
    z: (Math.random() - 0.5) * 15 - 2,
    speed: Math.random() * 0.8 + 0.5
  })), []);

  useFrame((state) => {
    const off = scroll.offset;
    if (!linesRef.current) return;

    if (off > 0.35 && off < 0.95) {
      linesRef.current.visible = true;
      // Garis ditarik ke atas kenceng banget
      linesRef.current.children.forEach((line, i) => {
        line.position.y += lines[i].speed;
        if (line.position.y > 10) line.position.y = -10; 
      });
      // Posisinya ngikutin kamera biar selalu ada di sekeliling kita
      linesRef.current.position.copy(state.camera.position);
    } else {
      linesRef.current.visible = false;
    }
  });

  return (
    <group ref={linesRef}>
      {lines.map((pos, i) => (
        <mesh key={i} position={[pos.x, pos.y, pos.z]}>
          <cylinderGeometry args={[0.01, 0.03, 3, 4]} />
          <meshBasicMaterial color={i % 2 === 0 ? "#ff5500" : "#ffaa00"} transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
};

// ==========================================
// 5. KATANA MENUSUK BUMI (EFEK TURBULENSI & KILATAN)
// ==========================================
const FallingKatana = () => {
  const scroll = useScroll();
  const katanaRef = useRef();
  const flashRef = useRef();

  useFrame((state) => {
    const off = scroll.offset;
    if (!katanaRef.current) return;

    if (off < 0.35 || off > 0.95) {
      katanaRef.current.visible = false;
    } else {
      katanaRef.current.visible = true;

      // SKALA PROPORSIONAL
      let scale = 0.08;
      if (off >= 0.35 && off < 0.4) {
        scale = THREE.MathUtils.lerp(0, 0.08, (off - 0.35) / 0.05);
      } else if (off > 0.9 && off <= 0.95) {
        scale = THREE.MathUtils.lerp(0.08, 0, (off - 0.9) / 0.05);
      }
      katanaRef.current.scale.setScalar(scale);

      // POSISI & GETARAN (TURBULENSI ATMOSFER)
      const cam = state.camera;
      const shakeX = (Math.random() - 0.5) * 0.03;
      const shakeY = (Math.random() - 0.5) * 0.03;
      
      // Katananya di tengah agak ke bawah dikit, seolah kita berpegangan/mendorong
      katanaRef.current.position.set(cam.position.x + shakeX, cam.position.y - 0.5 + shakeY, cam.position.z - 3);

      // ROTASI: LURUS MENUSUK KE BAWAH!
      katanaRef.current.rotation.set(
        Math.PI / 1.7,  // Dibikin nunduk tajam (menusuk)
        Math.PI,        // Diputar biar bilah tajamnya ngadep yang bener
        0               
      );

      // KILATAN CAHAYA UJUNG PEDANG (FLICKER CEPAT)
      if (flashRef.current) {
        // Nyala-mati acak mirip percikan api gesekan udara
        flashRef.current.intensity = 2 + Math.random() * 5; 
      }
    }
  });

  return (
    <group ref={katanaRef}>
      {/* KILATAN API DI UJUNG BAWAH PEDANG */}
      <pointLight ref={flashRef} color="#ff3300" distance={6} position={[0, -15, 0]} />
      {/* CAHAYA NEON KETARIK DI GAGANG */}
      <pointLight color="#00ffff" intensity={2} distance={3} position={[0, 10, 0]} />
      
      <KatanaSword />
    </group>
  );
};

// ==========================================
// 6. SUTRADARA KAMERA
// ==========================================
const ScrollDirector = () => {
  const scroll = useScroll();
  
  useFrame((state) => {
    const off = scroll.offset; 
    
    const ui = document.getElementById('cinematic-ui');
    if (ui) ui.style.opacity = Math.max(0, 1 - (off / 0.15));

    let targetZ = 15;
    let targetY = 2;
    let targetRotX = 0;

    if (off <= 0.35) {
      const p = off / 0.35; 
      targetZ = THREE.MathUtils.lerp(15, -25, p); 
      targetY = THREE.MathUtils.lerp(2, -1, p); 
    } else if (off > 0.35) {
      const p = Math.min((off - 0.35) / 0.55, 1);
      targetZ = -25;
      targetY = THREE.MathUtils.lerp(-1, -48, p); 
      
      // Mendongak dikit pas nyampe bumi ketemu samurai
      if (off > 0.85) {
        const rotP = Math.min((off - 0.85) / 0.15, 1);
        targetRotX = THREE.MathUtils.lerp(0, 0.2, rotP);
      }
    }

    state.camera.position.set(0, targetY, targetZ);
    state.camera.rotation.x = targetRotX;
  });
  return null;
};

// ==========================================
// 7. MASTER CANVAS
// ==========================================
export default function HeroCanvas() {
  return (
    <div className="absolute inset-0 z-0 bg-[#0a0b10]">
      
      <div id="cinematic-ui" className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center z-10 transition-opacity duration-75">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70vw] h-[40vh] bg-white/5 blur-[100px] rounded-[100%] mix-blend-screen" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[40vw] h-[20vh] bg-slate-200/10 blur-[80px] rounded-[100%] mix-blend-screen" />

        <div className="relative z-10 animate-[fadeIn_2s_ease-out]">
          <p className="text-amber-500/80 font-mono text-xs md:text-sm uppercase mb-4 tracking-[0.4em]">
            Welcome to my portfolio
          </p>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.4)] tracking-tight">
            Muhamad Adzky Maulana
          </h1>
        </div>

        <div className="absolute bottom-10 flex flex-col items-center gap-3 opacity-60">
          <span className="text-zinc-400 font-mono text-[10px] tracking-[0.4em] uppercase">Begin Journey</span>
          <div className="w-[1px] h-16 bg-zinc-800 relative overflow-hidden">
            <div className="w-full h-1/2 bg-amber-500 animate-[bounce_1.5s_infinite]" />
          </div>
        </div>
      </div>

      <Canvas camera={{ position: [0, 2, 15], fov: 50 }}>
        <Suspense fallback={null}>
          <fog attach="fog" args={['#0a0b10', 10, 40]} />
          
          <ambientLight intensity={0.4} />
          <directionalLight position={[0, 10, 5]} intensity={1.5} color="#ffaa55" />
          <directionalLight position={[0, -40, 5]} intensity={2} color="#44aaff" />
          <Environment files="/cahaya.hdr" environmentIntensity={0.4} />
          
          <ScrollControls pages={5} damping={0.15}>
            <ScrollDirector />
            <ToriiGate />
            <MeteorSpeedLines />  {/* <-- INI EFEK METEORNYA! */}
            <FallingKatana />     {/* <-- KATANA NUSUK GETAR! */}
            <SamuraiScene />
          </ScrollControls>
        </Suspense>
      </Canvas>
    </div>
  );
}