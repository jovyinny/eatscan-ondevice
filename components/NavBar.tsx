import React from "react";
import { AppView } from "../types";

interface NavBarProps {
  currentView: AppView;
  onChangeView: (view: AppView) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

const NavBar: React.FC<NavBarProps> = ({
  currentView,
  onChangeView,
  isDarkMode,
  onToggleTheme,
}) => {
  const isHome = currentView === AppView.HOME;

  return (
    <nav className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 shadow-sm transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 py-3 md:px-6 lg:px-8 flex items-center justify-between h-16">
        <div className="flex items-center">
          {!isHome && (
            <button
              onClick={() => onChangeView(AppView.HOME)}
              className="mr-3 p-2 -ml-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors group"
              aria-label="Back"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.5}
                stroke="currentColor"
                className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 19.5L8.25 12l7.5-7.5"
                />
              </svg>
            </button>
          )}

          <div
            className="flex items-center gap-2 cursor-pointer select-none"
            onClick={() => onChangeView(AppView.HOME)}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-white font-bold shadow-sm">
              P
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-800 dark:text-white">
              PureScan
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => onChangeView(AppView.ABOUT)}
            className={`text-sm font-medium transition-colors ${currentView === AppView.ABOUT ? "text-primary-600 dark:text-primary-400" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"}`}
          >
            About
          </button>

          <div className="w-px h-4 bg-slate-200 dark:bg-slate-700"></div>

          <button
            onClick={onToggleTheme}
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors focus:outline-none"
            aria-label="Toggle Dark Mode"
          >
            {isDarkMode ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;
