import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { HelpCircle, Image as ImageIcon } from 'lucide-react';

interface MarkdownViewProps {
  content: string;
  onAskAI: (text: string) => void;
  onGenerateComic: (topic: string) => void;
  title: string;
}

const MarkdownView: React.FC<MarkdownViewProps> = ({ content, onAskAI, onGenerateComic, title }) => {
  return (
    <div className="prose prose-slate max-w-none">
      <div className="flex justify-between items-center mb-8 border-b border-slate-200 pb-4">
        <h1 className="text-3xl font-bold text-slate-900 m-0">{title}</h1>
        <button 
          onClick={() => onGenerateComic(title)}
          className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg hover:shadow-lg hover:opacity-90 transition text-sm font-medium"
        >
          <ImageIcon size={18} />
          <span>生成本章漫画</span>
        </button>
      </div>

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({node, children, ...props}) => {
             // We handle main title manually above, but if md has H1, render it as H2 style
             return <h2 className="text-2xl font-bold mt-8 mb-4 text-slate-900" {...props}>{children}</h2>
          },
          h2: ({node, children, ...props}) => {
            const text = String(children);
            const id = text; // Simple ID generation
            return (
              <div id={id} className="group flex items-center gap-2 mt-10 mb-4 border-b border-slate-200 pb-2 scroll-mt-24">
                <div className="flex-1">
                   <h2 className="text-xl font-bold text-slate-800 m-0" {...props}>{children}</h2>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        onClick={() => onAskAI(`请详细解释一下 "${text}" 这个概念，举个生活中的例子。`)}
                        className="text-blue-500 hover:text-blue-700 bg-blue-50 p-1.5 rounded-full"
                        title="向 AI 提问"
                    >
                        <HelpCircle size={18} />
                    </button>
                </div>
              </div>
            );
          },
          h3: ({node, children, ...props}) => (
            <h3 className="text-lg font-semibold mt-6 mb-3 text-slate-700" {...props}>{children}</h3>
          ),
          p: ({node, children, ...props}) => (
            <p className="mb-4 leading-7 text-slate-600" {...props}>{children}</p>
          ),
          ul: ({node, children, ...props}) => (
            <ul className="list-disc list-outside ml-6 mb-4 text-slate-600 space-y-1" {...props}>{children}</ul>
          ),
          ol: ({node, children, ...props}) => (
            <ol className="list-decimal list-outside ml-6 mb-4 text-slate-600 space-y-1" {...props}>{children}</ol>
          ),
          li: ({node, children, ...props}) => (
            <li className="pl-1" {...props}>{children}</li>
          ),
          a: ({node, children, ...props}) => (
            <a className="text-blue-600 hover:underline cursor-pointer" {...props}>{children}</a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownView;
