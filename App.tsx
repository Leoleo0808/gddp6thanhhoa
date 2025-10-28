
import React, { useState, useEffect } from 'react';
import type { Section, Topic } from './types';
import LessonsView from './components/LessonsView';
import MindMapView from './components/MindMapView';
import GamesView from './components/GamesView';
import MediaView from './components/MediaView';
import ExamGeneratorView from './components/ExamGeneratorView';
import { TOPICS } from './services/gameDataService';
import { BookOpenIcon, PuzzlePieceIcon, SitemapIcon, PhotoIcon, DocumentTextIcon } from './components/icons';
import StartScreen from './components/StartScreen';
import LoginScreen from './components/LoginScreen';

type Tab = 'lessons' | 'infographic' | 'mindmap' | 'games' | 'exam';

const getFirstSubSectionIdForSection = (section: Section | undefined): string => {
    if (!section) return '';
    if (section.subSections && section.subSections.length > 0) {
        return section.subSections[0].id;
    }
    // A section without subsections is now just a selectable item.
    if (!section.subSections || section.subSections.length === 0) {
      return section.id;
    }
    return '';
};


const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<'start' | 'login' | 'main'>('start');
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<Tab>('lessons');
  
  const firstTopic = TOPICS[0];
  const firstSection = firstTopic?.sections[0];
  const [selectedTopicId, setSelectedTopicId] = useState<string>(firstTopic?.id || '');
  const [selectedSectionId, setSelectedSectionId] = useState<string>(firstSection?.id || '');
  const [selectedSubSectionId, setSelectedSubSectionId] = useState<string>(getFirstSubSectionIdForSection(firstSection));

  const [apiKey, setApiKey] = useState<string>('');
  const [tempApiKey, setTempApiKey] = useState<string>('');
  const [saveStatus, setSaveStatus] = useState<string>('');

  const [pdfLink, setPdfLink] = useState<string>('https://hanhtrangso.nxbgd.vn/sach-dien-tu/tai-lieu-giao-duc-dia-phuong-thanh-hoa-6-10332');
  const [tempPdfLink, setTempPdfLink] = useState<string>('');
  const [pdfLinkSaveStatus, setPdfLinkSaveStatus] = useState<string>('');


  useEffect(() => {
    const savedKey = localStorage.getItem('gemini-api-key');
    if (savedKey) {
      setApiKey(savedKey);
      setTempApiKey(savedKey);
    }
    const savedPdfLink = localStorage.getItem('textbook-pdf-link');
    const defaultLink = 'https://hanhtrangso.nxbgd.vn/sach-dien-tu/tai-lieu-giao-duc-dia-phuong-thanh-hoa-6-10332';
    if (savedPdfLink) {
        setPdfLink(savedPdfLink);
        setTempPdfLink(savedPdfLink);
    } else {
        setPdfLink(defaultLink);
        setTempPdfLink(defaultLink);
    }
  }, []);

  const handleSaveKey = () => {
    localStorage.setItem('gemini-api-key', tempApiKey);
    setApiKey(tempApiKey);
    setSaveStatus('Đã lưu!');
    setTimeout(() => setSaveStatus(''), 2000);
  };

  const handleSavePdfLink = () => {
    localStorage.setItem('textbook-pdf-link', tempPdfLink);
    setPdfLink(tempPdfLink);
    setPdfLinkSaveStatus('Đã lưu!');
    setTimeout(() => setPdfLinkSaveStatus(''), 2000);
  };

  const handleTopicChange = (topicId: string) => {
    const topic = TOPICS.find(t => t.id === topicId);
    const firstSection = topic?.sections[0];
    const firstSubSectionId = getFirstSubSectionIdForSection(firstSection);

    setSelectedTopicId(topicId);
    setSelectedSectionId(firstSection?.id || '');
    setSelectedSubSectionId(firstSubSectionId);
  };

  const handleSectionChange = (sectionId: string) => {
    const topic = TOPICS.find(t => t.id === selectedTopicId);
    const section = topic?.sections.find(s => s.id === sectionId);
    const firstSubSectionId = getFirstSubSectionIdForSection(section);

    setSelectedSectionId(sectionId);
    setSelectedSubSectionId(firstSubSectionId);
  };

  const TabButton: React.FC<{ tabName: Tab; label: string; icon: React.ReactNode }> = ({ tabName, label, icon }) => (
    <button
      onClick={() => setActiveTab(tabName)}
      className={`flex items-center justify-center gap-3 w-1/5 py-4 px-6 text-lg font-bold rounded-t-2xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-slate-800 ${
        activeTab === tabName
          ? 'bg-white text-cyan-700 shadow-lg'
          : 'bg-slate-600 text-slate-200 hover:bg-slate-500'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  if (currentView === 'start') {
    return <StartScreen 
      onStart={() => setCurrentView('main')} 
      onAdminLogin={() => setCurrentView('login')} 
    />;
  }
  
  if (currentView === 'login') {
    return <LoginScreen 
      onLoginSuccess={() => {
        setIsAdmin(true);
        setCurrentView('main');
      }} 
      onBack={() => setCurrentView('start')} 
    />;
  }

  return (
    <div className="h-screen w-screen bg-gradient-to-br from-slate-800 to-slate-700 p-4 lg:p-8 flex flex-col">
      <header className="mb-4 bg-gradient-to-r from-cyan-600 to-blue-700 p-4 rounded-xl shadow-md flex flex-col md:flex-row items-center gap-4">
        <div className="hidden md:block md:flex-1"></div>

        <div className="text-center">
          <h1 className="text-3xl lg:text-4xl font-extrabold text-white">
            PHẦN MỀM HỌC TẬP MÔN GIÁO DỤC ĐỊA PHƯƠNG 6
          </h1>
          <p className="text-sm text-blue-100 mt-1">
            Bản quyền: Nguyễn Cường (Tiktok: giaovientuhocai.1984) Contact for Work: 090605.3993
          </p>
        </div>

        <div className="md:flex-1 flex justify-center md:justify-end w-full md:w-auto">
            <div className="flex-shrink-0 text-white">
                <label htmlFor="api-key-input" className="block text-sm font-medium mb-1 text-center md:text-right">
                    Lấy API key <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener noreferrer" className="underline hover:text-cyan-200 font-bold">tại đây</a>
                </label>
                <div className="flex items-center gap-2">
                    <input 
                        id="api-key-input" 
                        type="password" 
                        value={tempApiKey} 
                        onChange={(e) => setTempApiKey(e.target.value)} 
                        className="px-2 py-1 rounded bg-slate-800 bg-opacity-50 border border-slate-400 text-sm focus:ring-2 focus:ring-cyan-400 focus:outline-none w-64 text-white"
                        placeholder="Dán API key của bạn vào đây"
                    />
                    <button onClick={handleSaveKey} className="px-4 py-1 bg-cyan-500 text-white font-semibold rounded-md hover:bg-cyan-400 transition-colors text-sm shadow-sm">
                        Lưu
                    </button>
                </div>
                {saveStatus && <p className="text-xs text-emerald-300 mt-1 text-right">{saveStatus}</p>}
            </div>
        </div>
      </header>
      
      <div className="flex-grow flex flex-col overflow-hidden">
        <div className="flex">
          {/* Custom Lessons Tab with embedded Link */}
          <div className={`w-1/5 ${activeTab === 'lessons' ? 'bg-white rounded-t-2xl shadow-lg' : ''}`}>
              <button
                onClick={() => setActiveTab('lessons')}
                className={`flex items-center justify-center gap-3 w-full py-4 px-6 text-lg font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-slate-800 ${
                  activeTab === 'lessons'
                    ? 'text-cyan-700'
                    : 'bg-slate-600 text-slate-200 hover:bg-slate-500 rounded-t-2xl'
                }`}
              >
                <BookOpenIcon className="w-7 h-7" />
                <span>Bài học</span>
              </button>
              {activeTab === 'lessons' && (
                <div className="pb-2 px-2 text-center -mt-1 relative">
                  {isAdmin ? (
                    <div className="flex items-center gap-1 justify-center text-xs">
                      <label htmlFor="pdf-link-input" className="font-medium text-gray-700 whitespace-nowrap">Link SGK:</label>
                      <input 
                          id="pdf-link-input" 
                          type="url" 
                          value={tempPdfLink} 
                          onChange={(e) => setTempPdfLink(e.target.value)} 
                          className="px-2 py-1 rounded bg-slate-100 border border-slate-300 focus:ring-2 focus:ring-cyan-400 focus:outline-none w-full"
                          placeholder="Dán link PDF"
                      />
                      <button onClick={handleSavePdfLink} className="px-3 py-1 bg-cyan-500 text-white font-semibold rounded-md hover:bg-cyan-400 shadow-sm whitespace-nowrap">
                          Lưu
                      </button>
                      {pdfLinkSaveStatus && <p className="text-xs text-emerald-600 absolute -bottom-3 left-1/2 -translate-x-1/2 bg-white px-1">{pdfLinkSaveStatus}</p>}
                    </div>
                  ) : (
                    <a 
                        href={pdfLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 font-semibold rounded-full hover:bg-red-200 transition-colors text-sm border border-red-200"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                        </svg>
                        Xem File PDF Sách giáo khoa
                    </a>
                  )}
                </div>
              )}
          </div>

          <TabButton tabName="infographic" label="Infographic" icon={<PhotoIcon className="w-7 h-7" />} />
          <TabButton tabName="mindmap" label="Sơ đồ tư duy" icon={<SitemapIcon className="w-7 h-7" />} />
          <TabButton tabName="games" label="Trò chơi" icon={<PuzzlePieceIcon className="w-7 h-7" />} />
          <TabButton tabName="exam" label="Tạo đề KT" icon={<DocumentTextIcon className="w-7 h-7" />} />
        </div>
        
        <main className={`flex-grow flex overflow-hidden bg-white rounded-b-2xl shadow-lg ${
            activeTab !== 'lessons' ? 'rounded-tl-2xl' : ''
          } ${
            activeTab !== 'exam' ? 'rounded-tr-2xl' : ''
          }`}>
          {activeTab === 'lessons' && <LessonsView 
            topics={TOPICS}
            selectedTopicId={selectedTopicId}
            onTopicChange={handleTopicChange}
            selectedSectionId={selectedSectionId}
            onSectionChange={handleSectionChange}
            selectedSubSectionId={selectedSubSectionId}
            onSubSectionChange={setSelectedSubSectionId}
            apiKey={apiKey}
          />}
          {activeTab === 'infographic' && <MediaView 
            isAdmin={isAdmin}
            topics={TOPICS}
            selectedTopicId={selectedTopicId}
            onTopicChange={handleTopicChange}
            selectedSectionId={selectedSectionId}
            onSectionChange={handleSectionChange}
            selectedSubSectionId={selectedSubSectionId}
            onSubSectionChange={setSelectedSubSectionId}
          />}
          {activeTab === 'mindmap' && <MindMapView 
            topics={TOPICS}
            selectedTopicId={selectedTopicId}
            onTopicChange={handleTopicChange}
            selectedSectionId={selectedSectionId}
            onSectionChange={handleSectionChange}
            selectedSubSectionId={selectedSubSectionId}
            onSubSectionChange={setSelectedSubSectionId}
            apiKey={apiKey}
          />}
          {activeTab === 'games' && <GamesView apiKey={apiKey} />}
          {activeTab === 'exam' && <ExamGeneratorView apiKey={apiKey} />}
        </main>
      </div>
    </div>
  );
}

export default App;