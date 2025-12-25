import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  MessageSquare, 
  Search, 
  Menu, 
  X, 
  Send, 
  BrainCircuit, 
  Sparkles,
  ChevronRight,
  Monitor,
  Hash
} from 'lucide-react';
import { COURSE_CONTENT } from './constants';
import { Chapter, ChatMessage, ComicState, MindMapState, LoadingState } from './types';
import { chatWithAI, generateComic, generateMindMapData } from './services/gemini';
import MarkdownView from './components/MarkdownView';
import MindMap from './components/MindMap';

// Helper to extract H2 headers for TOC
const getSubChapters = (markdown: string) => {
  const lines = markdown.split('\n');
  return lines
    .filter(line => line.trim().startsWith('## '))
    .map(line => line.replace(/^##\s+/, '').trim());
};

const App: React.FC = () => {
  const [activeChapter, setActiveChapter] = useState<Chapter>(COURSE_CONTENT[0]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // AI Chat State
  const [chatOpen, setChatOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: '你好！我是 NetWiz，你的 AI 学习助手。', timestamp: Date.now() }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Feature State
  const [comicState, setComicState] = useState<ComicState>({ status: LoadingState.IDLE });
  const [mindMapState, setMindMapState] = useState<MindMapState>({ status: LoadingState.IDLE });

  // Effects
  useEffect(() => {
    setComicState({ status: LoadingState.IDLE });
    setMessages([
      { id: Date.now().toString(), role: 'model', text: `欢迎学习 ${activeChapter.title}。我是您的 AI 助教，有任何问题请随时问我！`, timestamp: Date.now() }
    ]);
    loadMindMap(activeChapter);
  }, [activeChapter]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value.toLowerCase());
  };

  const filteredChapters = COURSE_CONTENT.filter(c => 
    c.title.toLowerCase().includes(searchQuery) || 
    c.keywords.some(k => k.includes(searchQuery))
  );

  const sendMessage = async () => {
    if (!inputMessage.trim() || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: inputMessage,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsChatLoading(true);

    try {
      const responseText = await chatWithAI(activeChapter.content, userMsg.text, messages);
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText || "服务繁忙，请稍后再试。",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "网络连接异常，请检查您的 API Key 或网络状态。",
        timestamp: Date.now()
      }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleGenerateComic = async (topic: string) => {
    setComicState({ status: LoadingState.LOADING });
    try {
      const imageUrl = await generateComic(topic, activeChapter.description);
      setComicState({ status: LoadingState.SUCCESS, imageUrl });
    } catch (e) {
      setComicState({ status: LoadingState.ERROR, error: "漫画生成失败，请重试。" });
    }
  };

  const loadMindMap = async (chapter: Chapter) => {
    setMindMapState({ status: LoadingState.LOADING });
    try {
      const data = await generateMindMapData(chapter.title, chapter.content);
      setMindMapState({ status: LoadingState.SUCCESS, data });
    } catch (e) {
      setMindMapState({ status: LoadingState.ERROR });
    }
  };

  const scrollToSubChapter = (subTitle: string) => {
    // We added IDs to H2s in MarkdownView same as the text content
    const element = document.getElementById(subTitle);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      // Close sidebar on mobile
      if (window.innerWidth < 1024) setSidebarOpen(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      
      {/* Sidebar */}
      <div 
        className={`${sidebarOpen ? 'w-80' : 'w-12 bg-slate-800 hover:bg-slate-700'} 
        bg-slate-900 text-slate-100 flex-shrink-0 transition-all duration-300 flex flex-col relative border-r border-slate-700 z-20 shadow-xl`}
      >
        {!sidebarOpen && (
           <div 
             onClick={() => setSidebarOpen(true)}
             className="h-full w-full flex flex-col items-center pt-6 gap-4 cursor-pointer group"
             title="展开目录"
           >
             <div className="p-2 rounded-full bg-slate-800 group-hover:bg-blue-600 transition-colors">
                <ChevronRight size={20} className="text-slate-400 group-hover:text-white" />
             </div>
             <div style={{ writingMode: 'vertical-rl' }} className="text-xs text-slate-400 tracking-widest group-hover:text-white font-medium select-none">
                课程目录
             </div>
           </div>
        )}

        <div className={`${sidebarOpen ? 'opacity-100 visible' : 'opacity-0 invisible absolute w-0'} transition-opacity duration-200 flex flex-col h-full overflow-hidden`}>
            <div className="p-4 border-b border-slate-700 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2 font-bold text-lg text-blue-400">
                <Monitor size={24} />
                <span className="truncate">NetWiz</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="text-slate-400 hover:text-white transition-colors p-1 hover:bg-slate-800 rounded">
                <X size={20} />
              </button>
            </div>

            <div className="p-4 flex-shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                <input 
                  type="text" 
                  placeholder="搜索知识点..." 
                  value={searchQuery}
                  onChange={handleSearch}
                  className="w-full bg-slate-800 text-slate-200 pl-9 pr-4 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-500"
                />
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto px-2 pb-4 scrollbar-thin scrollbar-thumb-slate-700">
              <ul className="space-y-2">
                {filteredChapters.map(chapter => {
                  const isActive = activeChapter.id === chapter.id;
                  const subChapters = getSubChapters(chapter.content);
                  
                  return (
                    <li key={chapter.id}>
                      <button
                        onClick={() => {
                          setActiveChapter(chapter);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-lg transition-colors group ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-md' 
                            : 'hover:bg-slate-800 text-slate-300'
                        }`}
                      >
                        <BookOpen size={16} className={`flex-shrink-0 ${isActive ? 'text-blue-200' : 'text-slate-500 group-hover:text-slate-300'}`} />
                        <div className="flex-1 text-left truncate leading-tight font-medium">{chapter.title}</div>
                        {isActive && <ChevronRight size={14} className="text-blue-200 rotate-90 transition-transform" />}
                      </button>
                      
                      {/* Sub-chapters List */}
                      {isActive && subChapters.length > 0 && (
                        <div className="ml-4 pl-4 border-l border-slate-700 mt-1 space-y-1 py-1 animate-fadeIn">
                          {subChapters.map((sub, idx) => (
                            <button
                              key={idx}
                              onClick={(e) => {
                                e.stopPropagation();
                                scrollToSubChapter(sub);
                              }}
                              className="w-full text-left text-xs text-slate-400 hover:text-blue-300 py-1.5 px-2 rounded hover:bg-slate-800/50 truncate flex items-center gap-2 transition-colors"
                            >
                              <Hash size={10} className="opacity-50" />
                              {sub}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
            
            <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center flex-shrink-0">
              v2.0.0 | Powered by Gemini
            </div>
        </div>
      </div>

      {/* Main Area */}
      <div className="flex-1 flex flex-col h-full min-w-0 relative bg-slate-50">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10 flex-shrink-0">
          <div className="flex items-center gap-4 min-w-0">
             <button 
              onClick={() => setSidebarOpen(!sidebarOpen)} 
              className={`p-2 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors ${sidebarOpen ? 'bg-slate-50' : ''}`}
            >
              <Menu size={20} />
            </button>
            <h2 className="text-lg font-semibold text-slate-800 truncate">
              {activeChapter.title}
            </h2>
          </div>
          <button 
            onClick={() => setChatOpen(!chatOpen)}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm ${
              chatOpen ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-200' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Sparkles size={16} className={chatOpen ? "fill-current" : ""} />
            <span className="hidden sm:inline">AI 助教</span>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-8 scroll-smooth">
          <div className="max-w-5xl mx-auto space-y-8 pb-32">
            <div className="bg-white rounded-2xl shadow-sm p-8 sm:p-10 border border-slate-100">
              <MarkdownView 
                content={activeChapter.content} 
                title={activeChapter.title}
                onAskAI={(q) => {
                   if (!chatOpen) setChatOpen(true);
                   setInputMessage(q);
                }} 
                onGenerateComic={handleGenerateComic}
              />
            </div>

            {/* Comic Panel */}
            {comicState.status !== LoadingState.IDLE && (
              <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl p-6 border border-purple-100 shadow-lg">
                <div className="flex items-center gap-2 mb-4 text-purple-800 font-bold border-b border-purple-100 pb-2">
                  <Sparkles size={20} className="text-purple-600" />
                  <h3>AI 漫画图解 (简体中文版)</h3>
                </div>
                {comicState.status === LoadingState.LOADING && (
                  <div className="h-64 flex flex-col items-center justify-center text-purple-400 animate-pulse bg-white/50 rounded-xl">
                    <div className="text-4xl animate-bounce mb-2">🎨</div>
                    <p>AI 正在努力绘制中文漫画...</p>
                  </div>
                )}
                {comicState.status === LoadingState.SUCCESS && comicState.imageUrl && (
                   <img src={comicState.imageUrl} alt="AI Comic" className="w-full h-auto rounded-lg shadow-md border-4 border-white" />
                )}
                {comicState.status === LoadingState.ERROR && (
                  <div className="p-4 text-red-500 bg-red-50 rounded-lg text-center">{comicState.error}</div>
                )}
              </div>
            )}

            {/* Mind Map Panel */}
            <div className="space-y-4">
               <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-700 flex items-center gap-2">
                    <BrainCircuit size={20} className="text-blue-600"/>
                    知识脉络
                  </h3>
                  <button onClick={() => loadMindMap(activeChapter)} className="text-xs font-medium text-blue-600 hover:underline">
                    刷新导图
                  </button>
               </div>
               
               {mindMapState.status === LoadingState.SUCCESS && mindMapState.data ? (
                  <MindMap data={mindMapState.data} />
               ) : mindMapState.status === LoadingState.LOADING ? (
                 <div className="h-64 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-200">
                   <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mr-3"></div>
                   构建知识导图中...
                 </div>
               ) : (
                 <div className="h-32 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                   导图加载失败或尚未生成
                 </div>
               )}
            </div>
          </div>
        </main>
      </div>

      {/* Chat Panel */}
      <div className={`${chatOpen ? 'w-full sm:w-96 translate-x-0' : 'w-0 translate-x-full'} bg-white border-l border-slate-200 flex-shrink-0 transition-all duration-300 absolute right-0 top-0 bottom-0 z-30 shadow-2xl flex flex-col`}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white flex-shrink-0">
          <div className="flex items-center gap-2 text-slate-800 font-bold">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            NetWiz 助教
          </div>
          <button onClick={() => setChatOpen(false)} className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 scrollbar-thin">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm leading-relaxed ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-slate-700 border border-slate-200 rounded-bl-none'}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {isChatLoading && (
            <div className="flex justify-start"><div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-sm flex gap-1"><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75"></span><span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></span></div></div>
          )}
          <div ref={chatEndRef} />
        </div>
        <div className="p-4 bg-white border-t border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-4 py-2 border border-slate-200 focus-within:ring-2 focus-within:ring-blue-500 focus-within:bg-white transition-all shadow-inner">
            <input type="text" value={inputMessage} onChange={(e) => setInputMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMessage()} placeholder="输入你的问题..." className="flex-1 bg-transparent border-none outline-none text-sm text-slate-800 placeholder-slate-400" disabled={isChatLoading} />
            <button onClick={sendMessage} disabled={!inputMessage.trim() || isChatLoading} className="text-blue-600 hover:text-blue-700 disabled:opacity-50"><Send size={18} /></button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
