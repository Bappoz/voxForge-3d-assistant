import React from "react";
import { ObjectConfig, ShapeType } from "../types";
import {
  Box,
  Circle,
  Cylinder,
  ToggleLeft,
  ToggleRight,
  Maximize,
  Sun,
  Zap,
  Waves,
  Shovel,
} from "lucide-react";

interface ControlsProps {
  config: ObjectConfig;
  onChange: (config: ObjectConfig) => void;
}

const Controls: React.FC<ControlsProps> = ({ config, onChange }) => {
  const updateConfig = (path: string, value: any) => {
    const parts = path.split(".");
    const update = (obj: any, keys: string[]): any => {
      const [first, ...rest] = keys;
      if (rest.length === 0) return { ...obj, [first]: value };
      return { ...obj, [first]: update(obj[first] || {}, rest) };
    };
    onChange(update(config, parts));
  };

  const shapes: { id: ShapeType; icon: React.ReactNode }[] = [
    { id: "box", icon: <Box size={18} /> },
    { id: "sphere", icon: <Circle size={18} /> },
    { id: "cylinder", icon: <Cylinder size={18} /> },
    { id: "torus", icon: <Maximize size={18} /> },
  ];

  return (
    <div className='bg-slate-900/80 p-5 rounded-2xl border border-white/10 backdrop-blur-md shadow-xl flex flex-col gap-6 w-full'>
      {/* Geometry */}
      <section>
        <div className='flex items-center gap-2 mb-3'>
          <Box size={14} className='text-blue-400' />
          <h3 className='text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]'>
            Geometry
          </h3>
        </div>
        <div className='grid grid-cols-4 gap-2 mb-4'>
          {shapes.map((s) => (
            <button
              key={s.id}
              onClick={() => updateConfig("shape", s.id)}
              className={`p-3 rounded-xl flex items-center justify-center transition-all ${
                config.shape === s.id
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              {s.icon}
            </button>
          ))}
        </div>
        <div className='space-y-3'>
          {["width", "height", "depth"].map((dim) => (
            <div key={dim}>
              <div className='flex justify-between text-[9px] text-slate-500 uppercase mb-1 font-bold'>
                <span>{dim}</span>
                <span>{(config as any)[dim].toFixed(1)}</span>
              </div>
              <input
                type='range'
                min='0.5'
                max='5'
                step='0.1'
                value={(config as any)[dim]}
                onChange={(e) => updateConfig(dim, parseFloat(e.target.value))}
                className='w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500'
              />
            </div>
          ))}
        </div>
      </section>

      {/* Deformation */}
      <section className='bg-white/5 p-4 rounded-xl border border-white/5'>
        <div className='flex items-center gap-2 mb-4'>
          <Waves size={14} className='text-purple-400' />
          <h3 className='text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]'>
            Deformation
          </h3>
        </div>
        <div className='space-y-4'>
          {[
            {
              label: "Intensity",
              path: "deformation.distort",
              min: 0,
              max: 2,
              step: 0.01,
              accent: "accent-purple-500",
            },
            {
              label: "Frequency",
              path: "deformation.frequency",
              min: 0.1,
              max: 5,
              step: 0.1,
              accent: "accent-purple-400",
            },
            {
              label: "Amplitude",
              path: "deformation.amplitude",
              min: 0,
              max: 2,
              step: 0.1,
              accent: "accent-purple-300",
            },
            {
              label: "Complexity",
              path: "deformation.octaves",
              min: 1,
              max: 4,
              step: 1,
              accent: "accent-blue-400",
            },
            {
              label: "Speed",
              path: "deformation.speed",
              min: 0,
              max: 5,
              step: 0.1,
              accent: "accent-indigo-500",
            },
          ].map((control) => (
            <div key={control.label} className='space-y-1'>
              <div className='flex justify-between text-[9px] text-slate-500 uppercase font-bold'>
                <span>{control.label}</span>
                <span>
                  {control.path
                    .split(".")
                    .reduce((o, i) => o[i], config as any)
                    .toFixed(2)}
                </span>
              </div>
              <input
                type='range'
                min={control.min}
                max={control.max}
                step={control.step}
                value={control.path
                  .split(".")
                  .reduce((o, i) => o[i], config as any)}
                onChange={(e) =>
                  updateConfig(control.path, parseFloat(e.target.value))
                }
                className={`w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer ${control.accent}`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Lighting */}
      <section>
        <div className='flex items-center gap-2 mb-3'>
          <Sun size={14} className='text-yellow-400' />
          <h3 className='text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]'>
            Environment
          </h3>
        </div>
        <div className='space-y-3'>
          <div className='space-y-1'>
            <div className='flex justify-between text-[9px] text-slate-500 uppercase font-bold'>
              <span>Primary Power</span>
              <span>{config.lighting.mainIntensity.toFixed(0)}</span>
            </div>
            <input
              type='range'
              min='0'
              max='50'
              step='1'
              value={config.lighting.mainIntensity}
              onChange={(e) =>
                updateConfig(
                  "lighting.mainIntensity",
                  parseFloat(e.target.value),
                )
              }
              className='w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-yellow-500'
            />
          </div>
          <div className='space-y-1'>
            <div className='flex justify-between text-[9px] text-slate-500 uppercase font-bold'>
              <span>Ambient Fill</span>
              <span>{config.lighting.ambientIntensity.toFixed(1)}</span>
            </div>
            <input
              type='range'
              min='0'
              max='2'
              step='0.1'
              value={config.lighting.ambientIntensity}
              onChange={(e) =>
                updateConfig(
                  "lighting.ambientIntensity",
                  parseFloat(e.target.value),
                )
              }
              className='w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500'
            />
          </div>
          <div className='grid grid-cols-3 gap-2'>
            {["x", "y", "z"].map((axis) => (
              <div key={axis}>
                <div className='text-[8px] text-slate-600 uppercase mb-1 font-bold'>
                  Pos {axis}
                </div>
                <input
                  type='number'
                  value={(config.lighting.position as any)[axis]}
                  onChange={(e) =>
                    updateConfig(
                      `lighting.position.${axis}`,
                      parseFloat(e.target.value),
                    )
                  }
                  className='w-full bg-slate-800 text-xs rounded p-1 border border-white/5 text-slate-300 focus:ring-1 focus:ring-yellow-500 outline-none'
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Material Refinement */}
      <section className='border-t border-white/5 pt-4 space-y-4'>
        <div className='flex items-center gap-2 mb-2'>
          <Zap size={14} className='text-blue-400' />
          <h3 className='text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]'>
            Material Surface
          </h3>
        </div>

        <div className='flex items-center gap-4'>
          <input
            type='color'
            value={config.color}
            onChange={(e) => updateConfig("color", e.target.value)}
            className='w-10 h-10 rounded-xl cursor-pointer bg-slate-800 border-2 border-white/10 p-1'
          />
          <div className='flex-1'>
            <div className='text-[10px] text-slate-600 font-mono uppercase mb-1'>
              Base Color
            </div>
            <div className='text-xs font-mono text-slate-300 uppercase tracking-tighter'>
              {config.color}
            </div>
          </div>
          <button
            onClick={() => updateConfig("wireframe", !config.wireframe)}
            className={`transition-colors p-2 rounded-lg bg-slate-800 ${config.wireframe ? "text-blue-500 border border-blue-500/30" : "text-slate-600 border border-white/5"}`}
          >
            <Maximize size={18} />
          </button>
        </div>

        <div className='space-y-4 pt-2'>
          <div className='space-y-1'>
            <div className='flex justify-between text-[9px] text-slate-500 uppercase font-bold'>
              <span>Roughness</span>
              <span>{config.roughness.toFixed(2)}</span>
            </div>
            <input
              type='range'
              min='0'
              max='1'
              step='0.01'
              value={config.roughness}
              onChange={(e) =>
                updateConfig("roughness", parseFloat(e.target.value))
              }
              className='w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-400'
            />
          </div>
          <div className='space-y-1'>
            <div className='flex justify-between text-[9px] text-slate-500 uppercase font-bold'>
              <span>Metalness</span>
              <span>{config.metalness.toFixed(2)}</span>
            </div>
            <input
              type='range'
              min='0'
              max='1'
              step='0.01'
              value={config.metalness}
              onChange={(e) =>
                updateConfig("metalness", parseFloat(e.target.value))
              }
              className='w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-600'
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default Controls;
