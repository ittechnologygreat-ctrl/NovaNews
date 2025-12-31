
import { GoogleGenAI } from "@google/genai";
import { NewsItem, NewsCategory, GroundingChunk } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

interface FetchOptions {
  category: NewsCategory | string;
  location?: string;
  isSearch?: boolean;
}

export const fetchNews = async ({ category, location, isSearch }: FetchOptions): Promise<NewsItem[]> => {
  const locationContext = location ? ` near ${location}` : "";
  const searchPrefix = isSearch ? "TEMPORAL SEARCH: " : "TOP STORIES: ";
  
  const prompt = `${searchPrefix}Find the 8 most accurate news stories for "${category}"${locationContext}. 
  CRITICAL: If the query mentions a specific YEAR or DATE (e.g. "2023", "yesterday"), find news strictly from that period. 
  Otherwise, find the latest real-time news from today.
  Return ONLY a JSON array: [{"title": "Headline", "snippet": "1-2 sentence summary", "source": "Source Name", "time": "Relative time or specific date"}].
  Ensure results are linked to high-authority news outlets.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "";
    const groundingChunks: GroundingChunk[] = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    let newsData: any[] = [];
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        newsData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No data found");
      }
    } catch (e) {
      console.error("Parse failed", e);
      return [];
    }

    return newsData.map((item, index) => {
      const sourceUrl = groundingChunks[index]?.web?.uri || 
        `https://www.google.com/search?q=${encodeURIComponent(item.title + " " + item.source)}`;
      
      const imageQuery = encodeURIComponent(`${item.source} ${item.title.split(' ').slice(0, 2).join(' ')}`);
      
      return {
        id: `news-${index}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        title: item.title,
        summary: item.snippet || item.summary,
        timestamp: item.time || "Recently",
        category: typeof category === 'string' ? category : category,
        sourceName: item.source || "News Source",
        sourceUrl: sourceUrl,
        imageUrl: `https://picsum.photos/seed/${imageQuery}/800/600`
      };
    });

  } catch (error) {
    console.error("News fetch failed", error);
    throw error;
  }
};

export const fetchBreakingNews = async (topics: string[]): Promise<{ title: string; source: string; url: string } | null> => {
  if (topics.length === 0) return null;
  
  const prompt = `Identify the single most important "BREAKING NEWS" story from the last hour related to these topics: ${topics.join(', ')}. 
  If nothing major is happening, return "none".
  If there is a major event, return ONLY a JSON object: {"title": "Short catchy headline", "source": "Source Name"}.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "";
    if (text.toLowerCase().includes("none")) return null;

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const data = JSON.parse(jsonMatch[0]);
      const url = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.[0]?.web?.uri || "https://news.google.com";
      return { ...data, url };
    }
    return null;
  } catch (e) {
    return null;
  }
};
