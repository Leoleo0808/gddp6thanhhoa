import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { MatchingQuestion, MatchItem } from '../types';

// Helper function
const shuffleArray = (array: any[]) => {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};


interface MatchingGameProps {
  questions: MatchingQuestion[];
  scorePerQuestion: number;
  onGameEnd: (finalScore: number) => void;
  onGoBack: () => void;
}

const MatchingGame: React.FC<MatchingGameProps> = ({ questions, scorePerQuestion, onGameEnd, onGoBack }) => {
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [selectedA, setSelectedA] = useState<string | null>(null);
    const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
    const [shuffledB, setShuffledB] = useState<MatchItem[]>([]);
    const [isFinished, setIsFinished] = useState(false);
    const [incorrectB, setIncorrectB] = useState<string | null>(null);

    const correctSoundRef = useRef<HTMLAudioElement>(null);
    const incorrectSoundRef = useRef<HTMLAudioElement>(null);
    
    const currentQuestion = questions[currentQIndex];

    useEffect(() => {
        // Only reset score for the very first question of the set
        if (currentQIndex === 0) {
            setScore(0);
        }
        setSelectedA(null);
        setMatchedPairs({});
        setIsFinished(false);
        if (currentQuestion) {
            setShuffledB(shuffleArray(currentQuestion.itemsB));
        }
    }, [questions, currentQIndex, currentQuestion]);

    const playSound = useCallback((type: 'correct' | 'incorrect') => {
        if (type === 'correct' && correctSoundRef.current) {
            correctSoundRef.current.currentTime = 0;
            correctSoundRef.current.play();
        } else if (type === 'incorrect' && incorrectSoundRef.current) {
            incorrectSoundRef.current.currentTime = 0;
            incorrectSoundRef.current.play();
        }
    }, []);

    const isItemMatched = (id: string, column: 'a' | 'b') => {
        if (column === 'a') return !!matchedPairs[id];
        return Object.values(matchedPairs).includes(id);
    };

    const handleSelectA = (id: string) => {
        if (isFinished || isItemMatched(id, 'a')) return;
        setSelectedA(prev => prev === id ? null : id);
    };

    const handleSelectB = (idB: string) => {
        if (!selectedA || isFinished || isItemMatched(idB, 'b')) return;

        const correctB = currentQuestion.correctPairs[selectedA];
        if (idB === correctB) {
            setMatchedPairs(prev => ({...prev, [selectedA]: idB}));
            setScore(s => s + scorePerQuestion);
            playSound('correct');
        } else {
            playSound('incorrect');
            setIncorrectB(idB);
            setTimeout(() => setIncorrectB(null), 500);
        }
        setSelectedA(null);
    };
    
    useEffect(() => {
        if (currentQuestion && Object.keys(matchedPairs).length === currentQuestion.itemsA.length) {
            setTimeout(() => setIsFinished(true), 500);
        }
    }, [matchedPairs, currentQuestion]);

    const getItemClass = (id: string, column: 'a' | 'b') => {
        let baseClass = 'p-4 border-2 rounded-lg w-full md:w-80 transition-all duration-200 text-left';
        
        if (column === 'b' && incorrectB === id) {
            return `${baseClass} border-red-400 bg-red-100 animate-shake`;
        }
        
        if (isItemMatched(id, column)) {
            return `${baseClass} bg-emerald-100 border-emerald-300 text-slate-500 font-semibold cursor-not-allowed`;
        }
        
        if (column === 'a') {
            if (selectedA === id) {
                return `${baseClass} border-indigo-500 bg-indigo-200 scale-105 shadow-md cursor-pointer ring-2 ring-indigo-500`;
            }
            return `${baseClass} border-slate-300 bg-slate-50 hover:bg-indigo-100 cursor-pointer`;
        }
        
        return `${baseClass} border-slate-300 bg-slate-50 hover:bg-amber-100 cursor-pointer`;
    };

    if (!currentQuestion) {
        return <div>Đang tải câu hỏi...</div>;
    }
    
    const handleNext = () => {
        if (currentQIndex < questions.length - 1) {
            setCurrentQIndex(currentQIndex + 1);
        } else {
            onGameEnd(score);
        }
    }
    
    const finishButtonText = currentQIndex < questions.length - 1 ? 'Câu tiếp theo' : 'Hoàn thành';

    return (
        <div className="flex-grow flex flex-col items-center justify-center p-4 md:p-8 bg-slate-50 rounded-2xl w-full">
            <audio ref={correctSoundRef} src="https://actions.google.com/sounds/v1/positive_tones/completion.ogg" preload="auto" />
            <audio ref={incorrectSoundRef} src="https://actions.google.com/sounds/v1/emergency/beeper_emergency.ogg" preload="auto" />

            <div className="w-full max-w-4xl text-center">
                <div className="flex justify-between items-center mb-4 text-lg w-full max-w-4xl mx-auto px-4">
                    <button 
                      onClick={onGoBack}
                      className="flex items-center gap-1 px-3 py-1 bg-slate-200 text-slate-700 font-semibold rounded-lg shadow-sm hover:bg-slate-300 transition-colors text-sm"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                      </svg>
                      Quay lại
                    </button>
                    <span className="font-semibold text-emerald-700">Câu {currentQIndex + 1}/{questions.length}</span>
                    <span className="font-bold text-emerald-600 text-xl">Điểm: {Math.round(score)}</span>
                </div>
                 <div className="bg-white p-4 md:p-8 rounded-xl shadow-md my-6">
                    <p className="text-xl font-semibold text-slate-800 mb-6">{currentQuestion.question}</p>
                    
                    <div className="flex flex-col md:flex-row justify-around items-start">
                        <div className="w-full md:w-auto space-y-3 md:space-y-4">
                            {currentQuestion.itemsA.map(item => (
                                <div key={item.id} className={getItemClass(item.id, 'a')} onClick={() => handleSelectA(item.id)}>
                                    {item.content}
                                </div>
                            ))}
                        </div>
                        <div className="w-full md:w-auto space-y-3 md:space-y-4 mt-4 md:mt-0">
                            {shuffledB.map(item => (
                                <div key={item.id} className={getItemClass(item.id, 'b')} onClick={() => handleSelectB(item.id)}>
                                    {item.content}
                                </div>
                            ))}
                        </div>
                    </div>
                 </div>
                {isFinished && (
                    <button onClick={handleNext} className="px-8 py-3 bg-indigo-600 text-white font-bold text-lg rounded-lg shadow-md hover:bg-indigo-700 animate-pulse">
                        {finishButtonText}
                    </button>
                )}
            </div>
        </div>
    );
};

export default MatchingGame;