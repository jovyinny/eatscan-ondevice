import arrowBack from "@material-design-icons/svg/round/arrow_back.svg?raw";
import check from "@material-design-icons/svg/round/check.svg?raw";
import chevronRight from "@material-design-icons/svg/round/chevron_right.svg?raw";
import close from "@material-design-icons/svg/round/close.svg?raw";
import cloudDownload from "@material-design-icons/svg/round/cloud_download.svg?raw";
import deleteOutline from "@material-design-icons/svg/round/delete_outline.svg?raw";
import documentScanner from "@material-design-icons/svg/round/document_scanner.svg?raw";
import download from "@material-design-icons/svg/round/download.svg?raw";
import event from "@material-design-icons/svg/round/event_available.svg?raw";
import memory from "@material-design-icons/svg/round/memory.svg?raw";
import offlineBolt from "@material-design-icons/svg/round/offline_bolt.svg?raw";
import camera from "@material-design-icons/svg/round/photo_camera.svg?raw";
import receipt from "@material-design-icons/svg/round/receipt_long.svg?raw";
import refresh from "@material-design-icons/svg/round/refresh.svg?raw";
import kitchen from "@material-design-icons/svg/round/kitchen.svg?raw";
import restaurant from "@material-design-icons/svg/round/restaurant.svg?raw";
import water from "@material-design-icons/svg/round/water_drop.svg?raw";
import warning from "@material-design-icons/svg/round/warning_amber.svg?raw";

/** Material Rounded icons, the same set the Android app uses. */
const ICONS = {
  back: arrowBack,
  check,
  chevron: chevronRight,
  close,
  cloudDownload,
  delete: deleteOutline,
  scan: documentScanner,
  download,
  event,
  memory,
  offline: offlineBolt,
  camera,
  receipt,
  refresh,
  warning,
  kitchen,
  restaurant,
  water,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <span
      className="icon"
      aria-hidden
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
