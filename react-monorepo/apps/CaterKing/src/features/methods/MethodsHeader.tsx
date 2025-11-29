import { Plus, Search } from 'lucide-react';
import React from 'react';

interface MethodsHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onCreateClick: () => void;
}

export const MethodsHeader: React.FC<MethodsHeaderProps> = ({
  searchQuery,
  onSearchChange,
  onCreateClick,
}) => {
  return (
    <div className="space-y-8">
      {/* Header and Search */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Cooking Methods</h2>
          <p className="text-gray-600">
            Document techniques, procedures, and training material.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCreateClick}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transform hover:scale-105 transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Method
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={event => onSearchChange(event.target.value)}
          placeholder="Search methods..."
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>
    </div>
  );
};

