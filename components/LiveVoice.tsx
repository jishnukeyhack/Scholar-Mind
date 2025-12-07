
import React, { useRef, useState, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

const LiveVoice: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState<'DISCONNECTED' | 'CONNECTING' | 'LISTENING' | 'SPEAKING'>('DISCONNECTED');
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);

  // Refs for Audio Contexts and cleanup
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const currentSessionRef = useRef<any>(null); // To store the resolved session
  
  // Helpers for PCM Encoding/Decoding
  const createBlob = (data: Float32Array) => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    const bytes = new Uint8Array(int16.buffer);
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return {
      data: btoa(binary),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const decodeAudioData = async (
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
  ): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  };

  const startSession = async () => {
    setError(null);
    setStatus('CONNECTING');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      let nextStartTime = 0;
      const sources = new Set<AudioBufferSourceNode>();

      // Initialize Audio Contexts
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;
      
      const outputNode = outputCtx.createGain();
      outputNode.connect(outputCtx.destination);

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: async () => {
            console.log("Live Session Opened");
            setStatus('LISTENING');
            setIsConnected(true);

            // Setup Microphone Input
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              streamRef.current = stream;
              const source = inputCtx.createMediaStreamSource(stream);
              const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
              
              scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                
                // Visualization logic
                let sum = 0;
                for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
                setVolume(Math.min(Math.sqrt(sum / inputData.length) * 10, 1));

                const pcmBlob = createBlob(inputData);
                
                // Send to Gemini
                if (sessionPromiseRef.current) {
                    sessionPromiseRef.current.then((session) => {
                        session.sendRealtimeInput({ media: pcmBlob });
                    });
                }
              };

              source.connect(scriptProcessor);
              scriptProcessor.connect(inputCtx.destination);
            } catch (err) {
              console.error("Mic Error:", err);
              setError("Failed to access microphone.");
              stopSession();
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Audio Output
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              setStatus('SPEAKING');
              nextStartTime = Math.max(nextStartTime, outputCtx.currentTime);
              
              const audioBuffer = await decodeAudioData(
                decode(base64Audio),
                outputCtx,
                24000,
                1
              );
              
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNode);
              source.addEventListener('ended', () => {
                sources.delete(source);
                if (sources.size === 0) setStatus('LISTENING');
              });
              
              source.start(nextStartTime);
              nextStartTime += audioBuffer.duration;
              sources.add(source);
            }

            // Handle Interruption
            if (message.serverContent?.interrupted) {
              console.log("Interrupted");
              for (const source of sources.values()) {
                source.stop();
              }
              sources.clear();
              nextStartTime = 0;
              setStatus('LISTENING');
            }
          },
          onerror: (e) => {
            console.error("Live API Error:", e);
            setError("Connection error. Please try again.");
            stopSession();
          },
          onclose: () => {
            console.log("Session Closed");
            setIsConnected(false);
            setStatus('DISCONNECTED');
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: "You are Scholar Voice, a highly intelligent scientific research assistant. Discuss complex scientific theories concisely and rigorously.",
        }
      });
      
      sessionPromiseRef.current = sessionPromise;
      currentSessionRef.current = await sessionPromise;
      
    } catch (err) {
      console.error("Connection Failed:", err);
      setError("Failed to connect to Gemini Live.");
      setStatus('DISCONNECTED');
    }
  };

  const stopSession = () => {
    // Cleanup Audio Contexts
    inputAudioContextRef.current?.close();
    outputAudioContextRef.current?.close();
    
    // Stop Mic Stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    
    // Close Session (Not directly exposed on session object in prompt, but we can reset state)
    // There isn't a direct .close() on the session object returned by connect in the simplified examples sometimes, 
    // but the library usually handles cleanup on disconnect or we just drop references.
    // However, looking at the prompt: "use session.close() to close the connection".
    // We need the session object.
    if (currentSessionRef.current) {
        // Attempt close if method exists, otherwise just rely on cleanup
        try {
             // @ts-ignore
             if (typeof currentSessionRef.current.close === 'function') {
                // @ts-ignore
                currentSessionRef.current.close();
             }
        } catch (e) {}
    }

    setIsConnected(false);
    setStatus('DISCONNECTED');
    setVolume(0);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full p-8 animate-in fade-in zoom-in duration-300">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <div className="w-20 h-20 bg-scholar-blue rounded-full mx-auto flex items-center justify-center shadow-xl relative overflow-hidden">
            {isConnected && (
               <div 
                 className="absolute inset-0 bg-blue-400 opacity-50 rounded-full"
                 style={{ transform: `scale(${1 + volume})`, transition: 'transform 0.1s' }}
               ></div>
            )}
            <span className="material-icons text-white text-4xl relative z-10">
              {status === 'SPEAKING' ? 'graphic_eq' : 'mic'}
            </span>
          </div>
        </div>

        <h2 className="text-2xl font-serif text-gray-900 mb-2">Scholar Voice</h2>
        <p className="text-gray-500 mb-8 font-sans h-6">
          {status === 'DISCONNECTED' && "Ready to discuss research."}
          {status === 'CONNECTING' && "Establishing secure link..."}
          {status === 'LISTENING' && "Listening..."}
          {status === 'SPEAKING' && "Scholar is speaking..."}
        </p>

        {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 border border-red-100">
                {error}
            </div>
        )}

        {!isConnected ? (
          <button
            onClick={startSession}
            className="bg-scholar-blue text-white px-8 py-4 rounded-full font-medium shadow-lg hover:bg-blue-800 transition-all flex items-center gap-2 mx-auto"
          >
            <span className="material-icons">start</span>
            Start Conversation
          </button>
        ) : (
          <button
            onClick={stopSession}
            className="bg-red-500 text-white px-8 py-4 rounded-full font-medium shadow-lg hover:bg-red-600 transition-all flex items-center gap-2 mx-auto"
          >
            <span className="material-icons">stop</span>
            End Session
          </button>
        )}
        
        <p className="mt-8 text-xs text-gray-400">
            Powered by Gemini 2.5 Live API (Native Audio)
        </p>
      </div>
    </div>
  );
};

export default LiveVoice;
