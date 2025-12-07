
import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { AnalysisResult, Protocol, ProtocolType, SimulationResult, SidebarSuggestion, SearchResult, SearchSource } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Schema definitions
const protocolSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    type: { type: Type.STRING, enum: [ProtocolType.COMPUTATIONAL, ProtocolType.THEORETICAL, ProtocolType.EMPIRICAL] },
    description: { type: Type.STRING },
    methodology: { type: Type.STRING },
    feasibilityScore: { type: Type.INTEGER, description: "Score from 0 to 100" },
    pythonCode: { type: Type.STRING, description: "Executable Python code snippet for simulation" },
    futureWorkContext: { type: Type.STRING, description: "The specific future work direction this protocol addresses" },
  },
  required: ["title", "type", "description", "methodology", "feasibilityScore", "pythonCode", "futureWorkContext"],
};

const analysisResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    paperTitle: { type: Type.STRING },
    paperSummary: { type: Type.STRING, description: "A concise bulleted summary of the Research Gap and core contribution." },
    protocols: {
      type: Type.ARRAY,
      items: protocolSchema,
    },
    smartDiscoveryQueries: {
      type: Type.ARRAY,
      description: "3 specific Google Scholar search queries: 1. Direct Competitors, 2. Foundational Precursors, 3. Niche Recent Work",
      items: { type: Type.STRING },
    },
    audioBrief: {
      type: Type.ARRAY,
      description: "A 150-word Podcast Script between Host A (Enthusiastic) and Host B (Skeptical).",
      items: {
        type: Type.OBJECT,
        properties: {
          speaker: { type: Type.STRING, description: "Host A or Host B" },
          text: { type: Type.STRING }
        },
        required: ["speaker", "text"]
      }
    }
  },
  required: ["paperTitle", "paperSummary", "protocols", "smartDiscoveryQueries", "audioBrief"],
};

const simulationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    data: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          x: { type: Type.STRING, description: "X-axis value (time, step, param)" },
          y: { type: Type.NUMBER, description: "Y-axis value (result)" },
        },
        required: ["x", "y"],
      },
    },
    summary: { type: Type.STRING },
  },
  required: ["data", "summary"],
};

const suggestionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          type: { type: Type.STRING, enum: ["critique", "expansion", "warning"] }
        },
        required: ["text", "type"]
      }
    }
  },
  required: ["suggestions"]
};

// Helpers
const fileToPart = (base64Data: string, mimeType: string) => {
  return {
    inlineData: {
      data: base64Data,
      mimeType
    },
  };
};

export const analyzePaper = async (base64Pdf: string): Promise<AnalysisResult> => {
  const model = "gemini-3-pro-preview"; // Using the powerful model for reasoning
  
  const prompt = `
    You are 'Scholar Prime', an elite Scientific Reasoning Engine. Analyze the attached research paper PDF following this 5-phase logic chain:
    
    Phase 1: Deep Extraction
    - Scan Abstract, Discussion, and Conclusion.
    - Extract explicit "Future Work" and implicit limitations (e.g., "We assume infinite compute").
    - Provide a concise summary of the "Research Gap".
    
    Phase 2: Hypothesis Generation
    - Formulate 3 distinct scientific hypotheses:
       A. Incremental (Optimization, Low Risk)
       B. Lateral (New Domain, Medium Risk)
       C. Disruptive (Moonshot, High Risk)
    
    Phase 3: Experimental Protocol
    - For EACH hypothesis, design a 4-step experimental protocol (Setup -> Variable Change -> Execution -> Measurement).
    - Rate Feasibility (Cost, Compute, Success Probability).
    
    Phase 4: Simulation Sandbox
    - For EACH hypothesis, write a self-contained Python script using numpy/random that simulates the expected outcome and prints a metric (e.g., "New Accuracy: 94.5%").
    
    Phase 5: Audio Brief
    - Generate a short, 150-word "Podcast Script" between two hosts summarizing the paper's impact.
    - Host A: Enthusiastic, visionary.
    - Host B: Skeptical, grounded, rigorous.
    
    Smart Discovery:
    - Generate 3 search queries: Direct Competitors, Foundational Precursors, Niche Recent Work.
    
    Return the output strictly as JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          fileToPart(base64Pdf, "application/pdf"),
          { text: prompt }
        ]
      },
      config: {
        thinkingConfig: { thinkingBudget: 32768 }, // Enable Deep Think with Max Budget
        responseMimeType: "application/json",
        responseSchema: analysisResponseSchema,
      },
    });

    if (response.text) {
      const parsed = JSON.parse(response.text);
      // Add IDs for UI handling
      parsed.protocols = parsed.protocols.map((p: any, index: number) => ({
        ...p,
        id: `proto-${index}-${Date.now()}`
      }));
      return parsed as AnalysisResult;
    }
    throw new Error("No response text from Gemini");

  } catch (error) {
    console.error("Analysis failed:", error);
    throw error;
  }
};

export const runSimulation = async (protocol: Protocol): Promise<SimulationResult> => {
  const model = "gemini-2.5-flash"; // Faster model for simulation data generation

  const prompt = `
    Based on the following experimental protocol, generate a synthetic dataset representing a successful simulation run.
    
    Protocol Title: ${protocol.title}
    Methodology: ${protocol.methodology}
    Python Code Logic: ${protocol.pythonCode}
    
    Return a JSON object with:
    1. 'data': An array of 20-50 data points (x, y) suitable for a line chart.
    2. 'summary': A one-sentence conclusion of the simulation result.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: simulationSchema,
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as SimulationResult;
    }
    throw new Error("No simulation data generated");
  } catch (error) {
    console.error("Simulation failed:", error);
    throw error;
  }
};

export const getSidebarSuggestions = async (protocols: Protocol[]): Promise<SidebarSuggestion[]> => {
  const model = "gemini-2.5-flash";
  
  const prompt = `
    Act as a critical senior colleague reviewing these 3 experimental protocols. 
    Provide 3-4 short, proactive, context-aware suggestions or critiques.
    Examples: "Protocol A assumes infinite compute; consider bounded resources.", "Protocol B could be expanded with a control group."
    
    Protocols:
    ${JSON.stringify(protocols.map(p => ({ title: p.title, type: p.type, methodology: p.methodology })))}
  `;

  try {
     const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: suggestionSchema,
      },
    });
    
    if (response.text) {
      const parsed = JSON.parse(response.text);
      return parsed.suggestions.map((s: any, i: number) => ({ ...s, id: `sugg-${i}` }));
    }
    return [];
  } catch (error) {
    console.error("Sidebar suggestions failed:", error);
    return [];
  }
};

export const findRelatedPapers = async (query: string): Promise<SearchResult> => {
  const model = "gemini-2.5-flash"; // Using flash for fast search
  
  const prompt = `
    Find 3-5 high-quality research papers or scientific articles related to the following query. 
    Provide a brief (1 sentence) summary for each.
    
    Query: "${query}"
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // responseMimeType and responseSchema are NOT allowed with googleSearch
      },
    });

    // Extract sources from grounding metadata
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources: SearchSource[] = [];
    
    chunks.forEach((chunk: any) => {
      if (chunk.web?.uri && chunk.web?.title) {
        sources.push({
          title: chunk.web.title,
          uri: chunk.web.uri
        });
      }
    });

    // Remove duplicates based on URI
    const uniqueSources = Array.from(new Map(sources.map(s => [s.uri, s])).values()).slice(0, 5);

    return {
      text: response.text || "No results found.",
      sources: uniqueSources
    };
  } catch (error) {
    console.error("Search failed:", error);
    throw error;
  }
};

export const transcribeAudio = async (base64Audio: string, mimeType: string): Promise<string> => {
  const model = "gemini-2.5-flash";
  
  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          fileToPart(base64Audio, mimeType),
          { text: "Please transcribe this audio recording accurately." }
        ]
      },
    });
    
    return response.text || "No transcription generated.";
  } catch (error) {
    console.error("Transcription failed:", error);
    throw error;
  }
};

export const analyzeImage = async (base64Image: string, mimeType: string): Promise<string> => {
  const model = "gemini-3-pro-preview"; // Use powerful model for image analysis
  
  const prompt = `
    Analyze this scientific image or diagram in detail. 
    1. Describe the key visual elements, data points, or experimental apparatus shown.
    2. Explain the scientific significance or what hypothesis this might represent.
    3. If there are charts, summarize the trends.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          fileToPart(base64Image, mimeType),
          { text: prompt }
        ]
      }
    });
    
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Image analysis failed:", error);
    throw error;
  }
};