import React, { useState, useEffect, useMemo } from 'react';
import { Topic, Section, SubSection } from '../types';
import { ChevronLeftIcon, ChevronRightIcon, BookOpenIcon, MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon } from './icons';
import { GoogleGenAI } from "@google/genai";
import GeneratingProgress from './GeneratingProgress';

const IntroView: React.FC<{ onGenerate: () => void; disabled: boolean, apiKeySet: boolean }> = ({ onGenerate, disabled, apiKeySet }) => (
  <div className="relative flex flex-col items-center justify-center h-full text-center text-gray-700 bg-gradient-to-br from-cyan-50 via-blue-100 to-emerald-50 rounded-lg overflow-hidden p-8">
     {/* Decorative background elements */}
    <div className="absolute -top-16 -left-16 w-64 h-64 bg-cyan-200 rounded-full opacity-30 mix-blend-multiply filter blur-xl animate-blob"></div>
    <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-emerald-200 rounded-full opacity-30 mix-blend-multiply filter blur-xl animate-blob animation-delay-2000"></div>
    <div className="absolute top-1/2 left-1/4 w-48 h-48 bg-blue-200 rounded-full opacity-30 mix-blend-multiply filter blur-xl animate-blob animation-delay-4000"></div>
    
    <div className="relative z-10">
      <BookOpenIcon className="mx-auto h-24 w-24 text-cyan-500 opacity-80 mb-4" />
      <h3 className="mt-4 text-3xl font-bold text-cyan-800">Khám phá tri thức!</h3>
      <p className="mt-2 max-w-md mx-auto text-gray-600">
        {apiKeySet 
          ? "Chọn chủ đề và mục bạn muốn học, sau đó nhấn nút bên dưới để AI của chúng tôi tạo ra một bài học tóm tắt sinh động và dễ hiểu."
          : "Vui lòng nhập API key ở góc trên bên phải để sử dụng tính năng này."
        }
      </p>
      <button
        onClick={onGenerate}
        disabled={disabled || !apiKeySet}
        className="mt-8 px-8 py-4 bg-cyan-600 text-white font-bold text-lg rounded-full shadow-lg hover:bg-cyan-700 transition-all transform hover:scale-110 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:scale-100"
        title={!apiKeySet ? "Vui lòng nhập API key" : ""}
      >
        Tạo bài học
      </button>
      {disabled && apiKeySet && <p className="mt-2 text-sm text-gray-500">Vui lòng chọn đầy đủ các mục trước.</p>}
    </div>
  </div>
);

interface LessonsViewProps {
  topics: Topic[];
  selectedTopicId: string;
  onTopicChange: (id: string) => void;
  selectedSectionId: string;
  onSectionChange: (id: string) => void;
  selectedSubSectionId: string;
  onSubSectionChange: (id: string) => void;
  apiKey: string;
}

const LessonsView: React.FC<LessonsViewProps> = ({ topics, selectedTopicId, onTopicChange, selectedSectionId, onSectionChange, selectedSubSectionId, onSubSectionChange, apiKey }) => {
  const [infographicContent, setInfographicContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLessonGenerated, setIsLessonGenerated] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [generationProgress, setGenerationProgress] = useState(0);
  
  const selectedTopic = useMemo(() => topics.find(t => t.id === selectedTopicId), [topics, selectedTopicId]);
  const selectedSection = useMemo(() => selectedTopic?.sections.find(s => s.id === selectedSectionId), [selectedTopic, selectedSectionId]);

  const allSubSections = useMemo(() => {
    if (!selectedSection) return [];
    if (selectedSection.subSections && selectedSection.subSections.length > 0) {
      return selectedSection.subSections;
    }
    // A section without subsections is now just a selectable item.
    return [{ id: selectedSection.id, title: "Nội dung chính", content: selectedSection.content }];
  }, [selectedSection]);

  const currentSubSectionIndex = useMemo(() => {
    return allSubSections.findIndex(ss => ss.id === selectedSubSectionId);
  }, [allSubSections, selectedSubSectionId]);
  
  const currentSubSection = allSubSections[currentSubSectionIndex];

  const resetLessonView = () => {
      setInfographicContent('');
      setIsLessonGenerated(false);
      setIsLoading(false);
      setZoomLevel(1);
      setGenerationProgress(0);
  }
  
  useEffect(() => {
    resetLessonView();
    const storageKey = `lesson-content-${selectedTopicId}-${selectedSectionId}-${selectedSubSectionId}`;
    const cachedData = localStorage.getItem(storageKey);
    if (cachedData) {
        setInfographicContent(cachedData);
        setIsLessonGenerated(true);
    }
  }, [selectedTopicId, selectedSectionId, selectedSubSectionId]);

  const handleGenerateLesson = async () => {
      if (!apiKey) {
        alert("Vui lòng nhập và lưu API key của bạn ở góc trên bên phải.");
        return;
      }
      if (!selectedTopic || !selectedSection || !currentSubSection) {
        setInfographicContent('');
        return;
      };
      
      setIsLoading(true);
      setIsLessonGenerated(false);
      setInfographicContent('');
      setGenerationProgress(0);

      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => Math.min(prev + 5, 95));
      }, 500);

      const contentToSummarize = currentSubSection.content || selectedSection.content || '';
      if (!contentToSummarize) {
          setInfographicContent("<p class='text-red-500 text-center'>Không có nội dung cho mục này trong dữ liệu sách giáo khoa.</p>");
          setIsLessonGenerated(true);
          setIsLoading(false);
          clearInterval(progressInterval);
          return;
      }
      
      try {
        const prompt = `Bạn là một chuyên gia thiết kế nội dung giáo dục. Dựa vào kiến thức 100% từ nội dung sách giáo khoa được cung cấp dưới đây. Vui lòng không sử dụng bất kỳ kiến thức nào khác bên ngoài.
        
        **Nội dung sách giáo khoa để tóm tắt:**
        """
        ${contentToSummarize}
        """
        
        **Yêu cầu:**
        Hãy tạo ra một bản tóm tắt nội dung chính cho học sinh lớp 6 theo phong cách infographic, dựa vào ngữ cảnh sau:
        - Chủ đề: '${selectedTopic.title}'
        - Mục: '${selectedSection.title}'
        - Mục nhỏ: '${currentSubSection.title}'
        
        Nội dung cần cô đọng, hấp dẫn, dễ hiểu, tập trung vào những điểm chính, sự kiện quan trọng, hoặc các khái niệm cốt lõi.
        Sử dụng ngôn ngữ tiếng Việt.
        
        Hãy trình bày kết quả dưới dạng mã HTML, sử dụng các class của Tailwind CSS để có giao diện đẹp mắt, rõ ràng như một infographic. 
        Bao gồm:
        - Một tiêu đề chính nổi bật, là tên của 'Mục'.
        - Ngay dưới tiêu đề chính, phải hiển thị rõ tên của 'Mục nhỏ' đang được tóm tắt.
        - Các phần nhỏ với tiêu đề phụ.
        - Sử dụng danh sách (bullet points) để liệt kê các ý. Các nội dung chính này (trong thẻ p, li) cần có font chữ lớn, dễ đọc, ví dụ dùng class 'text-2xl'.
        - In đậm (<strong>) các từ khóa quan trọng.
        - Sử dụng màu sắc hợp lý (ví dụ: text-cyan-700, bg-cyan-50, border-cyan-200) để làm nổi bật thông tin.
        - Có thể thêm một phần "Em có biết?" hoặc "Điểm nhấn" với nền màu khác để tạo sự thú vị.
        
        Ví dụ cấu trúc:
        "<div class='space-y-6'>
          <h2 class='text-4xl font-bold text-cyan-800 text-center'>${selectedSection.title}</h2>
          <p class='text-center text-gray-500 font-semibold -mt-2'>${currentSubSection.title}</p>
          <div class='p-4 bg-sky-50 border-l-4 border-sky-500'>
            <h3 class='text-2xl font-semibold text-sky-700 mb-3'>Nội dung chính</h3>
            <ul class='list-disc list-inside space-y-2 text-gray-800 text-2xl'>
              <li>Điểm chính thứ nhất...</li>
              <li>Điểm chính thứ hai...</li>
            </ul>
          </div>
          <div class='p-4 bg-amber-50 rounded-lg'>
            <h4 class='font-bold text-amber-800 text-2xl'>💡 Em có biết?</h4>
            <p class='text-amber-900 mt-2 text-2xl'>Một thông tin thú vị liên quan...</p>
          </div>
        </div>"
        
        Nội dung phải chính xác và phù hợp với sách giáo khoa đã cung cấp.`;

        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        
        const newContent = response.text;
        setInfographicContent(newContent);
        setIsLessonGenerated(true);
        const storageKey = `lesson-content-${selectedTopicId}-${selectedSectionId}-${selectedSubSectionId}`;
        localStorage.setItem(storageKey, newContent);

      } catch (error) {
        console.error("Error generating infographic:", error);
        setInfographicContent("<p class='text-red-500 text-center'>Đã xảy ra lỗi khi tạo nội dung. Vui lòng thử lại.</p>");
        setIsLessonGenerated(true);
      } finally {
        clearInterval(progressInterval);
        setGenerationProgress(100);
        setIsLoading(false);
      }
    };
  
  const handlePrev = () => {
    if (currentSubSectionIndex > 0) {
      onSubSectionChange(allSubSections[currentSubSectionIndex - 1].id);
    }
  };

  const handleNext = () => {
    if (currentSubSectionIndex < allSubSections.length - 1) {
      onSubSectionChange(allSubSections[currentSubSectionIndex + 1].id);
    }
  };
  
  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 0.1, 2)); // Max zoom 200%
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 0.1, 0.5)); // Min zoom 50%
  };

  const renderContent = () => {
    if (isLoading) {
      return <GeneratingProgress progress={generationProgress} />;
    }
    if (isLessonGenerated && infographicContent) {
      return (
        <>
          <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-black/10 backdrop-blur-sm p-1 rounded-full">
            <button
                onClick={handleGenerateLesson}
                disabled={isLoading || !apiKey}
                className="px-3 py-1.5 bg-cyan-600 text-white text-sm font-semibold rounded-full shadow-md hover:bg-cyan-700 transition disabled:bg-gray-400"
                title={!apiKey ? "Vui lòng nhập API key" : "Tạo lại bài học này"}
              >
                  Tạo lại
              </button>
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
          <div
            className="transition-transform duration-200 ease-out"
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top center' }}
            dangerouslySetInnerHTML={{ __html: infographicContent }}
          />
        </>
      );
    }
    return <IntroView onGenerate={handleGenerateLesson} disabled={!selectedSubSectionId} apiKeySet={!!apiKey} />;
  };


  return (
    <div className="flex-grow flex flex-col p-6 h-full overflow-hidden">
      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-4 pb-6 border-b border-gray-200">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Chủ đề</label>
          <select value={selectedTopicId} onChange={(e) => onTopicChange(e.target.value)} className="w-full p-2 rounded-lg bg-white border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cyan-500">
            {topics.map(topic => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Mục</label>
          <select value={selectedSectionId} onChange={(e) => onSectionChange(e.target.value)} className="w-full p-2 rounded-lg bg-white border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-500" disabled={!selectedTopic}>
            {selectedTopic?.sections.map(section => <option key={section.id} value={section.id}>{section.title}</option>)}
          </select>
        </div>
         <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Mục nhỏ</label>
          <select value={selectedSubSectionId} onChange={(e) => onSubSectionChange(e.target.value)} className="w-full p-2 rounded-lg bg-white border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500" disabled={!selectedSection || allSubSections.length === 0}>
             {allSubSections.map(sub => <option key={sub.id} value={sub.id}>{sub.title}</option>)}
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="flex-grow bg-slate-50 rounded-xl shadow-inner p-6 overflow-y-auto relative mt-4">
        {renderContent()}
      </div>
      
      {/* Pagination */}
      {isLessonGenerated && allSubSections.length > 1 && (
        <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
            <button onClick={handlePrev} disabled={currentSubSectionIndex <= 0 || isLoading} className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg shadow-sm hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              <ChevronLeftIcon className="w-5 h-5" />
              <span>Mục trước</span>
            </button>
            <span className="text-gray-600 font-medium">Trang {currentSubSectionIndex + 1} / {allSubSections.length}</span>
            <button onClick={handleNext} disabled={currentSubSectionIndex >= allSubSections.length - 1 || isLoading} className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg shadow-sm hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              <span>Mục sau</span>
              <ChevronRightIcon className="w-5 h-5" />
            </button>
        </div>
      )}
    </div>
  );
};

export default LessonsView;