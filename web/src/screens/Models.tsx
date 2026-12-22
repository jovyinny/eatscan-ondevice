import modelsArt from "@design/svg/ill_models.svg";
import { catalog, formatSize, packSize } from "../lib/catalog";
import { useModels } from "../lib/models";
import { ModelRow } from "../components/ModelRow";
import { AppPage } from "../components/Ui";

export function Models() {
  const states = useModels();
  const installed = catalog.packs.filter((p) => states[p.id]?.kind === "INSTALLED");
  const bytes = installed.reduce((sum, p) => sum + packSize(p), 0);
  return (
    <AppPage title="Models">
      <div className="summary">
        <div className="grow">
          <div className="title-medium">{installed.length}/{catalog.packs.length} ready</div>
          <div className="body-small muted">{formatSize(bytes)} on device</div>
        </div>
        <img src={modelsArt} alt="" />
      </div>
      <div className="group">
        {catalog.packs.map((pack) => (
          <ModelRow key={pack.id} pack={pack} state={states[pack.id]} />
        ))}
      </div>
    </AppPage>
  );
}
