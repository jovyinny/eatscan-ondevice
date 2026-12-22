import modelsArt from "@design/svg/ill_models.svg";
import { catalog, families, formatSize, packSize } from "../lib/catalog";
import { useModels } from "../lib/models";
import { choose, useTiers } from "../lib/tiers";
import { ModelRow } from "../components/ModelRow";
import { Icon } from "../components/Icon";
import { AppPage } from "../components/Ui";

const TIER_LABEL = { SMALL: "Small", MEDIUM: "Medium" } as const;

export function Models() {
  const states = useModels();
  const chosen = useTiers();
  const groups = families();
  const inUse = groups.map((f) => f.find((p) => p.tier === chosen[p.family]) ?? f[0]);
  const installed = catalog.packs.filter((p) => states[p.id]?.kind === "INSTALLED");
  const bytes = installed.reduce((sum, p) => sum + packSize(p), 0);
  return (
    <AppPage title="Models">
      <div className="summary">
        <div className="grow">
          <div className="title-medium">{inUse.filter((p) => states[p.id]?.kind === "INSTALLED").length}/{inUse.length} ready</div>
          <div className="body-small muted">{formatSize(bytes)} on device</div>
        </div>
        <img src={modelsArt} alt="" />
      </div>
      {inUse.map((pack, i) => (
        <div className="group model-card" key={pack.family}>
          <ModelRow pack={pack} state={states[pack.id]} />
          {groups[i].length > 1 && (
            <div className="segmented" role="radiogroup" aria-label={`${pack.name} size`}>
              {groups[i].map((p) => (
                <button key={p.id} role="radio" aria-checked={p.id === pack.id} onClick={() => choose(p.family, p.tier)}>
                  {states[p.id]?.kind === "INSTALLED" && <Icon name="checkCircle" size={18} />}
                  {TIER_LABEL[p.tier]} · {formatSize(packSize(p))}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </AppPage>
  );
}
