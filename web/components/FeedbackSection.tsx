import React, { useState } from "react";

interface FeedbackSectionProps {
  onReport: (comment: string) => void;
  type: string; // for analytics/logging if needed
}

const FeedbackSection: React.FC<FeedbackSectionProps> = ({ onReport }) => {
  const [feedbackState, setFeedbackState] = useState<
    "idle" | "positive" | "reporting" | "submitted"
  >("idle");
  const [feedbackText, setFeedbackText] = useState("");

  const handleSubmit = () => {
    onReport(feedbackText);
    setFeedbackState("submitted");
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-8 border border-slate-100 dark:border-slate-700 shadow-sm transition-colors duration-150">
      <h4 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-6 text-center">
        {feedbackState === "idle" && "Is this result accurate?"}
        {feedbackState === "reporting" && "Help us improve"}
        {(feedbackState === "positive" || feedbackState === "submitted") &&
          "Feedback Received"}
      </h4>

      {feedbackState === "idle" && (
        <div className="flex justify-center gap-4">
          <button
            onClick={() => setFeedbackState("positive")}
            className="flex items-center gap-2 px-6 py-3 rounded-full border border-slate-200 dark:border-slate-600 dark:text-slate-300 hover:bg-green-50 dark:hover:bg-green-900/30 hover:border-green-200 dark:hover:border-green-800 hover:text-green-700 dark:hover:text-green-400 transition-colors text-base"
          >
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
                d="M6.633 10.5c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00.322-1.672V3a.75.75 0 01.75-.75A2.25 2.25 0 0116.5 4.5c0 1.152-.26 2.247-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 01-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 00-1.423-.23H5.904M14.25 9h2.25M5.904 18.75c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 01-.521-3.507c0-1.553.295-3.036.831-4.396C3.387 10.203 4.167 9.75 5 9.75h1.053c.472 0 .745.556.5.96a8.958 8.958 0 00-1.302 4.665c0 1.194.232 2.333.654 3.375z"
              />
            </svg>
            Yes, Correct
          </button>
          <button
            onClick={() => setFeedbackState("reporting")}
            className="flex items-center gap-2 px-6 py-3 rounded-full border border-slate-200 dark:border-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-900/30 hover:border-red-200 dark:hover:border-red-800 hover:text-red-700 dark:hover:text-red-400 transition-colors text-base"
          >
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
                d="M7.5 15h2.25m8.024-9.75c.011.05.028.1.052.148.591 1.2.924 2.55.924 3.977a8.96 8.96 0 01-.999 4.125m.023-8.25c-.076-.365.183-.75.575-.75h.908c.889 0 1.713.518 1.972 1.368.339 1.11.521 2.287.521 3.507 0 1.553-.295 3.036-.831 4.396C20.613 14.547 19.833 15 19 15h-1.053c-.472 0-.745-.556-.5-.96a8.95 8.95 0 00-1.302-4.665 12.022 12.022 0 00-1.552-3.647M6.633 10.5c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 012.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 00.322-1.672V3a.75.75 0 01.75-.75A2.25 2.25 0 0116.5 4.5c0 1.152-.26 2.247-.723 3.218-.266.558.107 1.282.725 1.282h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 01-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 00-1.423-.23H5.904"
              />
            </svg>
            No, Incorrect
          </button>
        </div>
      )}

      {feedbackState === "reporting" && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <textarea
            className="w-full p-4 text-base border border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-xl mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            placeholder="What was incorrect? Please provide details."
            rows={3}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
          />
          <div className="flex gap-4">
            <button
              onClick={() => setFeedbackState("idle")}
              className="flex-1 py-3 text-base text-slate-500 dark:text-slate-400 font-medium hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="flex-1 py-3 text-base bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700"
            >
              Submit Report
            </button>
          </div>
        </div>
      )}

      {(feedbackState === "positive" || feedbackState === "submitted") && (
        <div className="text-center text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700/50 py-3 rounded-xl font-medium text-base animate-in fade-in duration-300 flex items-center justify-center gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-5 h-5"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
              clipRule="evenodd"
            />
          </svg>
          {feedbackState === "positive"
            ? "Thanks for confirming!"
            : "Report submitted. Thanks!"}
        </div>
      )}
    </div>
  );
};

export default FeedbackSection;
