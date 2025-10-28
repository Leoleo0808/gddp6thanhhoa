import React, { useState, useCallback } from 'react';
import Sidebar from './Sidebar';
import GameSelection from './GameSelection';
import MultipleChoiceGame from './MultipleChoiceGame';
import FillInTheBlankGame from './FillInTheBlankGame';
import MatchingGame from './MatchingGame';
import ScoreScreen from './ScoreScreen';
import GeneratingProgress from './GeneratingProgress';
import { TOPICS } from '../services/gameDataService';
import type { Topic, Section, MultipleChoiceQuestion, FillInTheBlankQuestion, MatchingQuestion, MatchItem, SubSection } from '../types';
import { GameType } from '../types';
import { GoogleGenAI, Type } from "@google/genai";
import { MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon } from './icons';

// Utility to shuffle an array
const shuffleArray = (array: any[]) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

const NUM_QUESTIONS = 5;
const TOTAL_SCORE = 10;

type GameQuestions = MultipleChoiceQuestion[] | FillInTheBlankQuestion[] | MatchingQuestion[];

interface GamesViewProps {
  apiKey: string;
}

const GamesView: React.FC<GamesViewProps> = ({ apiKey }) => {
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(TOPICS[0] || null);
  const [selectedSection, setSelectedSection] = useState<Section | null>(TOPICS[0]?.sections[0] || null);
  const [selectedSubSection, setSelectedSubSection] = useState<SubSection | null>(TOPICS[0]?.sections[0]?.subSections?.[0] || null);
  
  const [isSectionScopeActive, setIsSectionScopeActive] = useState(true);
  const [isSubSectionScopeActive, setIsSubSectionScopeActive] = useState(true);
  
  const [activeGame, setActiveGame] = useState<GameType | null>(null);
  const [activeGameQuestions, setActiveGameQuestions] = useState<GameQuestions>([]);
  const [score, setScore] = useState(0);
  const [showScoreScreen, setShowScoreScreen] = useState(false);
  const [isSectionConfirmed, setIsSectionConfirmed] = useState(false);
  const [lastPlayedGame, setLastPlayedGame] = useState<GameType | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [generatedGameData, setGeneratedGameData] = useState<{[key in GameType]?: GameQuestions} | null>(null);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
    
  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.1, 1.5));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.1, 0.5));


  const handleSectionScopeChange = useCallback((isActive: boolean) => {
    setIsSectionScopeActive(isActive);
    if (!isActive) {
      setIsSubSectionScopeActive(false);
    }
  }, []);

  const handleSubSectionScopeChange = useCallback((isActive: boolean) => {
    setIsSubSectionScopeActive(isActive);
  }, []);
  
  const resetSelections = () => {
      setActiveGame(null);
      setShowScoreScreen(false);
      setIsSectionConfirmed(false);
      setGeneratedGameData(null);
  }

  const handleSelectTopic = useCallback((topic: Topic) => {
    setSelectedTopic(topic);
    const firstSection = topic.sections[0] || null;
    setSelectedSection(firstSection);
    setSelectedSubSection(firstSection?.subSections?.[0] || null);
    resetSelections();
    setIsSectionScopeActive(true);
    setIsSubSectionScopeActive(true);
  }, []);

  const handleSelectSection = useCallback((section: Section) => {
    setSelectedSection(section);
    setSelectedSubSection(section.subSections?.[0] || null);
    resetSelections();
    setIsSubSectionScopeActive(true);
  }, []);

  const handleSelectSubSection = useCallback((subSection: SubSection) => {
    setSelectedSubSection(subSection);
    resetSelections();
  }, []);


  const getActiveQuestionPools = useCallback(() => {
    // This function is now simplified as static data is removed.
    // It is kept for potential future use or extensions but won't find any games in the current setup.
    if (selectedTopic) {
        return {}; // Return empty as there are no predefined games.
    }
    return {};
  }, [selectedTopic, selectedSection, selectedSubSection, isSectionScopeActive, isSubSectionScopeActive]);
  
  const schema = {
      type: Type.OBJECT,
      properties: {
        multipleChoice: {
          type: Type.ARRAY,
          description: `Tạo ${NUM_QUESTIONS} câu hỏi trắc nghiệm dựa trên nội dung. Mỗi câu có 4 lựa chọn.`,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING, description: 'Nội dung câu hỏi.' },
              options: { type: Type.ARRAY, description: 'Mảng chứa 4 lựa chọn chuỗi.', items: { type: Type.STRING } },
              correctAnswer: { type: Type.STRING, description: 'Nội dung chính xác của câu trả lời đúng.' },
            },
            required: ['question', 'options', 'correctAnswer']
          }
        },
        fillInTheBlank: {
          type: Type.ARRAY,
          description: `Tạo ${NUM_QUESTIONS} câu hỏi điền từ. Dùng '___' để biểu thị chỗ trống.`,
          items: {
            type: Type.OBJECT,
            properties: {
              sentence: { type: Type.STRING, description: "Câu hoàn chỉnh với '___' ở chỗ trống." },
              correctAnswer: { type: Type.STRING, description: 'Từ hoặc cụm từ cần điền.' },
            },
            required: ['sentence', 'correctAnswer']
          }
        },
        matching: {
          type: Type.ARRAY,
          description: `Tạo ${NUM_QUESTIONS} cặp nối từ, mỗi cặp có một mục A và một mục B tương ứng.`,
          items: {
            type: Type.OBJECT,
            properties: {
              itemA: { type: Type.STRING, description: 'Nội dung của mục ở cột A.' },
              itemB: { type: Type.STRING, description: 'Nội dung của mục ở cột B.' },
            },
            required: ['itemA', 'itemB']
          }
        }
      }
    };

  const handleConfirmSection = async () => {
    if (!apiKey) {
      alert("Vui lòng nhập và lưu API key ở góc trên bên phải trước khi tạo câu hỏi.");
      return;
    }
    if (!selectedTopic) {
        alert("Vui lòng chọn một chủ đề trước.");
        return;
    }

    setIsGenerating(true);
    setGeneratedGameData(null);
    setGenerationProgress(0);

    const progressInterval = setInterval(() => {
        setGenerationProgress(prev => {
            if (prev >= 95) {
                clearInterval(progressInterval);
                return prev;
            }
            return prev + 5;
        });
    }, 500);
    
    try {
        let context = `Chủ đề: "${selectedTopic.title}"`;
        let contentForPrompt = '';

        if (isSectionScopeActive && selectedSection) {
            context += `, Mục: "${selectedSection.title}"`;
            if (isSubSectionScopeActive && selectedSubSection) {
                context += `, Mục nhỏ: "${selectedSubSection.title}"`;
                contentForPrompt = selectedSubSection.content || '';
            } else {
                contentForPrompt = selectedSection.content || 
                    (selectedSection.subSections || []).map(ss => `Nội dung cho "${ss.title}":\n${ss.content || ''}`).join('\n\n');
            }
        } else {
             contentForPrompt = selectedTopic.sections.map(sec => 
                `Mục: "${sec.title}"\n` + 
                (sec.content || (sec.subSections || []).map(ss => `Nội dung cho "${ss.title}":\n${ss.content || ''}`).join('\n'))
            ).join('\n\n');
        }

        if (!contentForPrompt) {
            alert("Không có nội dung sách giáo khoa cho lựa chọn này.");
            setIsGenerating(false);
            clearInterval(progressInterval);
            return;
        }

        const prompt = `Dựa vào kiến thức 100% từ nội dung sách giáo khoa được cung cấp dưới đây. Vui lòng không sử dụng kiến thức bên ngoài.
        
        **NỘI DUNG SÁCH GIÁO KHOA:**
        """
        ${contentForPrompt}
        """

        Từ nội dung sách cho phần sau: ${context}, hãy tạo một bộ câu hỏi ôn tập cho học sinh lớp 6.
        
        Hãy tạo:
        - ${NUM_QUESTIONS} câu hỏi trắc nghiệm, mỗi câu có đúng 4 lựa chọn và 1 đáp án đúng.
        - ${NUM_QUESTIONS} câu hỏi điền từ. Trong câu hỏi, hãy sử dụng '___' (ba dấu gạch dưới) để biểu thị chỗ trống cần điền.
        - ${NUM_QUESTIONS} cặp nối từ (cột A - cột B).

        Vui lòng trả lời bằng tiếng Việt và tuân thủ nghiêm ngặt cấu trúc JSON đã cho.`;
        
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
            },
        });
        
        const generatedData = JSON.parse(response.text);
        const newGames: { [key in GameType]?: GameQuestions } = {};

        // Process Multiple Choice
        if (generatedData.multipleChoice) {
            newGames[GameType.MultipleChoice] = generatedData.multipleChoice.map((q: any, index: number) => {
                const correctAnswerIndex = q.options.findIndex((opt: string) => opt === q.correctAnswer);
                return {
                    id: index + 1,
                    question: q.question,
                    options: q.options,
                    correctAnswerIndex: correctAnswerIndex > -1 ? correctAnswerIndex : 0,
                    hint: 'Gợi ý được tạo bởi AI.'
                };
            });
        }

        // Process Fill in the Blank
        if (generatedData.fillInTheBlank) {
            newGames[GameType.FillInTheBlank] = generatedData.fillInTheBlank.map((q: any, index: number) => {
                const parts = q.sentence.split('___');
                return {
                    id: index + 1,
                    questionParts: [parts[0] || '', parts[1] || ''],
                    correctAnswer: q.correctAnswer,
                    hint: 'Gợi ý được tạo bởi AI.'
                };
            });
        }

        // Process Matching
        if (generatedData.matching && generatedData.matching.length > 0) {
             const itemsA: MatchItem[] = [];
             const itemsB: MatchItem[] = [];
             const correctPairs: Record<string, string> = {};
             generatedData.matching.forEach((pair: any, index: number) => {
                 const idA = `a${index + 1}`;
                 const idB = `b${index + 1}`;
                 itemsA.push({ id: idA, content: pair.itemA });
                 itemsB.push({ id: idB, content: pair.itemB });
                 correctPairs[idA] = idB;
             });
             newGames[GameType.Matching] = [{
                 id: 1,
                 question: 'Hãy nối các mục tương ứng được tạo bởi AI.',
                 itemsA,
                 itemsB,
                 correctPairs,
                 hint: 'Gợi ý được tạo bởi AI.'
             }];
        }
        
        setGeneratedGameData(newGames);
        clearInterval(progressInterval);
        setGenerationProgress(100);

        setTimeout(() => {
            setIsGenerating(false);
            setIsSectionConfirmed(true);
        }, 500);

    } catch (error) {
        console.error("Error generating questions from book:", error);
        alert("Đã xảy ra lỗi khi tạo câu hỏi từ sách. Vui lòng thử lại.");
        clearInterval(progressInterval);
        setIsGenerating(false);
    }
  };
  
  const handleSelectGame = useCallback((gameType: GameType) => {
    let potentialQuestions: GameQuestions = [];

    // Prioritize AI-generated questions from the book
    if (generatedGameData && generatedGameData[gameType] && generatedGameData[gameType].length > 0) {
        potentialQuestions = generatedGameData[gameType];
    } 
    // Or use AI-generated questions from teacher content (identified by a special ID)
    else if (selectedSection?.id.startsWith('teacher-generated-')) {
        potentialQuestions = selectedSection.games?.[gameType] || [];
    }
    
    if (potentialQuestions.length === 0) {
      alert("Trò chơi này chưa có dữ liệu. Vui lòng chọn phạm vi khác hoặc tạo câu hỏi từ tài liệu.");
      return;
    }
    
    const shuffledPool = shuffleArray(potentialQuestions);
    let finalQuestions: GameQuestions = shuffledPool.slice(0, NUM_QUESTIONS);
    
    setScore(0);
    setActiveGameQuestions(finalQuestions);
    setLastPlayedGame(gameType);
    setActiveGame(gameType);
    setShowScoreScreen(false);
  }, [selectedSection, generatedGameData]);

  const handleGameEnd = useCallback((finalScore: number) => {
    setScore(finalScore);
    setActiveGame(null);
    setShowScoreScreen(true);
  }, []);

  const handleRestartGame = useCallback(() => {
    setShowScoreScreen(false);
    if(lastPlayedGame) {
        handleSelectGame(lastPlayedGame); // Re-shuffle and start
    }
  }, [lastPlayedGame, handleSelectGame]);

  const handleGoHome = useCallback(() => {
    setShowScoreScreen(false);
    setActiveGame(null);
    setIsSectionConfirmed(false);
    setGeneratedGameData(null);
    setSelectedSubSection(selectedSection?.subSections?.[0] || null);
  }, [selectedSection]);
  
  const handleGoBackToGameSelection = useCallback(() => {
      setActiveGame(null);
      setShowScoreScreen(false);
  }, []);

  const handleGenerateFromTeacherContent = async (content: string, image: { mimeType: string; data: string } | null) => {
    if (!apiKey) {
      alert("Vui lòng nhập và lưu API key ở góc trên bên phải trước khi tạo câu hỏi.");
      return;
    }
    if (!content.trim() && !image) {
      alert("Vui lòng nhập nội dung, dán ảnh hoặc tải tệp lên trước khi tạo câu hỏi.");
      return;
    }
    
    setIsGenerating(true);
    setGeneratedGameData(null);
    setGenerationProgress(0);

    const progressInterval = setInterval(() => {
        setGenerationProgress(prev => {
            if (prev >= 95) {
                clearInterval(progressInterval);
                return prev;
            }
            return prev + 5;
        });
    }, 500);

    try {
       const textPart = `Dựa vào nội dung văn bản và/hoặc hình ảnh/tài liệu sau đây, hãy tạo ra một bộ câu hỏi giáo dục cho học sinh lớp 6.
      Nội dung văn bản: "${content}"
      
      Nếu có hình ảnh hoặc tệp PDF, hãy phân tích nội dung trong đó để tạo câu hỏi. Nếu không có, chỉ cần dựa vào văn bản.
      
      Hãy tạo:
      - ${NUM_QUESTIONS} câu hỏi trắc nghiệm, mỗi câu có đúng 4 lựa chọn và 1 đáp án đúng.
      - ${NUM_QUESTIONS} câu hỏi điền từ. Trong câu hỏi, hãy sử dụng '___' (ba dấu gạch dưới) để biểu thị chỗ trống cần điền.
      - ${NUM_QUESTIONS} cặp nối từ (cột A - cột B).

      Vui lòng trả lời bằng tiếng Việt và tuân thủ nghiêm ngặt cấu trúc JSON đã cho.`;

      const requestParts: any[] = [{ text: textPart }];

      if (image) {
        requestParts.push({
          inlineData: {
            mimeType: image.mimeType,
            data: image.data
          }
        });
      }
      
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: requestParts },
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      });

      const generatedData = JSON.parse(response.text);
      
      const newSection: Section = {
        id: `teacher-generated-${Date.now()}`,
        title: 'Câu hỏi do Giáo viên tạo',
        games: {},
      };

      // Process Multiple Choice
      if (generatedData.multipleChoice) {
        newSection.games[GameType.MultipleChoice] = generatedData.multipleChoice.map((q: any, index: number) => {
          const correctAnswerIndex = q.options.findIndex((opt: string) => opt === q.correctAnswer);
          return {
            id: index + 1,
            question: q.question,
            options: q.options,
            correctAnswerIndex: correctAnswerIndex > -1 ? correctAnswerIndex : 0,
            hint: 'Đây là câu hỏi do giáo viên tạo.'
          };
        });
      }

      // Process Fill in the Blank
      if (generatedData.fillInTheBlank) {
        newSection.games[GameType.FillInTheBlank] = generatedData.fillInTheBlank.map((q: any, index: number) => {
          const parts = q.sentence.split('___');
          return {
            id: index + 1,
            questionParts: [parts[0] || '', parts[1] || ''],
            correctAnswer: q.correctAnswer,
            hint: 'Đây là câu hỏi do giáo viên tạo.'
          };
        });
      }

      // Process Matching
      if (generatedData.matching) {
          const itemsA: MatchItem[] = [];
          const itemsB: MatchItem[] = [];
          const correctPairs: Record<string, string> = {};
          generatedData.matching.forEach((pair: any, index: number) => {
              const idA = `a${index + 1}`;
              const idB = `b${index + 1}`;
              itemsA.push({ id: idA, content: pair.itemA });
              itemsB.push({ id: idB, content: pair.itemB });
              correctPairs[idA] = idB;
          });
          newSection.games[GameType.Matching] = [{
              id: 1,
              question: 'Hãy nối các mục tương ứng được tạo từ tài liệu của bạn.',
              itemsA,
              itemsB,
              correctPairs,
              hint: 'Đây là câu hỏi do giáo viên tạo.'
          }];
      }

      clearInterval(progressInterval);
      setGenerationProgress(100);

      setTimeout(() => {
        setSelectedSection(newSection);
        setSelectedSubSection(null);
        setIsSectionConfirmed(true);
        setActiveGame(null);
        setShowScoreScreen(false);
        setIsGenerating(false);
      }, 500);


    } catch (error) {
      console.error("Error generating questions:", error);
      alert("Đã xảy ra lỗi khi tạo câu hỏi. Vui lòng thử lại.");
      clearInterval(progressInterval);
      setIsGenerating(false);
    }
  };


  const renderGame = () => {
    if (!activeGame || activeGameQuestions.length === 0) return null;
    
    const scorePerQuestion = TOTAL_SCORE / NUM_QUESTIONS;

    switch (activeGame) {
      case GameType.MultipleChoice:
        return <MultipleChoiceGame questions={activeGameQuestions as any} scorePerQuestion={scorePerQuestion} onGameEnd={handleGameEnd} onGoBack={handleGoBackToGameSelection}/>;
      case GameType.FillInTheBlank:
        return <FillInTheBlankGame questions={activeGameQuestions as any} scorePerQuestion={scorePerQuestion} onGameEnd={handleGameEnd} onGoBack={handleGoBackToGameSelection} />;
      case GameType.Matching:
        return <MatchingGame questions={activeGameQuestions as any} scorePerQuestion={scorePerQuestion} onGameEnd={handleGameEnd} onGoBack={handleGoBackToGameSelection}/>;
      default:
        return null;
    }
  };
  
  const renderContent = () => {
    if (isGenerating) {
        return <GeneratingProgress progress={generationProgress} />;
    }
    if (showScoreScreen) {
        return <ScoreScreen 
            score={score} 
            totalPossibleScore={TOTAL_SCORE}
            onRestart={handleRestartGame} 
            onGoHome={handleGoHome}
        />
    }
    if (activeGame) {
        return renderGame();
    }
    if (isSectionConfirmed) {
        return <GameSelection onSelectGame={handleSelectGame} />;
    }
    return (
        <div className="flex-grow flex flex-col items-center justify-center p-8 text-center">
            <div className="max-w-lg">
                <h2 className="text-4xl font-bold text-gray-800 mb-4">Chào mừng!</h2>
                <p className="text-lg text-gray-600">
                  {apiKey 
                    ? 'Vui lòng chọn chủ đề, mục, sau đó nhấn "Tạo bộ câu hỏi" ở thanh bên trái để bắt đầu học tập và vui chơi.'
                    : 'Vui lòng nhập API key của bạn ở góc trên bên phải để kích hoạt các tính năng AI.'
                  }
                </p>
            </div>
        </div>
    );
  };

  return (
    <div className="flex-grow flex flex-col md:flex-row gap-4 lg:gap-8 overflow-hidden h-full">
      <Sidebar
        topics={TOPICS}
        selectedTopic={selectedTopic}
        selectedSection={selectedSection}
        selectedSubSection={selectedSubSection}
        onSelectTopic={handleSelectTopic}
        onSelectSection={handleSelectSection}
        onSelectSubSection={handleSelectSubSection}
        onConfirmSection={handleConfirmSection}
        isSectionScopeActive={isSectionScopeActive}
        onSectionScopeChange={handleSectionScopeChange}
        isSubSectionScopeActive={isSubSectionScopeActive}
        onSubSectionScopeChange={handleSubSectionScopeChange}
        onGenerateFromContent={handleGenerateFromTeacherContent}
        isGenerating={isGenerating}
        apiKey={apiKey}
      />
      <div className="flex-grow rounded-2xl flex relative overflow-auto">
          {(activeGame || showScoreScreen) && (
              <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-black/10 backdrop-blur-sm p-1 rounded-full">
                <button
                  onClick={handleZoomOut}
                  className="p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  aria-label="Thu nhỏ"
                >
                  <MagnifyingGlassMinusIcon className="w-5 h-5 text-gray-600" />
                </button>
                <span className="text-sm font-semibold text-gray-700 w-14 text-center bg-white px-2 py-1 rounded-md shadow-inner">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={handleZoomIn}
                  className="p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  aria-label="Phóng to"
                >
                  <MagnifyingGlassPlusIcon className="w-5 h-5 text-gray-600" />
                </button>
            </div>
          )}
          <div 
            className="w-full h-full transition-transform duration-200 ease-out flex items-center justify-center"
            style={{ 
                transform: `scale(${zoomLevel})`, 
                transformOrigin: 'center' 
            }}
          >
              <div className="w-full h-full flex">
                  {renderContent()}
              </div>
          </div>
      </div>
    </div>
  );
}

export default GamesView;