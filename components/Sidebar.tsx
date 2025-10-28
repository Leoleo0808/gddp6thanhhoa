import React, { useState, useRef } from 'react';
import type { Topic, Section, SubSection } from '../types';

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

interface SidebarProps {
  topics: Topic[];
  selectedTopic: Topic | null;
  selectedSection: Section | null;
  selectedSubSection: SubSection | null;
  onSelectTopic: (topic: Topic) => void;
  onSelectSection: (section: Section) => void;
  onSelectSubSection: (subSection: SubSection) => void;
  onConfirmSection: () => void;
  isSectionScopeActive: boolean;
  onSectionScopeChange: (isActive: boolean) => void;
  isSubSectionScopeActive: boolean;
  onSubSectionScopeChange: (isActive: boolean) => void;
  onGenerateFromContent: (content: string, image: { mimeType: string; data: string } | null) => void;
  isGenerating: boolean;
  apiKey: string;
}

const Sidebar: React.FC<SidebarProps> = ({ topics, selectedTopic, selectedSection, selectedSubSection, onSelectTopic, onSelectSection, onSelectSubSection, onConfirmSection, isSectionScopeActive, onSectionScopeChange, isSubSectionScopeActive, onSubSectionScopeChange, onGenerateFromContent, isGenerating, apiKey }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [teacherContent, setTeacherContent] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [imageData, setImageData] = useState<{ mimeType: string; data: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  
  const resetUploadState = () => {
      setImageData(null);
      setUploadedFileName(null);
      setTeacherContent('');
  }

  const processFile = async (file: File) => {
    resetUploadState();
    setUploadedFileName(file.name);
    
    if (file.type === "text/plain") {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setTeacherContent(text);
      };
      reader.readAsText(file);
    } else if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      try {
        const base64Data = await blobToBase64(file);
        setImageData({ mimeType: file.type, data: base64Data });
        if (file.type === 'application/pdf') {
            setTeacherContent(`(Tệp PDF "${file.name}" đã được đính kèm)`);
        }
      } catch (error) {
        console.error("Error converting file to base64:", error);
        alert('Đã xảy ra lỗi khi xử lý tệp.');
      }
    } else {
      alert('Định dạng tệp không được hỗ trợ. Vui lòng tải lên tệp .txt, .pdf, .png, hoặc .jpg.');
      setUploadedFileName(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
      e.dataTransfer.clearData();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
     e.target.value = '';
  };
  
  const onUploadBoxClick = () => {
    fileInputRef.current?.click();
  };
  
  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image')) {
            const blob = items[i].getAsFile();
            if (blob) {
                e.preventDefault();
                resetUploadState();
                try {
                    const base64Data = await blobToBase64(blob);
                    setImageData({ mimeType: blob.type, data: base64Data });
                    setUploadedFileName('Ảnh được dán từ clipboard');
                } catch (error) {
                    console.error("Error processing pasted image:", error);
                    alert('Đã xảy ra lỗi khi xử lý ảnh được dán.');
                }
                return; 
            }
        }
    }
  };
  
  const showBookGameCreator = selectedTopic;

  return (
    <aside className="w-1/3 max-w-sm bg-white p-6 rounded-2xl shadow-lg flex flex-col h-full">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 border-b-2 border-slate-100 pb-4">Nội dung học tập</h2>
      
      <div className="flex-grow overflow-y-auto pr-2">
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-700 mb-3">1. Chọn chủ đề:</h3>
            <select
              value={selectedTopic?.id || ''}
              onChange={(e) => {
                const topic = topics.find(t => t.id === e.target.value);
                if (topic) onSelectTopic(topic);
              }}
              className="w-full p-3 rounded-lg bg-slate-50 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="" disabled>-- Chọn một chủ đề --</option>
              {topics.map(topic => (
                <option key={topic.id} value={topic.id}>{topic.title}</option>
              ))}
            </select>
          </div>

          {selectedTopic && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-700">2. Chọn mục:</h3>
                 <div className="flex items-center">
                  <input
                    id="section-scope-checkbox"
                    type="checkbox"
                    checked={isSectionScopeActive}
                    onChange={(e) => onSectionScopeChange(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="section-scope-checkbox" className="ml-2 text-sm text-gray-600">
                    Áp dụng
                  </label>
                </div>
              </div>
              <div className="space-y-3">
                <select
                  value={selectedSection?.id || ''}
                  onChange={(e) => {
                    const section = selectedTopic.sections.find(s => s.id === e.target.value);
                    if (section) onSelectSection(section);
                  }}
                  className="w-full p-3 rounded-lg bg-slate-50 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="" disabled>-- Chọn một mục --</option>
                  {selectedTopic.sections.map(section => (
                    <option key={section.id} value={section.id}>{section.title}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          
          {selectedSection?.subSections && (
            <div className="mt-6">
                 <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-semibold text-gray-700">3. Chọn mục nhỏ:</h3>
                    <div className="flex items-center">
                        <input
                            id="subsection-scope-checkbox"
                            type="checkbox"
                            checked={isSubSectionScopeActive}
                            onChange={(e) => onSubSectionScopeChange(e.target.checked)}
                            disabled={!isSectionScopeActive}
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 disabled:bg-gray-200 disabled:cursor-not-allowed"
                        />
                        <label htmlFor="subsection-scope-checkbox" className="ml-2 text-sm text-gray-600">
                            Áp dụng
                        </label>
                    </div>
                </div>
                <select
                    value={selectedSubSection?.id || ''}
                    onChange={(e) => {
                        const subSection = selectedSection.subSections?.find(s => s.id === e.target.value);
                        if (subSection) onSelectSubSection(subSection);
                    }}
                    disabled={!isSectionScopeActive}
                    className="w-full p-3 rounded-lg bg-slate-50 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-200"
                    >
                    <option value="" disabled>-- Chọn một mục nhỏ --</option>
                    {selectedSection.subSections.map(subSection => (
                        <option key={subSection.id} value={subSection.id}>{subSection.title}</option>
                    ))}
                </select>
            </div>
          )}

          {showBookGameCreator && (
            <div className="mt-4 pt-4 border-t border-dashed">
                <button
                    onClick={() => onConfirmSection()}
                    className="w-full p-3 rounded-lg bg-indigo-600 text-white font-bold shadow-md hover:bg-indigo-700 transition-all transform hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    disabled={isGenerating || !apiKey}
                    title={!apiKey ? "Vui lòng nhập API key để sử dụng tính năng này" : ""}
                >
                    Tạo bộ câu hỏi (từ sách)
                </button>
            </div>
           )}
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200" onPaste={handlePaste}>
          <h3 className="text-lg font-semibold text-gray-700 mb-3">Tài liệu tham khảo (cho giáo viên)</h3>
          
          <div 
            className={`p-4 border-2 border-dashed rounded-lg text-center transition-colors duration-200 ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 bg-gray-50'}`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
             {!imageData && (
              <div onClick={onUploadBoxClick} className="cursor-pointer">
                <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M12 15l-4-4m0 0l4-4m-4 4h12"></path>
                </svg>
                <p className="mt-2 text-sm text-gray-600">
                  Kéo thả, dán ảnh, hoặc <span className="font-semibold text-indigo-600">nhấn vào đây</span>
                </p>
                 <p className="text-xs text-gray-500">hỗ trợ .txt, .pdf, .png, .jpg</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".txt,.pdf,.jpg,.jpeg,.png"
                  onChange={handleFileSelect}
                />
              </div>
            )}
            
            {imageData && (
                <div className="relative mt-2">
                    {imageData.mimeType.startsWith('image/') ? (
                         <img src={`data:${imageData.mimeType};base64,${imageData.data}`} alt="Preview" className="rounded-lg max-h-32 mx-auto shadow-sm" />
                    ) : (
                        <div className="p-4 bg-gray-200 rounded-lg flex items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span className="text-sm font-semibold text-gray-700">{uploadedFileName}</span>
                        </div>
                    )}
                    <button 
                        onClick={resetUploadState}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:bg-red-600 focus:outline-none"
                        aria-label="Xóa tệp"
                    >
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                       </svg>
                    </button>
                </div>
            )}
            
            <div className="mt-4">
              <p className="text-xs text-gray-500 mb-2">hoặc dán văn bản vào đây</p>
              <textarea
                placeholder="Nhập nội dung văn bản..."
                className="w-full p-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                rows={imageData ? 2 : 4}
                value={teacherContent}
                onChange={(e) => {
                    setTeacherContent(e.target.value);
                    if(imageData) setImageData(null);
                    if(uploadedFileName) setUploadedFileName(null);
                }}
              ></textarea>
            </div>

            <button
              onClick={() => onGenerateFromContent(teacherContent, imageData)}
              disabled={isGenerating || !apiKey || (!teacherContent.trim() && !imageData)}
              className="mt-4 w-full p-3 rounded-lg bg-slate-700 text-white font-bold shadow-md hover:bg-slate-800 transition-all transform hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed"
              title={!apiKey ? "Vui lòng nhập API key để sử dụng tính năng này" : ""}
            >
              {isGenerating ? 'Đang tạo...' : 'Tạo bộ câu hỏi (từ tài liệu)'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;