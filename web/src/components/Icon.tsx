import arrowBack from "@material-design-icons/svg/round/arrow_back.svg?raw";
import check from "@material-design-icons/svg/round/check.svg?raw";
import chevronRight from "@material-design-icons/svg/round/chevron_right.svg?raw";
import close from "@material-design-icons/svg/round/close.svg?raw";
import expand from "@material-design-icons/svg/round/expand_more.svg?raw";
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
import textFields from "@material-design-icons/svg/round/text_fields.svg?raw";
import focus from "@material-design-icons/svg/round/center_focus_weak.svg?raw";
import photo from "@material-design-icons/svg/round/photo_camera.svg?raw";
import tune from "@material-design-icons/svg/round/tune.svg?raw";
import docScan from "@material-design-icons/svg/round/document_scanner.svg?raw";
import factCheck from "@material-design-icons/svg/round/fact_check.svg?raw";
import lightbulb from "@material-design-icons/svg/round/lightbulb.svg?raw";
import checkCircle from "@material-design-icons/svg/round/check_circle.svg?raw";
import gallery from "@material-design-icons/svg/round/photo_library.svg?raw";
import lightMode from "@material-design-icons/svg/round/light_mode.svg?raw";
import darkMode from "@material-design-icons/svg/round/dark_mode.svg?raw";
import brightnessAuto from "@material-design-icons/svg/round/brightness_auto.svg?raw";
import warning from "@material-design-icons/svg/round/warning_amber.svg?raw";

/** Material Rounded icons, the same set the Android app uses. */
const ICONS = {
  back: arrowBack,
  check,
  chevron: chevronRight,
  close,
  expand,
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
  gallery,
  textFields,
  focus,
  photo,
  tune,
  docScan,
  factCheck,
  lightbulb,
  checkCircle,
  kitchen,
  restaurant,
  water,
  lightMode,
  darkMode,
  brightnessAuto,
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
