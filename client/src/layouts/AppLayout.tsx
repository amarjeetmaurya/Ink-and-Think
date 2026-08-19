import React from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { LogOut } from 'lucide-react';
import SkribbleLogo from '../components/common/SkribbleLogo';

export const AppLayout: React.FC = () => {
  const location = useLocation();
  const isGameRoute = location.pathname.startsWith('/game') || location.pathname.startsWith('/draw');

  return (
    <div className="h-dvh max-h-dvh bg-paper-grid text-[#1e1b4b] flex flex-col font-patrick overflow-hidden select-none">
      {/* Hand-Drawn Notebook Header - hidden on smaller screens (<1024px) during active gameplay */}
      <header
        className={`sticky top-0 z-50 bg-[#fffdf7] border-b-4 border-[#1e1b4b] shadow-sketch-sm shrink-0 ${
          isGameRoute ? 'hidden lg:block' : 'block'
        }`}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-12 sm:h-14 lg:h-16 flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 hover:scale-105 transition-transform"
            title="Ink & Think Home">
            <SkribbleLogo textSize={2} />
          </Link>

          {/* Exit Room / Home Button */}
          <Link
            to="/"
            className="btn-sketch bg-rose-500 hover:bg-rose-400 text-white px-3 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-kalam font-bold tracking-wide flex items-center gap-1.5 shadow-sketch-sm rounded-xl"
            title="Leave current room and return to lobby">
            <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Leave Room</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area: Fills viewport height without page scrollbars */}
      <main className="w-full flex-1 flex flex-col p-1.5 sm:p-2.5 lg:p-3 max-w-7xl mx-auto min-h-0 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
