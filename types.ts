
export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  timestamp: string;
  category: string;
  sourceName: string;
  sourceUrl: string;
  imageUrl: string;
  isSaved?: boolean;
}

export enum NewsCategory {
  FOR_YOU = 'for you',
  LATEST = 'latest',
  WORLD = 'world',
  TECHNOLOGY = 'technology',
  BUSINESS = 'business',
  SCIENCE = 'science',
  HEALTH = 'health',
  SAVED = 'saved'
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}
