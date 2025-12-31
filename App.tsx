
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { NewsItem, NewsCategory } from './types';
import { fetchNews, fetchBreakingNews } from './services/newsService';
import CategoryTabs from './components/CategoryTabs';
import NewsCard from './components/NewsCard';
import { Newspaper, RefreshCw, AlertCircle, Search, Globe, Bookmark, Star, MapPin, X, Calendar, Bell, BellOff } from 'lucide-react';

const App: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<NewsCategory | string>(NewsCategory.LATEST);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [savedNews, setSavedNews] = useState<NewsItem[]>(() => {
    try {
      const saved = localStorage.getItem('nova_saved_news');
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });
  const [followedTopics, setFollowedTopics] = useState<string[]>(() => {
    try {
      const followed = localStorage.getItem('nova_followed');
      return followed ? JSON.parse(followed) : [];
    } catch (e) { return []; }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<string | undefined>(undefined);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    return localStorage.getItem('nova_notifications') === 'true' && Notification.permission === 'granted';
  });

  const lastNotifiedTitle = useRef<string | null>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('nova_saved_news', JSON.stringify(savedNews));
  }, [savedNews]);

  useEffect(() => {
    localStorage.setItem('nova_followed', JSON.stringify(followedTopics));
  }, [followedTopics]);

  useEffect(() => {
    localStorage.setItem('nova_notifications', notificationsEnabled.toString());
  }, [notificationsEnabled]);

  // Geolocation
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation(`${position.coords.latitude}, ${position.coords.longitude}`);
        },
        () => console.warn("Location access denied.")
      );
    }
  }, []);

  const loadNews = useCallback(async (cat: NewsCategory | string, isSearch: boolean = false) => {
    if (cat === NewsCategory.SAVED) return;

    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchNews({ 
        category: cat, 
        location: cat === NewsCategory.FOR_YOU ? userLocation : undefined,
        isSearch 
      });
      setNews(data);
    } catch (err) {
      setError("News feed currently unavailable. Please check your network.");
    } finally {
      setIsLoading(false);
    }
  }, [userLocation]);

  useEffect(() => {
    if (activeCategory !== NewsCategory.SAVED) {
      loadNews(activeCategory);
    }
  }, [activeCategory, loadNews]);

  useEffect(() => {
    if (activeCategory === NewsCategory.SAVED) {
      setNews(savedNews);
      setIsLoading(false);
    }
  }, [savedNews, activeCategory]);

  // Push Notification Logic
  const checkBreakingNews = useCallback(async () => {
    if (!notificationsEnabled || followedTopics.length === 0) return;
    
    // Check for breaking news in followed topics or top categories
    const topicsToCheck = followedTopics.length > 0 ? followedTopics : ['Global Breaking News'];
    const breaking = await fetchBreakingNews(topicsToCheck);
    
    if (breaking && breaking.title !== lastNotifiedTitle.current) {
      lastNotifiedTitle.current = breaking.title;
      new Notification(`Breaking: ${breaking.source}`, {
        body: breaking.title,
        icon: '/favicon.ico' // In a real app this would be a high-res icon
      }).onclick = () => {
        window.open(breaking.url, '_blank');
      };
    }
  }, [notificationsEnabled, followedTopics]);

  useEffect(() => {
    // Initial check after 30s, then every 5 minutes
    const initialTimer = setTimeout(checkBreakingNews, 30000);
    const interval = setInterval(checkBreakingNews, 300000); 
    
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [checkBreakingNews]);

  const toggleNotifications = async () => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
    } else {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
        new Notification("NovaNews Alerts Active", {
          body: "You'll receive notifications for major breaking news in your followed topics.",
        });
      } else {
        alert("Please enable notification permissions in your browser settings to use this feature.");
      }
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setActiveCategory(searchQuery);
  };

  const toggleSave = (item: NewsItem) => {
    setSavedNews(prev => {
      const exists = prev.find(n => n.sourceUrl === item.sourceUrl);
      if (exists) {
        return prev.filter(n => n.sourceUrl !== item.sourceUrl);
      }
      return [{ ...item, isSaved: true }, ...prev];
    });
  };

  const followTopic = (topic: string) => {
    if (!followedTopics.includes(topic)) {
      setFollowedTopics(prev => [...prev, topic]);
    }
  };

  const unFollowTopic = (topic: string) => {
    setFollowedTopics(prev => prev.filter(t => t !== topic));
  };

  const clearSearch = () => {
    setSearchQuery('');
    setActiveCategory(NewsCategory.LATEST);
  };

  const isCurrentSearchHistorical = useMemo(() => {
    return /\b(19|20)\d{2}\b/.test(searchQuery) || /\b(yesterday|last week|month|year)\b/i.test(searchQuery);
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between py-4 gap-4">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveCategory(NewsCategory.LATEST)}>
              <div className="bg-blue-600 p-1.5 rounded-lg">
                <Newspaper className="text-white" size={24} />
              </div>
              <h1 className="text-xl font-black tracking-tight text-gray-900">NovaNews</h1>
            </div>

            <form onSubmit={handleSearch} className="relative flex-grow max-w-xl group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-500" size={18} />
              <input 
                type="text"
                placeholder="Search topics, specific dates (e.g. 2021), or locations"
                className="w-full bg-gray-100 border-2 border-transparent rounded-xl py-2.5 pl-10 pr-10 text-sm focus:bg-white focus:border-blue-500 transition-all outline-none"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button type="button" onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X size={18} />
                </button>
              )}
            </form>

            <div className="flex items-center gap-2">
              <button 
                onClick={toggleNotifications}
                className={`p-2.5 rounded-xl transition-all ${notificationsEnabled ? 'bg-amber-50 text-amber-600' : 'text-gray-400 hover:bg-gray-100'}`}
                title={notificationsEnabled ? "Disable Alerts" : "Enable Breaking News Alerts"}
              >
                {notificationsEnabled ? <Bell size={20} className="fill-amber-600" /> : <BellOff size={20} />}
              </button>
              
              <button 
                onClick={() => setActiveCategory(NewsCategory.SAVED)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-bold text-sm ${activeCategory === NewsCategory.SAVED ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                <Bookmark size={18} className={activeCategory === NewsCategory.SAVED ? 'fill-white' : ''} />
                <span className="hidden sm:inline">Saved</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <CategoryTabs 
        activeCategory={activeCategory as NewsCategory} 
        onSelect={(cat) => {
          setSearchQuery('');
          setActiveCategory(cat);
        }} 
      />

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <div className="flex flex-wrap items-center gap-3 mb-8">
          {followedTopics.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-xs font-bold text-gray-400 uppercase whitespace-nowrap">Followed:</span>
              {followedTopics.map(topic => (
                <button 
                  key={topic}
                  onClick={() => {
                    setSearchQuery(topic);
                    setActiveCategory(topic);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 bg-white border border-gray-200 rounded-full text-xs font-semibold hover:border-blue-300 hover:text-blue-600 transition-all shadow-sm"
                >
                  <Star size={12} className="text-amber-400 fill-amber-400" />
                  {topic}
                  <X size={12} className="ml-1 text-gray-300 hover:text-red-500" onClick={(e) => { e.stopPropagation(); unFollowTopic(topic); }} />
                </button>
              ))}
            </div>
          )}
          
          {isCurrentSearchHistorical && (
            <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-xs font-bold">
              <Calendar size={12} />
              Historical Search Active
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-black capitalize tracking-tight flex items-center gap-2">
              {activeCategory === NewsCategory.SAVED ? "Saved Library" : activeCategory}
              {activeCategory === NewsCategory.SAVED && <span className="text-gray-400 text-lg font-medium">({news.length})</span>}
            </h2>
          </div>
          
          {activeCategory !== NewsCategory.SAVED && (
            <button 
              onClick={() => loadNews(activeCategory)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-50"
              disabled={isLoading}
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin text-blue-600' : ''} />
              Refresh
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white border border-gray-100 rounded-2xl p-4">
                <div className="aspect-[16/10] bg-gray-100 rounded-xl mb-4" />
                <div className="h-4 bg-gray-100 rounded w-full mb-2" />
                <div className="h-4 bg-gray-100 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="py-24 text-center max-w-md mx-auto">
            <AlertCircle size={48} className="text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">Network Error</h3>
            <p className="text-gray-500 mb-6">{error}</p>
            <button onClick={() => loadNews(activeCategory)} className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl">Retry</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {news.map((item) => (
              <NewsCard 
                key={item.id} 
                news={item} 
                isSaved={!!savedNews.find(s => s.sourceUrl === item.sourceUrl)}
                onToggleSave={toggleSave}
                onFollowSource={followTopic}
              />
            ))}
            {news.length === 0 && (
              <div className="col-span-full py-32 text-center bg-white rounded-3xl border border-dashed border-gray-200">
                <div className="mb-4 text-gray-300 flex justify-center">
                  {activeCategory === NewsCategory.SAVED ? <Bookmark size={48} /> : <Search size={48} />}
                </div>
                <h3 className="text-lg font-bold text-gray-800">
                  {activeCategory === NewsCategory.SAVED ? "No saved articles" : "No results found"}
                </h3>
                <p className="text-gray-500 text-sm mt-2">
                  {activeCategory === NewsCategory.SAVED ? "Saved stories appear here." : "Try searching for a different topic or year."}
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-gray-100 py-10 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">NovaNews Global Intelligence</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
