import React, { useState, useMemo, useRef } from "react";
import CameraInput from "../components/CameraInput";
import FactsCarousel, { FactData } from "../components/FactsCarousel";
import { analyzeStorageImage } from "../services/analysisService";
import { AnalysisStatus, StorageAnalysis, StorageItem } from "../types";

interface SmartStorageProps {
  onBack: () => void;
}

const STORAGE_FACTS: FactData[] = [
  {
    category: "tip",
    title: "Ethylene Gas",
    text: "Keep bananas, apples, and tomatoes away from other produce. They release gas that ripens everything faster!",
  },
  {
    category: "fun-fact",
    title: "Potato & Onion War",
    text: "Storing potatoes and onions together makes them both spoil faster. Keep them separated in cool, dark places.",
  },
  {
    category: "warning",
    title: "Botulism Risk",
    text: "Never store garlic in oil at room temperature. It creates the perfect environment for deadly botulism bacteria.",
  },
  {
    category: "tip",
    title: "Herbs like Flowers",
    text: "Treat soft herbs like cilantro and parsley like flowers: trim stems and keep them in a glass of water in the fridge.",
  },
  {
    category: "fun-fact",
    title: "Everlasting Honey",
    text: "Honey creates a moisture-free environment where bacteria cannot survive. It basically never spoils.",
  },
  {
    category: "tip",
    title: "Revive Bread",
    text: "Stale bread? Sprinkle with water and bake for a few minutes. It will be crispy outside and soft inside.",
  },
  {
    category: "warning",
    title: "Moldy Soft Food",
    text: "If soft food (bread, yogurt, soft cheese) has mold, throw it all out. Roots go deeper than you can see.",
  },
  {
    category: "tip",
    title: "Berry Bath",
    text: "Wash berries in a 3:1 water-vinegar mix, dry well, and store. This kills spores and extends life by days.",
  },
];

const STATIC_PRO_TIPS = [
  "Practice FIFO (First-In, First-Out): Move older products to the front so you use them before new ones.",
  "Keep your fridge at 40°F (4°C) or below to slow bacterial growth.",
  "Don't wash produce until you're ready to use it. Moisture promotes mold growth.",
  "Store dairy on the middle shelves, not the door, as temperature fluctuates most in the door.",
  "Leftovers should be consumed within 3-4 days.",
  "Keep an open box of baking soda in the fridge to absorb odors.",
  "Wrap cheese in parchment paper, then plastic wrap, to allow it to breathe.",
  "Don't pack the fridge too full. Air needs to circulate to keep food cool.",
  "Raw meat should always go on the bottom shelf to prevent juices from dripping onto other foods.",
  "Store mushrooms in a paper bag, not plastic, to keep them from getting slimy.",
];

const SmartStorage: React.FC<SmartStorageProps> = ({ onBack }) => {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<StorageAnalysis | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [currentTip, setCurrentTip] = useState<string>("");
  const [copyFeedback, setCopyFeedback] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const handleCapture = async (base64: string) => {
    setImagePreview(`data:image/jpeg;base64,${base64}`);
    setStatus("analyzing");
    setSelectedName(null);
    try {
      const data = await analyzeStorageImage(base64);
      setResult(data);
      // Select random tip
      setCurrentTip(
        STATIC_PRO_TIPS[Math.floor(Math.random() * STATIC_PRO_TIPS.length)],
      );
      setStatus("success");
    } catch (e) {
      console.error(e);
      setStatus("error");
    }
  };

  const reset = () => {
    setResult(null);
    setImagePreview(null);
    setStatus("idle");
    setSelectedName(null);
    setCurrentTip("");
    setCopyFeedback(false);
  };

  // Group items by name to avoid duplicates in the list
  const groupedItems = useMemo(() => {
    if (!result) return [];

    const groups: Record<string, { item: StorageItem; count: number }> = {};

    result.items.forEach((item) => {
      // Normalize key
      const key = item.name.toLowerCase().trim();

      if (!groups[key]) {
        groups[key] = { item, count: 0 };
      }
      groups[key].count++;
    });

    return Object.values(groups);
  }, [result]);

  const handleCopy = () => {
    if (!result) return;

    let text = "🥑 FreshKeeper Storage Plan 🥑\n\n";

    groupedItems.forEach(({ item, count }) => {
      text += `${item.icon} ${item.name} ${count > 1 ? `(x${count})` : ""}\n`;
      text += `📍 Location: ${item.location.toUpperCase()}\n`;
      text += `⏳ Duration: ${item.duration}\n`;
      text += `💡 Tip: ${item.tip}\n`;
      text += "--------------------------------\n";
    });

    if (currentTip) {
      text += `\n🧠 Pro Tip: ${currentTip}\n`;
    }

    navigator.clipboard.writeText(text);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  };

  const getLocationColor = (loc: string) => {
    switch (loc) {
      case "fridge":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300";
      case "freezer":
        return "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300";
      case "pantry":
        return "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300";
      case "counter":
        return "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getLocationIcon = (loc: string) => {
    switch (loc) {
      case "fridge":
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.699-3.184A1 1 0 0118 2.221v2a1 1 0 00.5 1.556V18a2 2 0 01-2 2H3.5a2 2 0 01-2-2V5.777a1 1 0 00.5-1.556v-2a1 1 0 011.347-1.419L5.046 4.323 9 2.742V3a1 1 0 011-1z"
              clipRule="evenodd"
            />
          </svg>
        );
      case "freezer":
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 9a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zm7-9a1 1 0 011 1v1h1a1 1 0 010 2h-1v1a1 1 0 01-2 0V6h-1a1 1 0 010-2h1V3a1 1 0 011-1zm0 9a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0v-1h-1a1 1 0 110-2h1v-1a1 1 0 011-1z"
              clipRule="evenodd"
            />
          </svg>
        );
      case "pantry":
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M4 3a2 2 0 100 4h12a2 2 0 100-4H4z" />
            <path
              fillRule="evenodd"
              d="M3 8h14v7a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"
              clipRule="evenodd"
            />
          </svg>
        );
      case "counter":
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 00.994-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z"
              clipRule="evenodd"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  const handleBoxClick = (name: string) => {
    setSelectedName((prev) => (prev === name ? null : name));
  };

  const handleItemClick = (name: string) => {
    const isSelecting = selectedName !== name;
    setSelectedName(isSelecting ? name : null);

    // Scroll to image on selection to help user find the item
    if (isSelecting && imageContainerRef.current) {
      imageContainerRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
      <div className="space-y-2 max-w-7xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-purple-800 dark:text-purple-400">
          FreshKeeper
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg">
          Snap a photo of your groceries to get instant, scientific storage
          advice to reduce waste.
        </p>
      </div>

      {status === "idle" && (
        <div className="max-w-2xl mx-auto w-full">
          <CameraInput
            onCapture={handleCapture}
            label="Scan Food Items"
            icon={
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-10 h-10"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
                />
              </svg>
            }
          />
          <div className="mt-8 flex justify-center">
            <button
              onClick={onBack}
              className="py-3 px-8 text-slate-500 dark:text-slate-400 font-medium text-base hover:text-slate-800 dark:hover:text-slate-200 transition-colors bg-slate-100 dark:bg-slate-800 rounded-xl"
            >
              Back to Menu
            </button>
          </div>
        </div>
      )}

      {status === "analyzing" && (
        <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-sm border border-purple-100 dark:border-purple-900/20 flex flex-col items-center justify-center text-center space-y-6 max-w-2xl mx-auto w-full">
          {/* Spinner */}
          <div className="flex flex-col items-center">
            <div className="relative w-16 h-16 mb-4">
              <div className="absolute inset-0 border-4 border-gray-100 dark:border-slate-700 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-purple-500 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
              Identifying Items...
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-base">
              Consulting food science database for optimal storage.
            </p>
          </div>

          <FactsCarousel
            facts={STORAGE_FACTS}
            isScanning={true}
            title="Storage Tips & Facts"
            subtitle="Scrolling for more info..."
          />
        </div>
      )}

      {status === "success" && result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
          {/* Result Column */}
          <div className="flex flex-col gap-6 order-2 lg:order-1">
            <div className="bg-white dark:bg-slate-800 rounded-[2rem] p-6 md:p-8 shadow-sm border border-purple-100 dark:border-purple-900/30">
              <div className="flex flex-wrap items-center gap-3 mb-6">
                <div className="bg-purple-100 dark:bg-purple-900/40 p-2.5 rounded-full text-purple-600 dark:text-purple-300">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mr-auto">
                  Storage Plan
                </h3>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline text-xs text-slate-400 dark:text-slate-500 font-medium">
                    Click items to locate
                  </span>
                  <button
                    onClick={handleCopy}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-purple-100 dark:hover:bg-purple-900/30 hover:text-purple-600 dark:hover:text-purple-300 transition-all flex items-center gap-2 text-sm font-medium"
                    title="Copy Storage Plan"
                  >
                    {copyFeedback ? (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4 text-green-500"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span className="text-green-600 dark:text-green-400">
                          Copied!
                        </span>
                      </>
                    ) : (
                      <>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
                          />
                        </svg>
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {groupedItems.map((group, idx) => {
                  const { item, count } = group;
                  const isSelected = selectedName === item.name;

                  return (
                    <div
                      key={idx}
                      onClick={() => handleItemClick(item.name)}
                      className={`flex gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-purple-50 dark:bg-purple-900/20 border-purple-300 dark:border-purple-600 ring-1 ring-purple-300 dark:ring-purple-600"
                          : "bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-700 hover:border-purple-200 dark:hover:border-purple-800"
                      }`}
                    >
                      <div className="text-3xl">{item.icon}</div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <h4
                            className={`font-bold transition-colors ${isSelected ? "text-purple-900 dark:text-purple-100" : "text-slate-800 dark:text-slate-200"}`}
                          >
                            {item.name}
                            {count > 1 && (
                              <span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400">
                                (x{count})
                              </span>
                            )}
                          </h4>
                          <span
                            className={`text-xs font-bold uppercase tracking-wide px-2 py-1 rounded-lg flex items-center gap-1.5 ${getLocationColor(item.location)}`}
                          >
                            {getLocationIcon(item.location)}
                            {item.location}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-2">
                          {item.tip}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          Lasts: {item.duration}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 p-4 bg-purple-50 dark:bg-purple-900/10 rounded-xl border border-purple-100 dark:border-purple-900/30">
                <p className="text-sm font-semibold text-purple-800 dark:text-purple-300 mb-1">
                  💡 Pro Tip
                </p>
                <p className="text-sm text-purple-700 dark:text-purple-300/80 leading-relaxed">
                  {currentTip}
                </p>
              </div>
            </div>

            <div className="hidden lg:flex gap-4">
              <button
                onClick={reset}
                className="flex-1 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Scan More Items
              </button>
              <button
                onClick={onBack}
                className="px-8 py-4 text-slate-500 dark:text-slate-400 font-medium text-base hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Back to Menu
              </button>
            </div>
          </div>

          {/* Image Column */}
          <div className="flex flex-col gap-4 order-1 lg:order-2">
            {imagePreview && (
              <div
                ref={imageContainerRef}
                className="relative rounded-2xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-700 bg-black"
              >
                <img
                  src={imagePreview}
                  alt="Captured"
                  className="w-full h-auto block"
                />

                {/* Bounding Box Overlays */}
                {result.items.map((item, idx) => {
                  if (!item.bounding_box || item.bounding_box.length !== 4)
                    return null;
                  const [ymin, xmin, ymax, xmax] = item.bounding_box;
                  const isActive = selectedName === item.name;

                  return (
                    <div
                      key={idx}
                      onClick={() => handleBoxClick(item.name)}
                      style={{
                        top: `${(ymin / 1000) * 100}%`,
                        left: `${(xmin / 1000) * 100}%`,
                        height: `${((ymax - ymin) / 1000) * 100}%`,
                        width: `${((xmax - xmin) / 1000) * 100}%`,
                      }}
                      className={`absolute cursor-pointer transition-all duration-300 border-2 rounded-lg z-10 flex items-start justify-start overflow-visible group ${
                        isActive
                          ? "border-purple-400 bg-purple-500/20 shadow-[0_0_0_2px_rgba(168,85,247,0.4)] z-20"
                          : "border-white/50 bg-white/10 hover:border-white hover:bg-white/20"
                      }`}
                    >
                      {/* Label on top of box */}
                      <div
                        className={`absolute -top-6 left-0 px-2 py-0.5 rounded text-xs font-bold whitespace-nowrap transition-all ${
                          isActive
                            ? "bg-purple-600 text-white scale-100"
                            : "bg-black/50 text-white/80 scale-90 opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {item.icon} {item.name}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="lg:hidden flex flex-col gap-3">
              <button
                onClick={reset}
                className="w-full py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Scan More Items
              </button>
              <button
                onClick={onBack}
                className="w-full py-3 text-slate-500 dark:text-slate-400 font-medium text-base hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Back to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="p-8 bg-red-50 dark:bg-red-900/20 rounded-2xl border border-red-100 dark:border-red-900/50 text-center max-w-lg mx-auto">
          <p className="text-red-600 dark:text-red-400 font-medium mb-4">
            Could not analyze items. Please try again with better lighting.
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={reset}
              className="px-6 py-2 bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg font-semibold shadow-sm"
            >
              Retry
            </button>
            <button
              onClick={onBack}
              className="px-6 py-2 text-slate-500 dark:text-slate-400 font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartStorage;
