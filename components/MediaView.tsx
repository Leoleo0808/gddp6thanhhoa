import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Topic, Section, SubSection } from '../types';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

// Helper to parse various URL formats and return the correct embed source
const parseUrl = (url: string): { type: 'image' | 'video' | 'iframe'; source: string } | null => {
    try {
        // Ensure it's a valid URL structure before regex processing
        new URL(url);

        // YouTube
        const ytRegex = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const ytMatch = url.match(ytRegex);
        if (ytMatch && ytMatch[2].length === 11) {
            return { type: 'iframe', source: `https://www.youtube.com/embed/${ytMatch[2]}` };
        }

        // TikTok
        const tiktokRegex = /tiktok\.com\/.*\/video\/(\d+)/;
        const tiktokMatch = url.match(tiktokRegex);
        if (tiktokMatch && tiktokMatch[1]) {
            return { type: 'iframe', source: `https://www.tiktok.com/embed/v2/${tiktokMatch[1]}` };
        }

        // Facebook Video
        const fbRegex = /(?:https?:\/\/)?(?:www\.)?facebook\.com\/(?:watch\/?\?v=|(?:[^\/]+\/)?videos?\/|photo\.php\?v=)(\d+)/;
        if (fbRegex.test(url)) {
            return { type: 'iframe', source: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=0&width=560` };
        }

        // Google Drive
        const gdriveRegex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
        const gdriveMatch = url.match(gdriveRegex);
        if (gdriveMatch && gdriveMatch[1]) {
            return { type: 'iframe', source: `https://drive.google.com/file/d/${gdriveMatch[1]}/preview` };
        }

        // Direct Image links
        const imageExtensions = /\.(jpeg|jpg|gif|png|webp|svg)(\?.*)?$/i;
        if (imageExtensions.test(url)) {
            return { type: 'image', source: url };
        }

        // Direct Video links
        const videoExtensions = /\.(mp4|webm|ogg)(\?.*)?$/i;
        if (videoExtensions.test(url)) {
            return { type: 'video', source: url };
        }

    } catch (error) {
        // Not a valid URL
        return null;
    }

    return null; // URL didn't match any known patterns
};


interface MediaViewProps {
  topics: Topic[];
  selectedTopicId: string;
  onTopicChange: (id: string) => void;
  selectedSectionId: string;
  onSectionChange: (id: string) => void;
  selectedSubSectionId: string;
  onSubSectionChange: (id: string) => void;
  isAdmin: boolean;
}

type MediaItem = { type: 'image' | 'video' | 'iframe'; source: string };

const MediaView: React.FC<MediaViewProps> = ({ topics, selectedTopicId, onTopicChange, selectedSectionId, onSectionChange, selectedSubSectionId, onSubSectionChange, isAdmin }) => {
    const [mediaList, setMediaList] = useState<MediaItem[]>([]);
    const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
    const [urlInput, setUrlInput] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const isInitialMount = useRef(true);

    const selectedTopic = useMemo(() => topics.find(t => t.id === selectedTopicId), [topics, selectedTopicId]);
    const selectedSection = useMemo(() => selectedTopic?.sections.find(s => s.id === selectedSectionId), [selectedTopic, selectedSectionId]);
    const allSubSections = useMemo(() => {
        if (!selectedSection) return [];
        if (selectedSection.subSections && selectedSection.subSections.length > 0) {
            return selectedSection.subSections;
        }
        // For sections without subsections, treat the section itself as the selectable item.
        return [{ id: selectedSection.id, title: "Nội dung chính" }];
    }, [selectedSection]);
    const currentSubSection = useMemo(() => allSubSections.find(ss => ss.id === selectedSubSectionId), [allSubSections, selectedSubSectionId]);

    const getStorageKey = (): string | null => {
        if (!selectedTopicId || !selectedSectionId || !selectedSubSectionId) return null;
        return `media-list-${selectedTopicId}-${selectedSectionId}-${selectedSubSectionId}`;
    };
    
    // Effect for LOADING media from localStorage when selection changes
    useEffect(() => {
        const key = getStorageKey();
        setMediaList([]);
        setCurrentMediaIndex(0);
        setStatusMessage('');
        isInitialMount.current = true; // Flag to prevent immediate save on load
        if (key) {
            try {
                const savedMediaJson = localStorage.getItem(key);
                if (savedMediaJson) {
                    const savedList = JSON.parse(savedMediaJson);
                    if (Array.isArray(savedList)) {
                        setMediaList(savedList);
                    }
                }
            } catch (error) {
                console.error("Failed to load media from localStorage:", error);
                localStorage.removeItem(key);
            }
        }
    }, [selectedTopicId, selectedSectionId, selectedSubSectionId]);

    // Effect for SAVING media to localStorage when mediaList changes
    useEffect(() => {
        if (!isAdmin || isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }
        const key = getStorageKey();
        if (!key) return;
        try {
            if (mediaList.length > 0) {
                localStorage.setItem(key, JSON.stringify(mediaList));
            } else {
                localStorage.removeItem(key);
            }
        } catch (error) {
            setStatusMessage('Lỗi: Không thể tự động lưu.');
        }
    }, [mediaList, isAdmin]);


    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const fileType = file.type.split('/')[0];
        if (fileType !== 'image' && fileType !== 'video') {
            setStatusMessage('Tệp không hợp lệ. Vui lòng chọn ảnh hoặc video.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const result = e.target?.result as string;
            const newMedia: MediaItem = { type: fileType as 'image' | 'video', source: result };
            setMediaList(prev => {
                const newList = [...prev, newMedia];
                setCurrentMediaIndex(newList.length - 1);
                return newList;
            });
            setStatusMessage('Đã thêm tệp thành công.');
            setTimeout(() => setStatusMessage(''), 2000);
        };
        reader.onerror = () => setStatusMessage('Đã xảy ra lỗi khi đọc tệp.');
        reader.readAsDataURL(file);
        event.target.value = '';
    };

    const handleUrlSubmit = () => {
        const parsedResult = parseUrl(urlInput.trim());
        if (parsedResult) {
            setMediaList(prev => {
                const newList = [...prev, parsedResult];
                setCurrentMediaIndex(newList.length - 1);
                return newList;
            });
            setUrlInput('');
            setStatusMessage('Đã thêm link thành công.');
            setTimeout(() => setStatusMessage(''), 2000);
        } else {
            setStatusMessage('Link không hợp lệ hoặc không được hỗ trợ.');
        }
    };

    const handleRemoveCurrent = () => {
        if (mediaList.length === 0) return;
        const newList = mediaList.filter((_, index) => index !== currentMediaIndex);
        setMediaList(newList);
        setCurrentMediaIndex(prev => Math.min(prev, newList.length > 0 ? newList.length - 1 : 0));
        setStatusMessage('Đã xóa mục hiện tại.');
        setTimeout(() => setStatusMessage(''), 2000);
    };
    
    const handleClearAll = () => {
        setMediaList([]);
        setCurrentMediaIndex(0);
        setStatusMessage('Đã xóa tất cả nội dung.');
        setTimeout(() => setStatusMessage(''), 2000);
    }

    const handlePrev = () => setCurrentMediaIndex(prev => (prev - 1 + mediaList.length) % mediaList.length);
    const handleNext = () => setCurrentMediaIndex(prev => (prev + 1) % mediaList.length);

    const renderMedia = () => {
        const currentMedia = mediaList[currentMediaIndex];
        if (!currentMedia) return null;

        switch (currentMedia.type) {
            case 'image':
                return <img src={currentMedia.source} alt="Nội dung đã tải lên" className="max-w-full max-h-full rounded-lg shadow-lg object-contain" />;
            case 'video':
                return <video src={currentMedia.source} controls className="max-w-full max-h-full rounded-lg shadow-lg" />;
            case 'iframe':
                return (
                    <div className="w-full h-full aspect-video max-w-4xl bg-black rounded-lg">
                        <iframe
                            src={currentMedia.source}
                            title="Embedded content"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="w-full h-full rounded-lg shadow-lg"
                        ></iframe>
                    </div>
                );
            default: return null;
        }
    };
    
    const EmptyState = () => (
        <div className="text-center text-gray-500 p-8 w-full">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-20 w-20 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="mt-4 text-xl font-semibold">
                {isAdmin ? "Chưa có nội dung cho mục này" : "Không có phương tiện nào được thêm cho mục này"}
            </p>
             {isAdmin && <p>Sử dụng bảng điều khiển bên cạnh để thêm nội dung.</p>}
        </div>
    )

    const isContentSelected = !!currentSubSection;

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
            
            {/* Main Content Area */}
            <div className={`flex-grow flex flex-col md:flex-row gap-6 lg:gap-8 overflow-hidden transition-opacity ${!isContentSelected && 'opacity-50 pointer-events-none'}`}>
                {/* Left Panel: Controls */}
                {isAdmin && (
                    <div className="w-full md:w-96 flex-shrink-0 flex flex-col gap-6">
                        <div className="bg-white p-6 rounded-xl shadow-md space-y-4">
                            <h3 className="text-lg font-bold text-gray-800">Tải lên từ máy tính</h3>
                            <p className="text-sm text-gray-500">Chọn một tệp ảnh hoặc video để hiển thị.</p>
                            <input type="file" accept="image/*,video/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                disabled={!isContentSelected}
                                className="w-full px-4 py-3 bg-cyan-500 text-white font-bold rounded-lg hover:bg-cyan-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                                Chọn Ảnh/Video...
                            </button>
                        </div>

                        <div className="bg-white p-6 rounded-xl shadow-md space-y-4">
                            <h3 className="text-lg font-bold text-gray-800">Dán link đa phương tiện</h3>
                            <div className="flex gap-2">
                                <input
                                    id="media-url" type="text" value={urlInput}
                                    onChange={(e) => setUrlInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleUrlSubmit()}
                                    placeholder="Dán link YouTube, Facebook, TikTok..."
                                    disabled={!isContentSelected}
                                    className="flex-grow p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100"
                                />
                                <button
                                    onClick={handleUrlSubmit}
                                    disabled={!isContentSelected || !urlInput}
                                    className="px-4 py-2 bg-indigo-500 text-white font-bold rounded-lg hover:bg-indigo-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                                >
                                    Thêm
                                </button>
                            </div>
                        </div>
                        
                        <div className="mt-auto bg-white p-4 rounded-xl shadow-md">
                            <div className="flex flex-col sm:flex-row gap-4">
                                <button
                                    onClick={handleRemoveCurrent}
                                    disabled={mediaList.length === 0 || !isContentSelected}
                                    className="flex-1 px-4 py-3 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                                >
                                    Xóa mục này
                                </button>
                                <button
                                    onClick={handleClearAll}
                                    disabled={mediaList.length === 0 || !isContentSelected}
                                    className="flex-1 px-4 py-3 bg-gray-500 text-white font-bold rounded-lg hover:bg-gray-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                                >
                                    Xóa tất cả
                                </button>
                            </div>
                            {statusMessage && (
                                <p className="text-center text-sm font-semibold text-gray-600 mt-3">{statusMessage}</p>
                            )}
                        </div>
                    </div>
                )}

                {/* Right Panel: Media Display */}
                <div className="flex-grow flex flex-col bg-slate-50 rounded-xl shadow-inner overflow-hidden">
                    <div className="p-4 text-center border-b border-slate-200 bg-white/50">
                        <h2 className="text-xl font-bold text-gray-800 truncate">
                            Thư viện cho: <span className="text-cyan-700">{currentSubSection?.title || "..."}</span>
                        </h2>
                    </div>
                    <div className="flex-grow flex items-center justify-center p-4 min-h-0 relative">
                        {mediaList.length > 0 ? renderMedia() : <EmptyState />}
                        {mediaList.length > 1 && (
                            <>
                                <button
                                    onClick={handlePrev}
                                    aria-label="Previous media"
                                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 text-white p-2 rounded-full hover:bg-black/60 transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-cyan-500 z-10"
                                >
                                    <ChevronLeftIcon className="w-6 h-6" />
                                </button>
                                <button
                                    onClick={handleNext}
                                    aria-label="Next media"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 text-white p-2 rounded-full hover:bg-black/60 transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-cyan-500 z-10"
                                >
                                    <ChevronRightIcon className="w-6 h-6" />
                                </button>
                                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/60 text-white text-sm px-3 py-1 rounded-full z-10">
                                    {currentMediaIndex + 1} / {mediaList.length}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MediaView;