

import React from 'react';
import { Protocol, ProtocolType, FeedbackType } from '../types';

interface ProtocolCardProps {
  protocol: Protocol;
  onSimulate: (protocol: Protocol) => void;
  feedback: FeedbackType;
  onFeedback: (id: string, type: FeedbackType) => void;
}

const ProtocolCard: React.FC<ProtocolCardProps> = ({ protocol, onSimulate, feedback, onFeedback }) => {
  const getTypeColor = (type: ProtocolType) => {
    switch (type) {
      case ProtocolType.COMPUTATIONAL: return 'bg-purple-100 text-purple-800 border-purple-200';
      case ProtocolType.THEORETICAL: return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case ProtocolType.EMPIRICAL: return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  return (
    <div className="flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow duration-300 h-full">
      {/* Card Header */}
      <div className="p-6 pb-4">
        <div className="flex justify-between items-start mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${getTypeColor(protocol.type)}`}>
            {protocol.type}
          </span>
          <div className="flex items-center gap-1" title="Technical Feasibility Score">
             <div className="relative w-10 h-10 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" className="text-gray-100" />
                  <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" fill="transparent" 
                    className={protocol.feasibilityScore > 75 ? 'text-green-500' : protocol.feasibilityScore > 40 ? 'text-amber-500' : 'text-red-500'}
                    strokeDasharray={100}
                    strokeDashoffset={100 - protocol.feasibilityScore}
                  />
                </svg>
                <span className="absolute text-[10px] font-bold text-gray-700">{protocol.feasibilityScore}%</span>
             </div>
          </div>
        </div>
        
        <h3 className="font-serif text-xl font-bold text-gray-900 leading-tight mb-3">
          {protocol.title}
        </h3>
        
        <p className="text-xs text-gray-500 mb-4 bg-gray-50 p-2 rounded border border-gray-100">
          <span className="font-bold">Addresses Future Work:</span> {protocol.futureWorkContext}
        </p>
        
        <p className="text-gray-600 text-sm leading-relaxed mb-4">
          {protocol.description}
        </p>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto px-6 py-2 space-y-4">
        <div>
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Methodology</h4>
          <p className="text-sm text-gray-700 font-sans leading-relaxed">
            {protocol.methodology}
          </p>
        </div>
        
        <div>
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Python Simulation Logic</h4>
          <pre className="bg-gray-900 text-gray-100 p-3 rounded-lg text-xs overflow-x-auto font-mono scrollbar-hide">
            <code>{protocol.pythonCode}</code>
          </pre>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-4 bg-gray-50 border-t border-gray-100 mt-auto flex items-center gap-3">
        <button 
          onClick={() => onSimulate(protocol)}
          className="flex-1 py-2 px-4 bg-white border border-gray-300 text-scholar-blue font-medium rounded-lg shadow-sm hover:bg-scholar-blue hover:text-white hover:border-transparent transition-all duration-200 flex items-center justify-center gap-2 group text-sm"
        >
          <span className="material-icons-outlined text-lg group-hover:text-white">play_arrow</span>
          Run Simulation
        </button>

        <div className="flex items-center border border-gray-200 rounded-lg bg-white">
          <button 
            onClick={() => onFeedback(protocol.id, feedback === 'helpful' ? null : 'helpful')}
            className={`p-2 hover:bg-gray-50 transition-colors rounded-l-lg border-r border-gray-100 ${feedback === 'helpful' ? 'text-green-600 bg-green-50' : 'text-gray-400'}`}
            title="Helpful"
          >
            <span className="material-icons text-sm">{feedback === 'helpful' ? 'thumb_up' : 'thumb_up_off_alt'}</span>
          </button>
          <button 
             onClick={() => onFeedback(protocol.id, feedback === 'unhelpful' ? null : 'unhelpful')}
            className={`p-2 hover:bg-gray-50 transition-colors rounded-r-lg ${feedback === 'unhelpful' ? 'text-red-600 bg-red-50' : 'text-gray-400'}`}
            title="Not helpful"
          >
            <span className="material-icons text-sm">{feedback === 'unhelpful' ? 'thumb_down' : 'thumb_down_off_alt'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProtocolCard;