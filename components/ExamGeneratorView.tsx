
import React, { useState, useMemo, useRef } from 'react';
import { Topic } from '../types';
import { TOPICS as initialTopics } from '../services/gameDataService';
import { GoogleGenAI } from "@google/genai";
import { MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon } from './icons';

interface ExamGeneratorViewProps {
    apiKey: string;
}

const ExamGeneratorView: React.FC<ExamGeneratorViewProps> = ({ apiKey }) => {
    const [topics] = useState<Topic[]>(initialTopics);
    const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([topics[0]?.id || '']);
    const [topicToAdd, setTopicToAdd] = useState<string>('');

    const [schoolYear, setSchoolYear] = useState('2025-2026');
    const [examType, setExamType] = useState('Kiểm tra thường xuyên');
    const [semester, setSemester] = useState('Học kỳ I');
    const [duration, setDuration] = useState('45 phút');

    const [numMcq, setNumMcq] = useState(12);
    const [scorePerMcq, setScorePerMcq] = useState(0.5);
    const [numEssay, setNumEssay] = useState(2);
    const [scorePerEssay, setScorePerEssay] = useState(2.0);

    const [isGenerating, setIsGenerating] = useState(false);
    const generationController = useRef<boolean>(false);

    const [examHtml, setExamHtml] = useState('');
    const [zoomLevel, setZoomLevel] = useState(1);
    
    const totalMcqScore = useMemo(() => numMcq * scorePerMcq, [numMcq, scorePerMcq]);
    const totalEssayScore = useMemo(() => numEssay * scorePerEssay, [numEssay, scorePerEssay]);
    const totalScore = useMemo(() => totalMcqScore + totalEssayScore, [totalMcqScore, totalEssayScore]);

    const selectedTopics = useMemo(() => 
        topics.filter(t => selectedTopicIds.includes(t.id)), 
        [topics, selectedTopicIds]
    );

    const unselectedTopics = useMemo(() => 
        topics.filter(t => !selectedTopicIds.includes(t.id)),
        [topics, selectedTopicIds]
    );

    const handleAddTopic = () => {
        if (topicToAdd && !selectedTopicIds.includes(topicToAdd)) {
            setSelectedTopicIds(prev => [...prev, topicToAdd]);
            setTopicToAdd('');
        }
    };

    const handleRemoveTopic = (idToRemove: string) => {
        if (selectedTopicIds.length > 1) {
            setSelectedTopicIds(prev => prev.filter(id => id !== idToRemove));
        }
    };

    const handleGenerateExam = async () => {
        if (!apiKey) {
            alert("Vui lòng nhập và lưu API key của bạn ở góc trên bên phải.");
            return;
        }
        if (selectedTopicIds.length === 0) {
            alert("Vui lòng chọn ít nhất một Chủ đề.");
            return;
        }

        setIsGenerating(true);
        generationController.current = true;
        setExamHtml('');

        try {
            const topicTitles = selectedTopics.map(t => `"${t.title}"`).join(', ');

            const contentForPrompt = selectedTopics.map(topic => {
                const topicContent = topic.sections.map(section => {
                    const sectionContent = section.content || 
                        (section.subSections || []).map(sub => `Mục nhỏ: ${sub.title}\n${sub.content || ''}`).join('\n\n');
                    return `Mục: ${section.title}\n${sectionContent}`;
                }).join('\n\n---\n\n');
                return `Chủ đề: ${topic.title}\n${topicContent}`;
            }).join('\n\n====================\n\n');


            const prompt = `Bạn là một giáo viên chuyên nghiệp ra đề kiểm tra cho môn Giáo dục địa phương lớp 6, tỉnh Thanh Hoá. Dựa vào các thông tin sau đây, hãy tạo một đề kiểm tra hoàn chỉnh.
            
            **Phạm vi kiến thức:** Sử dụng kiến thức 100% từ nội dung sách giáo khoa được cung cấp dưới đây. Vui lòng không sử dụng kiến thức bên ngoài. Các câu hỏi phải được tạo ngẫu nhiên và đa dạng từ các chủ đề sau: ${topicTitles}.
            
            **NỘI DUNG SÁCH GIÁO KHOA:**
            """
            ${contentForPrompt}
            """

            **Thông tin đề kiểm tra:**
            - Loại kiểm tra: ${examType}
            - Học kỳ: ${semester}
            - Năm học: ${schoolYear}
            - Thời gian làm bài: ${duration}

            **Cấu trúc đề:**
            - Tổng điểm: ${totalScore.toFixed(2)} điểm.
            - Phần trắc nghiệm: ${numMcq} câu, tổng ${totalMcqScore.toFixed(2)} điểm. Mỗi câu ${scorePerMcq} điểm.
            - Phần tự luận: ${numEssay} câu, tổng ${totalEssayScore.toFixed(2)} điểm. Mỗi câu ${scorePerEssay} điểm.

            **Yêu cầu đầu ra:**
            1. Tạo nội dung cho đề kiểm tra theo đúng cấu trúc trên. Các câu hỏi phải đa dạng và ngẫu nhiên.
            2. Tạo đáp án chi tiết cho cả phần trắc nghiệm và gợi ý chấm điểm cho phần tự luận.
            3. Tạo ma trận đề kiểm tra, bao gồm các mức độ nhận thức: Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao.
            4. Trả về toàn bộ nội dung dưới dạng MỘT khối mã HTML duy nhất. Không sử dụng markdown.
            5. Cấu trúc HTML phải có các phần rõ ràng: Phần tiêu đề (ỦY BAN NHÂN DÂN XÃ/PHƯỜNG........, Trường, Đề kiểm tra...), Phần I: Trắc nghiệm, Phần II: Tự luận, Phần III: Đáp án và Hướng dẫn chấm, Phần IV: Ma trận đề. Dùng thẻ <div>, <p>, <ul>, <li>, <strong>, <table>, <thead>, <tbody>, <tr>, <th>, <td>.
            6. Thêm ghi chú sau phần ma trận: "<p><strong>Lưu ý:</strong> Điểm từ 5 trở lên là <strong>Đạt yêu cầu (Đ)</strong>, điểm dưới 5 là <strong>Chưa đạt yêu cầu (CĐ)</strong>.</p>".
            Hãy đảm bảo câu hỏi phù hợp với lứa tuổi học sinh lớp 6 và bám sát phạm vi kiến thức đã cho.`;

            const ai = new GoogleGenAI({ apiKey });
            const responseStream = await ai.models.generateContentStream({
                model: "gemini-2.5-flash",
                contents: prompt,
            });

            let currentHtml = '';
            for await (const chunk of responseStream) {
                if (!generationController.current) {
                    console.log("Generation stopped by user.");
                    break;
                }
                currentHtml += chunk.text;
                setExamHtml(currentHtml);
            }
        } catch (error) {
            console.error("Error generating exam:", error);
            setExamHtml("<p class='text-red-500 text-center'>Đã xảy ra lỗi khi tạo đề. Vui lòng thử lại.</p>");
        } finally {
            setIsGenerating(false);
            generationController.current = false;
        }
    };
    
    const handleStop = () => {
        setIsGenerating(false);
        generationController.current = false;
    };

    const handleDownloadDocx = () => {
        const examContentElement = document.getElementById('exam-content-display');
        if (!examContentElement) return;

        const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
            <head><meta charset='utf-8'><title>De Kiem Tra</title>
            <style>
                body { font-family: 'Times New Roman', Times, serif; font-size: 14pt; }
                table { border-collapse: collapse; width: 100%; }
                th, td { border: 1px solid black; padding: 8px; text-align: left; }
                p, li { margin: 0; padding: 0; }
            </style>
            </head><body>`;
        const footer = '</body></html>';
        
        const sourceHTML = header + examContentElement.innerHTML + footer;
        const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
        
        const fileDownload = document.createElement("a");
        document.body.appendChild(fileDownload);
        fileDownload.href = source;
        fileDownload.download = 'de-kiem-tra.doc';
        fileDownload.click();
        document.body.removeChild(fileDownload);
    };

    const InputField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
            {children}
        </div>
    );
    
    const renderContent = () => {
        if (isGenerating && !examHtml) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-center">
                    <svg className="animate-spin h-12 w-12 text-cyan-600 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="text-lg font-semibold text-gray-700">AI đang tạo đề, vui lòng chờ...</p>
                    <p className="text-sm text-gray-500">Nội dung sẽ xuất hiện dần dần.</p>
                </div>
            );
        }
        if (examHtml) {
            return (
                 <div id="exam-content-display" className="prose max-w-none p-2" dangerouslySetInnerHTML={{ __html: examHtml }}></div>
            );
        }
        return (
            <div className="flex items-center justify-center h-full text-center text-gray-500">
                <div className="max-w-md">
                    <h3 className="text-2xl font-bold mb-2">Trình tạo đề kiểm tra</h3>
                    <p>
                      {apiKey
                        ? "Điền các thông số ở cột bên trái và nhấn \"Tạo đề kiểm tra\" để bắt đầu."
                        : "Vui lòng nhập API key của bạn ở góc trên bên phải để sử dụng tính năng này."
                      }
                    </p>
                </div>
            </div>
        );
    };


    return (
        <div className="flex-grow flex flex-col md:flex-row gap-4 lg:gap-8 overflow-hidden h-full p-6">
            {/* Left Panel: Controls */}
            <aside className="w-full md:w-1/3 max-w-md bg-white p-6 rounded-2xl shadow-lg flex flex-col h-full overflow-y-auto">
                <h2 className="text-2xl font-bold text-slate-800 mb-6 border-b-2 border-slate-100 pb-4">Tùy chọn đề kiểm tra</h2>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">1. Chọn phạm vi kiến thức</label>
                        <div className="mt-2 flex flex-wrap gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]">
                            {selectedTopics.map(topic => (
                                <span key={topic.id} className="flex items-center gap-2 bg-indigo-100 text-indigo-800 text-sm font-medium px-2.5 py-1 rounded-full">
                                    {topic.title}
                                    <button 
                                        onClick={() => handleRemoveTopic(topic.id)} 
                                        className="flex-shrink-0 text-indigo-500 hover:text-indigo-700 disabled:opacity-50"
                                        disabled={selectedTopicIds.length <= 1}
                                        aria-label={`Xóa ${topic.title}`}
                                    >
                                        &#x2715;
                                    </button>
                                </span>
                            ))}
                        </div>
                         <div className="mt-2 flex gap-2">
                            <select 
                                value={topicToAdd} 
                                onChange={e => setTopicToAdd(e.target.value)} 
                                className="flex-grow p-2 rounded-lg bg-slate-50 border border-slate-300 min-w-0" // min-w-0 prevents flexbox overflow
                            >
                                <option value="">-- Thêm chủ đề --</option>
                                {unselectedTopics.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                            </select>
                            <button onClick={handleAddTopic} disabled={!topicToAdd} className="flex-shrink-0 px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-700 disabled:bg-gray-300">
                                Thêm
                            </button>
                        </div>
                    </div>

                    <InputField label="2. Thông số đề kiểm tra">
                        <div className="grid grid-cols-2 gap-4">
                            <select value={examType} onChange={e => setExamType(e.target.value)} className="w-full p-2 rounded-lg bg-slate-50 border border-slate-300">
                                <option>Kiểm tra thường xuyên</option>
                                <option>Kiểm tra giữa kỳ</option>
                                <option>Kiểm tra cuối kỳ</option>
                            </select>
                             <select value={semester} onChange={e => setSemester(e.target.value)} className="w-full p-2 rounded-lg bg-slate-50 border border-slate-300">
                                <option>Học kỳ I</option>
                                <option>Học kỳ II</option>
                            </select>
                        </div>
                         <div className="grid grid-cols-2 gap-4 mt-2">
                           <input type="text" value={duration} onChange={e => setDuration(e.target.value)} placeholder="VD: 45 phút" className="w-full p-2 rounded-lg bg-slate-50 border border-slate-300" />
                           <input type="text" value={schoolYear} onChange={e => setSchoolYear(e.target.value)} placeholder="Năm học" className="w-full p-2 rounded-lg bg-slate-50 border border-slate-300" />
                        </div>
                    </InputField>
                    
                    <InputField label="3. Cấu trúc điểm và câu hỏi">
                        <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 space-y-4">
                            {/* Trac nghiem */}
                            <div>
                                <label className="font-semibold text-gray-800">Trắc nghiệm</label>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-1 text-sm items-center">
                                    <span>Số câu:</span>
                                    <input type="number" min="0" value={numMcq} onChange={e => setNumMcq(Number(e.target.value))} className="w-full p-1 rounded border-slate-300" />
                                    <span>Điểm/câu:</span>
                                    <input type="number" step="0.25" min="0" value={scorePerMcq} onChange={e => setScorePerMcq(Number(e.target.value))} className="w-full p-1 rounded border-slate-300" />
                                    <span>Tổng điểm TN:</span>
                                    <span className="font-bold">{totalMcqScore.toFixed(2)}</span>
                                </div>
                            </div>

                            {/* Tu luan */}
                            <div>
                                <label className="font-semibold text-gray-800">Tự luận</label>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-1 text-sm items-center">
                                    <span>Số câu:</span>
                                    <input type="number" min="0" value={numEssay} onChange={e => setNumEssay(Number(e.target.value))} className="w-full p-1 rounded border-slate-300" />
                                    <span>Điểm/câu:</span>
                                    <input type="number" step="0.25" min="0" value={scorePerEssay} onChange={e => setScorePerEssay(Number(e.target.value))} className="w-full p-1 rounded border-slate-300" />
                                    <span>Tổng điểm TL:</span>
                                    <span className="font-bold">{totalEssayScore.toFixed(2)}</span>
                                </div>
                            </div>

                            <hr className="my-2 border-slate-200"/>
                            <div className="flex justify-between items-center font-bold text-base">
                                <span>Tổng điểm đề:</span>
                                <span>{totalScore.toFixed(2)}</span>
                            </div>
                            {totalScore !== 10 && (
                                <p className="text-center text-red-600 font-semibold text-sm mt-2 p-2 bg-red-100 rounded-md">
                                    Lưu ý: Tổng điểm hiện tại là {totalScore.toFixed(2)}, không phải 10.
                                </p>
                            )}
                        </div>
                    </InputField>

                </div>

                <div className="mt-auto pt-6">
                    {!isGenerating ? (
                        <button onClick={handleGenerateExam} disabled={!apiKey} title={!apiKey ? "Vui lòng nhập API key để sử dụng" : ""} className="w-full p-3 rounded-lg bg-indigo-600 text-white font-bold shadow-md hover:bg-indigo-700 transition-all transform hover:scale-105 disabled:bg-gray-400 disabled:cursor-not-allowed">
                            Tạo đề kiểm tra
                        </button>
                    ) : (
                         <button onClick={handleStop} className="w-full p-3 rounded-lg bg-red-600 text-white font-bold shadow-md hover:bg-red-700 transition-all">
                            Dừng tạo
                        </button>
                    )}
                </div>
            </aside>

            {/* Right Panel: Display */}
            <div className="flex-grow flex flex-col rounded-2xl bg-slate-50 shadow-inner overflow-hidden">
                <div className="flex-shrink-0 p-2 border-b border-slate-200 bg-white/50 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-slate-700 px-2">Nội dung đề kiểm tra</h3>
                    <div className="flex items-center gap-2">
                        <button onClick={() => setZoomLevel(z => Math.max(0.5, z - 0.1))} className="p-2 rounded-full hover:bg-slate-200"><MagnifyingGlassMinusIcon className="w-5 h-5"/></button>
                        <span className="text-sm font-semibold text-gray-700 w-14 text-center">{Math.round(zoomLevel * 100)}%</span>
                        <button onClick={() => setZoomLevel(z => Math.min(2, z + 0.1))} className="p-2 rounded-full hover:bg-slate-200"><MagnifyingGlassPlusIcon className="w-5 h-5"/></button>
                        <button onClick={handleDownloadDocx} disabled={!examHtml || isGenerating} className="ml-4 px-4 py-2 bg-cyan-600 text-white font-semibold rounded-lg shadow-sm hover:bg-cyan-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed">
                            Tải về (.doc)
                        </button>
                    </div>
                </div>
                <div className="flex-grow overflow-auto p-4" style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}>
                   {renderContent()}
                </div>
            </div>
        </div>
    );
};

export default ExamGeneratorView;