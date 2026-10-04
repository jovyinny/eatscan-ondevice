import React, { useRef, useState, useEffect } from "react";

interface CameraInputProps {
  onCapture: (base64: string) => void;
  label: string;
  icon?: React.ReactNode;
  autoSubmit?: boolean;
}

// Helper to crop image based on normalized bounding box [ymin, xmin, ymax, xmax] (0-1000)
export const cropImageToBox = async (
  base64: string,
  box: number[],
): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${base64}`;
    img.onload = () => {
      const [ymin, xmin, ymax, xmax] = box;
      const canvas = document.createElement("canvas");

      // Convert normalized coordinates (0-1000) to pixels
      const x = (xmin / 1000) * img.width;
      const y = (ymin / 1000) * img.height;
      const w = ((xmax - xmin) / 1000) * img.width;
      const h = ((ymax - ymin) / 1000) * img.height;

      // Add padding (15%) to give context, clamped to image bounds
      const padX = w * 0.15;
      const padY = h * 0.15;

      const finalX = Math.max(0, x - padX);
      const finalY = Math.max(0, y - padY);
      const finalW = Math.min(img.width - finalX, w + padX * 2);
      const finalH = Math.min(img.height - finalY, h + padY * 2);

      canvas.width = finalW;
      canvas.height = finalH;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(
          img,
          finalX,
          finalY,
          finalW,
          finalH,
          0,
          0,
          finalW,
          finalH,
        );
        resolve(canvas.toDataURL("image/jpeg", 0.9).split(",")[1]);
      } else {
        resolve(base64); // Fallback to original if context fails
      }
    };
    img.onerror = () => {
      console.warn("Failed to load image for cropping");
      resolve(base64); // Fallback to original
    };
  });
};

const CameraInput: React.FC<CameraInputProps> = ({
  onCapture,
  label,
  icon,
  autoSubmit = false,
}) => {
  // Modes: 'initial' (button), 'camera' (live feed), 'edit' (review), 'crop' (manual crop)
  const [mode, setMode] = useState<"initial" | "camera" | "edit" | "crop">(
    "initial",
  );

  // Camera State
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Editor / History State
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Crop State
  const [cropRect, setCropRect] = useState({ x: 10, y: 10, w: 80, h: 60 }); // Percentages
  const cropRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef<{
    type: "move" | "nw" | "ne" | "sw" | "se";
    startX: number;
    startY: number;
    startRect: typeof cropRect;
  } | null>(null);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Attach stream to video element when entering camera mode
  useEffect(() => {
    if (mode === "camera" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current
        .play()
        .catch((e) => console.error("Error playing video:", e));
    }
  }, [mode]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    setIsLoading(true);
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 2160 }, // Request 4K if available
          height: { ideal: 2160 },
        },
      });
      streamRef.current = stream;
      setMode("camera");
    } catch (err) {
      console.error("Camera Error:", err);
      setCameraError(
        "Unable to access camera. Please check permissions or use the upload button.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const initializeEditor = (base64: string) => {
    setHistory([base64]);
    setHistoryIndex(0);
    setMode("edit");
    setIsLoading(false);
  };

  const handleCapturePhoto = async () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      // Limit capture resolution initially
      const MAX_CAPTURE = 2160;
      let w = videoRef.current.videoWidth;
      let h = videoRef.current.videoHeight;

      if (w > MAX_CAPTURE || h > MAX_CAPTURE) {
        const ratio = w / h;
        if (w > h) {
          w = MAX_CAPTURE;
          h = w / ratio;
        } else {
          h = MAX_CAPTURE;
          w = h * ratio;
        }
      }

      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, w, h);
        const base64 = canvas.toDataURL("image/jpeg", 0.9).split(",")[1];

        stopCamera();

        if (autoSubmit) {
          // Skip edit mode, resize and submit immediately
          setIsLoading(true);
          const resized = await resizeImageForApi(base64);
          onCapture(resized);
        } else {
          initializeEditor(base64);
        }
      }
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setIsLoading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        if (autoSubmit) {
          const resized = await resizeImageForApi(base64);
          onCapture(resized);
        } else {
          initializeEditor(base64);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // --- EDITOR LOGIC ---

  const getCurrentSearchImage = () => history[historyIndex];

  const pushToHistory = (newBase64: string) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newBase64);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) setHistoryIndex((prev) => prev - 1);
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) setHistoryIndex((prev) => prev + 1);
  };

  const applyTransformation = (
    transformFn: (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      canvas: HTMLCanvasElement,
    ) => void,
  ) => {
    const currentBase64 = getCurrentSearchImage();
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (ctx) {
        transformFn(ctx, img, canvas);
        const newBase64 = canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
        pushToHistory(newBase64);
      }
    };
    img.src = `data:image/jpeg;base64,${currentBase64}`;
  };

  const handleRotate = () => {
    applyTransformation((ctx, img, canvas) => {
      canvas.width = img.height;
      canvas.height = img.width;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((90 * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
    });
  };

  // --- CROPPER LOGIC ---

  const startCrop = () => {
    setCropRect({ x: 10, y: 10, w: 80, h: 60 }); // Reset crop box
    setMode("crop");
  };

  const performCrop = () => {
    const currentBase64 = getCurrentSearchImage();
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Calculate actual pixel coordinates from percentages
        const sx = (cropRect.x / 100) * img.width;
        const sy = (cropRect.y / 100) * img.height;
        const sw = (cropRect.w / 100) * img.width;
        const sh = (cropRect.h / 100) * img.height;

        canvas.width = sw;
        canvas.height = sh;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

        const newBase64 = canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
        pushToHistory(newBase64);
        setMode("edit");
      }
    };
    img.src = `data:image/jpeg;base64,${currentBase64}`;
  };

  // Touch/Mouse handlers for Cropping
  const handleDragStart = (
    e: React.MouseEvent | React.TouchEvent,
    type: "move" | "nw" | "ne" | "sw" | "se",
  ) => {
    e.preventDefault(); // Prevent scroll
    const clientX =
      "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY =
      "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    isDraggingRef.current = {
      type,
      startX: clientX,
      startY: clientY,
      startRect: { ...cropRect },
    };
  };

  const handleDragMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDraggingRef.current || !cropRef.current) return;
    e.preventDefault();

    const clientX =
      "touches" in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY =
      "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    const deltaXPx = clientX - isDraggingRef.current.startX;
    const deltaYPx = clientY - isDraggingRef.current.startY;

    // Convert pixel delta to percentage delta
    const containerRect = cropRef.current.getBoundingClientRect();
    const deltaX = (deltaXPx / containerRect.width) * 100;
    const deltaY = (deltaYPx / containerRect.height) * 100;

    const { type, startRect } = isDraggingRef.current;
    const newRect = { ...startRect };

    if (type === "move") {
      newRect.x = Math.max(0, Math.min(100 - newRect.w, startRect.x + deltaX));
      newRect.y = Math.max(0, Math.min(100 - newRect.h, startRect.y + deltaY));
    } else {
      if (type.includes("n")) {
        const maxY = startRect.y + startRect.h - 5; // Min height 5%
        newRect.y = Math.min(maxY, Math.max(0, startRect.y + deltaY));
        newRect.h = startRect.h + (startRect.y - newRect.y);
      }
      if (type.includes("s")) {
        newRect.h = Math.max(
          5,
          Math.min(100 - startRect.y, startRect.h + deltaY),
        );
      }
      if (type.includes("w")) {
        const maxX = startRect.x + startRect.w - 5; // Min width 5%
        newRect.x = Math.min(maxX, Math.max(0, startRect.x + deltaX));
        newRect.w = startRect.w + (startRect.x - newRect.x);
      }
      if (type.includes("e")) {
        newRect.w = Math.max(
          5,
          Math.min(100 - startRect.x, startRect.w + deltaX),
        );
      }
    }

    setCropRect(newRect);
  };

  const handleDragEnd = () => {
    isDraggingRef.current = null;
  };

  // Helper to downscale image for API
  const resizeImageForApi = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = `data:image/jpeg;base64,${base64Str}`;
      img.onload = () => {
        // Significantly increased from 1024 to 2048 to improve OCR on small text details
        // Quality increased to 0.85
        const MAX_DIM = 2048;
        let w = img.width;
        let h = img.height;

        if (w > h) {
          if (w > MAX_DIM) {
            h = Math.round(h * (MAX_DIM / w));
            w = MAX_DIM;
          }
        } else {
          if (h > MAX_DIM) {
            w = Math.round(w * (MAX_DIM / h));
            h = MAX_DIM;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const result = canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
          resolve(result);
        } else {
          resolve(base64Str); // Fallback
        }
      };
      img.onerror = () => resolve(base64Str); // Fallback
    });
  };

  const handleConfirm = async () => {
    // Resize before sending to API
    setIsLoading(true);
    const original = getCurrentSearchImage();
    const resized = await resizeImageForApi(original);
    onCapture(resized);
  };

  const handleCancelEdit = () => {
    setHistory([]);
    setHistoryIndex(-1);
    setMode("initial");
  };

  // --- RENDERING ---

  // 1. CROP MODE
  if (mode === "crop") {
    return (
      <div
        className="fixed inset-0 z-50 bg-black flex flex-col"
        onMouseMove={(e) => handleDragMove(e)}
        onTouchMove={(e) => handleDragMove(e)}
        onMouseUp={handleDragEnd}
        onTouchEnd={handleDragEnd}
        onMouseLeave={handleDragEnd}
      >
        <div className="flex-1 relative flex items-center justify-center p-4">
          {/* Container for Image & Crop Overlay */}
          <div ref={cropRef} className="relative w-full max-w-lg shadow-2xl">
            <img
              src={`data:image/jpeg;base64,${getCurrentSearchImage()}`}
              alt="Crop Target"
              className="w-full h-auto select-none pointer-events-none"
              draggable={false}
            />

            {/* Dark Overlay (Outside Selection) */}
            <div className="absolute inset-0 bg-black/50">
              {/* Cutout (Inside Selection) */}
              <div
                style={{
                  left: `${cropRect.x}%`,
                  top: `${cropRect.y}%`,
                  width: `${cropRect.w}%`,
                  height: `${cropRect.h}%`,
                }}
                className="absolute shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] outline outline-2 outline-white cursor-move"
                onMouseDown={(e) => handleDragStart(e, "move")}
                onTouchStart={(e) => handleDragStart(e, "move")}
              >
                {/* Grid Lines */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-50">
                  <div className="border-r border-white/50 col-span-1"></div>
                  <div className="border-r border-white/50 col-span-1"></div>
                  <div className="col-span-1"></div>
                  <div className="border-b border-white/50 w-full absolute top-1/3"></div>
                  <div className="border-b border-white/50 w-full absolute top-2/3"></div>
                </div>

                {/* Handles */}
                {/* NW */}
                <div
                  className="absolute -top-3 -left-3 w-8 h-8 flex items-center justify-center cursor-nw-resize z-20"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "nw");
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "nw");
                  }}
                >
                  <div className="w-4 h-4 bg-primary-500 border-2 border-white rounded-full shadow"></div>
                </div>
                {/* NE */}
                <div
                  className="absolute -top-3 -right-3 w-8 h-8 flex items-center justify-center cursor-ne-resize z-20"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "ne");
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "ne");
                  }}
                >
                  <div className="w-4 h-4 bg-primary-500 border-2 border-white rounded-full shadow"></div>
                </div>
                {/* SW */}
                <div
                  className="absolute -bottom-3 -left-3 w-8 h-8 flex items-center justify-center cursor-sw-resize z-20"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "sw");
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "sw");
                  }}
                >
                  <div className="w-4 h-4 bg-primary-500 border-2 border-white rounded-full shadow"></div>
                </div>
                {/* SE */}
                <div
                  className="absolute -bottom-3 -right-3 w-8 h-8 flex items-center justify-center cursor-se-resize z-20"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "se");
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    handleDragStart(e, "se");
                  }}
                >
                  <div className="w-4 h-4 bg-primary-500 border-2 border-white rounded-full shadow"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="p-6 bg-slate-900 flex justify-between gap-4">
          <button
            onClick={() => setMode("edit")}
            className="px-6 py-3 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={performCrop}
            className="flex-1 px-6 py-3 rounded-xl bg-primary-600 text-white font-bold hover:bg-primary-500 shadow-lg shadow-primary-500/25"
          >
            Apply Crop
          </button>
        </div>
      </div>
    );
  }

  // 2. EDIT MODE
  if (mode === "edit") {
    return (
      <div className="w-full bg-slate-900 rounded-xl overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-300">
        <div className="relative aspect-[3/4] bg-black">
          <img
            src={`data:image/jpeg;base64,${getCurrentSearchImage()}`}
            alt="Preview"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Editor Toolbar */}
        <div className="p-4 bg-slate-800 border-t border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div className="flex gap-2">
              <button
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="p-2 rounded-lg bg-slate-700 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
                title="Undo"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-5 h-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3"
                  />
                </svg>
              </button>
              <button
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="p-2 rounded-lg bg-slate-700 text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors"
                title="Redo"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-5 h-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 15l6-6m0 0l-6-6m6 6H9a6 6 0 000 12h3"
                  />
                </svg>
              </button>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleRotate}
                className="px-3 py-2 rounded-lg bg-slate-700 text-white text-xs font-medium hover:bg-slate-600 flex items-center gap-1"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-4 h-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                  />
                </svg>
                Rotate
              </button>
              <button
                onClick={startCrop}
                className="px-3 py-2 rounded-lg bg-slate-700 text-white text-xs font-medium hover:bg-slate-600 flex items-center gap-1"
                title="Manual Crop"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  className="w-4 h-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
                  />
                </svg>
                Crop
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={handleCancelEdit}
              className="flex-1 py-3 text-slate-300 font-medium bg-transparent border border-slate-600 rounded-xl hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 py-3 text-white font-bold bg-primary-600 rounded-xl hover:bg-primary-500 transition-colors shadow-lg shadow-primary-500/20"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                  Processing...
                </span>
              ) : (
                "Confirm & Analyze"
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. CAMERA MODE
  if (mode === "camera") {
    return (
      <div className="relative w-full max-w-md mx-auto bg-black rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-[3/4] max-h-[70vh] flex flex-col animate-in fade-in duration-300">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between z-10 pointer-events-auto">
          <button
            onClick={() => {
              stopCamera();
              setMode("initial");
            }}
            className="px-4 py-2 text-white font-medium bg-white/20 rounded-full hover:bg-white/30 transition-colors duration-150"
          >
            Cancel
          </button>

          <button
            onClick={handleCapturePhoto}
            disabled={isLoading}
            className="p-1 rounded-full border-4 border-white transition-transform  "
          >
            {isLoading && autoSubmit ? (
              <div className="w-16 h-16 bg-white/50 rounded-full flex items-center justify-center">
                <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
              </div>
            ) : (
              <div className="w-16 h-16 bg-white rounded-full shadow-inner"></div>
            )}
          </button>

          <div className="w-20"></div>
        </div>
      </div>
    );
  }

  // 4. INITIAL MODE
  return (
    <div className="w-full space-y-3">
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      {cameraError && (
        <div className="p-3 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm rounded-xl border border-slate-200 dark:border-slate-700 mb-2">
          <b>Error</b> — {cameraError}
        </div>
      )}

      <button
        onClick={startCamera}
        disabled={isLoading}
        className={`
          w-full flex flex-col items-center justify-center p-8
          border-2 border-dashed rounded-xl transition-colors duration-150
          ${
            isLoading
              ? "border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 cursor-wait"
              : "border-primary-500 bg-primary-50 dark:bg-primary-900/10 dark:hover:bg-primary-900/20 active:bg-primary-100 dark:active:bg-primary-900/30 hover:bg-primary-100 "
          }
        `}
      >
        {isLoading ? (
          <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full mb-2"></div>
        ) : (
          <div className="text-primary-600 dark:text-primary-400 mb-2">
            {icon || (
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
                  d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z"
                />
              </svg>
            )}
          </div>
        )}
        <span className="font-semibold text-primary-700 dark:text-primary-300 text-lg">
          {isLoading ? "Accessing Camera..." : label}
        </span>
        <span className="text-xs text-primary-500 dark:text-primary-400 mt-1">
          Tap to use Camera
        </span>
      </button>

      {!isLoading && (
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-3 text-slate-500 dark:text-slate-400 font-medium text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors flex items-center justify-center gap-2"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
            />
          </svg>
          Upload from Gallery
        </button>
      )}
    </div>
  );
};

export default CameraInput;
