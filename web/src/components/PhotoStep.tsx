import { useRef, useState } from "react";
import { CameraDialog } from "./CameraDialog";
import { checkPhoto, type CheckedPhoto, type Fix, type Problem } from "../lib/quality";
import { Icon } from "./Icon";
import { Mascot, type Mood } from "./Mascot";
import { MOOD_COPY } from "./StateView";

export type PhotoState = { kind: "EMPTY" } | { kind: "CHECKING" } | { kind: "CHECKED"; photo: CheckedPhoto };

const PROBLEM_MOOD: Record<Problem, Mood> = { TOO_DARK: "TOO_DARK", GLARE: "GLARE", BLURRY: "BLURRY" };
const FIX_LABEL: Record<Fix, string> = { LIGHT: "Light", GLARE: "Glare", SHARPEN: "Sharpness" };

/** Camera or gallery, then a check that fixes what it can and asks for a retake only when it must. */
export function PhotoStep({ enabled, state, onState, showCard = true }: {
  enabled: boolean;
  state: PhotoState;
  onState: (s: PhotoState) => void;
  showCard?: boolean;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  const [live, setLive] = useState(false);
  // Phones have a camera app behind the file input; other screens get a live view.
  const openCamera = () => (matchMedia("(pointer: coarse)").matches ? camera.current?.click() : setLive(true));

  const pick = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (file) void use(file);
  };
  const use = async (file: File) => {
    setLive(false);
    onState({ kind: "CHECKING" });
    try {
      onState({ kind: "CHECKED", photo: await checkPhoto(file) });
    } catch {
      onState({ kind: "EMPTY" });
    }
  };

  return (
    <>
      {showCard && state.kind !== "EMPTY" && (
        <div className="check-card swap" key={state.kind === "CHECKED" ? state.photo.url : state.kind}>
          <span className="check-thumb">{state.kind === "CHECKED" && <img src={state.photo.url} alt="" />}</span>
          <div className="grow">
            {state.kind === "CHECKING" ? (
              <div className="title-medium">Checking</div>
            ) : (
              <CheckText photo={state.photo} />
            )}
          </div>
          <Mascot mood={state.kind === "CHECKING" ? "SCANNING" : moodFor(state.photo)} size={64} />
        </div>
      )}
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.currentTarget)} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => pick(e.currentTarget)} data-testid="gallery" />
      {live && (
        <CameraDialog onPhoto={use} onGallery={() => { setLive(false); gallery.current?.click(); }} onClose={() => setLive(false)} />
      )}
      <div className="row tight">
        <button className="btn btn-filled grow" disabled={!enabled} onClick={openCamera}>
          <Icon name="camera" size={18} /> Camera
        </button>
        <button className="btn btn-tonal-full grow" disabled={!enabled} onClick={() => gallery.current?.click()}>
          <Icon name="gallery" size={18} /> Gallery
        </button>
      </div>
    </>
  );
}

export const moodFor = (p: CheckedPhoto): Mood => (p.quality.retake ? PROBLEM_MOOD[p.quality.retake] : "SUCCESS");

function CheckText({ photo }: { photo: CheckedPhoto }) {
  const { retake, fixes } = photo.quality;
  if (retake) {
    const copy = MOOD_COPY[PROBLEM_MOOD[retake]];
    return (
      <>
        <div className="title-medium">{copy.title}</div>
        <div className="body-small muted">{copy.body}</div>
      </>
    );
  }
  return (
    <>
      <div className="title-medium">{fixes.length ? "Improved" : "Clear"}</div>
      {fixes.length > 0 && <div className="body-small muted">{fixes.map((f) => FIX_LABEL[f]).join(" · ")}</div>}
    </>
  );
}
