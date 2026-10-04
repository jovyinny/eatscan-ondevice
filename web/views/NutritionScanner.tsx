import React, { useState } from "react";
import CameraInput from "../components/CameraInput";
import FactsCarousel, { FactData } from "../components/FactsCarousel";
import FeedbackSection from "../components/FeedbackSection";
import { analyzeNutritionImage } from "../services/analysisService";
import { AnalysisStatus, NutritionAnalysis } from "../types";

interface NutritionScannerProps {
  onBack: () => void;
}

const NUTRITION_FACTS: FactData[] = [
  {
    category: "tip",
    title: "Protein Satiety",
    text: "Protein is the most satiating macronutrient. Eating 20-30g per meal helps curb hunger cravings significantly.",
  },
  {
    category: "fun-fact",
    title: "Celery Myth",
    text: 'The idea that celery has "negative calories" is a myth, but it is very low calorie. You burn about 10% of its energy digesting it.',
  },
  {
    category: "warning",
    title: "Hidden Sugar",
    text: 'Low-fat products often contain extra sugar to maintain flavor. Always check the carb count on "healthy" snacks.',
  },
  {
    category: "tip",
    title: "Fiber Math",
    text: 'To find "Net Carbs", subtract Fiber from Total Carbs. Fiber is a carbohydrate that your body cannot digest.',
  },
  {
    category: "fun-fact",
    title: "Spicy Metabolism",
    text: "Capsaicin in chili peppers can slightly boost your metabolism and fat burning, though the effect is temporary.",
  },
  {
    category: "warning",
    title: "Liquid Calories",
    text: "The brain does not register liquid calories (soda, juice) the same way as food, leading to easier overconsumption.",
  },
];

const NutritionScanner: React.FC<NutritionScannerProps> = ({ onBack }) => {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<NutritionAnalysis | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleCapture = async (base64: string) => {
    setImagePreview(`data:image/jpeg;base64,${base64}`);
    setStatus("analyzing");
    try {
      const data = await analyzeNutritionImage(base64);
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

  const handleReportFeedback = (comment: string) => {
    console.log("Feedback Report:", {
      type: "nutrition",
      correct: false,
      comments: comment,
    });
  };

  // Helper for ring color
  const getScoreColor = (score: number) => {
    if (score >= 8)
      return "text-green-500 border-green-500 bg-green-50 dark:bg-green-900/20";
    if (score >= 5)
      return "text-orange-500 border-orange-500 bg-orange-50 dark:bg-orange-900/20";
    return "text-red-500 border-red-500 bg-red-50 dark:bg-red-900/20";
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full">
      <div className="space-y-2 max-w-7xl mx-auto w-full">
        <h2 className="text-3xl font-bold text-amber-600 dark:text-amber-400">
          MacroLens
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg">
          Snap a meal to get an instant breakdown of ingredients, portions, and
          estimated macros.
        </p>
      </div>

      {status === "idle" && (
        <div className="max-w-2xl mx-auto w-full flex flex-col gap-8">
          <CameraInput
            onCapture={handleCapture}
            label="Scan Meal"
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
                  d="M10.5 6a7.5 7.5 0 107.5 7.5h-7.5V6z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 10.5H21A7.5 7.5 0 0013.5 3v7.5z"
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
        <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl shadow-sm border border-amber-100 dark:border-amber-900/20 flex flex-col items-center justify-center text-center space-y-6 max-w-2xl mx-auto w-full">
          <div className="flex flex-col items-center">
            <div className="relative w-16 h-16 mb-4">
              <div className="absolute inset-0 border-4 border-gray-100 dark:border-slate-700 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-amber-500 rounded-full border-t-transparent animate-spin"></div>
            </div>
            <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
              Analyzing Meal...
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-base">
              Estimating portion sizes and calculating nutritional values.
            </p>
          </div>

          <FactsCarousel
            facts={NUTRITION_FACTS}
            isScanning={true}
            title="Nutrition Facts"
            subtitle="Scrolling for more info..."
          />
        </div>
      )}

      {status === "success" && result && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
          {/* Result Column */}
          <div className="flex flex-col gap-6 order-2 lg:order-1">
            <div className="rounded-[2.5rem] p-8 shadow-sm border bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700">
              {/* Header Summary */}
              <div className="flex items-center justify-between mb-8 border-b border-slate-100 dark:border-slate-700 pb-6">
                <div>
                  <p className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">
                    Total Energy
                  </p>
                  <h3 className="text-5xl font-black text-slate-900 dark:text-white tracking-tighter">
                    {result.total_calories}{" "}
                    <span className="text-xl font-medium text-slate-400 dark:text-slate-500">
                      kcal
                    </span>
                  </h3>
                </div>
                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1 mb-1">
                    <p className="text-slate-400 dark:text-slate-500 text-xs font-bold uppercase tracking-wider">
                      Health Score
                    </p>
                    <div className="group relative">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="w-4 h-4 text-slate-400 cursor-help"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8.94 6.94a.75.75 0 11-1.061-1.061 3 3 0 112.871 5.026v.345a.75.75 0 01-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 108.94 6.94zM10 15a1 1 0 100-2 1 1 0 000 2z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <div className="absolute right-0 w-48 p-3 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 shadow-lg mb-2 bottom-full leading-relaxed">
                        Based on nutrient density, processing level, and
                        macronutrient balance. Higher scores indicate more whole
                        foods and better nutrition.
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-20 h-20 rounded-full border-4 flex flex-col items-center justify-center bg-white dark:bg-slate-800 ${getScoreColor(result.health_score)}`}
                  >
                    <span className="text-2xl font-bold leading-none">
                      {result.health_score}
                    </span>
                    <span className="text-[10px] font-bold opacity-80 uppercase text-slate-500 dark:text-slate-400">
                      Out of 10
                    </span>
                  </div>
                </div>
              </div>

              {/* Macro Rings */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                {/* Protein */}
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4 flex flex-col items-center text-center border border-blue-100 dark:border-blue-900/30">
                  <p className="text-blue-600 dark:text-blue-400 font-bold text-lg mb-1">
                    {result.total_protein}g
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wide">
                    Protein
                  </p>
                  <div className="w-full bg-blue-200 dark:bg-blue-900 h-1.5 rounded-full mt-3 overflow-hidden">
                    <div
                      className="bg-blue-500 h-full rounded-full"
                      style={{ width: "60%" }}
                    ></div>
                  </div>
                </div>
                {/* Carbs */}
                <div className="bg-orange-50 dark:bg-orange-900/20 rounded-2xl p-4 flex flex-col items-center text-center border border-orange-100 dark:border-orange-900/30">
                  <p className="text-orange-600 dark:text-orange-400 font-bold text-lg mb-1">
                    {result.total_carbs}g
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wide">
                    Carbs
                  </p>
                  <div className="w-full bg-orange-200 dark:bg-orange-900 h-1.5 rounded-full mt-3 overflow-hidden">
                    <div
                      className="bg-orange-500 h-full rounded-full"
                      style={{ width: "50%" }}
                    ></div>
                  </div>
                </div>
                {/* Fat */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl p-4 flex flex-col items-center text-center border border-yellow-100 dark:border-yellow-900/30">
                  <p className="text-yellow-600 dark:text-yellow-400 font-bold text-lg mb-1">
                    {result.total_fat}g
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wide">
                    Fat
                  </p>
                  <div className="w-full bg-yellow-200 dark:bg-yellow-900 h-1.5 rounded-full mt-3 overflow-hidden">
                    <div
                      className="bg-yellow-500 h-full rounded-full"
                      style={{ width: "30%" }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Insight */}
              <div className="bg-amber-50 dark:bg-amber-900/20 p-5 rounded-2xl border border-amber-100 dark:border-amber-900/30 mb-8 flex gap-4 items-start">
                <div className="p-2 bg-amber-100 dark:bg-amber-800 rounded-full text-amber-600 dark:text-amber-200 shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-5 h-5"
                  >
                    <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
                    <path
                      fillRule="evenodd"
                      d="M1.323 11.447C2.811 6.976 7.028 3.75 12.001 3.75c4.97 0 9.185 3.223 10.675 7.69.12.362.12.752 0 1.113-1.487 4.471-5.705 7.697-10.677 7.697-4.97 0-9.186-3.223-10.675-7.69a1.762 1.762 0 010-1.113zM17.25 12a5.25 5.25 0 11-10.5 0 5.25 5.25 0 0110.5 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wide mb-1">
                    AI Insight
                  </p>
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-200 leading-relaxed">
                    {result.insight}
                  </p>
                </div>
              </div>

              {/* Breakdown List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">
                  Plate Composition
                </h4>
                <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700">
                  {result.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-4 border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-base">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                          {item.portion} • {item.calories} kcal
                        </p>
                      </div>
                      <div className="text-right text-xs font-mono bg-white dark:bg-slate-800 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 shadow-sm">
                        <span className="text-blue-600 dark:text-blue-400 font-bold">
                          P:{item.protein_g}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600 mx-1">
                          |
                        </span>
                        <span className="text-orange-600 dark:text-orange-400 font-bold">
                          C:{item.carbs_g}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600 mx-1">
                          |
                        </span>
                        <span className="text-yellow-600 dark:text-yellow-400 font-bold">
                          F:{item.fat_g}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <FeedbackSection onReport={handleReportFeedback} type="nutrition" />

            <div className="hidden lg:flex gap-4">
              <button
                onClick={reset}
                className="flex-1 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Scan Another Meal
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
              <div className="relative rounded-2xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-700 bg-black">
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
                className="w-full py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              >
                Scan Another Meal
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
            Could not analyze meal. Please ensure the food is clearly visible.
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

export default NutritionScanner;
