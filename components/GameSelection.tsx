
import React from 'react';
import { GameType } from '../types';
import { MultipleChoiceIcon, FillInTheBlankIcon, MatchingIcon } from './icons';

interface GameSelectionProps {
  onSelectGame: (gameType: GameType) => void;
}

const GameCard: React.FC<{ title: string; icon: React.ReactNode; onClick: () => void; color: string }> = ({ title, icon, onClick, color }) => (
  <button
    onClick={onClick}
    className={`group relative w-full h-48 rounded-2xl shadow-lg overflow-hidden transform transition-all duration-300 hover:scale-105 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-offset-2 ${color}`}
  >
    <div className="absolute inset-0 bg-black bg-opacity-20 group-hover:bg-opacity-30 transition-all duration-300"></div>
    <div className="relative h-full flex flex-col items-center justify-center p-6 text-white text-center">
      <div className="transform transition-transform duration-300 group-hover:scale-125">{icon}</div>
      <h3 className="mt-4 text-3xl font-bold tracking-wide">{title}</h3>
    </div>
  </button>
);


const GameSelection: React.FC<GameSelectionProps> = ({ onSelectGame }) => {
  return (
    <div className="flex-grow flex flex-col items-center justify-center p-8">
        <h2 className="text-4xl font-bold text-slate-800 mb-4">Sẵn sàng chơi!</h2>
        <p className="text-lg text-slate-600 mb-12">Hãy chọn một trò chơi để bắt đầu ôn tập kiến thức nhé.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-4xl">
            <GameCard 
                title={GameType.MultipleChoice} 
                icon={<MultipleChoiceIcon className="w-16 h-16"/>}
                onClick={() => onSelectGame(GameType.MultipleChoice)}
                color="bg-indigo-500 hover:bg-indigo-600 focus:ring-indigo-500"
            />
            <GameCard 
                title={GameType.FillInTheBlank} 
                icon={<FillInTheBlankIcon className="w-16 h-16"/>}
                onClick={() => onSelectGame(GameType.FillInTheBlank)}
                color="bg-amber-500 hover:bg-amber-600 focus:ring-amber-500"
            />
            <GameCard 
                title={GameType.Matching} 
                icon={<MatchingIcon className="w-16 h-16"/>}
                onClick={() => onSelectGame(GameType.Matching)}
                color="bg-emerald-500 hover:bg-emerald-600 focus:ring-emerald-500"
            />
        </div>
    </div>
  );
};

export default GameSelection;