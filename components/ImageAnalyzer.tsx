
import React, { useState, useCallback } from 'react';
import { analyzeImage } from '../services/geminiService';

const ImageAnalyzer: React.FC = () => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert("Please upload an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Full = reader.result as string;
      setImagePreview(base64Full);
      const base64Data = base64Full.split(',')[1];
      
      setIsProcessing(true);
      setAnalysis(null);
      
      try {
        const text = await analyzeImage(base64Data, file.type);
        setAnalysis(text);
      } catch (err) {
        setAnalysis("Failed to analyze image.");
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-8 h-full flex flex-col">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-serif text-gray-900 mb-2">Visual Lab Analysis</h2>
        <p className="text-gray-500 font-sans">
          Upload charts, microscopy images, or diagrams for Deep Vision analysis.
        </p>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 min-h-0">
        
        {/* Upload / Preview Area - Wrapped for RGB Animation */}
        <div className="flex flex-col relative group rounded-2xl">
           
           {/* Animated Gradient Border (Hidden by default, shown on hover in empty state) */}
           {!imagePreview && (
            <div 
                className="absolute -inset-[3px] bg-gradient-to-r from-[#EA4335] via-[#4285F4] via-[#34A853] to-[#FBBC04] rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{ 
                  backgroundSize: '300% 300%', 
                  animation: 'rgb-move 4s linear infinite',
                  zIndex: 0
                }}
            />
           )}

          <div 
            className={`flex-1 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center relative overflow-hidden transition-all z-10 ${
              imagePreview 
                ? 'border-gray-300 bg-gray-900' 
                : 'border-scholar-border bg-white group-hover:border-transparent'
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            {imagePreview ? (
              <img 
                src={imagePreview} 
                alt="Upload preview" 
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-center p-8">
                <span className="material-icons text-4xl text-gray-300 mb-4 transition-colors group-hover:text-scholar-blue">add_photo_alternate</span>
                <p className="text-gray-500 font-medium">Drag scientific image here</p>
                <label className="mt-4 inline-block px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 cursor-pointer shadow-sm relative z-20">
                  Browse Files
                  <input type="file" accept="image/*" className="hidden" onChange={handleInput} />
                </label>
              </div>
            )}
            
            {imagePreview && (
               <button 
                 onClick={() => { setImagePreview(null); setAnalysis(null); }}
                 className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors z-20"
               >
                 <span className="material-icons text-sm">close</span>
               </button>
            )}
          </div>
        </div>

        {/* Analysis Result Area */}
        <div className="bg-gray-50 rounded-2xl border border-gray-200 p-8 overflow-y-auto shadow-inner relative">
           {isProcessing ? (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm z-10">
                <div className="w-10 h-10 border-4 border-scholar-blue border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-scholar-blue font-medium animate-pulse">Analyzing visual data...</p>
             </div>
           ) : !analysis ? (
             <div className="h-full flex items-center justify-center text-gray-400 italic">
               Analysis results will appear here.
             </div>
           ) : (
             <div className="prose prose-sm max-w-none">
               <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 border-b border-gray-200 pb-2">
                 Gemini Vision Findings
               </h3>
               <div className="text-gray-800 whitespace-pre-wrap font-serif leading-relaxed">
                 {analysis}
               </div>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default ImageAnalyzer;
