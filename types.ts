
export enum GameType {
  MultipleChoice = 'Trắc nghiệm',
  FillInTheBlank = 'Điền từ',
  Matching = 'Nối từ',
}

export interface MultipleChoiceQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  hint: string;
}

export interface FillInTheBlankQuestion {
  id: number;
  questionParts: [string, string]; // e.g., ["The capital of France is ", "."]
  correctAnswer: string;
  hint: string;
}

export interface MatchItem {
  id: string;
  content: string;
}

export interface MatchingQuestion {
  id: number;
  question: string;
  itemsA: MatchItem[];
  itemsB: MatchItem[];
  correctPairs: Record<string, string>; // e.g., { 'a1': 'b3' }
  hint: string;
}

export interface SubSection {
  id: string;
  title: string;
  content?: string;
  // FIX: Made the 'games' property optional to align with its usage for dynamically generated content and to fix errors in gameDataService.ts.
  games?: {
    [GameType.MultipleChoice]?: MultipleChoiceQuestion[];
    [GameType.FillInTheBlank]?: FillInTheBlankQuestion[];
    [GameType.Matching]?: MatchingQuestion[];
  };
}

export interface Section {
  id: string;
  title: string;
  content?: string;
  games?: {
    [GameType.MultipleChoice]?: MultipleChoiceQuestion[];
    [GameType.FillInTheBlank]?: FillInTheBlankQuestion[];
    [GameType.Matching]?: MatchingQuestion[];
  };
  subSections?: SubSection[];
}

export interface Topic {
  id: string;
  title: string;
  sections: Section[];
}
