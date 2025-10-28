import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { MultipleChoiceQuestion } from '../types';

interface MultipleChoiceGameProps {
  questions: MultipleChoiceQuestion[];
  scorePerQuestion: number;
  onGameEnd: (finalScore: number) => void;
  onGoBack: () => void;
}

const ProgressBar: React.FC<{ current: number; total: number }> = ({ current, total }) => {
  const percentage = (current / total) * 100;
  return (
    <div className="w-full bg-slate-200 rounded-full h-2.5">
      <div className="bg-indigo-500 h-2.5 rounded-full transition-all duration-300" style={{ width: `${percentage}%` }}></div>
    </div>
  );
};

const MultipleChoiceGame: React.FC<MultipleChoiceGameProps> = ({ questions, scorePerQuestion, onGameEnd, onGoBack }) => {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | ''>('');
  const [isAnswered, setIsAnswered] = useState(false);

  const correctSoundRef = useRef<HTMLAudioElement>(null);
  const incorrectSoundRef = useRef<HTMLAudioElement>(null);

  const currentQuestion = questions[currentQIndex];

  const playSound = useCallback((type: 'correct' | 'incorrect') => {
    if (type === 'correct' && correctSoundRef.current) {
        correctSoundRef.current.currentTime = 0;
        correctSoundRef.current.play();
    } else if (type === 'incorrect' && incorrectSoundRef.current) {
        incorrectSoundRef.current.currentTime = 0;
        incorrectSoundRef.current.play();
    }
  }, []);
  
  // Reset state when questions prop changes
  useEffect(() => {
    setCurrentQIndex(0);
    setScore(0);
    setSelectedAnswer(null);
    setFeedback('');
    setIsAnswered(false);
  }, [questions]);


  const handleAnswer = (answerIndex: number) => {
    if (isAnswered) return;

    setSelectedAnswer(answerIndex);
    setIsAnswered(true);

    if (answerIndex === currentQuestion.correctAnswerIndex) {
      setScore(score + scorePerQuestion);
      setFeedback('correct');
      playSound('correct');
    } else {
      setFeedback('incorrect');
      playSound('incorrect');
    }
  };

  const handleNextQuestion = () => {
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex(currentQIndex + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
      setFeedback('');
    } else {
      onGameEnd(score);
    }
  };
  
  const getButtonClass = (index: number) => {
    let baseClasses = "p-4 rounded-lg text-lg font-medium transition-all duration-300 text-left border";
    if (!isAnswered) {
      return `${baseClasses} bg-white hover:bg-indigo-50 border-slate-300`;
    }
    if (index === currentQuestion.correctAnswerIndex) {
      return `${baseClasses} bg-emerald-100 text-emerald-800 border-emerald-300 animate-pulse`;
    }
    if (index === selectedAnswer && index !== currentQuestion.correctAnswerIndex) {
      return `${baseClasses} bg-red-100 text-red-800 border-red-300 animate-shake`;
    }
    return `${baseClasses} bg-white opacity-60 border-slate-200`;
  };

  if (!currentQuestion) {
    return <div>Loading questions...</div>;
  }

  return (
    <div className="flex-grow flex flex-col items-center justify-center p-8 bg-slate-50 rounded-2xl w-full">
      <audio ref={correctSoundRef} src="https://actions.google.com/sounds/v1/positive_tones/completion.ogg" preload="auto" />
      <audio ref={incorrectSoundRef} src="https://actions.google.com/sounds/v1/emergency/beeper_emergency.ogg" preload="auto" />
      
      <div className="w-full max-w-3xl">
        <div className="flex justify-between items-center mb-4 text-lg">
           <button 
              onClick={onGoBack}
              className="flex items-center gap-1 px-3 py-1 bg-slate-200 text-slate-700 font-semibold rounded-lg shadow-sm hover:bg-slate-300 transition-colors text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
              Quay lại
            </button>
          <span className="font-semibold text-indigo-700">Câu {currentQIndex + 1}/{questions.length}</span>
          <span className="font-bold text-emerald-600 text-xl">Điểm: {Math.round(score)}</span>
        </div>
        <ProgressBar current={currentQIndex + 1} total={questions.length} />

        <div className="bg-white p-8 rounded-xl shadow-md my-6 text-center">
          <h3 className="text-2xl font-semibold text-slate-800">{currentQuestion.question}</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentQuestion.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleAnswer(index)}
              disabled={isAnswered}
              className={getButtonClass(index)}
            >
              <span className="font-bold mr-2">{String.fromCharCode(65 + index)}.</span>{option}
            </button>
          ))}
        </div>
        
        <div className="mt-6 min-h-[80px] flex items-center justify-end">
          {isAnswered && (
            <button
              onClick={handleNextQuestion}
              className="px-8 py-3 bg-indigo-600 text-white font-bold text-lg rounded-lg shadow-md hover:bg-indigo-700 transition-transform transform hover:scale-105"
            >
              {currentQIndex < questions.length - 1 ? 'Câu tiếp theo' : 'Hoàn thành'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MultipleChoiceGame;
