import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SimulationResult, Protocol } from '../types';

interface SimulationModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: SimulationResult | null;
  protocol: Protocol | null;
  isLoading: boolean;
}

const SimulationModal: React.FC<SimulationModalProps> = ({ isOpen, onClose, result, protocol, isLoading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h3 className="text-2xl font-serif text-gray-900 mb-1">
              Simulation: {protocol?.title}
            </h3>
            <p className="text-sm text-gray-500 font-sans">
              Running logic defined in generated protocol...
            </p>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <span className="material-icons">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="h-64 flex flex-col items-center justify-center space-y-4">
              <div className="w-12 h-12 border-4 border-scholar-blue border-t-transparent rounded-full animate-spin"></div>
              <p className="text-gray-500 font-sans animate-pulse">Computing synthetic dataset via Gemini...</p>
            </div>
          ) : result ? (
            <div className="space-y-6">
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                <p className="font-serif text-lg text-gray-800 italic">"{result.summary}"</p>
              </div>

              <div className="h-80 w-full bg-white rounded-lg border border-gray-100 p-4 shadow-inner">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={result.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="x" 
                      tick={{fontSize: 12, fill: '#666'}} 
                      stroke="#e0e0e0"
                    />
                    <YAxis 
                      tick={{fontSize: 12, fill: '#666'}} 
                      stroke="#e0e0e0"
                    />
                    <Tooltip 
                      contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="y" 
                      stroke="#1a0dab" 
                      strokeWidth={3} 
                      dot={{r: 4, fill: '#1a0dab', strokeWidth: 2, stroke: '#fff'}}
                      activeDot={{r: 6}}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              
              <div className="text-xs text-gray-400 text-right">
                * Data generated synthetically for demonstration based on protocol parameters.
              </div>
            </div>
          ) : (
             <div className="text-red-500">Failed to load simulation data.</div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-white border border-gray-300 rounded text-gray-700 hover:bg-gray-50 font-medium text-sm transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SimulationModal;