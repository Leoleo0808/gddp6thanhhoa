import React, { useEffect, useRef } from 'react';

interface ScoreScreenProps {
  score: number;
  totalPossibleScore: number;
  onRestart: () => void;
  onGoHome: () => void;
}

const ScoreScreen: React.FC<ScoreScreenProps> = ({ score, totalPossibleScore, onRestart, onGoHome }) => {
  const finalScore = Math.round(score);
  const percentage = totalPossibleScore > 0 ? (finalScore / totalPossibleScore) * 100 : 0;
  const successSoundRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (percentage >= 80) { // Only play for good scores
      successSoundRef.current?.play();
    }
  }, [percentage]);

  let message = '';
  let emoji = '';

  if (percentage === 100) {
    message = 'Xuất sắc! Em đã nắm vững kiến thức!';
    emoji = '🎉';
  } else if (percentage >= 80) {
    message = 'Giỏi lắm! Em đã làm rất tốt!';
    emoji = '👍';
  } else if (percentage >= 50) {
    message = 'Cố gắng nhé! Em có thể làm tốt hơn.';
    emoji = '😊';
  } else {
    message = 'Đừng nản lòng, hãy thử lại nhé!';
    emoji = '💪';
  }

  return (
    <div className="flex-grow flex flex-col items-center justify-center p-8 bg-slate-50 rounded-2xl w-full text-center">
      <audio ref={successSoundRef} src="https://actions.google.com/sounds/v1/human_voices/celebratory_yell_1.ogg" preload="auto" />
      <div className="bg-white p-10 rounded-2xl shadow-xl max-w-md w-full">
        <h2 className="text-4xl font-bold text-indigo-700 mb-4">Hoàn thành!</h2>
        <p className="text-7xl font-bold text-emerald-500 my-6">{finalScore}<span className="text-3xl text-gray-500">/{totalPossibleScore}</span></p>
        <p className="text-5xl mb-4">{emoji}</p>
        <p className="text-xl font-semibold text-slate-700">{message}</p>
        
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={onRestart}
            className="px-6 py-3 bg-indigo-600 text-white font-bold text-lg rounded-lg shadow-md hover:bg-indigo-700 transition-transform transform hover:scale-105"
          >
            Chơi lại
          </button>
          <button
            onClick={onGoHome}
            className="px-6 py-3 bg-slate-200 text-slate-700 font-bold text-lg rounded-lg hover:bg-slate-300 transition-colors"
          >
            Chọn chủ đề khác
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScoreScreen;