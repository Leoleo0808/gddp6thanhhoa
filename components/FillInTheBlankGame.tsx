import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { FillInTheBlankQuestion } from '../types';

interface FillInTheBlankGameProps {
  questions: FillInTheBlankQuestion[];
  scorePerQuestion: number;
  onGameEnd: (finalScore: number) => void;
  onGoBack: () => void;
}

const ProgressBar: React.FC<{ current: number; total: number }> = ({ current, total }) => {
    const percentage = (current / total) * 100;
    return (
        <div className="w-full bg-slate-200 rounded-full h-2.5">
        <div className="bg-amber-500 h-2.5 rounded-full transition-all duration-300" style={{ width: `${percentage}%` }}></div>
        </div>
    );
};

const FillInTheBlankGame: React.FC<FillInTheBlankGameProps> = ({ questions, scorePerQuestion, onGameEnd, onGoBack }) => {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | ''>('');
  const [isAnswered, setIsAnswered] = useState(false);

  const correctSoundRef = useRef<HTMLAudioElement>(null);
  const incorrectSoundRef = useRef<HTMLAudioElement>(null);

  const currentQuestion = questions[currentQIndex];
  
  useEffect(() => {
    setCurrentQIndex(0);
    setScore(0);
    setUserInput('');
    setFeedback('');
    setIsAnswered(false);
  }, [questions]);


  const playSound = useCallback((type: 'correct' | 'incorrect') => {
    if (type === 'correct' && correctSoundRef.current) {
        correctSoundRef.current.currentTime = 0;
        correctSoundRef.current.play();
    } else if (type === 'incorrect' && incorrectSoundRef.current) {
        incorrectSoundRef.current.currentTime = 0;
        incorrectSoundRef.current.play();
    }
  }, []);

  const checkAnswer = () => {
    if (isAnswered || !userInput.trim()) return;
    setIsAnswered(true);
    if (userInput.trim().toLowerCase() === currentQuestion.correctAnswer.toLowerCase()) {
      setScore(s => s + scorePerQuestion);
      setFeedback('correct');
      playSound('correct');
    } else {
      setFeedback('incorrect');
      playSound('incorrect');
    }
  };

  const handleNext = () => {
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex(i => i + 1);
      setIsAnswered(false);
      setUserInput('');
      setFeedback('');
    } else {
      onGameEnd(score);
    }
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
                <span className="font-semibold text-amber-700">Câu {currentQIndex + 1}/{questions.length}</span>
                <span className="font-bold text-emerald-600 text-xl">Điểm: {Math.round(score)}</span>
            </div>
            <ProgressBar current={currentQIndex + 1} total={questions.length} />

            <div className="bg-white p-8 rounded-xl shadow-md my-6 min-h-[150px] flex flex-col justify-center text-center">
                <p className="text-2xl font-semibold text-slate-800 leading-relaxed">
                    {currentQuestion.questionParts[0]}
                    <input 
                        type="text"
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && checkAnswer()}
                        disabled={isAnswered}
                        placeholder="Điền đáp án"
                        className={`inline-block w-56 mx-2 p-1 text-center text-2xl border-b-2 focus:outline-none transition-all duration-300 ${
                            feedback === 'correct' ? 'border-emerald-500 text-emerald-700 font-bold bg-emerald-50' :
                            feedback === 'incorrect' ? 'border-red-500 text-red-700 font-bold bg-red-50 animate-shake' :
                            'border-slate-300 focus:border-amber-500'
                        }`}
                        autoFocus
                    />
                    {currentQuestion.questionParts[1]}
                </p>
                {isAnswered && feedback === 'incorrect' && (
                    <p className="mt-4 text-lg text-emerald-700">Đáp án đúng là: <strong>{currentQuestion.correctAnswer}</strong></p>
                )}
            </div>
            
            <div className="mt-6 min-h-[80px] flex items-center justify-end">
                {!isAnswered ? (
                    <button onClick={checkAnswer} className="px-8 py-3 bg-amber-600 text-white font-bold text-lg rounded-lg shadow-md hover:bg-amber-700 transition-transform transform hover:scale-105 disabled:bg-gray-400">Kiểm tra</button>
                ) : (
                    <button onClick={handleNext} className="px-8 py-3 bg-indigo-600 text-white font-bold text-lg rounded-lg shadow-md hover:bg-indigo-700 transition-transform transform hover:scale-105">
                        {currentQIndex < questions.length - 1 ? 'Câu tiếp theo' : 'Hoàn thành'}
                    </button>
                )}
            </div>
        </div>
    </div>
  );
};

export default FillInTheBlankGame;
