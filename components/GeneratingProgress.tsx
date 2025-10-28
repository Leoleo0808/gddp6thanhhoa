import React from 'react';

interface GeneratingProgressProps {
  progress: number;
}

const GeneratingProgress: React.FC<GeneratingProgressProps> = ({ progress }) => {
  return (
    <div className="flex-grow flex flex-col items-center justify-center p-8 text-center bg-slate-50 rounded-2xl w-full">
      <div className="max-w-md w-full">
        <div className="relative w-24 h-24 mx-auto mb-6">
          <svg className="w-full h-full" viewBox="0 0 100 100">
            {/* Background circle */}
            <circle
              className="text-slate-200"
              strokeWidth="10"
              stroke="currentColor"
              fill="transparent"
              r="45"
              cx="50"
              cy="50"
            />
            {/* Progress circle */}
            <circle
              className="text-cyan-600 transition-all duration-500 ease-in-out"
              strokeWidth="10"
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
              r="45"
              cx="50"
              cy="50"
              style={{
                strokeDasharray: 2 * Math.PI * 45,
                strokeDashoffset: 2 * Math.PI * 45 * (1 - progress / 100),
                transform: 'rotate(-90deg)',
                transformOrigin: '50% 50%',
              }}
            />
          </svg>
           <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-cyan-700">
            {Math.round(progress)}%
          </span>
        </div>

        <h2 className="text-3xl font-bold text-gray-800 mb-4">AI đang làm việc...</h2>
        <p className="text-lg text-gray-600">
          Vui lòng chờ trong giây lát. Hệ thống đang phân tích nội dung sách và tạo ra bộ câu hỏi phù hợp nhất.
        </p>
      </div>
    </div>
  );
};

export default GeneratingProgress;
