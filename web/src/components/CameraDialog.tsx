import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

type CameraError = "BLOCKED" | "NO_CAMERA";
const ERROR_TEXT: Record<CameraError, string> = { BLOCKED: "Camera blocked", NO_CAMERA: "No camera found" };

/** Live camera for screens without a camera app: asks for access, shows the view, takes one photo. */
export function CameraDialog({ onPhoto, onGallery, onClose }: {
  onPhoto: (file: File) => void;
  onGallery: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<CameraError | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
    let stream: MediaStream | undefined;
    let stopped = false;
    if (!navigator.mediaDevices) {
      setError("NO_CAMERA");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch((e: DOMException) => setError(e.name === "NotAllowedError" || e.name === "SecurityError" ? "BLOCKED" : "NO_CAMERA"));
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const shoot = () => {
    const v = video.current;
    if (!v?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    canvas.toBlob((b) => b && onPhoto(new File([b], "camera.jpg", { type: "image/jpeg" })), "image/jpeg", 0.92);
  };

  return (
    <dialog ref={dialog} className="camera-dialog" onClose={onClose}>
      <div className="camera-view">
        {error ? (
          <div className="state">
            <Icon name="camera" size={40} />
            <div className="title-medium">{ERROR_TEXT[error]}</div>
            <button className="btn btn-filled" onClick={onGallery}>
              <Icon name="gallery" size={18} /> Gallery
            </button>
          </div>
        ) : (
          <video ref={video} autoPlay playsInline muted onPlaying={() => setLive(true)} />
        )}
        <button className="icon-btn camera-close" aria-label="Close" onClick={() => dialog.current?.close()}>
          <Icon name="close" />
        </button>
      </div>
      {!error && (
        <div className="camera-bar">
          <button className="shutter" aria-label="Take photo" disabled={!live} onClick={shoot} />
        </div>
      )}
    </dialog>
  );
}
