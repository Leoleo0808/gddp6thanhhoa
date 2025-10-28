
import React from 'react';

const DongSonPattern = () => (
    <svg width="100%" height="100%" className="absolute inset-0 h-full w-full object-cover opacity-10">
        <defs>
            <pattern id="dongson" patternUnits="userSpaceOnUse" width="120" height="120">
                <circle cx="60" cy="60" r="55" stroke="white" strokeWidth="1" fill="none" />
                <circle cx="60" cy="60" r="45" stroke="white" strokeWidth="0.5" fill="none" />
                
                {/* Simple representation of human/animal figures */}
                {[0, 72, 144, 216, 288].map(angle => (
                    <g key={angle} transform={`rotate(${angle} 60 60)`}>
                        <path d="M 60 18 l 3 7 h -6 z" fill="white" />
                        <path d="M 60 25 l 5 10 h -10 z" fill="white" />
                    </g>
                ))}
            </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dongson)" />
    </svg>
);


interface StartScreenProps {
    onStart: () => void;
    onAdminLogin: () => void;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart, onAdminLogin }) => {
    return (
        <div className="relative h-screen w-screen bg-gradient-to-br from-slate-800 to-slate-700 flex items-center justify-center p-4 text-white overflow-hidden">
            <DongSonPattern />
            <div className="relative z-10 text-center flex flex-col items-center">
                <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.5)' }}>
                    PHẦN MỀM HỌC TẬP MÔN GIÁO DỤC ĐỊA PHƯƠNG
                </h1>
                <h2 className="text-3xl md:text-5xl font-bold text-cyan-300 mt-2" style={{ textShadow: '2px 2px 8px rgba(0,0,0,0.5)' }}>
                    THANH HÓA LỚP 6
                </h2>
                <button
                    onClick={onStart}
                    className="mt-12 px-12 py-4 bg-cyan-600 text-white font-bold text-2xl rounded-full shadow-lg hover:bg-cyan-700 transition-all transform hover:scale-110 focus:outline-none focus:ring-4 focus:ring-cyan-400 focus:ring-opacity-50"
                >
                    Bắt đầu
                </button>
                <div className="mt-8">
                    <button
                        onClick={onAdminLogin}
                        className="text-cyan-200 hover:text-white hover:underline transition-colors"
                    >
                        Đăng nhập quản trị viên
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StartScreen;