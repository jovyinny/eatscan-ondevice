import React from "react";

interface AboutProps {
  onBack: () => void;
}

const About: React.FC<AboutProps> = ({ onBack }) => {
  const animationStyles = `
    /* Horizontal Movement (Desktop) */
    @keyframes moveHorz {
      0% { left: 0%; opacity: 0; transform: translateY(-50%) scale(0.5); }
      5% { opacity: 1; transform: translateY(-50%) scale(1); }
      95% { opacity: 1; transform: translateY(-50%) scale(1); }
      100% { left: 100%; opacity: 0; transform: translateY(-50%) scale(0.5); }
    }

    /* Vertical Movement (Mobile) */
    @keyframes moveVert {
      0% { top: 0%; opacity: 0; transform: translateX(-50%) scale(0.5); }
      5% { opacity: 1; transform: translateX(-50%) scale(1); }
      95% { opacity: 1; transform: translateX(-50%) scale(1); }
      100% { top: 100%; opacity: 0; transform: translateX(-50%) scale(0.5); }
    }

    .animate-travel-x { animation: moveHorz 8s linear infinite; }
    .animate-travel-y { animation: moveVert 8s linear infinite; }

    /* --- TRAVELER TRANSFORMATIONS --- */
    @keyframes traveler_phase_1 {
      0%, 28% { opacity: 1; transform: scale(1); }
      33%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes traveler_phase_2 {
      0%, 28% { opacity: 0; transform: scale(0.5); }
      33%, 61% { opacity: 1; transform: scale(1); }
      66%, 100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes traveler_phase_3 {
      0%, 61% { opacity: 0; transform: scale(0.5); }
      66%, 95% { opacity: 1; transform: scale(1); }
      100% { opacity: 0; transform: scale(0.5); }
    }

    .travel-icon-1 { animation: traveler_phase_1 8s linear infinite; }
    .travel-icon-2 { animation: traveler_phase_2 8s linear infinite; }
    .travel-icon-3 { animation: traveler_phase_3 8s linear infinite; }

    /* --- STEP STATE COLORS --- */
    /*
       Sequence:
       1. Inactive (Gray)
       2. Active (Green, Scale Up)
       3. Passed (Blue, Scale Normal)
    */

    /* STEP 1: CAPTURE */
    @keyframes activate_step_1 {
      0%, 8% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; } /* Inactive */
      10%, 22% { opacity: 1; color: #22c55e; transform: scale(1.1); border-color: #22c55e; } /* Active (Green) */
      25%, 95% { opacity: 1; color: #3b82f6; transform: scale(1); border-color: #3b82f6; } /* Passed (Blue) */
      98%, 100% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; } /* Reset */
    }

    /* STEP 2: VISION */
    @keyframes activate_step_2 {
      0%, 30% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; }
      32%, 45% { opacity: 1; color: #22c55e; transform: scale(1.1); border-color: #22c55e; }
      48%, 95% { opacity: 1; color: #3b82f6; transform: scale(1); border-color: #3b82f6; }
      98%, 100% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; }
    }

    /* STEP 3: LOGIC */
    @keyframes activate_step_3 {
      0%, 55% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; }
      58%, 70% { opacity: 1; color: #22c55e; transform: scale(1.1); border-color: #22c55e; }
      73%, 95% { opacity: 1; color: #3b82f6; transform: scale(1); border-color: #3b82f6; }
      98%, 100% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; }
    }

    /* STEP 4: RESULT */
    @keyframes activate_step_4 {
      0%, 80% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; }
      83%, 94% { opacity: 1; color: #22c55e; transform: scale(1.1); border-color: #22c55e; }
      96%, 98% { opacity: 1; color: #3b82f6; transform: scale(1); border-color: #3b82f6; }
      100% { opacity: 0.5; color: #94a3b8; transform: scale(1); border-color: #e2e8f0; }
    }

    /* --- DARK MODE OVERRIDES --- */

    @keyframes activate_step_1_dark {
      0%, 8% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
      10%, 22% { opacity: 1; color: #4ade80; transform: scale(1.1); border-color: #4ade80; }
      25%, 95% { opacity: 1; color: #60a5fa; transform: scale(1); border-color: #60a5fa; }
      98%, 100% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
    }

    @keyframes activate_step_2_dark {
      0%, 30% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
      32%, 45% { opacity: 1; color: #4ade80; transform: scale(1.1); border-color: #4ade80; }
      48%, 95% { opacity: 1; color: #60a5fa; transform: scale(1); border-color: #60a5fa; }
      98%, 100% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
    }

    @keyframes activate_step_3_dark {
      0%, 55% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
      58%, 70% { opacity: 1; color: #4ade80; transform: scale(1.1); border-color: #4ade80; }
      73%, 95% { opacity: 1; color: #60a5fa; transform: scale(1); border-color: #60a5fa; }
      98%, 100% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
    }

    @keyframes activate_step_4_dark {
      0%, 80% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
      83%, 94% { opacity: 1; color: #4ade80; transform: scale(1.1); border-color: #4ade80; }
      96%, 98% { opacity: 1; color: #60a5fa; transform: scale(1); border-color: #60a5fa; }
      100% { opacity: 0.5; color: #64748b; transform: scale(1); border-color: #334155; }
    }

    .anim-step-1 { animation: activate_step_1 8s linear infinite; }
    .anim-step-2 { animation: activate_step_2 8s linear infinite; }
    .anim-step-3 { animation: activate_step_3 8s linear infinite; }
    .anim-step-4 { animation: activate_step_4 8s linear infinite; }

    .dark .anim-step-1 { animation: activate_step_1_dark 8s linear infinite; }
    .dark .anim-step-2 { animation: activate_step_2_dark 8s linear infinite; }
    .dark .anim-step-3 { animation: activate_step_3_dark 8s linear infinite; }
    .dark .anim-step-4 { animation: activate_step_4_dark 8s linear infinite; }

    /* --- OVERLAY ACTIONS (Flash, Scan, etc) --- */

    @keyframes overlay_shutter {
      0%, 11% { opacity: 0; }

      /* 1. Shutter Close (Dark Iris shrinks to center) */
      11.1% { opacity: 1; clip-path: circle(100%); background-color: transparent; }
      11.8% { opacity: 1; clip-path: circle(0%); background-color: #1e293b; } /* Fully closed */

      /* 2. Flash (Explosion from center) */
      11.9% { opacity: 1; clip-path: circle(0%); background-color: #ffffff; }
      12.2% { opacity: 0.8; clip-path: circle(100%); background-color: #ffffff; } /* Bright Flash */

      /* 3. Dissolve */
      13.5% { opacity: 0; background-color: #ffffff; }
      100% { opacity: 0; }
    }

    @keyframes overlay_scan {
      0%, 32%, 100% { top: 10%; opacity: 0; }
      34% { opacity: 1; }
      43% { top: 80%; opacity: 1; }
      45% { opacity: 0; }
    }
    @keyframes overlay_math_float {
      0%, 60% { opacity: 0; transform: translateY(10px); }
      62% { opacity: 1; transform: translateY(0); }
      68% { opacity: 1; transform: translateY(-15px); }
      72% { opacity: 0; }
      100% { opacity: 0; }
    }
    @keyframes overlay_check {
      0%, 85% { transform: scale(0.5); opacity: 0; }
      86% { transform: scale(1.2); opacity: 1; }
      90% { transform: scale(1); opacity: 1; }
      94% { opacity: 0; transform: scale(1); }
      100% { opacity: 0; }
    }

    .anim-overlay-shutter { animation: overlay_shutter 8s linear infinite; }
    .anim-overlay-scan { animation: overlay_scan 8s linear infinite; }
    .anim-overlay-math { animation: overlay_math_float 8s linear infinite; }
    .anim-overlay-check { animation: overlay_check 8s linear infinite; }
  `;

  return (
    <div className="max-w-6xl mx-auto pb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <style>{animationStyles}</style>

      {/* Hero */}
      <section className="text-center py-10 md:py-16 space-y-6">
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
          Demystifying <br className="md:hidden" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-secondary-600 dark:from-primary-400 dark:to-secondary-400">
            Consumption
          </span>
        </h1>
        <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          We use advanced Computer Vision + LLM to bridge the gap between
          cryptic manufacturer labels, hidden ingredients, and consumer safety.
        </p>
      </section>

      {/* Problems Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-24 px-4">
        {/* Food Problem */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-2xl flex items-center justify-center mb-6 text-red-600 dark:text-red-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.008v.008h-.008v-.008z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
            The Label Crisis
          </h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            Manufacturers use a dizzying array of codes like "MFG", "EXP", and
            "BB". To make matters worse, they often print these in low-quality
            dot matrix fonts.
          </p>
          <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-red-500 font-bold">•</span>
              <span>
                <strong>1.05 Billion Tonnes</strong> of food wasted annually.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-red-500 font-bold">•</span>
              <span>
                <strong>20%</strong> of consumer waste is due purely to label
                confusion.
              </span>
            </li>
          </ul>
        </div>

        {/* Water Problem */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mb-6 text-blue-600 dark:text-blue-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
            The pH Gimmick
          </h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            The "Alkaline Water" market is booming, but regulations are loose.
            Many waters claim high pH (9+) but lack the mineral content to
            sustain it.
          </p>
          <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-blue-500 font-bold">•</span>
              <span>
                <strong>Marketing vs Science</strong>: A label might claim pH
                9.5, but without bicarbonates, it's basically tap water.
              </span>
            </li>
          </ul>
        </div>

        {/* Storage Problem */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center mb-6 text-purple-600 dark:text-purple-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
            The Storage Puzzle
          </h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            Most of us don't know that ethylene gas from apples can rot onions
            in days. Improper storage leads to massive household waste and
            spoiled groceries.
          </p>
          <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-purple-500 font-bold">•</span>
              <span>
                <strong>Cross-Contamination</strong>: Storing certain fruits
                together accelerates rotting.
              </span>
            </li>
          </ul>
        </div>

        {/* Ingredient Problem (Label Lens) */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-teal-100 dark:bg-teal-900/30 rounded-2xl flex items-center justify-center mb-6 text-teal-600 dark:text-teal-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
            The Ingredient Trap
          </h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            Scientific names hide sugars and allergens. "Casein" is milk; "Red
            4" is crushed bugs. Manufacturers often use "clean washing" to make
            processed food look healthy.
          </p>
          <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-teal-500 font-bold">•</span>
              <span>
                <strong>60%</strong> of calories in the average diet now come
                from ultra-processed foods.
              </span>
            </li>
          </ul>
        </div>

        {/* Nutrition Problem (MacroLens) */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-2xl flex items-center justify-center mb-6 text-amber-600 dark:text-amber-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-6 h-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
            Portion Distortion
          </h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            Humans are terrible at estimating calories visually. A "healthy
            salad" can easily exceed a burger in calories due to hidden fats in
            dressings.
          </p>
          <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-bold">•</span>
              <span>
                People underestimate calorie intake by <strong>30-50%</strong>{" "}
                when tracking manually.
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* How It Works */}
      <section className="mb-24 px-4">
        <h2 className="text-3xl font-bold text-center text-slate-900 dark:text-white mb-16">
          How EatScan Works
        </h2>

        {/* The Pipeline Container */}
        <div className="relative">
          {/* --- PIPE VISUALIZATION --- */}

          {/* Desktop Pipe (Horizontal) */}
          <div className="hidden md:block absolute top-[60px] left-0 right-0 h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden z-0 border-y border-slate-200 dark:border-slate-700/50 shadow-inner">
            {/* The Moving Packet Container */}
            <div className="absolute top-1/2 left-0 w-10 h-10 -mt-5 z-10 flex items-center justify-center animate-travel-x">
              {/* 1. Image Icon (Start) */}
              <div className="absolute inset-0 bg-white dark:bg-slate-700 rounded-lg border-2 border-primary-500 shadow-[0_0_15px_rgba(34,197,94,0.5)] flex items-center justify-center travel-icon-1">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-5 h-5 text-primary-600 dark:text-primary-400"
                >
                  <path
                    fillRule="evenodd"
                    d="M1 5.25A2.25 2.25 0 013.25 3h13.5A2.25 2.25 0 0119 5.25v9.5A2.25 2.25 0 0116.75 17H3.25A2.25 2.25 0 011 14.75v-9.5zm13.44 2.25a1.125 1.125 0 100-2.25 1.125 1.125 0 000 2.25zm-6.844 4.5a6.8 6.8 0 01-1.84-2.276 1.125 1.125 0 00-1.75 1.144c.489.923 1.182 1.728 2.015 2.332l1.575-1.2zm4.72 1.2c.833-.604 1.526-1.409 2.015-2.332a1.125 1.125 0 00-1.75-1.144 6.8 6.8 0 01-1.84 2.276l1.575 1.2z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>

              {/* 2. Data Icon (Processing) */}
              <div className="absolute inset-0 bg-slate-900 dark:bg-slate-600 rounded-lg border-2 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)] flex items-center justify-center travel-icon-2 opacity-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-5 h-5 text-blue-400"
                >
                  <path
                    fillRule="evenodd"
                    d="M2 4.25A2.25 2.25 0 014.25 2h11.5A2.25 2.25 0 0118 4.25v11.5A2.25 2.25 0 0115.75 18H4.25A2.25 2.25 0 012 15.75V4.25zm4.03 6.28a.75.75 0 00-1.06-1.06L4.22 10.22a.75.75 0 000 1.06l.75.75a.75.75 0 101.06-1.06l-.22-.22.22-.22zm6.94-1.06a.75.75 0 00-1.06 1.06l.22.22-.22.22a.75.75 0 101.06 1.06l.75-.75a.75.75 0 000-1.06l-.75-.75zM6.53 5.47a.75.75 0 00-1.06 0l-2.5 2.5a.75.75 0 000 1.06l2.5 2.5a.75.75 0 101.06-1.06L4.81 8.75l1.72-1.72a.75.75 0 000-1.06zm8.44 0a.75.75 0 00-1.06 0l-1.72 1.72-1.72-1.72a.75.75 0 10-1.06 1.06l2.5 2.5a.75.75 0 001.06 0l2.5-2.5a.75.75 0 000-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>

              {/* 3. Result Icon (Done) */}
              <div className="absolute inset-0 bg-green-500 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.8)] flex items-center justify-center travel-icon-3 opacity-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-6 h-6 text-white"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Mobile Pipe (Vertical) */}
          <div className="md:hidden absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden z-0 border-x border-slate-200 dark:border-slate-700/50 shadow-inner">
            <div className="absolute top-0 left-1/2 w-10 h-10 -ml-5 z-10 flex items-center justify-center animate-travel-y">
              {/* 1. Image Icon */}
              <div className="absolute inset-0 bg-white dark:bg-slate-700 rounded-lg border-2 border-primary-500 shadow-[0_0_15px_rgba(34,197,94,0.5)] flex items-center justify-center travel-icon-1">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-5 h-5 text-primary-600 dark:text-primary-400"
                >
                  <path
                    fillRule="evenodd"
                    d="M1 5.25A2.25 2.25 0 013.25 3h13.5A2.25 2.25 0 0119 5.25v9.5A2.25 2.25 0 0116.75 17H3.25A2.25 2.25 0 011 14.75v-9.5zm13.44 2.25a1.125 1.125 0 100-2.25 1.125 1.125 0 000 2.25zm-6.844 4.5a6.8 6.8 0 01-1.84-2.276 1.125 1.125 0 00-1.75 1.144c.489.923 1.182 1.728 2.015 2.332l1.575-1.2zm4.72 1.2c.833-.604 1.526-1.409 2.015-2.332a1.125 1.125 0 00-1.75-1.144 6.8 6.8 0 01-1.84 2.276l1.575 1.2z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              {/* 2. Data Icon */}
              <div className="absolute inset-0 bg-slate-900 dark:bg-slate-600 rounded-lg border-2 border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)] flex items-center justify-center travel-icon-2 opacity-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-5 h-5 text-blue-400"
                >
                  <path
                    fillRule="evenodd"
                    d="M2 4.25A2.25 2.25 0 014.25 2h11.5A2.25 2.25 0 0118 4.25v11.5A2.25 2.25 0 0115.75 18H4.25A2.25 2.25 0 012 15.75V4.25zm4.03 6.28a.75.75 0 00-1.06-1.06L4.22 10.22a.75.75 0 000 1.06l.75.75a.75.75 0 101.06-1.06l-.22-.22.22-.22zm6.94-1.06a.75.75 0 00-1.06 1.06l.22.22-.22.22a.75.75 0 101.06 1.06l.75-.75a.75.75 0 000-1.06l-.75-.75zM6.53 5.47a.75.75 0 00-1.06 0l-2.5 2.5a.75.75 0 000 1.06l2.5 2.5a.75.75 0 101.06-1.06L4.81 8.75l1.72-1.72a.75.75 0 000-1.06zm8.44 0a.75.75 0 00-1.06 0l-1.72 1.72-1.72-1.72a.75.75 0 10-1.06 1.06l2.5 2.5a.75.75 0 001.06 0l2.5-2.5a.75.75 0 000-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              {/* 3. Result Icon */}
              <div className="absolute inset-0 bg-green-500 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.8)] flex items-center justify-center travel-icon-3 opacity-0">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="w-6 h-6 text-white"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* --- THE STAGES --- */}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 md:gap-4 relative z-10 py-8 md:py-0">
            {/* Step 1: Capture */}
            <div className="flex flex-col items-center text-center relative group">
              <div className="w-32 h-32 bg-white dark:bg-slate-800 border-4 border-slate-50 dark:border-slate-700 rounded-full flex items-center justify-center shadow-lg z-20 relative overflow-hidden anim-step-1 step-circle transition-all">
                <div className="absolute inset-0 rounded-full bg-slate-50 dark:bg-slate-900 -z-10 m-1"></div>

                {/* ICON: Camera */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-12 h-12 relative z-10"
                >
                  <path d="M12 9a3.75 3.75 0 100 7.5A3.75 3.75 0 0012 9z" />
                  <path
                    fillRule="evenodd"
                    d="M9.344 3.071a4.993 4.993 0 015.312 0l.205.105a5.001 5.001 0 012.219 3.868 3.375 3.375 0 002.686 2.686 5.002 5.002 0 013.868 2.219l.105.205a4.993 4.993 0 010 5.312l-.105.205a5.002 5.002 0 01-3.868 2.219 3.375 3.375 0 00-2.686 2.686 5.001 5.001 0 01-2.219 3.868l-.205.105a4.993 4.993 0 01-5.312 0l-.205-.105a5.001 5.001 0 01-2.219-3.868 3.375 3.375 0 00-2.686-2.686 5.002 5.002 0 01-3.868-2.219l-.105-.205a4.993 4.993 0 010-5.312l.105-.205a5.002 5.002 0 013.868-2.219 3.375 3.375 0 002.686-2.686 5.001 5.001 0 012.219-3.868l.205-.105zM12 7.5a5.25 5.25 0 100 10.5 5.25 5.25 0 000-10.5z"
                    clipRule="evenodd"
                  />
                </svg>

                {/* ACTION OVERLAY (Shutter) */}
                <div className="absolute inset-0 rounded-full anim-overlay-shutter pointer-events-none z-30"></div>
              </div>

              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm md:absolute md:top-40 md:w-56">
                <h3 className="font-bold text-lg mb-2 dark:text-white">
                  1. Smart Capture
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Our adaptive camera interface detects optimal lighting and
                  un-warps text on curved surfaces to capture dates,
                  ingredients, and food items clearly.
                </p>
              </div>
            </div>

            {/* Step 2: Vision */}
            <div className="flex flex-col items-center text-center relative group">
              <div className="w-32 h-32 bg-white dark:bg-slate-800 border-4 border-slate-50 dark:border-slate-700 rounded-full flex items-center justify-center shadow-lg z-20 relative overflow-hidden anim-step-2 step-circle transition-all">
                <div className="absolute inset-0 rounded-full bg-slate-50 dark:bg-slate-900 -z-10 m-1"></div>

                {/* ICON: Document / Image */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-12 h-12 relative z-10"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.625 1.5H9a3.75 3.75 0 013.75 3.75v1.875c0 1.036.84 1.875 1.875 1.875H16.5a3.75 3.75 0 013.75 3.75v7.875c0 1.035-.84 1.875-1.875 1.875H5.625a1.875 1.875 0 01-1.875-1.875V3.375c0-1.036.84-1.875 1.875-1.875zM12.75 12a.75.75 0 00-1.5 0v2.25H9a.75.75 0 000 1.5h2.25V18a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25V12z"
                    clipRule="evenodd"
                  />
                  <path d="M14.25 5.25a5.23 5.23 0 00-1.279-3.434 9.768 9.768 0 016.963 6.963A5.23 5.23 0 0016.5 7.5h-1.875a.375.375 0 01-.375-.375V5.25z" />
                </svg>

                {/* ACTION OVERLAY (Scan Line) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="absolute w-full h-1 bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.8)] anim-overlay-scan"></div>
                </div>
              </div>

              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm md:absolute md:top-40 md:w-56">
                <h3 className="font-bold text-lg mb-2 dark:text-white">
                  2. Vision Analysis
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Using Gemini 1.5 Flash, we identify food items, read complex
                  nutritional tables, and distinguish between ambiguous date
                  codes.
                </p>
              </div>
            </div>

            {/* Step 3: Logic */}
            <div className="flex flex-col items-center text-center relative group">
              <div className="w-32 h-32 bg-white dark:bg-slate-800 border-4 border-slate-50 dark:border-slate-700 rounded-full flex items-center justify-center shadow-lg z-20 relative overflow-hidden anim-step-3 step-circle transition-all">
                <div className="absolute inset-0 rounded-full bg-slate-50 dark:bg-slate-900 -z-10 m-1"></div>

                {/* ICON: Data/Server */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-12 h-12 relative z-10"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 6a3 3 0 013-3h12a3 3 0 013 3v12a3 3 0 01-3 3H6a3 3 0 01-3-3V6zm14.25 6a.75.75 0 01-.22.53l-2.25 2.25a.75.75 0 11-1.06-1.06L15.44 12l-1.72-1.72a.75.75 0 111.06-1.06l2.25 2.25a.75.75 0 010 1.06zm-9.53 3.53a.75.75 0 011.06 0L11 11.81V18a.75.75 0 01-1.5 0v-6.19l-1.72 1.72a.75.75 0 01-1.06-1.06l3-3a.75.75 0 011.06 0l3 3a.75.75 0 11-1.06 1.06L11 11.81V6a.75.75 0 011.5 0v6.19l1.72-1.72a.75.75 0 111.06 1.06l-3 3a.75.75 0 01-1.06 0z"
                    clipRule="evenodd"
                  />
                  <path d="M7.5 12a.75.75 0 01.75-.75h9a.75.75 0 010 1.5h-9a.75.75 0 01-.75-.75z" />
                </svg>

                {/* ACTION OVERLAY (Math Symbols Floating) */}
                <div className="absolute inset-0 flex items-center justify-center anim-overlay-math">
                  <div className="absolute top-6 right-6 text-xl font-black text-blue-500 bg-white dark:bg-slate-900 rounded-full w-6 h-6 flex items-center justify-center shadow-sm">
                    +
                  </div>
                  <div className="absolute bottom-6 left-6 text-xl font-black text-purple-500 bg-white dark:bg-slate-900 rounded-full w-6 h-6 flex items-center justify-center shadow-sm">
                    %
                  </div>
                  <div className="absolute top-6 left-6 text-xl font-black text-green-500 bg-white dark:bg-slate-900 rounded-full w-6 h-6 flex items-center justify-center shadow-sm">
                    ÷
                  </div>
                </div>
              </div>

              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm md:absolute md:top-40 md:w-56">
                <h3 className="font-bold text-lg mb-2 dark:text-white">
                  3. Science & Logic
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  We use stoichiometry to verify pH, volumetric estimation to
                  calculate meal calories, and date arithmetic to determine
                  precise shelf-life.
                </p>
              </div>
            </div>

            {/* Step 4: Result */}
            <div className="flex flex-col items-center text-center relative group">
              <div className="w-32 h-32 bg-white dark:bg-slate-800 border-4 border-slate-50 dark:border-slate-700 rounded-full flex items-center justify-center shadow-lg z-20 relative overflow-hidden anim-step-4 step-circle transition-all">
                <div className="absolute inset-0 rounded-full bg-slate-50 dark:bg-slate-900 -z-10 m-1"></div>

                {/* ICON: Shield */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="w-12 h-12 relative z-10"
                >
                  <path
                    fillRule="evenodd"
                    d="M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.352-.272-2.657-.759-3.853a.75.75 0 00-.713-.507 11.208 11.208 0 01-7.764-3.22zm-2.31 9.94L7.54 9.444a.75.75 0 10-1.08 1.032l3.25 3.5a.75.75 0 001.097.017l6.75-7.5a.75.75 0 00-1.114-1.004l-6.237 6.93z"
                    clipRule="evenodd"
                  />
                </svg>

                {/* ACTION OVERLAY (Pop) */}
                <div className="absolute inset-0 flex items-center justify-center anim-overlay-check">
                  <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center shadow-xl">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={3}
                      stroke="currentColor"
                      className="w-8 h-8 text-white"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm md:absolute md:top-40 md:w-56">
                <h3 className="font-bold text-lg mb-2 dark:text-white">
                  4. Verified Result
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Get a clear verdict: "Safe to Eat", "High Sugar Alert", or a
                  complete macro breakdown of your meal in seconds.
                </p>
              </div>
            </div>
          </div>

          {/* Spacer for the absolute positioned text cards on desktop */}
          <div className="hidden md:block h-32"></div>
        </div>
      </section>

      {/* CTA */}
      <div className="text-center pt-8 border-t border-slate-100 dark:border-slate-800">
        <p className="text-slate-500 dark:text-slate-400 mb-6 italic">
          "Technology should make the invisible, visible."
        </p>
        <button
          onClick={onBack}
          className="px-8 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-slate-200 dark:shadow-none"
        >
          Back to Tools
        </button>
      </div>
    </div>
  );
};

export default About;
