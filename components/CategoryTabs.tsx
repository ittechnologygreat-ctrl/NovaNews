
import React from 'react';
import { NewsCategory } from '../types';

interface CategoryTabsProps {
  activeCategory: NewsCategory;
  onSelect: (category: NewsCategory) => void;
}

const CategoryTabs: React.FC<CategoryTabsProps> = ({ activeCategory, onSelect }) => {
  const categories = Object.values(NewsCategory);

  return (
    <div className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-slate-200 overflow-x-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-8 py-4 min-w-max">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => onSelect(cat)}
              className={`text-sm font-medium transition-colors duration-200 capitalize ${
                activeCategory === cat
                  ? 'text-blue-600 border-b-2 border-blue-600 pb-1'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CategoryTabs;
