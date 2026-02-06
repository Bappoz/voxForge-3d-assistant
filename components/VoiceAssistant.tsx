
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import { Mic, MicOff } from 'lucide-react';
import { createBlob, decode, decodeAudioData } from '../utils/audioHelpers';

interface VoiceAssistantProps {
  onControlObject: (params: any) => void;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ onControlObject }) => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking'>('idle');
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<{ input: AudioContext; output: AudioContext } | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const cleanup = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    sourcesRef.current.forEach(source => source.stop());
    sourcesRef.current.clear();
    setIsActive(false);
    setStatus('idle');
  }, []);

  const startSession = async () => {
    if (isActive) {
      cleanup();
      return;
    }

    try {
      setStatus('connecting');
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      if (!audioContextRef.current) {
        audioContextRef.current = {
          input: new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 }),
          output: new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 })
        };
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: 'You are an advanced 3D engine assistant. You control geometry, lighting, and deformation. For deformation, you can adjust intensity (distort), frequency, amplitude, and octaves (complexity). If a user wants "waves" or "jitter", adjust frequency and distort. For "high complexity", increase octaves.',
          tools: [{
            functionDeclarations: [{
              name: 'control_3d_object',
              parameters: {
                type: Type.OBJECT,
                description: 'Update the properties of the 3D object.',
                properties: {
                  color: { type: Type.STRING },
                  shape: { type: Type.STRING, enum: ['box', 'sphere', 'cylinder', 'torus'] },
                  width: { type: Type.NUMBER },
                  height: { type: Type.NUMBER },
                  depth: { type: Type.NUMBER },
                  wireframe: { type: Type.BOOLEAN },
                  lighting: {
                    type: Type.OBJECT,
                    properties: {
                      ambientIntensity: { type: Type.NUMBER },
                      mainIntensity: { type: Type.NUMBER },
                      position: {
                        type: Type.OBJECT,
                        properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER }, z: { type: Type.NUMBER } }
                      }
                    }
                  },
                  deformation: {
                    type: Type.OBJECT,
                    properties: {
                      distort: { type: Type.NUMBER },
                      speed: { type: Type.NUMBER },
                      frequency: { type: Type.NUMBER },
                      amplitude: { type: Type.NUMBER },
                      octaves: { type: Type.NUMBER }
                    }
                  }
                }
              }
            }]
          }]
        },
        callbacks: {
          onopen: () => {
            setStatus('listening');
            setIsActive(true);
            const source = audioContextRef.current!.input.createMediaStreamSource(stream);
            const processor = audioContextRef.current!.input.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(processor);
            processor.connect(audioContextRef.current!.input.destination);
          },
          onmessage: async (message) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'control_3d_object') {
                  onControlObject(fc.args);
                  sessionPromise.then(s => s.sendToolResponse({
                    functionResponses: { id: fc.id, name: fc.name, response: { result: 'ok' } }
                  }));
                }
              }
            }
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              setStatus('speaking');
              const ctx = audioContextRef.current!.output;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.onended = () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setStatus('listening');
              };
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }
            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => console.error('Live Error:', e),
          onclose: () => cleanup()
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error('Failed to start session:', err);
      setStatus('idle');
    }
  };

  return (
    <div className="flex items-center gap-3 bg-slate-900/90 p-2 pr-5 rounded-full border border-white/10 backdrop-blur-xl shadow-2xl transition-all duration-300 hover:bg-slate-800 hover:border-white/20">
      <button
        onClick={startSession}
        className={`p-3 rounded-full transition-all duration-300 transform active:scale-90 ${
          isActive ? 'bg-red-500 shadow-lg shadow-red-500/40 animate-pulse' : 'bg-blue-600 shadow-lg shadow-blue-500/40 hover:bg-blue-500'
        }`}
      >
        {isActive ? <MicOff size={18} /> : <Mic size={18} />}
      </button>
      
      <div className="flex flex-col">
        <span className={`text-[10px] font-black uppercase tracking-widest ${isActive ? 'text-blue-400' : 'text-slate-500'}`}>
          {isActive ? status : 'Assistant'}
        </span>
        
        {isActive && (
          <div className="flex gap-0.5 items-end h-2 mt-1">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className={`w-0.5 rounded-full bg-blue-400/80 transition-all duration-300 ${
                  status === 'listening' || status === 'speaking' ? 'animate-bounce' : 'h-0.5'
                }`}
                style={{ 
                  height: status === 'listening' ? `${Math.random() * 100}%` : status === 'speaking' ? `${Math.random() * 100}%` : '2px',
                  animationDelay: `${i * 0.1}s`,
                  animationDuration: '0.6s'
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default VoiceAssistant;
