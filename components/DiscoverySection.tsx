
import React, { useState } from 'react';
import { SearchResult } from '../types';
import { findRelatedPapers } from '../services/geminiService';

interface DiscoverySectionProps {
  queries: string[];
}

const DiscoverySection: React.FC<DiscoverySectionProps> = ({ queries }) => {
  const [activeQuery, setActiveQuery] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async (query: string) => {
    if (activeQuery === query && result) return; // Don't re-search if already showing
    
    setActiveQuery(query);
    setIsLoading(true);
    setResult(null);

    try {
      const data = await findRelatedPapers(query);
      setResult(data);
    } catch (error) {
      console.error(error);
      setResult({ text: "Failed to perform search.", sources: [] });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-8 pt-8 border-t border-scholar-border">
      <div className="flex items-center gap-2 mb-6">
        <span className="material-icons text-scholar-blue">travel_explore</span>
        <h2 className="text-xl font-serif text-gray-900">Smart Discovery Engine</h2>
      </div>

      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
        <p className="text-sm text-gray-600 mb-4 font-sans">
          Gemini has identified semantic gaps in the current research. Select a query to find related literature using Google Search.
        </p>

        <div className="flex flex-wrap gap-3 mb-6">
          {queries.map((query, idx) => (
            <button
              key={idx}
              onClick={() => handleSearch(query)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border text-left ${
                activeQuery === query
                  ? 'bg-scholar-blue text-white border-scholar-blue shadow-md'
                  : 'bg-white text-scholar-blue border-blue-200 hover:bg-blue-50'
              }`}
            >
              <span className="mr-2 opacity-70 font-normal">
                {idx === 0 ? "Competitors: " : idx === 1 ? "Foundational: " : "Niche: "}
              </span>
              {query}
            </button>
          ))}
        </div>

        {/* Results Area */}
        {(isLoading || result) && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 animate-in fade-in slide-in-from-top-4 duration-300">
            {isLoading ? (
              <div className="flex items-center gap-3 text-gray-500">
                <div className="w-5 h-5 border-2 border-scholar-blue border-t-transparent rounded-full animate-spin"></div>
                Searching Google Scholar sources...
              </div>
            ) : (
              <div>
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">
                  Search Results for "{activeQuery}"
                </h3>
                
                <div className="prose prose-sm max-w-none text-gray-700 mb-6">
                  {/* Render the markdown text from Gemini */}
                  <div className="whitespace-pre-wrap font-sans">{result?.text}</div>
                </div>

                {result?.sources && result.sources.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <h4 className="text-xs font-bold text-gray-500 mb-3">Sources</h4>
                    <ul className="space-y-2">
                      {result.sources.map((source, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-scholar-blue material-icons text-[16px] mt-0.5">link</span>
                          <a 
                            href={source.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-scholar-blue hover:underline text-sm font-medium truncate block max-w-full"
                          >
                            {source.title || source.uri}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DiscoverySection;
