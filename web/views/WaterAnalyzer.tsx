import React, { useState } from "react";
import CameraInput, { cropImageToBox } from "../components/CameraInput";
import FactsCarousel, { FactData } from "../components/FactsCarousel";
import FeedbackSection from "../components/FeedbackSection";
import { analyzeWaterLabel } from "../services/analysisService";
import { AnalysisStatus, WaterAnalysis } from "../types";

interface WaterAnalyzerProps {
  onBack: () => void;
}

const WATER_FACTS: FactData[] = [
  {
    category: "warning",
    title: "Plastic Leaching",
    text: "Heat causes PET plastic bottles to release antimony and microplastics into the water. Never leave them in hot cars.",
  },
  {
    category: "fun-fact",
    title: "Does Water Expire?",
    text: "Water itself does not expire. The expiration date on a bottle is for the plastic packaging, which degrades over time.",
  },
  {
    category: "tip",
    title: "Alkaline Myth",
    text: "Your stomach acid is highly acidic (pH 1.5-3.5). It neutralizes expensive alkaline water almost instantly upon drinking.",
  },
  {
    category: "fun-fact",
    title: "Hydration Lag",
    text: "Thirst is a late signal. By the time you feel thirsty, you are already slightly dehydrated (about 1-2% body water loss).",
  },
  {
    category: "tip",
    title: "Electrolytes",
    text: "Pure distilled water can actually strip minerals from your body. Look for water with added electrolytes like Magnesium and Potassium.",
  },
  {
    category: "warning",
    title: "Reusing Bottles",
    text: "Disposable PET bottles are porous and hard to clean. Reusing them can encourage bacterial growth in the cracks.",
  },
];

const WaterAnalyzer: React.FC<WaterAnalyzerProps> = ({ onBack }) => {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<WaterAnalysis | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleCapture = async (base64: string) => {
    setImagePreview(`data:image/jpeg;base64,${base64}`);
    setStatus("analyzing");
    try {
      const data = await analyzeWaterLabel(base64);
      setResult(data);

      // Auto-crop if bounding box is found to show user what we analyzed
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
      type: "water",
      correct: false,
      comments: comment,
    });
  };

  const getPhLabel = (ph: number) => {
    if (ph < 4) return "Highly Acidic";
    if (ph < 6.5) return "Acidic";
    if (ph >= 6.5 && ph <= 7.5) return "Neutral";
    if (ph > 7.5 && ph <= 9.0) return "Alkaline";
    return "High Alkaline";
  };

  const getPhColor = (ph: number) => {
    if (ph < 6) return "text-red-500";
    if (ph > 8) return "text-purple-500";
    return "text-green-600";
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
      <div className="space-y-2 max-w-7xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-blue-800 dark:text-blue-400">
          Water Quality & pH
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg">
          We extract the provider's pH claim and verify it against the
          ingredients.
        </p>
      </div>

      {status === "idle" && (
        <div className="max-w-2xl mx-auto w-full">
          <CameraInput
            onCapture={handleCapture}
            label="Scan Ingredients Label"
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
                  d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"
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
        <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-sm border border-blue-100 dark:border-blue-900/30 flex flex-col items-center justify-center text-center space-y-6 max-w-2xl mx-auto w-full">
          {/* Spinner */}
          <div className="flex flex-col items-center">
            <div className="relative w-16 h-16 mb-4">
              <div className="absolute inset-0 border-4 border-gray-100 dark:border-slate-700 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
              Analyzing Chemicals...
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-base">
              Estimating pH balance from ingredient list.
            </p>
          </div>

          <FactsCarousel
            facts={WATER_FACTS}
            isScanning={true}
            title="Water Facts"
            subtitle="Scrolling for more info..."
          />
        </div>
      )}

      {status === "success" && result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
          {/* Left Column: Result Details & Graph */}
          <div className="flex flex-col gap-6 order-2 lg:order-1">
            <div className="bg-white dark:bg-slate-800 rounded-[2rem] p-8 shadow-sm border border-blue-100 dark:border-blue-900/30">
              {/* pH Meter Graphic - Enhanced with Claim Priority */}
              <div className="mb-8">
                <div className="flex flex-col gap-3 mb-6">
                  <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest text-center">
                    pH VERIFICATION
                  </h3>

                  <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-700">
                    {/* Left: Claimed */}
                    <div className="flex-1 text-center border-r border-slate-200 dark:border-slate-700 pr-2">
                      <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase mb-2">
                        Provider Claim
                      </p>
                      {result.claimed_ph !== null ? (
                        <>
                          <div className="text-4xl font-black text-blue-600 dark:text-blue-400 tracking-tight">
                            {result.claimed_ph}
                          </div>
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-2 truncate max-w-[120px] mx-auto">
                            {result.claimed_ph_source
                              ? `"${result.claimed_ph_source}"`
                              : getPhLabel(result.claimed_ph)}
                          </p>
                        </>
                      ) : (
                        <div className="text-xl font-bold text-slate-300 dark:text-slate-600 italic">
                          None
                        </div>
                      )}
                    </div>

                    {/* Right: Calculated */}
                    <div className="flex-1 text-center pl-2">
                      <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase mb-2">
                        Lab Calculated
                      </p>
                      <div
                        className={`text-4xl font-black tracking-tight ${getPhColor(result.computed_ph)}`}
                      >
                        {result.computed_ph}
                      </div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-2">
                        {getPhLabel(result.computed_ph)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* The Meter Bar */}
                <div className="relative h-8 w-full rounded-full shadow-inner overflow-visible mt-8">
                  {/* Gradient Background */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-red-500 via-green-400 to-purple-600 opacity-90"></div>

                  {/* Computed Marker (Bottom) */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-1.5 h-12 bg-white border-2 border-slate-800 rounded shadow-lg z-20 transition-all duration-1000"
                    style={{ left: `${(result.computed_ph / 14) * 100}%` }}
                  >
                    <div className="absolute -bottom-9 left-1/2 -translate-x-1/2 text-xs font-bold bg-slate-800 text-white px-2 py-1 rounded whitespace-nowrap shadow-sm z-30">
                      Calc {result.computed_ph}
                    </div>
                  </div>

                  {/* Claimed Marker (Top) */}
                  {result.claimed_ph !== null && (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-1.5 h-12 bg-white border-2 border-blue-600 rounded z-20 transition-all duration-1000"
                      style={{ left: `${(result.claimed_ph / 14) * 100}%` }}
                    >
                      <div className="absolute -top-9 left-1/2 -translate-x-1/2 text-xs font-bold bg-blue-600 text-white px-2 py-1 rounded whitespace-nowrap shadow-sm z-30">
                        Claim {result.claimed_ph}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-between text-xs text-slate-400 dark:text-slate-500 mt-10 font-medium px-1">
                  <span>0 (Acid)</span>
                  <span>7 (Neutral)</span>
                  <span>14 (Alk)</span>
                </div>
              </div>

              {/* Verdict */}
              <div
                className={`p-5 rounded-2xl mb-6 flex items-start gap-4 ${result.is_claim_accurate ? "bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300" : "bg-orange-50 dark:bg-orange-900/20 text-orange-800 dark:text-orange-300"}`}
              >
                <div
                  className={`mt-0.5 p-1.5 rounded-full ${result.is_claim_accurate ? "bg-green-200 dark:bg-green-800 text-green-700 dark:text-green-200" : "bg-orange-200 dark:bg-orange-800 text-orange-700 dark:text-orange-200"}`}
                >
                  {result.is_claim_accurate ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2.5}
                      stroke="currentColor"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2.5}
                      stroke="currentColor"
                      className="w-5 h-5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.008v.008h-.008v-.008z"
                      />
                    </svg>
                  )}
                </div>
                <div>
                  <p className="font-bold text-base mb-1">
                    {result.is_claim_accurate
                      ? "Verified Accurate"
                      : "Discrepancy Detected"}
                  </p>
                  <p className="text-sm opacity-90 leading-relaxed">
                    {result.is_claim_accurate
                      ? `The claimed pH ${result.claimed_ph || ""} is supported by the ingredients.`
                      : `Label claims pH ${result.claimed_ph}, but chemistry suggests ${result.computed_ph}.`}
                  </p>
                </div>
              </div>

              <div className="space-y-6 border-t border-slate-100 dark:border-slate-700 pt-6">
                <div>
                  <h4 className="text-xs uppercase text-slate-500 dark:text-slate-400 font-bold tracking-wider mb-3">
                    Analysis Logic
                  </h4>
                  <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
                    {result.scientific_explanation}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs uppercase text-slate-500 dark:text-slate-400 font-bold tracking-wider mb-3">
                    Detailed Composition
                  </h4>
                  <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-xs uppercase">
                        <tr>
                          <th className="px-5 py-3">Ingredient</th>
                          <th className="px-5 py-3 text-right">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {result.composition.engridients.map((ing, i) => (
                          <tr
                            key={i}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                          >
                            <td className="px-5 py-3 text-slate-700 dark:text-slate-300 font-medium">
                              {ing.name}
                              {ing.extra && (
                                <span className="text-xs text-slate-400 ml-1">
                                  ({ing.extra})
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3 text-right text-slate-600 dark:text-slate-400 font-mono">
                              {ing.value > 0 ? `${ing.value} ${ing.unit}` : "-"}
                            </td>
                          </tr>
                        ))}
                        {result.composition.engridients.length === 0 && (
                          <tr>
                            <td
                              colSpan={2}
                              className="px-5 py-4 text-center text-slate-400 italic"
                            >
                              No detailed ingredients detected
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {result.risk_factors && result.risk_factors.length > 0 && (
                  <div>
                    <h4 className="text-xs uppercase text-red-500 font-bold tracking-wider mb-3">
                      Risk Factors
                    </h4>
                    <ul className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20 p-4 rounded-xl space-y-2">
                      {result.risk_factors.map((risk, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-400 block flex-shrink-0"></span>
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <FeedbackSection onReport={handleReportFeedback} type="water" />

            <div className="hidden lg:flex gap-4">
              <button
                onClick={reset}
                className="flex-1 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Analyze Another
              </button>
              <button
                onClick={onBack}
                className="px-8 py-4 text-slate-500 dark:text-slate-400 font-medium text-base hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Back to Menu
              </button>
            </div>
          </div>

          {/* Right Column (or Bottom on Mobile): Captured Image */}
          <div className="flex flex-col gap-4 order-1 lg:order-2">
            {imagePreview && (
              <div className="rounded-2xl overflow-hidden shadow-md border border-slate-200 opacity-90 h-full max-h-[600px] aspect-[3/4] lg:aspect-auto">
                <img
                  src={imagePreview}
                  alt="Captured"
                  className="w-full h-full object-contain md:object-cover"
                />
              </div>
            )}
            <div className="lg:hidden flex flex-col gap-3">
              <button
                onClick={reset}
                className="w-full py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Analyze Another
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
            Could not analyze water label. Ensure text is readable.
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

export default WaterAnalyzer;
