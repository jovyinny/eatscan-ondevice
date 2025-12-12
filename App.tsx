import React, { useState, useEffect } from "react";
import { AppView } from "./types";
import NavBar from "./components/NavBar";
import Home from "./views/Home";
import ExpiryScanner from "./views/ExpiryScanner";
import WaterAnalyzer from "./views/WaterAnalyzer";
import SmartStorage from "./views/SmartStorage";
import LabelLens from "./views/LabelLens";
import NutritionScanner from "./views/NutritionScanner";
import About from "./views/About";

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.HOME);

  // Theme State Management
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // Check initial state from DOM (set by index.html script)
    if (typeof document !== "undefined") {
      return document.documentElement.classList.contains("dark");
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  // Simple routing logic based on state
  const renderView = () => {
    switch (view) {
      case AppView.EXPIRY:
        return <ExpiryScanner onBack={() => setView(AppView.HOME)} />;
      case AppView.WATER:
        return <WaterAnalyzer onBack={() => setView(AppView.HOME)} />;
      case AppView.STORAGE:
        return <SmartStorage onBack={() => setView(AppView.HOME)} />;
      case AppView.INGREDIENTS:
        return <LabelLens onBack={() => setView(AppView.HOME)} />;
      case AppView.NUTRITION:
        return <NutritionScanner onBack={() => setView(AppView.HOME)} />;
      case AppView.ABOUT:
        return <About onBack={() => setView(AppView.HOME)} />;
      case AppView.HOME:
      default:
        return <Home onChangeView={setView} />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-sans">
      <NavBar
        currentView={view}
        onChangeView={setView}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 md:px-6 md:py-8 lg:px-8">
        {renderView()}
      </main>

      <footer className="text-center text-xs text-slate-400 dark:text-slate-600 py-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 transition-colors">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2025 PureScan. Powered by Gemini AI.</p>
          <p className="mt-1">For informational purposes only. </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
