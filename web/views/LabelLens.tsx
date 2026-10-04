import React, { useState } from "react";
import CameraInput from "../components/CameraInput";
import { analyzeIngredientLabel } from "../services/analysisService";
import { AnalysisStatus, IngredientAnalysis } from "../types";

interface LabelLensProps {
  onBack: () => void;
}

// deslop-ignore-next-line 15 -- dietary filter identity, not decoration
const DIETARY_OPTIONS = [
  { id: "vegan", label: "Vegan", icon: "🌱" },
  { id: "gluten_free", label: "Gluten Free", icon: "🌾" },
  { id: "nut_free", label: "Nut Free", icon: "🥜" },
  { id: "dairy_free", label: "Dairy Free", icon: "🥛" },
  { id: "no_sugar", label: "No Added Sugar", icon: "🍬" },
  { id: "clean_label", label: "Clean Label", icon: "🏷️" }, // No artificial additives
];

const LabelLens: React.FC<LabelLensProps> = ({ onBack }) => {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<IngredientAnalysis | null>(null);
  const [preferences, setPreferences] = useState<string[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const togglePreference = (id: string) => {
    setPreferences((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const handleCapture = async (base64: string) => {
    setImagePreview(`data:image/jpeg;base64,${base64}`);
    setStatus("analyzing");
    try {
      const data = await analyzeIngredientLabel(base64, preferences);
      setResult(data);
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

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
      <div className="space-y-2 max-w-7xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-teal-800 dark:text-teal-400">
          Label Lens
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg">
          Decode ingredients lists for hidden allergens, additives, and dietary
          conflicts.
        </p>
      </div>

      {status === "idle" && (
        <div className="max-w-2xl mx-auto w-full flex flex-col gap-8">
          {/* Preference Selector */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-100 dark:border-slate-700">
            <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 normal-case tracking-normal mb-3">
              Select Your Needs
            </h3>
            <div className="flex flex-wrap gap-3">
              {DIETARY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => togglePreference(opt.id)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors duration-150 border-2 flex items-center gap-2 ${
                    preferences.includes(opt.id)
                      ? "border-teal-500 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300"
                      : "border-slate-200 dark:border-slate-700 bg-transparent text-slate-500 dark:text-slate-400 hover:border-teal-200"
                  }`}
                >
                  <span>{opt.icon}</span> {opt.label}
                </button>
              ))}
            </div>
          </div>

          <CameraInput
            onCapture={handleCapture}
            label="Scan Ingredients"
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
                  d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                />
              </svg>
            }
          />

          <div className="flex justify-center">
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
        <div className="bg-white dark:bg-slate-800 p-12 rounded-xl shadow-sm border border-teal-100 dark:border-teal-900/20 flex flex-col items-center justify-center text-center space-y-6 max-w-xl mx-auto w-full h-96">
          <div className="relative w-20 h-20 mb-4">
            <div className="absolute inset-0 border-4 border-gray-100 dark:border-slate-700 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-teal-500 rounded-full border-t-transparent animate-spin"></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            Decoding Label...
          </h3>
          <p className="text-slate-500 dark:text-slate-400">
            Cross-referencing chemicals against your profile.
          </p>
        </div>
      )}

      {status === "success" && result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
          {/* Result Column */}
          <div className="flex flex-col gap-6 order-2 lg:order-1">
            <div
              className={`rounded-xl p-8 shadow-sm border-2 transition-colors duration-150 ${
                result.status === "safe"
                  ? "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600"
                  : result.status === "caution"
                    ? "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600"
                    : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600"
              }`}
            >
              {/* Verdict Header */}
              <div className="flex items-center gap-4 mb-6">
                <div
                  className={`p-4 rounded-full ${
                    result.status === "safe"
                      ? "bg-green-200 text-green-700"
                      : result.status === "caution"
                        ? "bg-slate-200 text-slate-600"
                        : "bg-red-200 text-red-700"
                  }`}
                >
                  {result.status === "safe" && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2.5}
                      stroke="currentColor"
                      className="w-8 h-8"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4.5 12.75l6 6 9-13.5"
                      />
                    </svg>
                  )}
                  {result.status === "caution" && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2.5}
                      stroke="currentColor"
                      className="w-8 h-8"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.008v.008h-.008v-.008z"
                      />
                    </svg>
                  )}
                  {result.status === "unsafe" && (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2.5}
                      stroke="currentColor"
                      className="w-8 h-8"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008h-.008v-.008z"
                      />
                    </svg>
                  )}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white normal-case tracking-tight">
                    {result.verdict_title}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-snug">
                    {result.verdict_description}
                  </p>
                </div>
              </div>

              {/* Processing Badge */}
              {result.ultra_processed && (
                <div className="mb-6 inline-flex items-center gap-2 px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full text-xs font-medium">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="w-3 h-3"
                  >
                    <path
                      fillRule="evenodd"
                      d="M13.5 4.938a7 7 0 11-9.006 1.737c.202-.257.59-.218.793.08a5.002 5.002 0 007.82.217c.196-.292.583-.33.793-.08zM13.5 6a3 3 0 10-6 0c0 .732.221 1.416.606 1.988a.999.999 0 01-.8 1.583 5.001 5.001 0 001.527 2.76.75.75 0 001.127-1.069 3.5 3.5 0 01-3.237-1.556 1 1 0 011.66-1.108c.277.416.71.69 1.206.69.722 0 1.353-.393 1.685-.986a.75.75 0 111.332.693A3.003 3.003 0 0013.5 6z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Ultra-Processed Detected
                </div>
              )}

              {/* Flagged Ingredients List */}
              {result.flagged_ingredients.length > 0 ? (
                <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
                  <h4 className="text-sm font-medium text-slate-500 dark:text-slate-400 normal-case tracking-normal mb-3">
                    Issues Found
                  </h4>
                  <div className="space-y-4">
                    {result.flagged_ingredients.map((item, idx) => (
                      <div key={idx} className="flex gap-3 items-start">
                        <div
                          className={`mt-1 w-2 h-2 rounded-full shrink-0 ${item.severity === "high" ? "bg-red-500" : "bg-orange-400"}`}
                        ></div>
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">
                            {item.ingredient}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {item.reason}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 dark:bg-slate-900/60 p-6 rounded-xl text-slate-600 dark:text-slate-300 font-medium text-center border border-slate-200 dark:border-slate-700">
                  No flagged ingredients found based on your filters!
                </div>
              )}

              {/* Positive Highlights */}
              {result.positive_highlights.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {result.positive_highlights.map((highlight, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-sm"
                    >
                      {highlight}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden lg:flex gap-4">
              <button
                onClick={reset}
                className="flex-1 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors duration-150 shadow-sm"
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

          {/* Image Column */}
          <div className="flex flex-col gap-4 order-1 lg:order-2">
            {imagePreview && (
              <div className="relative rounded-xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-700 bg-black">
                <img
                  src={imagePreview}
                  alt="Captured"
                  className="w-full h-auto block opacity-90"
                />
              </div>
            )}
            <div className="lg:hidden flex flex-col gap-3">
              <button
                onClick={reset}
                className="w-full py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors duration-150 shadow-sm"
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
        </div>
      )}

      {status === "error" && (
        <div className="p-8 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-center max-w-lg mx-auto">
          <p className="text-slate-700 dark:text-slate-300 font-medium mb-4">
            Could not analyze labels. Ensure ingredients are legible.
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={reset}
              className="px-6 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold shadow-sm"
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

export default LabelLens;
