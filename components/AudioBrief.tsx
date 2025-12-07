
import React from 'react';
import { AudioBriefSegment } from '../types';

interface AudioBriefProps {
  script: AudioBriefSegment[];
}

const AudioBrief: React.FC<AudioBriefProps> = ({ script }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
      <div className="bg-gradient-to-r from-gray-900 to-scholar-blue p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white/10 p-2 rounded-lg backdrop-blur-sm">
            <span className="material-icons text-white">graphic_eq</span>
          </div>
          <div>
            <h3 className="text-white font-serif text-lg font-medium">Research Audio Brief</h3>
            <p className="text-white/60 text-xs font-sans">AI-generated podcast summary</p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-4 max-h-96 overflow-y-auto bg-gray-50/50">
        {script.map((segment, index) => {
          const isHostA = segment.speaker.includes("Host A") || segment.speaker.toLowerCase().includes("enthusiastic");
          
          return (
            <div key={index} className={`flex gap-4 ${isHostA ? '' : 'flex-row-reverse'}`}>
              <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${
                isHostA ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
              }`}>
                <span className="material-icons text-sm">{isHostA ? 'face' : 'psychology'}</span>
              </div>
              
              <div className={`flex flex-col max-w-[80%] ${isHostA ? 'items-start' : 'items-end'}`}>
                <span className="text-xs text-gray-400 mb-1 px-1">
                  {segment.speaker}
                </span>
                <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                  isHostA 
                    ? 'bg-white border border-gray-100 rounded-tl-none text-gray-800' 
                    : 'bg-white border border-orange-100 rounded-tr-none text-gray-800'
                }`}>
                  {segment.text}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AudioBrief;
