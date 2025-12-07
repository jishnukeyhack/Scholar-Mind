
export enum ProtocolType {
  COMPUTATIONAL = 'Computational',
  THEORETICAL = 'Theoretical',
  EMPIRICAL = 'Empirical',
}

export interface SimulationDataPoint {
  x: number | string;
  y: number;
  label?: string;
}

export interface Protocol {
  id: string;
  type: ProtocolType;
  title: string;
  description: string;
  methodology: string;
  feasibilityScore: number; // 0-100
  pythonCode: string;
  futureWorkContext: string; // The "Future Work" this addresses
}

export interface SidebarSuggestion {
  id: string;
  text: string;
  type: 'critique' | 'expansion' | 'warning';
}

export interface AudioBriefSegment {
  speaker: string; // "Host A" or "Host B"
  text: string;
}

export interface AnalysisResult {
  paperTitle: string;
  paperSummary: string; // From Phase 1
  protocols: Protocol[];
  smartDiscoveryQueries: string[];
  audioBrief: AudioBriefSegment[]; // Phase 5
}

export type AppState = 'IDLE' | 'ANALYZING' | 'RESULTS';

export type AppMode = 'RESEARCH' | 'VOICE' | 'TRANSCRIPTION' | 'VISION';

export interface SimulationResult {
  data: SimulationDataPoint[];
  summary: string;
}

export type FeedbackType = 'helpful' | 'unhelpful' | null;

export interface SearchSource {
  title: string;
  uri: string;
}

export interface SearchResult {
  text: string;
  sources: SearchSource[];
}