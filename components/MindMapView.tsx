import React, { useState, useEffect, useMemo } from 'react';
import { Topic, Section, SubSection } from '../types';
import { ChevronLeftIcon, ChevronRightIcon, SitemapIcon, MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon } from './icons';
import { GoogleGenAI } from "@google/genai";
import GeneratingProgress from './GeneratingProgress';

const IntroView: React.FC<{ onGenerate: () => void; disabled: boolean, apiKeySet: boolean }> = ({ onGenerate, disabled, apiKeySet }) => (
  <div className="relative flex flex-col items-center justify-center h-full text-center text-gray-700 bg-gradient-to-br from-purple-50 via-indigo-100 to-blue-50 rounded-lg overflow-hidden p-8">
     {/* Decorative background elements */}
    <div className="absolute -top-16 -left-16 w-64 h-64 bg-purple-200 rounded-full opacity-30 mix-blend-multiply filter blur-xl animate-blob"></div>
    <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-indigo-200 rounded-full opacity-30 mix-blend-multiply filter blur-xl animate-blob animation-delay-2000"></div>
    
    <div className="relative z-10">
      <SitemapIcon className="mx-auto h-24 w-24 text-indigo-500 opacity-80 mb-4" />
      <h3 className="mt-4 text-3xl font-bold text-indigo-800">Hệ thống hoá kiến thức!</h3>
      <p className="mt-2 max-w-md mx-auto text-gray-600">
        {apiKeySet
          ? "Chọn nội dung bạn muốn học, sau đó nhấn nút bên dưới để AI tạo ra một sơ đồ tư duy trực quan, giúp bạn kết nối các ý tưởng một cách khoa học."
          : "Vui lòng nhập API key ở góc trên bên phải để sử dụng tính năng này."
        }
      </p>
      <button
        onClick={onGenerate}
        disabled={disabled || !apiKeySet}
        className="mt-8 px-8 py-4 bg-indigo-600 text-white font-bold text-lg rounded-full shadow-lg hover:bg-indigo-700 transition-all transform hover:scale-110 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:scale-100"
        title={!apiKeySet ? "Vui lòng nhập API key" : ""}
      >
        Tạo sơ đồ tư duy
      </button>
      {disabled && apiKeySet && <p className="mt-2 text-sm text-gray-500">Vui lòng chọn đầy đủ các mục trước.</p>}
    </div>
  </div>
);

interface MindMapViewProps {
  topics: Topic[];
  selectedTopicId: string;
  onTopicChange: (id: string) => void;
  selectedSectionId: string;
  onSectionChange: (id: string) => void;
  selectedSubSectionId: string;
  onSubSectionChange: (id: string) => void;
  apiKey: string;
}

const MindMapView: React.FC<MindMapViewProps> = ({ topics, selectedTopicId, onTopicChange, selectedSectionId, onSectionChange, selectedSubSectionId, onSubSectionChange, apiKey }) => {
  const [mindMapContent, setMindMapContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMindMapGenerated, setIsMindMapGenerated] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [generationProgress, setGenerationProgress] = useState(0);
  
  const selectedTopic = useMemo(() => topics.find(t => t.id === selectedTopicId), [topics, selectedTopicId]);
  const selectedSection = useMemo(() => selectedTopic?.sections.find(s => s.id === selectedSectionId), [selectedTopic, selectedSectionId]);

  const allSubSections = useMemo(() => {
    if (!selectedSection) return [];
    if (selectedSection.subSections && selectedSection.subSections.length > 0) {
      return selectedSection.subSections;
    }
    return [{ id: selectedSection.id, title: "Nội dung chính", content: selectedSection.content }];
  }, [selectedSection]);

  const currentSubSectionIndex = useMemo(() => {
    return allSubSections.findIndex(ss => ss.id === selectedSubSectionId);
  }, [allSubSections, selectedSubSectionId]);
  
  const currentSubSection = allSubSections[currentSubSectionIndex];

  const resetView = () => {
      setMindMapContent('');
      setIsMindMapGenerated(false);
      setIsLoading(false);
      setZoomLevel(1);
      setGenerationProgress(0);
  }
  
  useEffect(() => {
    resetView();
    const storageKey = `mindmap-content-${selectedTopicId}-${selectedSectionId}-${selectedSubSectionId}`;
    const cachedData = localStorage.getItem(storageKey);
    if (cachedData) {
        setMindMapContent(cachedData);
        setIsMindMapGenerated(true);
    }
  }, [selectedTopicId, selectedSectionId, selectedSubSectionId]);

  const handleGenerateMindMap = async () => {
      if (!apiKey) {
        alert("Vui lòng nhập và lưu API key của bạn ở góc trên bên phải.");
        return;
      }
      if (!selectedTopic || !selectedSection || !currentSubSection) {
        setMindMapContent('');
        return;
      };
      
      setIsLoading(true);
      setIsMindMapGenerated(false);
      setMindMapContent('');
      setGenerationProgress(0);

      const progressInterval = setInterval(() => {
          setGenerationProgress(prev => Math.min(prev + 5, 95));
      }, 500);

      const contentToAnalyze = currentSubSection.content || selectedSection.content || '';
      if (!contentToAnalyze) {
          setMindMapContent("<p class='text-red-500 text-center'>Không có nội dung cho mục này trong dữ liệu sách giáo khoa.</p>");
          setIsMindMapGenerated(true);
          setIsLoading(false);
          clearInterval(progressInterval);
          return;
      }
      
      try {
        const prompt = `Bạn là một chuyên gia về sơ đồ tư duy. Dựa vào kiến thức 100% từ nội dung sách giáo khoa được cung cấp dưới đây. Vui lòng không sử dụng kiến thức bên ngoài.
        
        **Nội dung sách giáo khoa để phân tích:**
        """
        ${contentToAnalyze}
        """

        **Ngữ cảnh:**
        - Chủ đề: '${selectedTopic.title}'
        - Mục: '${selectedSection.title}'
        - Mục nhỏ: '${currentSubSection.title}'
        
        **Yêu cầu:**
        Hãy tạo một **Sơ đồ tư duy dạng dấu ngoặc (Brace Map)** để phân tích các thành phần của chủ đề.

        Yêu cầu đầu ra:
        1.  **Định dạng:** Chỉ trả về mã HTML, sử dụng các class của Tailwind CSS để tạo giao diện. Toàn bộ sơ đồ phải nằm trong một thẻ \`div\` gốc.
        2.  **Cấu trúc Brace Map:**
            *   Bên trái là **Chủ đề chính** (kết hợp tên 'Mục' và 'Mục nhỏ').
            *   Ở giữa là một **dấu ngoặc nhọn lớn** \`{\`.
            *   Bên phải là danh sách các **thành phần chính** (key ideas/parts).
            *   Mỗi thành phần chính có thể có dấu ngoặc và các **thành phần phụ** (details) của riêng nó nếu cần thiết để làm rõ.
        3.  **Thiết kế HTML/CSS:**
            *   Sử dụng flexbox (\`flex\`, \`items-center\`) để sắp xếp các yếu tố theo chiều ngang.
            *   **Chủ đề chính:** Phải là một khối nổi bật (ví dụ: \`p-4 bg-indigo-200 rounded-lg text-xl font-bold\`).
            *   **Dấu ngoặc nhọn:** Tạo bằng cách sử dụng SVG. SVG phải đủ cao để bao quát danh sách các thành phần.
            *   **Các thành phần:** Mỗi thành phần là một \`div\` (ví dụ: \`p-2 bg-slate-100 rounded-md\`). Các thành phần được xếp chồng lên nhau theo chiều dọc.
            *   Văn bản phải ngắn gọn, súc tích. In đậm (\`<strong>\`) các từ khóa.

        Ví dụ về cấu trúc HTML mong muốn (hãy điều chỉnh chiều cao SVG - \`height\` và \`viewBox\` - để phù hợp với số lượng nhánh):
        "<div class='flex items-center justify-center p-8 font-sans text-gray-800'>
          <!-- 1. Chủ đề chính -->
          <div class='flex-shrink-0 p-4 bg-indigo-200 border-2 border-indigo-400 rounded-lg shadow-md text-center'>
            <h2 class='text-2xl font-bold text-indigo-900'>${selectedSection.title}</h2>
            <p class='text-lg font-semibold text-indigo-700 mt-1'>${currentSubSection.title}</p>
          </div>

          <!-- 2. Dấu ngoặc và các nhánh -->
          <div class='flex items-center'>
            <!-- Dấu ngoặc (sử dụng SVG). Điều chỉnh height và viewBox cho phù hợp. Ví dụ cho 3 nhánh -->
            <svg width='50' height='200' viewBox='0 0 50 200' class='mx-2'>
                <path d='M 40 5 C 10 5, 10 100, 25 100 M 25 100 C 10 100, 10 195, 40 195' stroke='#4b5563' stroke-width='3' fill='none' />
            </svg>

            <!-- Các thành phần chính -->
            <div class='flex flex-col gap-4'>
              <!-- Thành phần 1 -->
              <div class='flex items-center gap-2'>
                <div class='p-3 bg-emerald-100 border border-emerald-300 rounded-lg shadow-sm text-lg font-medium'>
                  [Tiêu đề thành phần 1]
                </div>
                <!-- (Optional) Dấu ngoặc và các thành phần phụ cho Thành phần 1 -->
              </div>
              <!-- Thành phần 2 -->
              <div class='p-3 bg-sky-100 border border-sky-300 rounded-lg shadow-sm text-lg font-medium'>
                [Tiêu đề thành phần 2]
              </div>
              <!-- Thành phần 3 -->
              <div class='p-3 bg-amber-100 border border-amber-300 rounded-lg shadow-sm text-lg font-medium'>
                [Tiêu đề thành phần 3]
              </div>
            </div>
          </div>
        </div>"

        Hãy tạo Sơ đồ tư duy dạng dấu ngoặc cho nội dung đã cho, tuân thủ nghiêm ngặt các yêu cầu trên.`;

        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        const newContent = response.text;
        setMindMapContent(newContent);
        setIsMindMapGenerated(true);
        const storageKey = `mindmap-content-${selectedTopicId}-${selectedSectionId}-${selectedSubSectionId}`;
        localStorage.setItem(storageKey, newContent);

      } catch (error) {
        console.error("Error generating mind map:", error);
        setMindMapContent("<p class='text-red-500 text-center'>Đã xảy ra lỗi khi tạo sơ đồ. Vui lòng thử lại.</p>");
        setIsMindMapGenerated(true);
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
    if (isMindMapGenerated && mindMapContent) {
      return (
        <>
          <div className="absolute top-4 right-4 z-20 flex items-center gap-2 bg-black/10 backdrop-blur-sm p-1 rounded-full">
            <button
                onClick={handleGenerateMindMap}
                disabled={isLoading || !apiKey}
                className="px-3 py-1.5 bg-indigo-600 text-white text-sm font-semibold rounded-full shadow-md hover:bg-indigo-700 transition disabled:bg-gray-400"
                title={!apiKey ? "Vui lòng nhập API key" : "Tạo lại sơ đồ này"}
              >
                  Tạo lại
              </button>
            <button
              onClick={handleZoomOut}
              className="p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-indigo-500"
              aria-label="Thu nhỏ"
            >
              <MagnifyingGlassMinusIcon className="w-5 h-5 text-gray-600" />
            </button>
            <span className="text-sm font-semibold text-gray-700 w-14 text-center bg-white px-2 py-1 rounded-md shadow-inner">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              className="p-2 bg-white rounded-full shadow-md hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-indigo-500"
              aria-label="Phóng to"
            >
              <MagnifyingGlassPlusIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
          <div
            className="transition-transform duration-200 ease-out"
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top center' }}
            dangerouslySetInnerHTML={{ __html: mindMapContent }}
          />
        </>
      );
    }
    return <IntroView onGenerate={handleGenerateMindMap} disabled={!selectedSubSectionId} apiKeySet={!!apiKey} />;
  };


  return (
    <div className="flex-grow flex flex-col p-6 h-full overflow-hidden">
      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 pb-6 border-b border-gray-200">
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
      <div className="flex-grow bg-slate-50 rounded-xl shadow-inner p-6 overflow-y-auto relative">
        {renderContent()}
      </div>
      
      {/* Pagination */}
      {isMindMapGenerated && allSubSections.length > 1 && (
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

export default MindMapView;