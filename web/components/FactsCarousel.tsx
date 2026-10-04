import React, { useRef, useEffect } from "react";

export type FactCategory = "warning" | "fun-fact" | "tip";

export interface FactData {
  category: FactCategory;
  title: string;
  text: string;
}

interface FactsCarouselProps {
  facts: FactData[];
  isScanning: boolean;
  title?: string;
  subtitle?: string;
}

const FactsCarousel: React.FC<FactsCarouselProps> = ({
  facts,
  isScanning,
  title = "Did you know?",
  subtitle = "Scrolling for more info...",
}) => {
  const factsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isScanning) return;

    const interval = setInterval(() => {
      if (factsRef.current) {
        const container = factsRef.current;
        const maxScrollLeft = container.scrollWidth - container.clientWidth;
        if (container.scrollLeft >= maxScrollLeft - 10) {
          container.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          container.scrollBy({ left: 304, behavior: "smooth" });
        }
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [isScanning]);

  const getStyles = (category: FactCategory) => {
    // Single neutral surface; state carried by label + icon, not rainbow boxes.
    switch (category) {
      case "warning":
        return {
          card: "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700",
          title: "text-slate-900 dark:text-slate-100",
          text: "text-slate-600 dark:text-slate-400",
          icon: (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-5 h-5 text-slate-500 dark:text-slate-400"
            >
              <path
                fillRule="evenodd"
                d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z"
                clipRule="evenodd"
              />
            </svg>
          ),
        };
      case "fun-fact":
        return {
          card: "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700",
          title: "text-slate-900 dark:text-slate-100",
          text: "text-slate-600 dark:text-slate-400",
          icon: (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-5 h-5 text-slate-500 dark:text-slate-400"
            >
              <path
                fillRule="evenodd"
                d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813a3.75 3.75 0 002.576-2.576l.813-2.846A.75.75 0 019 4.5zM9 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 019 15zm0-9a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0V6.75A.75.75 0 019 6z"
                clipRule="evenodd"
              />
            </svg>
          ),
        };
      case "tip":
        return {
          card: "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700",
          title: "text-slate-900 dark:text-slate-100",
          text: "text-slate-600 dark:text-slate-400",
          icon: (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-5 h-5 text-slate-500 dark:text-slate-400"
            >
              <path d="M3.53 2.47a.75.75 0 00-1.06 1.06l18 18a.75.75 0 101.06-1.06l-18-18zM22.676 12.553a11.249 11.249 0 01-2.631 4.31l-3.099-3.099a5.25 5.25 0 00-6.71-6.71L7.759 4.577a11.217 11.217 0 014.242-.827c4.97 0 9.185 3.223 10.675 7.69.12.362.12.752 0 1.113z" />
              <path d="M15.75 12c0 .18-.013.357-.037.53l-4.244-4.243A3.75 3.75 0 0115.75 12zM12.53 15.713l-4.243-4.244a3.75 3.75 0 004.243 4.243z" />
              <path d="M6.75 12c0-.619.107-1.215.304-1.764l-3.1-3.1a11.25 11.25 0 00-2.63 4.31c-.12.362-.12.752 0 1.114 1.489 4.467 5.704 7.69 10.675 7.69 1.5 0 2.939-.294 4.242-.827l-2.477-2.477A5.25 5.25 0 016.75 12z" />
            </svg>
          ),
        };
    }
  };

  return (
    <div className="w-full text-left border-t border-slate-100 dark:border-slate-700 pt-6">
      <div className="flex items-center gap-2 mb-4 justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="w-5 h-5 text-slate-400 dark:text-slate-500"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
          />
        </svg>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 normal-case tracking-normal">
          {title}
        </p>
      </div>

      <div
        ref={factsRef}
        className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-4 no-scrollbar px-2"
      >
        {facts.map((fact, i) => {
          const styles = getStyles(fact.category);
          return (
            <div
              key={i}
              className={`snap-center shrink-0 w-72 p-6 rounded-xl border shadow-sm flex flex-col ${styles.card}`}
            >
              <div className="flex items-center gap-2 mb-3">
                {styles.icon}
                <h4 className={`font-bold text-base ${styles.title}`}>
                  {fact.title}
                </h4>
              </div>
              <p className={`text-sm leading-relaxed flex-1 ${styles.text}`}>
                {fact.text}
              </p>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-center text-slate-300 dark:text-slate-600 mt-1">
        {subtitle}
      </p>
    </div>
  );
};

export default FactsCarousel;
