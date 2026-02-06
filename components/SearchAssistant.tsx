
import React, { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Search, Send, ExternalLink, Volume2, Loader2 } from 'lucide-react';
import { decode, decodeAudioData } from '../utils/audioHelpers';
import { ChatMessage } from '../types';

const SearchAssistant: React.FC = () => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const userMsg: ChatMessage = { role: 'user', text: query };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setQuery('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: query,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        text: response.text || "I couldn't find specific information for that query.",
        citations: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const playTTS = async (text: string) => {
    if (isSpeaking) return;
    setIsSpeaking(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
        config: {
          responseModalities: ['AUDIO' as any],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          }
        }
      });

      const audioData = (response as any).candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (audioData) {
        if (!audioContextRef.current) audioContextRef.current = new AudioContext({ sampleRate: 24000 });
        const buffer = await decodeAudioData(decode(audioData), audioContextRef.current, 24000, 1);
        const source = audioContextRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContextRef.current.destination);
        source.onended = () => setIsSpeaking(false);
        source.start();
      } else {
        setIsSpeaking(false);
      }
    } catch (err) {
      console.error('TTS error:', err);
      setIsSpeaking(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 rounded-2xl border border-white/10 overflow-hidden backdrop-blur-sm">
      <div className="p-4 border-b border-white/10 flex items-center gap-2">
        <Search className="text-blue-400" size={20} />
        <h2 className="text-sm font-semibold text-white/80">Search Grounding Insight</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="text-center py-8 text-slate-500 italic text-sm">
            Ask about latest tech or design trends...
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] p-3 rounded-xl text-sm leading-relaxed ${
              m.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-200'
            }`}>
              {m.text}
              {m.role === 'assistant' && (
                <div className="mt-2 flex justify-end">
                  <button 
                    onClick={() => playTTS(m.text)}
                    disabled={isSpeaking}
                    className="p-1 hover:bg-white/10 rounded transition-colors text-blue-400 disabled:opacity-50"
                  >
                    <Volume2 size={16} />
                  </button>
                </div>
              )}
            </div>
            {m.citations && m.citations.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.citations.map((c, ci) => c.web && (
                  <a 
                    key={ci} 
                    href={c.web.uri} 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-[10px] bg-slate-800/80 hover:bg-slate-700 p-1 px-2 rounded-full border border-white/5 flex items-center gap-1 text-slate-400"
                  >
                    <ExternalLink size={10} /> {c.web.title}
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <Loader2 className="animate-spin" size={16} /> Researching...
          </div>
        )}
      </div>

      <form onSubmit={handleSearch} className="p-4 bg-slate-950/50 border-t border-white/10 flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="What's trending in 3D design?"
          className="flex-1 bg-slate-800 border-none rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none text-white placeholder:text-slate-500"
        />
        <button 
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 p-2 rounded-lg transition-colors"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

export default SearchAssistant;
