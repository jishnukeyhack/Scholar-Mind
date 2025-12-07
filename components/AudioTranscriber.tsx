
import React, { useState, useRef } from 'react';
import { transcribeAudio } from '../services/geminiService';

const AudioTranscriber: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcription, setTranscription] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setTranscription(null);
    } catch (err) {
      console.error("Error accessing mic:", err);
      alert("Microphone access needed for transcription.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsProcessing(true);

      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' }); // Use webm for browser compatibility
        const reader = new FileReader();
        
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          try {
            const text = await transcribeAudio(base64Audio, 'audio/webm');
            setTranscription(text);
          } catch (err) {
            setTranscription("Error during transcription.");
          } finally {
            setIsProcessing(false);
            // Stop all tracks
            mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
          }
        };
        
        reader.readAsDataURL(blob);
      };
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-serif text-gray-900 mb-4">Research Dictation</h2>
        <p className="text-gray-500 font-sans">
          Record your research notes or observations. Gemini will transcribe them accurately.
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 flex flex-col items-center">
        <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-8 transition-all duration-300 ${isRecording ? 'bg-red-50 animate-pulse' : 'bg-gray-50'}`}>
          <span className={`material-icons text-5xl ${isRecording ? 'text-red-500' : 'text-gray-400'}`}>
            mic
          </span>
        </div>

        {!isRecording ? (
          <button
            onClick={startRecording}
            disabled={isProcessing}
            className="px-8 py-3 bg-scholar-blue text-white rounded-lg font-medium hover:bg-blue-800 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            <span className="material-icons">fiber_manual_record</span>
            {isProcessing ? "Processing..." : "Start Recording"}
          </button>
        ) : (
           <button
            onClick={stopRecording}
            className="px-8 py-3 bg-white border border-red-200 text-red-600 rounded-lg font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
          >
            <span className="material-icons">stop</span>
            Stop Recording
          </button>
        )}

        {isProcessing && (
          <div className="mt-8 text-gray-500 flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-scholar-blue border-t-transparent rounded-full animate-spin"></div>
            Transcribing audio...
          </div>
        )}

        {transcription && (
          <div className="mt-8 w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Transcription Result</span>
              <button 
                onClick={() => navigator.clipboard.writeText(transcription)}
                className="text-scholar-blue text-xs hover:underline flex items-center gap-1"
              >
                <span className="material-icons text-[14px]">content_copy</span> Copy
              </button>
            </div>
            <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 text-gray-800 leading-relaxed font-serif whitespace-pre-wrap">
              {transcription}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AudioTranscriber;
