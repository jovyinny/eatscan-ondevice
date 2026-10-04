import React, { useState } from "react";
import CameraInput, { cropImageToBox } from "../components/CameraInput";
import FactsCarousel, { FactData } from "../components/FactsCarousel";
import FeedbackSection from "../components/FeedbackSection";
import { analyzeExpiryImage, formatDuration } from "../services/analysisService";
import { AnalysisStatus, ExpiryAnalysis } from "../types";

interface ExpiryScannerProps {
  onBack: () => void;
}

const EXPIRY_FACTS: FactData[] = [
  {
    category: "warning",
    title: "Bacteria Growth",
    text: "Expired meats can harbor dangerous bacteria like E. coli and Salmonella, even if they smell fine.",
  },
  {
    category: "fun-fact",
    title: "Eternal Honey",
    text: "Honey is the only food that never spoils. Archaeologists have found edible honey in ancient Egyptian tombs!",
  },
  {
    category: "tip",
    title: "The Float Test",
    text: "Place an egg in water. If it sinks, it's fresh. If it floats, air has entered the shell and it's likely bad.",
  },
  {
    category: "warning",
    title: "Chemical Leaching",
    text: "Acidic foods in old cans can erode the lining, causing chemicals like BPA to leach into the food.",
  },
  {
    category: "fun-fact",
    title: "Chocolate Bloom",
    text: "White film on old chocolate is just fat or sugar surfacing. It looks weird but is usually safe to eat.",
  },
  {
    category: "tip",
    title: "Fridge Door Myth",
    text: "Don't store milk in the fridge door! It's the warmest spot. Keep dairy on the middle shelves.",
  },
  {
    category: "warning",
    title: "Medicine Risks",
    text: "Expired insulin or antibiotics can lose potency or become chemically toxic. Never take the chance.",
  },
  {
    category: "fun-fact",
    title: "Canned History",
    text: "Canning was invented for Napoleon in 1809, but the can opener wasn't invented until 40 years later!",
  },
  {
    category: "tip",
    title: "Revive Veggies",
    text: "Wilted carrots or celery? Soak them in ice water for 30 minutes to make them crisp again.",
  },
  {
    category: "warning",
    title: "Botulism Danger",
    text: "A bulging can is a major red flag for Botulism, a rare but deadly toxin. Discard immediately.",
  },
];

const ExpiryScanner: React.FC<ExpiryScannerProps> = ({ onBack }) => {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<ExpiryAnalysis | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleCapture = async (base64: string) => {
    setImagePreview(`data:image/jpeg;base64,${base64}`);
    setStatus("analyzing");
    try {
      const data = await analyzeExpiryImage(base64);
      setResult(data);

      // Auto-crop if bounding box is found
      if (data.bounding_box) {
        const cropped = await cropImageToBox(base64, data.bounding_box);
        setImagePreview(`data:image/jpeg;base64,${cropped}`);
      }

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
  };

  const handleReportFeedback = (comment: string) => {
    console.log("Feedback Report:", {
      type: "expiry",
      correct: false,
      comments: comment,
    });
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
      <div className="space-y-2 max-w-7xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-green-800 dark:text-green-400">
          Expiry Checker
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg">
          We check for <strong>EXP</strong> (Expiry), <strong>BB</strong> (Best
          Before), and <strong>MFG</strong> (Manufacture) dates.
        </p>
      </div>

      {status === "idle" && (
        <div className="max-w-2xl mx-auto w-full">
          <CameraInput
            onCapture={handleCapture}
            autoSubmit={true}
            label="Scan Dates (EXP / BB / MFG)"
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
                  d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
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
        <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-sm border border-green-100 dark:border-green-900/20 flex flex-col items-center justify-center text-center space-y-6 max-w-2xl mx-auto w-full">
          {/* Spinner and Status */}
          <div className="flex flex-col items-center">
            <div className="relative w-16 h-16 mb-4">
              <div className="absolute inset-0 border-4 border-gray-100 dark:border-slate-700 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-green-500 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
              Analyzing Dates...
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-base">
              Identifying potential expiration risks.
            </p>
          </div>

          <FactsCarousel
            facts={EXPIRY_FACTS}
            isScanning={true}
            title="Good to know"
            subtitle="Scrolling for more tips..."
          />
        </div>
      )}

      {status === "success" && result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
          {/* Annotated Image Column */}
          <div className="flex flex-col gap-6">
            {imagePreview && (
              <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200 dark:border-slate-700 bg-black aspect-[3/4] lg:aspect-auto lg:h-[600px]">
                <img
                  src={imagePreview}
                  alt="Analyzed"
                  className="w-full h-full object-contain"
                />
                {/* Label overlay to indicate it's the detected region */}
                <div className="absolute top-0 left-0 bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-br-xl shadow-sm">
                  DETECTED REGION
                </div>
              </div>
            )}
            <div className="lg:hidden flex flex-col gap-3">
              <button
                onClick={reset}
                className="w-full py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Scan Another
              </button>
              <button
                onClick={onBack}
                className="w-full py-3 text-slate-500 dark:text-slate-400 font-medium text-base hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Back to Menu
              </button>
            </div>
          </div>

          {/* Result Card Column */}
          <div className="flex flex-col gap-6">
            {(() => {
              const hasDateString = !!result.expiry_date;
              const hasValidAnalysis =
                hasDateString && result.is_expired !== null;
              const isExpired = result.is_expired === true;

              // Determine styling based on state
              let cardBg =
                "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700";
              let titleColor = "text-slate-800 dark:text-slate-100";
              let iconColor =
                "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300";

              if (hasValidAnalysis) {
                if (isExpired) {
                  cardBg =
                    "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-900/50";
                  titleColor = "text-red-800 dark:text-red-300";
                  iconColor =
                    "bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300";
                } else {
                  cardBg =
                    "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-900/50";
                  titleColor = "text-green-800 dark:text-green-300";
                  iconColor =
                    "bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-300";
                }
              } else {
                cardBg =
                  "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-900/50";
                titleColor = "text-orange-900 dark:text-orange-300";
                iconColor =
                  "bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-300";
              }

              return (
                <div
                  className={`p-8 rounded-[2rem] border-2 ${cardBg} flex flex-col justify-center h-full`}
                >
                  {/* Warning Banner */}
                  {(result.confidence === "low" || !hasValidAnalysis) && (
                    <div className="mb-8 bg-orange-100/80 dark:bg-orange-900/40 border border-orange-200 dark:border-orange-800 p-5 rounded-2xl flex gap-4 items-start animate-in fade-in slide-in-from-top-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-6 h-6 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <div>
                        <h4 className="text-lg font-bold text-orange-900 dark:text-orange-200">
                          {!hasValidAnalysis
                            ? "Manual Check Required"
                            : "Double Check Required"}
                        </h4>
                        <p className="text-base text-orange-800 dark:text-orange-300/80 mt-1 leading-relaxed">
                          {!hasValidAnalysis
                            ? "We could not detect a valid expiration date. Please verify the packaging manually."
                            : "We found a date, but confidence is low. Please verify the text manually."}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-4 mb-8">
                    <div className={`p-4 rounded-full ${iconColor}`}>
                      {!hasValidAnalysis ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="w-10 h-10"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008h-.008v-.008z"
                          />
                        </svg>
                      ) : isExpired ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="w-10 h-10"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008h-.008v-.008z"
                          />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth={2}
                          stroke="currentColor"
                          className="w-10 h-10"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      )}
                    </div>
                    <div>
                      <h3 className={`text-3xl font-bold ${titleColor}`}>
                        {!hasValidAnalysis
                          ? "Date Not Found"
                          : isExpired
                            ? "Product Expired"
                            : "Safe to Consume"}
                      </h3>
                      {hasValidAnalysis && (
                        <p className="text-lg text-slate-600 dark:text-slate-400 mt-1">
                          Confidence:{" "}
                          <span
                            className={`uppercase font-bold ${result.confidence === "low" ? "text-orange-500" : "text-slate-800 dark:text-slate-200"}`}
                          >
                            {result.confidence}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="bg-white/60 dark:bg-slate-900/60 rounded-2xl p-8 backdrop-blur-sm space-y-6">
                    <div className="grid grid-cols-2 gap-8">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-2">
                          Detected Text
                        </p>
                        <p className="font-mono text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 inline-block px-3 py-1.5 rounded-lg text-lg break-all">
                          {result.date_text ||
                            result.text_content_detected ||
                            "No relevant text"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-2">
                          Expiry / Best Before
                        </p>
                        <p
                          className={`font-bold text-2xl ${!hasValidAnalysis ? "text-slate-400 dark:text-slate-600 italic" : "text-slate-900 dark:text-slate-100"}`}
                        >
                          {result.expiry_date || "Not Detected"}
                        </p>
                      </div>
                    </div>

                    {result.manufacture_date && (
                      <div className="pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
                        <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-2">
                          Manufacture Date (MFG)
                        </p>
                        <p className="font-semibold text-lg text-slate-800 dark:text-slate-200">
                          {result.manufacture_date}
                        </p>
                      </div>
                    )}

                    {result.days_remaining !== null && (
                      <div className="pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
                        <p className="text-xl font-medium text-slate-700 dark:text-slate-200">
                          {result.days_remaining < 0
                            ? `Expired approx ${formatDuration(result.days_remaining)} ago.`
                            : `${formatDuration(result.days_remaining)} remaining.`}
                        </p>
                      </div>
                    )}
                  </div>

                  <p className="mt-8 text-lg text-slate-700 dark:text-slate-300 leading-relaxed">
                    {result.summary}
                  </p>
                </div>
              );
            })()}

            <FeedbackSection onReport={handleReportFeedback} type="expiry" />

            <div className="hidden lg:flex gap-4">
              <button
                onClick={reset}
                className="flex-1 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Scan Another
              </button>
              <button
                onClick={onBack}
                className="px-8 py-4 text-slate-500 dark:text-slate-400 font-medium text-base hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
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
            Could not analyze image. Please try again with better lighting.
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

export default ExpiryScanner;
