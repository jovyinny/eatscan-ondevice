import modelsArt from "@design/svg/ill_models.svg";
import { catalog, families, formatSize, packForTier, packSize } from "../lib/catalog";
import { useModels } from "../lib/models";
import { useTiers } from "../lib/tiers";
import { ModelCard } from "../components/ModelRow";
import { AppPage } from "../components/Ui";

export function Models() {
  const states = useModels();
  const chosen = useTiers();
  const installed = (p: { id: string }) => states[p.id]?.kind === "INSTALLED";
  const groups = families();
  const inUse = groups.map((f) => packForTier(f[0].tasks[0], chosen, installed)!);
  const bytes = catalog.packs.filter(installed).reduce((sum, p) => sum + packSize(p), 0);
  return (
    <AppPage title="Models">
      <div className="summary">
        <div className="grow">
          <div className="title-medium">{inUse.filter(installed).length}/{inUse.length} ready</div>
          <div className="body-small muted">{formatSize(bytes)} on device</div>
        </div>
        <img src={modelsArt} alt="" />
      </div>
      {groups.map((sizes, i) => (
        <ModelCard key={sizes[0].family} sizes={sizes} inUse={inUse[i]} states={states} />
      ))}
    </AppPage>
  );
}
