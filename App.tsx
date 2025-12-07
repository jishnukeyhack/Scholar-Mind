
import React, { useState, useEffect } from 'react';
import UploadSection from './components/UploadSection';
import ProtocolCard from './components/ProtocolCard';
import Sidebar from './components/Sidebar';
import SimulationModal from './components/SimulationModal';
import DiscoverySection from './components/DiscoverySection';
import AudioBrief from './components/AudioBrief';
import LiveVoice from './components/LiveVoice';
import AudioTranscriber from './components/AudioTranscriber';
import ImageAnalyzer from './components/ImageAnalyzer';
import { analyzePaper, runSimulation, getSidebarSuggestions } from './services/geminiService';
import { AppState, AppMode, Protocol, AnalysisResult, SimulationResult, SidebarSuggestion, FeedbackType } from './types';

const STORAGE_KEY = 'scholarMind_feedback';

function App() {
  const [state, setState] = useState<AppState>('IDLE');
  const [mode, setMode] = useState<AppMode>('RESEARCH');
  
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [suggestions, setSuggestions] = useState<SidebarSuggestion[]>([]);
  const [isSidebarLoading, setSidebarLoading] = useState(false);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, FeedbackType>>({});
  
  // Simulation Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProtocol, setCurrentProtocol] = useState<Protocol | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Load feedback from local storage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setFeedbackMap(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load feedback from storage", e);
    }
  }, []);

  const handleFeedback = (id: string, type: FeedbackType) => {
    const newMap = { ...feedbackMap, [id]: type };
    setFeedbackMap(newMap);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newMap));
  };

  // File processing helpers
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data URL prefix (e.g., "data:application/pdf;base64,")
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileUpload = async (file: File) => {
    setState('ANALYZING');
    setSuggestions([]);
    setAnalysisResult(null);
    
    try {
      const base64 = await fileToBase64(file);
      
      // 1. Heavy analysis
      const result = await analyzePaper(base64);
      setAnalysisResult(result);
      setState('RESULTS');
      
      // 2. Fetch sidebar suggestions (parallel-ish, after analysis is done)
      setSidebarLoading(true);
      getSidebarSuggestions(result.protocols).then(suggs => {
        setSuggestions(suggs);
        setSidebarLoading(false);
      });

    } catch (error) {
      console.error("Error processing file", error);
      alert("Failed to analyze PDF. Please check the API key and try again.");
      setState('IDLE');
    }
  };

  const handleSimulate = async (protocol: Protocol) => {
    setCurrentProtocol(protocol);
    setSimulationResult(null);
    setIsSimulating(true);
    setIsModalOpen(true);

    try {
      const result = await runSimulation(protocol);
      setSimulationResult(result);
    } catch (error) {
      console.error("Simulation error", error);
    } finally {
      setIsSimulating(false);
    }
  };

  const renderContent = () => {
    if (mode === 'VOICE') return <LiveVoice />;
    if (mode === 'TRANSCRIPTION') return <AudioTranscriber />;
    if (mode === 'VISION') return <ImageAnalyzer />;
    
    // Default: RESEARCH mode
    if (state === 'IDLE') {
      return (
        <div className="flex-1 flex flex-col items-center justify-center -mt-16">
           <div className="max-w-2xl w-full">
              <h2 className="text-4xl font-serif text-center text-gray-800 mb-4">
                Accelerate Scientific Discovery
              </h2>
              <p className="text-center text-gray-500 mb-12 text-lg">
                Upload a paper to uncover implicit future work and generate recursive experimental protocols instantly.
              </p>
              <UploadSection onFileUpload={handleFileUpload} isProcessing={false} />
           </div>
        </div>
      );
    }

    if (state === 'ANALYZING') {
      return (
        <div className="flex-1 flex flex-col items-center justify-center space-y-8">
          <div className="relative w-24 h-24">
            <div className="absolute inset-0 border-t-4 border-scholar-blue rounded-full animate-spin"></div>
            <div className="absolute inset-3 border-t-4 border-purple-500 rounded-full animate-spin direction-reverse"></div>
          </div>
          <div className="text-center space-y-2">
             <h3 className="text-xl font-serif text-gray-800">Deep Reasoning Active</h3>
             <p className="text-gray-500">Analysing paper context, identifying gaps, and formulating protocols...</p>
          </div>
        </div>
      );
    }

    if (state === 'RESULTS' && analysisResult) {
      return (
        <div className="space-y-8 pb-12 animate-in fade-in duration-500">
          <div className="border-b border-gray-100 pb-6">
            <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">Analysis for</span>
            <h2 className="text-3xl font-serif text-gray-900 mt-1 leading-tight">
              {analysisResult.paperTitle}
            </h2>
            <p className="mt-2 text-gray-600 font-sans max-w-4xl leading-relaxed">
              {analysisResult.paperSummary}
            </p>
          </div>

          <AudioBrief script={analysisResult.audioBrief} />

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
            {analysisResult.protocols.map((protocol) => (
              <div key={protocol.id} className="h-full">
                <ProtocolCard 
                  protocol={protocol} 
                  onSimulate={handleSimulate}
                  feedback={feedbackMap[protocol.id] || null}
                  onFeedback={handleFeedback}
                />
              </div>
            ))}
          </div>

          <DiscoverySection queries={analysisResult.smartDiscoveryQueries} />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="flex min-h-screen bg-white font-sans text-gray-900">
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Navigation / Header */}
        <header className="h-16 border-b border-scholar-border flex items-center px-8 bg-white shrink-0 z-10 justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setState('IDLE'); setMode('RESEARCH'); }}>
            <span className="material-icons text-scholar-blue text-3xl">school</span>
            <h1 className="text-2xl font-serif text-gray-700 tracking-tight">
              Scholar<span className="text-scholar-blue font-bold">Mind</span>
            </h1>
          </div>

          {/* Feature Navigation */}
          <nav className="hidden md:flex bg-gray-100 p-1 rounded-lg">
             <button 
               onClick={() => setMode('RESEARCH')} 
               className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'RESEARCH' ? 'bg-white text-scholar-blue shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
             >
               Paper Analysis
             </button>
             <button 
               onClick={() => setMode('VISION')} 
               className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'VISION' ? 'bg-white text-scholar-blue shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
             >
               Visual Lab
             </button>
             <button 
               onClick={() => setMode('TRANSCRIPTION')} 
               className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'TRANSCRIPTION' ? 'bg-white text-scholar-blue shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
             >
               Dictation
             </button>
             <button 
               onClick={() => setMode('VOICE')} 
               className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'VOICE' ? 'bg-white text-scholar-blue shadow-sm' : 'text-gray-500 hover:text-gray-700'} flex items-center gap-1`}
             >
               <span className="material-icons text-[16px]">graphic_eq</span>
               Live
             </button>
          </nav>

          <div className="text-sm text-gray-500 font-medium hidden lg:block">
            Gemini 3 Pro <span className="mx-2 text-gray-300">|</span> 2.5 Flash
          </div>
        </header>

        {/* Scrollable Body */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          <div className="max-w-7xl mx-auto h-full flex flex-col">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Sidebar - Only visible in RESEARCH mode */}
      {mode === 'RESEARCH' && (
        <Sidebar 
          suggestions={suggestions} 
          isLoading={isSidebarLoading} 
          feedbackMap={feedbackMap}
          onFeedback={handleFeedback}
        />
      )}

      {/* Modals */}
      <SimulationModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        protocol={currentProtocol}
        result={simulationResult}
        isLoading={isSimulating}
      />
    </div>
  );
}

export default App;
