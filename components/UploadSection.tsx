
import React, { useCallback } from 'react';

interface UploadSectionProps {
  onFileUpload: (file: File) => void;
  isProcessing: boolean;
}

const UploadSection: React.FC<UploadSectionProps> = ({ onFileUpload, isProcessing }) => {
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (isProcessing) return;
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'application/pdf') {
      onFileUpload(files[0]);
    } else {
      alert("Please upload a valid PDF file.");
    }
  }, [onFileUpload, isProcessing]);

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (isProcessing) return;
    const files = e.target.files;
    if (files && files.length > 0) {
      onFileUpload(files[0]);
    }
  }, [onFileUpload, isProcessing]);

  return (
    <div 
      className={`relative group rounded-2xl transition-all duration-300 ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* Animated Gradient Border (Hidden by default, shown on hover) */}
      {!isProcessing && (
        <div 
            className="absolute -inset-[3px] bg-gradient-to-r from-[#EA4335] via-[#4285F4] via-[#34A853] to-[#FBBC04] rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{ 
              backgroundSize: '300% 300%', 
              animation: 'rgb-move 4s linear infinite',
              zIndex: 0
            }}
        />
      )}

      {/* Main Card Content */}
      <div 
        className={`relative z-10 h-full bg-white rounded-2xl p-12 text-center border-2 border-dashed transition-all duration-300 ${
          isProcessing 
            ? 'border-gray-200 bg-gray-50' 
            : 'border-scholar-border group-hover:border-transparent'
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className={`p-4 rounded-full ${isProcessing ? 'bg-gray-100' : 'bg-blue-50'}`}>
            <span className={`material-icons text-3xl ${isProcessing ? 'text-gray-400' : 'text-scholar-blue'}`}>
              upload_file
            </span>
          </div>
          
          <div>
            <h3 className="text-xl font-serif font-medium text-gray-900 mb-2">
              Upload Research Paper
            </h3>
            <p className="text-gray-500 font-sans text-sm mb-6 max-w-sm mx-auto">
              Drag and drop your PDF here, or click to browse. 
              Gemini will analyze it for future work opportunities.
            </p>
            
            <label className={`inline-flex items-center px-6 py-3 rounded-lg bg-scholar-blue text-white font-medium text-sm hover:bg-blue-800 transition-colors shadow-sm cursor-pointer ${isProcessing ? 'pointer-events-none' : ''}`}>
              Select PDF
              <input 
                type="file" 
                accept=".pdf" 
                className="hidden" 
                onChange={handleInput}
                disabled={isProcessing}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadSection;
