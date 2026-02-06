
import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stars, ContactShadows, Float, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { ObjectConfig } from '../types';

const DeformableObject: React.FC<{ config: ObjectConfig }> = ({ config }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: config.color,
      wireframe: config.wireframe,
      roughness: config.roughness,
      metalness: config.metalness,
      flatShading: false,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uDistort = { value: config.deformation.distort };
      shader.uniforms.uFrequency = { value: config.deformation.frequency };
      shader.uniforms.uAmplitude = { value: config.deformation.amplitude };
      shader.uniforms.uOctaves = { value: config.deformation.octaves };

      shader.vertexShader = `
        uniform float uTime;
        uniform float uDistort;
        uniform float uFrequency;
        uniform float uAmplitude;
        uniform float uOctaves;

        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        float snoise(vec3 v) {
          const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
          const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
          vec3 i  = floor(v + dot(v, C.yyy) );
          vec3 x0 =   v - i + dot(i, C.xxx) ;
          vec3 g = step(x0.yzx, x0.xyz);
          vec3 l = 1.0 - g;
          vec3 i1 = min( g.xyz, l.zxy );
          vec3 i2 = max( g.xyz, l.zxy );
          vec3 x1 = x0 - i1 + C.xxx;
          vec3 x2 = x0 - i2 + C.yyy;
          vec3 x3 = x0 - D.yyy;
          i = mod289(i);
          vec4 p = permute( permute( permute(
                    i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                  + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
                  + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
          float n_ = 0.142857142857;
          vec3  ns = n_ * D.wyz - D.xzx;
          vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
          vec4 x_ = floor(j * ns.z);
          vec4 y_ = floor(j - 7.0 * x_ );
          vec4 x = x_ *ns.x + ns.yyyy;
          vec4 y = y_ *ns.x + ns.yyyy;
          vec4 h = 1.0 - abs(x) - abs(y);
          vec4 b0 = vec4( x.xy, y.xy );
          vec4 b1 = vec4( x.zw, y.zw );
          vec4 s0 = floor(b0)*2.0 + 1.0;
          vec4 s1 = floor(b1)*2.0 + 1.0;
          vec4 sh = -step(h, vec4(0.0));
          vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
          vec4 a1 = b1.xzyw + s1.zzww*sh.zzww ; // fixed typo here
          vec3 p0 = vec3(a0.xy,h.x);
          vec3 p1 = vec3(a0.zw,h.y);
          vec3 p2 = vec3(a1.xy,h.z);
          vec3 p3 = vec3(a1.zw,h.w);
          vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
          p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
          vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
          m = m * m;
          return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
        }

        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `
          vec3 p = position;
          float noise = 0.0;
          float amp = uAmplitude;
          float freq = uFrequency;
          for(int i = 0; i < 4; i++) {
            if(i >= int(uOctaves)) break;
            noise += snoise(vec3(p.x * freq, p.y * freq + uTime, p.z * freq)) * amp;
            amp *= 0.5;
            freq *= 2.0;
          }
          // Crucial fix: Displace along the vector from center to vertex instead of face normal
          // to prevent tearing at the seams where normals are discontinuous.
          vec3 displacementDirection = normalize(position);
          vec3 transformed = position + displacementDirection * noise * uDistort;
        `
      );
      mat.userData.shader = shader;
    };
    return mat;
  }, [config.color, config.wireframe, config.roughness, config.metalness, config.deformation]);

  useFrame((state) => {
    if (material.userData.shader) {
      material.userData.shader.uniforms.uTime.value = state.clock.elapsedTime * config.deformation.speed;
      material.userData.shader.uniforms.uDistort.value = config.deformation.distort;
      material.userData.shader.uniforms.uFrequency.value = config.deformation.frequency;
      material.userData.shader.uniforms.uAmplitude.value = config.deformation.amplitude;
      material.userData.shader.uniforms.uOctaves.value = config.deformation.octaves;
    }
  });

  const getGeometry = () => {
    const detail = 128;
    switch (config.shape) {
      case 'box': return <boxGeometry args={[config.width, config.height, config.depth, detail, detail, detail]} />;
      case 'sphere': return <sphereGeometry args={[config.width / 2, detail, detail]} />;
      case 'cylinder': return <cylinderGeometry args={[config.width / 2, config.width / 2, config.height, detail, detail]} />;
      case 'torus': return <torusGeometry args={[config.width / 2, config.height / 4, detail / 2, detail]} />;
      default: return <boxGeometry />;
    }
  };

  return (
    <mesh ref={meshRef} material={material} castShadow receiveShadow>
      {getGeometry()}
    </mesh>
  );
};

const Editor3D: React.FC<{ config: ObjectConfig }> = ({ config }) => {
  return (
    <div className="w-full h-full bg-slate-950">
      <Canvas shadows dpr={[1, 2]} camera={{ position: [8, 8, 8], fov: 45 }}>
        <PerspectiveCamera makeDefault position={[8, 8, 8]} />
        <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={0.5} />
        
        {/* Improved High Intensity Lighting Rig */}
        <ambientLight intensity={config.lighting.ambientIntensity} />
        
        <spotLight 
          position={[config.lighting.position.x, config.lighting.position.y, config.lighting.position.z]} 
          angle={0.5} 
          penumbra={1} 
          intensity={config.lighting.mainIntensity} 
          color={config.lighting.mainColor}
          castShadow 
          shadow-mapSize={[4096, 4096]}
          shadow-bias={-0.0001}
        />

        <directionalLight position={[-10, 5, -10]} intensity={config.lighting.mainIntensity * 0.2} color="#4f46e5" />
        
        <Environment preset="city" />

        <ContactShadows 
          position={[0, -3.5, 0]} 
          resolution={1024} 
          scale={20} 
          blur={2.5} 
          opacity={0.4} 
          far={10} 
          color="#000000" 
        />

        <Float speed={2} rotationIntensity={0.1} floatIntensity={0.2}>
          <DeformableObject config={config} />
        </Float>

        <gridHelper args={[40, 40, 0x333333, 0x151515]} position={[0, -3.5, 0]} />
        
        <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
      </Canvas>
    </div>
  );
};

export default Editor3D;
