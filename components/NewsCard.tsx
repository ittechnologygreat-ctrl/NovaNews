
import React from 'react';
import { NewsItem } from '../types';
import { Share2, ExternalLink, Bookmark, BookmarkCheck, Plus } from 'lucide-react';

interface NewsCardProps {
  news: NewsItem;
  isSaved: boolean;
  onToggleSave: (news: NewsItem) => void;
  onFollowSource: (source: string) => void;
}

const NewsCard: React.FC<NewsCardProps> = ({ news, isSaved, onToggleSave, onFollowSource }) => {
  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: news.title,
          text: news.summary,
          url: news.sourceUrl,
        });
      } else {
        // Fallback to copying to clipboard
        await navigator.clipboard.writeText(`${news.title} - ${news.sourceUrl}`);
        alert("Link copied to clipboard!");
      }
    } catch (e) {
      console.error("Sharing failed", e);
    }
  };

  return (
    <article className="flex flex-col h-full group bg-white border border-gray-100 rounded-2xl p-4 hover:shadow-xl hover:border-blue-100 transition-all duration-300">
      <div className="relative aspect-[16/10] rounded-xl overflow-hidden mb-4 bg-gray-50">
        <img 
          src={news.imageUrl} 
          alt={news.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&q=80&w=800&q=60`;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <button 
          onClick={() => onToggleSave(news)}
          className={`absolute top-3 right-3 p-2 rounded-full shadow-lg transition-all active:scale-90 ${
            isSaved ? 'bg-blue-600 text-white' : 'bg-white/90 backdrop-blur text-gray-600 hover:bg-white'
          }`}
          title={isSaved ? "Remove from Saved" : "Save Article"}
        >
          {isSaved ? <BookmarkCheck size={18} className="fill-current" /> : <Bookmark size={18} />}
        </button>
      </div>
      
      <div className="flex flex-col flex-grow">
        <div className="flex items-center justify-between mb-2">
          <button 
            onClick={() => onFollowSource(news.sourceName)}
            className="flex items-center gap-1 group/source overflow-hidden"
          >
            <span className="text-[11px] font-black text-blue-600 uppercase tracking-tight hover:text-blue-800 transition-colors whitespace-nowrap overflow-hidden text-ellipsis">
              {news.sourceName}
            </span>
            <Plus size={10} className="text-blue-300 group-hover/source:text-blue-600 shrink-0" />
          </button>
          <span className="text-[10px] text-gray-400 font-bold whitespace-nowrap ml-2">{news.timestamp}</span>
        </div>
        
        <h3 className="text-md font-bold text-gray-900 leading-snug mb-2 group-hover:text-blue-600 transition-colors line-clamp-2 min-h-[2.5rem]">
          {news.title}
        </h3>

        <p className="text-gray-500 text-xs leading-relaxed line-clamp-3 mb-4 flex-grow">
          {news.summary}
        </p>

        <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-50">
          <a 
            href={news.sourceUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-xs font-black text-gray-900 hover:text-blue-600 flex items-center gap-1 group/link"
          >
            Full Story <ExternalLink size={12} className="group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-transform" />
          </a>
          
          <button 
            onClick={handleShare}
            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
            title="Share News"
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
};

export default NewsCard;
