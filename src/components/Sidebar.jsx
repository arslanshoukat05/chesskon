import React from 'react';
import { BookOpen, Scissors, Castle } from 'lucide-react';

const Sidebar = () => {
    return (
        <aside className="w-64 bg-gray-800 text-gray-300 flex flex-col min-h-screen border-r border-gray-700">
            <div className="p-6 border-b border-gray-700">
                <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                    ♟️ ChessBrain
                </h1>
            </div>

            <nav className="flex-1 px-4 py-6 space-y-2">
                <a href="#" className="flex items-center gap-3 px-4 py-3 bg-blue-600/20 text-blue-400 rounded-lg transition-colors border border-blue-500/20">
                    <BookOpen size={20} />
                    <span className="font-medium">Openings</span>
                </a>
                <a href="#" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-700/50 rounded-lg transition-colors text-gray-400 hover:text-white">
                    <Scissors size={20} />
                    <span className="font-medium">Midgame Tactics</span>
                </a>
                <a href="#" className="flex items-center gap-3 px-4 py-3 hover:bg-gray-700/50 rounded-lg transition-colors text-gray-400 hover:text-white">
                    <Castle size={20} />
                    <span className="font-medium">Endgames</span>
                </a>
            </nav>

            <div className="p-4 border-t border-gray-700">
                <div className="flex items-center gap-3 px-4 py-2">
                    <div className="w-8 h-8 bg-gradient-to-tr from-blue-500 to-purple-500 rounded-full"></div>
                    <div>
                        <p className="text-sm font-medium text-white">Grandmaster</p>
                        <p className="text-xs text-gray-500">Rating: 1200</p>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
