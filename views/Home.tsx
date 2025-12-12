import React, { useState, useEffect } from "react";
import { AppView } from "../types";

interface HomeProps {
  onChangeView: (view: AppView) => void;
}

const Home: React.FC<HomeProps> = ({ onChangeView }) => {
  const [activeDemo, setActiveDemo] = useState<
    "expiry" | "water" | "storage" | "ingredients" | "nutrition"
  >("expiry");

  // --- Expiry Demo Animation State ---
  const [expiryPhase, setExpiryPhase] = useState<
    "scanning" | "transfer" | "result"
  >("scanning");
  const [expiryScenario, setExpiryScenario] = useState<"safe" | "expired">(
    "safe",
  );

  // --- Storage Demo Animation State ---
  const [storagePhase, setStoragePhase] = useState<
    "scanning" | "analyzing" | "result"
  >("scanning");

  // --- Ingredients Demo Animation State ---
  const [ingredientsPhase, setIngredientsPhase] = useState<
    "scanning" | "detected" | "result"
  >("scanning");

  // --- Nutrition Demo Animation State ---
  const [nutritionPhase, setNutritionPhase] = useState<
    "scanning" | "calculating" | "result"
  >("scanning");

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    // Reset phases when switching tabs
    if (activeDemo !== "expiry") setExpiryPhase("scanning");
    if (activeDemo !== "storage") setStoragePhase("scanning");
    if (activeDemo !== "ingredients") setIngredientsPhase("scanning");
    if (activeDemo !== "nutrition") setNutritionPhase("scanning");

    if (activeDemo === "expiry") {
      if (expiryPhase === "scanning") {
        timeout = setTimeout(() => setExpiryPhase("transfer"), 2000);
      } else if (expiryPhase === "transfer") {
        timeout = setTimeout(() => setExpiryPhase("result"), 600);
      } else if (expiryPhase === "result") {
        timeout = setTimeout(() => {
          setExpiryScenario((prev) => (prev === "safe" ? "expired" : "safe"));
          setExpiryPhase("scanning");
        }, 4000);
      }
    } else if (activeDemo === "storage") {
      if (storagePhase === "scanning") {
        timeout = setTimeout(() => setStoragePhase("analyzing"), 2000);
      } else if (storagePhase === "analyzing") {
        timeout = setTimeout(() => setStoragePhase("result"), 1500);
      } else if (storagePhase === "result") {
        timeout = setTimeout(() => setStoragePhase("scanning"), 5000);
      }
    } else if (activeDemo === "ingredients") {
      if (ingredientsPhase === "scanning") {
        timeout = setTimeout(() => setIngredientsPhase("detected"), 2000);
      } else if (ingredientsPhase === "detected") {
        timeout = setTimeout(() => setIngredientsPhase("result"), 1000);
      } else if (ingredientsPhase === "result") {
        timeout = setTimeout(() => setIngredientsPhase("scanning"), 4500);
      }
    } else if (activeDemo === "nutrition") {
      if (nutritionPhase === "scanning") {
        timeout = setTimeout(() => setNutritionPhase("calculating"), 2000);
      } else if (nutritionPhase === "calculating") {
        timeout = setTimeout(() => setNutritionPhase("result"), 1500);
      } else if (nutritionPhase === "result") {
        timeout = setTimeout(() => setNutritionPhase("scanning"), 5000);
      }
    }

    return () => clearTimeout(timeout);
  }, [
    expiryPhase,
    activeDemo,
    storagePhase,
    ingredientsPhase,
    nutritionPhase,
    expiryScenario,
  ]);

  // Calculate dynamic demo date based on scenario
  const today = new Date();
  const demoDate = new Date(today);

  if (expiryScenario === "safe") {
    demoDate.setMonth(today.getMonth() + 3); // +3 months
  } else {
    demoDate.setDate(today.getDate() - 14); // -14 days
  }

  const day = demoDate.getDate().toString().padStart(2, "0");
  const month = (demoDate.getMonth() + 1).toString().padStart(2, "0");
  const yearShort = demoDate.getFullYear().toString().slice(-2);

  // formatted as DD MM YY (Dot Matrix style)
  const dotMatrixDate = `${day} ${month} ${yearShort}`;

  // formatted for human readable display
  const displayDate = demoDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  // Approx days calculation
  const diffTime = demoDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const demoStyles = `
    @keyframes scan-vertical {
      0% { top: 0%; opacity: 0; }
      10% { opacity: 1; }
      90% { opacity: 1; }
      100% { top: 100%; opacity: 0; }
    }
    .animate-scan {
      animation: scan-vertical 2s linear infinite;
    }
    .paused-scan {
       animation-play-state: paused;
       opacity: 0;
    }
    @keyframes grow-bar {
       from { width: 0%; }
       to { width: var(--target-width); }
    }
  `;

  return (
    <div className="flex flex-col gap-12 pb-10 animate-in fade-in duration-700 w-full">
      <style>{demoStyles}</style>

      {/* Hero Section */}
      <section className="text-center pt-8 px-2 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold tracking-widest text-slate-600 dark:text-slate-300 uppercase mb-6 transition-colors">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          Computer Vision Powered Food Security
        </div>
        <h1 className="text-4xl md:text-5xl lg:text-7xl font-black text-slate-900 dark:text-white mb-6 leading-tight tracking-tight transition-colors">
          Know What You <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-blue-600 dark:from-green-400 dark:to-blue-400">
            Consume
          </span>
        </h1>
        <p className="text-slate-500 dark:text-slate-400 text-lg md:text-xl leading-relaxed max-w-xl mx-auto transition-colors">
          Instantly decode cryptic expiration dates, verify water quality, check
          ingredients, and estimate nutrition using advanced computer vision.
        </p>
      </section>

      {/* Main Actions - Flexible Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full max-w-7xl mx-auto">
        {/* Expiry Card */}
        <button
          onClick={() => onChangeView(AppView.EXPIRY)}
          className="group relative overflow-hidden p-8 rounded-[2rem] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white shadow-sm dark:shadow-md active:scale-95 hover:scale-[1.01] transition-all duration-300 text-left h-full"
        >
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-48 h-48 bg-green-500 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"></div>

          <div className="relative z-10 flex flex-col h-full justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-green-50 dark:bg-green-500/10 rounded-lg backdrop-blur-md">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="w-6 h-6 text-green-600 dark:text-green-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <span className="font-bold text-green-600 dark:text-green-400 tracking-wider text-xs uppercase">
                  Food Safety
                </span>
              </div>
              <h2 className="text-2xl font-bold mb-2">Expiry Scan</h2>
              <p className="text-slate-500 dark:text-slate-400 text-base font-medium">
                Decode "BB" & "MFG" dates.
              </p>
            </div>

            <div className="flex justify-end">
              <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-slate-700 flex items-center justify-center group-hover:bg-slate-100 dark:group-hover:bg-slate-600 transition-colors">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-6 h-6 text-slate-400"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </button>

        {/* Water Card */}
        <button
          onClick={() => onChangeView(AppView.WATER)}
          className="group relative overflow-hidden p-8 rounded-[2rem] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white shadow-sm dark:shadow-md active:scale-95 hover:scale-[1.01] transition-all duration-300 text-left h-full"
        >
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-48 h-48 bg-blue-500 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"></div>

          <div className="relative z-10 flex flex-col h-full justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-lg">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="w-6 h-6 text-blue-500 dark:text-blue-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 2.25c-5.385 5.965-9 10.974-9 15.012a9 9 0 1018 0c0-4.038-3.615-9.047-9-15.012z"
                    />
                  </svg>
                </div>
                <span className="font-bold text-blue-500 dark:text-blue-400 tracking-wider text-xs uppercase">
                  Hydration
                </span>
              </div>
              <h2 className="text-2xl font-bold mb-2">Water pH</h2>
              <p className="text-slate-500 dark:text-slate-400 text-base font-medium">
                Verify Alkaline claims.
              </p>
            </div>
            <div className="flex justify-end">
              <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-slate-700 flex items-center justify-center group-hover:bg-slate-100 dark:group-hover:bg-slate-600 transition-colors">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-6 h-6 text-slate-400"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </button>

        {/* FreshKeeper (Storage) Card */}
        <button
          onClick={() => onChangeView(AppView.STORAGE)}
          className="group relative overflow-hidden p-8 rounded-[2rem] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white shadow-sm dark:shadow-md active:scale-95 hover:scale-[1.01] transition-all duration-300 text-left h-full"
        >
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-48 h-48 bg-purple-500 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"></div>

          <div className="relative z-10 flex flex-col h-full justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-purple-50 dark:bg-purple-500/10 rounded-lg">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="w-6 h-6 text-purple-600 dark:text-purple-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
                    />
                  </svg>
                </div>
                <span className="font-bold text-purple-600 dark:text-purple-400 tracking-wider text-xs uppercase">
                  Waste
                </span>
              </div>
              <h2 className="text-2xl font-bold mb-2">Smart Storage</h2>
              <p className="text-slate-500 dark:text-slate-400 text-base font-medium">
                Extend food life.
              </p>
            </div>
            <div className="flex justify-end">
              <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-slate-700 flex items-center justify-center group-hover:bg-slate-100 dark:group-hover:bg-slate-600 transition-colors">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-6 h-6 text-slate-400"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </button>

        {/* Label Lens (Ingredients) Card */}
        <button
          onClick={() => onChangeView(AppView.INGREDIENTS)}
          className="group relative overflow-hidden p-8 rounded-[2rem] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white shadow-sm dark:shadow-md active:scale-95 hover:scale-[1.01] transition-all duration-300 text-left h-full"
        >
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-48 h-48 bg-teal-500 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"></div>

          <div className="relative z-10 flex flex-col h-full justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-teal-50 dark:bg-teal-500/10 rounded-lg">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="w-6 h-6 text-teal-600 dark:text-teal-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  </svg>
                </div>
                <span className="font-bold text-teal-600 dark:text-teal-400 tracking-wider text-xs uppercase">
                  Diet Check
                </span>
              </div>
              <h2 className="text-2xl font-bold mb-2">Label Lens</h2>
              <p className="text-slate-500 dark:text-slate-400 text-base font-medium">
                Hidden allergens.
              </p>
            </div>
            <div className="flex justify-end">
              <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-slate-700 flex items-center justify-center group-hover:bg-slate-100 dark:group-hover:bg-slate-600 transition-colors">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-6 h-6 text-slate-400"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </button>

        {/* MacroLens (Nutrition) Card */}
        <button
          onClick={() => onChangeView(AppView.NUTRITION)}
          className="group relative overflow-hidden p-8 rounded-[2rem] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white shadow-sm dark:shadow-md active:scale-95 hover:scale-[1.01] transition-all duration-300 text-left h-full md:col-span-2 xl:col-span-1"
        >
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-48 h-48 bg-amber-500 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"></div>

          <div className="relative z-10 flex flex-col h-full justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-amber-50 dark:bg-amber-500/10 rounded-lg">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="w-6 h-6 text-amber-600 dark:text-amber-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M10.5 6a7.5 7.5 0 107.5 7.5h-7.5V6z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M13.5 10.5H21A7.5 7.5 0 0013.5 3v7.5z"
                    />
                  </svg>
                </div>
                <span className="font-bold text-amber-600 dark:text-amber-400 tracking-wider text-xs uppercase">
                  Health
                </span>
              </div>
              <h2 className="text-2xl font-bold mb-2">MacroLens</h2>
              <p className="text-slate-500 dark:text-slate-400 text-base font-medium">
                Scan meals for instant nutrition estimation.
              </p>
            </div>
            <div className="flex justify-end">
              <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-slate-700 flex items-center justify-center group-hover:bg-slate-100 dark:group-hover:bg-slate-600 transition-colors">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-6 h-6 text-slate-400"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 4.5l7.5 7.5-7.5 7.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        </button>
      </section>

      {/* Demo Section - Full Width */}
      <section className="space-y-4 w-full">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between px-2 gap-4">
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xl shrink-0">
            See It In Action
          </h3>
          <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 no-scrollbar snap-x">
            <button
              onClick={() => setActiveDemo("expiry")}
              className={`snap-start shrink-0 px-4 py-2 text-sm font-bold rounded-full border transition-all ${
                activeDemo === "expiry"
                  ? "bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 shadow-sm ring-1 ring-green-500/20"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              Expiry
            </button>
            <button
              onClick={() => setActiveDemo("water")}
              className={`snap-start shrink-0 px-4 py-2 text-sm font-bold rounded-full border transition-all ${
                activeDemo === "water"
                  ? "bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 shadow-sm ring-1 ring-blue-500/20"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              Water
            </button>
            <button
              onClick={() => setActiveDemo("storage")}
              className={`snap-start shrink-0 px-4 py-2 text-sm font-bold rounded-full border transition-all ${
                activeDemo === "storage"
                  ? "bg-purple-100 dark:bg-purple-900/30 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-400 shadow-sm ring-1 ring-purple-500/20"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              Storage
            </button>
            <button
              onClick={() => setActiveDemo("ingredients")}
              className={`snap-start shrink-0 px-4 py-2 text-sm font-bold rounded-full border transition-all ${
                activeDemo === "ingredients"
                  ? "bg-teal-100 dark:bg-teal-900/30 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-400 shadow-sm ring-1 ring-teal-500/20"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              Ingredients
            </button>
            <button
              onClick={() => setActiveDemo("nutrition")}
              className={`snap-start shrink-0 px-4 py-2 text-sm font-bold rounded-full border transition-all ${
                activeDemo === "nutrition"
                  ? "bg-amber-100 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 shadow-sm ring-1 ring-amber-500/20"
                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              Nutrition
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden relative transition-colors min-h-[520px] md:min-h-0 md:h-auto">
          {activeDemo === "expiry" && (
            <div className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-12 justify-center">
              <div className="relative w-64 h-80 bg-slate-100 dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden shadow-inner flex items-center justify-center">
                <div className="absolute inset-x-0 top-0 h-1 bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.6)] z-10 animate-scan"></div>

                <div className="text-center opacity-40">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-24 w-24 mx-auto text-slate-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                    />
                  </svg>
                  <p className="mt-2 text-xs font-mono">PRODUCT_ID_8842</p>

                  {/* Simulated Dot Matrix Text */}
                  <div className="mt-8 transform -rotate-2">
                    <p className="font-mono text-sm tracking-widest text-slate-600 dark:text-slate-500">
                      BB {dotMatrixDate}
                    </p>
                    <p className="font-mono text-xs tracking-widest text-slate-400">
                      L89 22:10
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 max-w-sm space-y-6">
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-xl transition-all duration-500 ${expiryPhase === "scanning" ? "bg-green-500 text-white scale-110 shadow-lg shadow-green-500/30" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h4
                      className={`font-bold transition-colors ${expiryPhase === "scanning" ? "text-green-600 dark:text-green-400" : "text-slate-400 dark:text-slate-600"}`}
                    >
                      1. Smart Scan
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Detects date codes (MFG, EXP, BB) even on curved or
                      damaged surfaces.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-xl transition-all duration-500 ${expiryPhase === "transfer" ? "bg-green-500 text-white scale-110 shadow-lg shadow-green-500/30" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h4
                      className={`font-bold transition-colors ${expiryPhase === "transfer" ? "text-green-600 dark:text-green-400" : "text-slate-400 dark:text-slate-600"}`}
                    >
                      2. ML Analysis
                    </h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Gemini Flash interprets ambiguous formats (e.g. DD/MM vs
                      MM/DD) instantly.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-xl transition-all duration-500 ${expiryPhase === "result" ? "bg-green-500 text-white scale-110 shadow-lg shadow-green-500/30" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h4
                      className={`font-bold transition-colors ${expiryPhase === "result" ? "text-green-600 dark:text-green-400" : "text-slate-400 dark:text-slate-600"}`}
                    >
                      3. Verdict
                    </h4>
                    {expiryPhase === "result" && (
                      <div
                        className={`mt-2 p-3 rounded-xl border animate-in zoom-in ${
                          expiryScenario === "safe"
                            ? "bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800"
                            : "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800"
                        }`}
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span
                            className={`font-black uppercase text-sm ${expiryScenario === "safe" ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"}`}
                          >
                            {expiryScenario === "safe"
                              ? "Safe to Eat"
                              : "Expired"}
                          </span>
                          <span className="text-xs font-mono opacity-70">
                            {displayDate}
                          </span>
                        </div>
                        <p className="text-xs opacity-80">
                          {expiryScenario === "safe"
                            ? `Good for another ~${diffDays} days.`
                            : `Expired ${Math.abs(diffDays)} days ago.`}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDemo === "water" && (
            <div className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-12 justify-center">
              <div className="relative w-40 h-80 bg-blue-50 dark:bg-slate-900 rounded-full border-4 border-blue-100 dark:border-slate-700 overflow-hidden shadow-inner flex items-end justify-center group">
                {/* Water Level */}
                <div className="absolute inset-x-0 bottom-0 bg-blue-500/50 h-[70%] w-full animate-pulse"></div>
                <div className="absolute inset-x-0 bottom-0 bg-blue-400/30 h-[75%] w-full animate-bounce duration-[3000ms]"></div>

                {/* Label on Bottle */}
                <div className="absolute top-1/3 inset-x-4 bg-white/90 dark:bg-slate-800/90 p-2 text-center rounded shadow-sm rotate-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Brand X
                  </p>
                  <p className="text-xl font-black text-blue-600">pH 9.5</p>
                  <p className="text-[8px] text-slate-500">Alkaline Water</p>
                </div>

                {/* Bubbles */}
                <div className="absolute bottom-4 left-4 w-2 h-2 bg-white/50 rounded-full animate-ping"></div>
                <div className="absolute bottom-10 right-6 w-1 h-1 bg-white/50 rounded-full animate-ping delay-700"></div>
              </div>

              <div className="flex-1 max-w-sm space-y-4">
                <h3 className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                  pH Verification Engine
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  We extract the{" "}
                  <span className="font-bold text-blue-600">ingredients</span>{" "}
                  (Bicarbonates, Magnesium, Citric Acid) and run a chemical
                  simulation to verify the claimed pH.
                </p>

                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Label Claim:</span>
                    <span className="font-bold text-blue-600">
                      9.5 (Alkaline)
                    </span>
                  </div>
                  <div className="h-px bg-slate-200 dark:bg-slate-700"></div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">
                      Ingredients Analysis:
                    </span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      No Bicarbonates found
                    </span>
                  </div>
                  <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-100 dark:border-red-900/30">
                    <p className="text-xs font-bold text-red-600 dark:text-red-400 uppercase mb-1">
                      Discrepancy Detected
                    </p>
                    <p className="text-xs text-red-700 dark:text-red-300">
                      Calculated pH is ~7.0 (Neutral). The 9.5 claim is likely
                      marketing hype without mineral backing.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDemo === "storage" && (
            <div className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-12 justify-center">
              <div className="relative w-64 h-80 bg-slate-100 dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden shadow-inner p-4 grid grid-cols-2 gap-2 content-start">
                {/* Items */}
                {["🍎", "🍌", "🥔", "🧅"].map((icon, i) => (
                  <div
                    key={i}
                    className="bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-4xl shadow-sm h-24 relative group"
                  >
                    {icon}
                    {/* Simulated AI Bounding Box & Tip */}
                    {storagePhase !== "scanning" && (
                      <div className="absolute inset-0 border-2 border-purple-500/50 rounded-xl animate-pulse">
                        {storagePhase === "result" && (
                          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-purple-600 text-white text-[8px] px-2 py-0.5 rounded-full whitespace-nowrap z-10 animate-in zoom-in">
                            {i === 0
                              ? "Keep Cool"
                              : i === 1
                                ? "Release Gas"
                                : i === 2
                                  ? "Dark Place"
                                  : "Dry Place"}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex-1 max-w-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">
                    Scientific Storage
                  </h3>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-6">
                  Stop guessing. We identify each item and provide tailored
                  advice to maximize shelf life (e.g. "Separate onions from
                  potatoes").
                </p>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🍌</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        Bananas
                      </span>
                    </div>
                    <span className="text-xs font-bold text-purple-600 bg-purple-50 dark:bg-purple-900/30 dark:text-purple-300 px-2 py-1 rounded">
                      Counter (Alone)
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">🥬</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        Lettuce
                      </span>
                    </div>
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-1 rounded">
                      Fridge (Crisper)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDemo === "ingredients" && (
            <div className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-12 justify-center">
              <div className="relative w-64 h-80 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-700 shadow-sm p-6 overflow-hidden">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-2 border-b border-slate-100 dark:border-slate-700 pb-2">
                  Ingredients:
                </h4>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 font-mono">
                  Water, Corn Syrup, Hydrogenated Vegetable Oil,{" "}
                  <span
                    className={`transition-colors duration-500 ${ingredientsPhase !== "scanning" ? "bg-red-100 text-red-700 font-bold px-1 rounded" : ""}`}
                  >
                    Red 40
                  </span>
                  ,{" "}
                  <span
                    className={`transition-colors duration-500 ${ingredientsPhase !== "scanning" ? "bg-orange-100 text-orange-700 font-bold px-1 rounded" : ""}`}
                  >
                    High Fructose Corn Syrup
                  </span>
                  , Natural Flavors,{" "}
                  <span
                    className={`transition-colors duration-500 ${ingredientsPhase !== "scanning" ? "bg-red-100 text-red-700 font-bold px-1 rounded" : ""}`}
                  >
                    Potassium Bromate
                  </span>
                  .
                </p>

                {/* Scanning Line */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 bg-teal-500 shadow-[0_0_15px_rgba(20,184,166,0.6)] ${ingredientsPhase === "scanning" ? "animate-scan" : "paused-scan"}`}
                ></div>
              </div>

              <div className="flex-1 max-w-sm">
                <h3 className="text-2xl font-bold text-teal-800 dark:text-teal-400 mb-4">
                  Hidden Hazards
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mb-6">
                  Set your preferences (Vegan, Gluten-Free, Clean Label) and
                  we'll instantly flag problematic ingredients that are trying
                  to hide.
                </p>

                <div
                  className={`transition-all duration-700 ${ingredientsPhase === "result" ? "opacity-100 translate-y-0" : "opacity-50 translate-y-4"}`}
                >
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 text-red-600"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="font-bold text-red-700 dark:text-red-300 uppercase text-sm">
                        Verdict: Unsafe
                      </span>
                    </div>
                    <ul className="text-xs space-y-1 text-red-600 dark:text-red-300/80 pl-7 list-disc">
                      <li>Red 40 (Artificial Dye)</li>
                      <li>Potassium Bromate (Banned Additive)</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDemo === "nutrition" && (
            <div className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-12 justify-center">
              <div className="relative w-64 h-64">
                {/* Central Calorie Count */}
                <div className="absolute inset-0 flex items-center justify-center flex-col z-10">
                  <span className="text-4xl font-black text-slate-800 dark:text-slate-100">
                    {nutritionPhase === "result" ? "640" : "---"}
                  </span>
                  <span className="text-xs uppercase font-bold text-slate-400">
                    kcal
                  </span>
                </div>

                {/* Rings */}
                <svg
                  viewBox="0 0 100 100"
                  className="w-full h-full transform -rotate-90"
                >
                  {/* Track */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="8"
                    className="dark:stroke-slate-700"
                  />

                  {/* Value (Animated) */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="8"
                    strokeDasharray="251.2"
                    strokeDashoffset={
                      nutritionPhase === "result" ? "60" : "251.2"
                    }
                    strokeLinecap="round"
                    className="transition-all duration-[1500ms] ease-out"
                  />
                </svg>

                {/* Floating Labels */}
                <div
                  className={`absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg transition-all duration-700 delay-100 ${nutritionPhase === "result" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
                >
                  32g Protein
                </div>
                <div
                  className={`absolute bottom-4 left-0 bg-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg transition-all duration-700 delay-300 ${nutritionPhase === "result" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
                >
                  45g Carbs
                </div>
              </div>

              <div className="flex-1 max-w-sm space-y-6">
                <div>
                  <h3 className="text-2xl font-bold text-amber-700 dark:text-amber-400 mb-2">
                    MacroLens
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400">
                    No barcodes? No problem. We estimate portion sizes and
                    nutritional density from a single photo.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-xs text-slate-400 font-bold uppercase mb-1">
                      Health Score
                    </p>
                    <div className="flex items-end gap-1">
                      <span className="text-3xl font-black text-green-500">
                        {nutritionPhase === "result" ? "8.2" : "-"}
                      </span>
                      <span className="text-sm font-bold text-slate-400 mb-1">
                        /10
                      </span>
                    </div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-xs text-slate-400 font-bold uppercase mb-1">
                      Est. Weight
                    </p>
                    <span className="text-3xl font-black text-slate-700 dark:text-slate-300">
                      {nutritionPhase === "result" ? "450g" : "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;
