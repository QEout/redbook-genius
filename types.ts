export enum VibeType {
  AUTHENTIC = '真诚分享',
  EMOTIONAL = '情感共鸣',
  PROFESSIONAL = '干货科普',
  CUTE = '可爱软萌',
  LUXURY = '精致轻奢',
  PRODUCT = '产品种草',
  TUTORIAL = '保姆教程',
  STORE = '探店打卡'
}

export interface GeneratedContent {
  title: string;
  content: string;
  tags: string[];
}

export interface Comment {
  username: string;
  content: string;
  sentiment: 'positive' | 'question' | 'neutral';
}

export interface EngagementStats {
  likes: string;      // e.g. "1.2w", "5201"
  favorites: string;  // e.g. "3456", "2.1w"
  comments: string;   // e.g. "808", "1234"
}

export interface PostState {
  imageFiles: File[];
  imagePreviewUrls: string[];
  originalImageFiles?: File[]; // Store original files for undo/restore
  isOptimized: boolean;        // Track if current images are optimized
  topic: string;
  vibe: VibeType;
  isLoading: boolean;
  result: GeneratedContent | null;
  error: string | null;
}