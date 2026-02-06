import React, { useState, useCallback } from "react";
import Editor3D from "./components/Editor3D";
import Controls from "./components/Controls";
import VoiceAssistant from "./components/VoiceAssistant";
import SearchAssistant from "./components/SearchAssistant";
import { ObjectConfig } from "./types";
import { Box as BoxIcon, Layout, Cpu } from "lucide-react";

const App: React.FC = () => {
  const [objectConfig, setObjectConfig] = useState<ObjectConfig>({
    shape: "box",
    width: 2,
    height: 2,
    depth: 2,
    color: "#3b82f6",
    wireframe: false,
    roughness: 0.2,
    metalness: 0.8,
    lighting: {
      ambientIntensity: 0.8,
      mainIntensity: 25.0, // Increased default intensity further
      mainColor: "#ffffff",
      position: { x: 5, y: 10, z: 5 },
    },
    deformation: {
      distort: 0,
      speed: 1,
      frequency: 1,
      amplitude: 0.5,
      octaves: 2,
    },
  });

  const handleControlObject = useCallback((params: any) => {
    setObjectConfig((prev) => {
      const merge = (target: any, source: any) => {
        const result = { ...target };
        for (const key in source) {
          if (
            source[key] &&
            typeof source[key] === "object" &&
            !Array.isArray(source[key])
          ) {
            result[key] = merge(target[key] || {}, source[key]);
          } else {
            result[key] = source[key];
          }
        }
        return result;
      };
      return merge(prev, params);
    });
  }, []);

  return (
    <div className='fixed inset-0 flex flex-col bg-slate-950 font-sans selection:bg-blue-500/30'>
      <header className='h-16 flex items-center justify-between px-6 bg-slate-900/50 border-b border-white/5 backdrop-blur-md z-50'>
        <div className='flex items-center gap-3'>
          <div className='p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/20'>
            <BoxIcon className='text-white' size={24} />
          </div>
          <div>
            <h1 className='text-lg font-bold text-white tracking-tight'>
              VoxForge <span className='text-blue-500'>3D</span>
            </h1>
            <p className='text-[10px] text-slate-500 uppercase font-semibold tracking-widest'>
              Ultra Engine v3.1
            </p>
          </div>
        </div>

        <nav className='hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-widest'>
          <a
            href='#'
            className='text-slate-400 hover:text-white transition-colors'
          >
            Viewport
          </a>
          <a
            href='#'
            className='text-slate-400 hover:text-white transition-colors'
          >
            Assets
          </a>
          <button className='text-blue-400 hover:text-blue-300 transition-colors'>
            Render Export
          </button>
        </nav>

        <div className='flex items-center gap-4'>
          <div className='flex items-center gap-2 px-3 py-1.5 bg-slate-800 rounded-full border border-white/5'>
            <div className='w-2 h-2 rounded-full bg-blue-400 animate-pulse' />
            <span className='text-[10px] font-bold text-slate-300 uppercase tracking-tighter'>
              Live Sync Active
            </span>
          </div>
        </div>
      </header>

      <main className='flex-1 flex overflow-hidden relative'>
        <div className='flex-1 relative'>
          <Editor3D config={objectConfig} />

          {/* Voice Assistant moved to Bottom-Left per user request */}
          <div className='absolute bottom-8 left-8 z-50'>
            <VoiceAssistant onControlObject={handleControlObject} />
          </div>

          <div className='absolute top-8 left-8 p-4 bg-slate-900/40 rounded-xl backdrop-blur-sm border border-white/5 max-w-xs pointer-events-none'>
            <h4 className='text-xs font-bold text-blue-400 uppercase mb-2'>
              Voice System
            </h4>
            <ul className='text-xs text-slate-400 space-y-1'>
              <li>• "Make the surface high gloss"</li>
              <li>• "Increase metalness to max"</li>
              <li>• "Set bright white light from the top"</li>
              <li>• "Create organic wavy deformation"</li>
            </ul>
          </div>
        </div>

        <aside className='w-96 border-l border-white/5 bg-slate-900/20 backdrop-blur-xl flex flex-col z-40'>
          <div className='flex-1 overflow-y-auto p-6 space-y-6'>
            <div>
              <div className='flex items-center gap-2 mb-4'>
                <Layout size={18} className='text-blue-400' />
                <h2 className='text-sm font-bold text-white uppercase tracking-wider'>
                  Properties
                </h2>
              </div>
              <Controls config={objectConfig} onChange={setObjectConfig} />
            </div>

            <div>
              <div className='flex items-center gap-2 mb-4'>
                <Cpu size={18} className='text-blue-400' />
                <h2 className='text-sm font-bold text-white uppercase tracking-wider'>
                  Research
                </h2>
              </div>
              <SearchAssistant />
            </div>
          </div>
        </aside>
      </main>

      <footer className='h-10 px-6 flex items-center justify-between border-t border-white/5 bg-slate-950 text-[10px] text-slate-600 font-medium'>
        <div className='flex gap-4 uppercase tracking-wider'>
          <span>Shader: Continuous PBR</span>
          <span>Light: HDR High</span>
        </div>
        <div className='flex gap-4'>
          <span>STABLE 3.1.0</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
