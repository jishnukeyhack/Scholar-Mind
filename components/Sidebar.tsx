

import React from 'react';
import { SidebarSuggestion, FeedbackType } from '../types';

interface SidebarProps {
  suggestions: SidebarSuggestion[];
  isLoading: boolean;
  feedbackMap: Record<string, FeedbackType>;
  onFeedback: (id: string, type: FeedbackType) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ suggestions, isLoading, feedbackMap, onFeedback }) => {
  return (
    <div className="w-80 flex-shrink-0 bg-white border-l border-scholar-border h-screen sticky top-0 overflow-y-auto hidden lg:block">
      <div className="p-6">
        <h2 className="text-scholar-text font-serif text-lg mb-4 flex items-center gap-2">
          <span className="material-icons-outlined text-scholar-blue">auto_awesome</span>
          Scholar Assistant
        </h2>
        
        <div className="text-sm text-gray-500 mb-6 font-sans leading-relaxed">
          I'm monitoring your experimental design. I'll provide proactive critiques and expansion ideas here.
        </div>

        {isLoading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-24 bg-gray-100 rounded-lg"></div>
            <div className="h-24 bg-gray-100 rounded-lg"></div>
            <div className="h-24 bg-gray-100 rounded-lg"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {suggestions.map((suggestion) => {
              const currentFeedback = feedbackMap[suggestion.id] || null;
              
              return (
                <div 
                  key={suggestion.id} 
                  className={`p-4 rounded-lg border ${
                    suggestion.type === 'warning' ? 'border-amber-200 bg-amber-50' :
                    suggestion.type === 'critique' ? 'border-red-100 bg-red-50' :
                    'border-blue-100 bg-blue-50'
                  } transition-all hover:shadow-md cursor-default group relative`}
                >
                  <div className="flex items-start gap-2 mb-2 justify-between">
                    <span className={`text-xs font-bold uppercase tracking-wider ${
                      suggestion.type === 'warning' ? 'text-amber-700' :
                      suggestion.type === 'critique' ? 'text-red-700' :
                      'text-blue-700'
                    }`}>
                      {suggestion.type}
                    </span>
                  </div>
                  <p className="text-gray-700 font-sans text-sm leading-relaxed mb-2">
                    {suggestion.text}
                  </p>
                  
                  {/* Feedback Controls */}
                  <div className="flex justify-end gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => onFeedback(suggestion.id, currentFeedback === 'helpful' ? null : 'helpful')}
                      className={`p-1 rounded hover:bg-black/5 transition-colors ${currentFeedback === 'helpful' ? 'text-green-600 opacity-100' : 'text-gray-500'}`}
                    >
                      <span className="material-icons text-[16px]">{currentFeedback === 'helpful' ? 'thumb_up' : 'thumb_up_off_alt'}</span>
                    </button>
                    <button 
                      onClick={() => onFeedback(suggestion.id, currentFeedback === 'unhelpful' ? null : 'unhelpful')}
                      className={`p-1 rounded hover:bg-black/5 transition-colors ${currentFeedback === 'unhelpful' ? 'text-red-600 opacity-100' : 'text-gray-500'}`}
                    >
                      <span className="material-icons text-[16px]">{currentFeedback === 'unhelpful' ? 'thumb_down' : 'thumb_down_off_alt'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
            
            {suggestions.length === 0 && (
              <div className="text-gray-400 text-sm italic text-center mt-10">
                Awaiting protocols to analyze...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;