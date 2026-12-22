import modelsArt from "@design/svg/ill_models.svg";
import { catalog } from "../lib/catalog";
import { useModels } from "../lib/models";
import { PackCard } from "../components/PackCard";
import { AppPage, Hero } from "../components/Ui";

export function Models() {
  const states = useModels();
  return (
    <AppPage title="Models">
      <Hero art={modelsArt} tone="tertiary" />
      {catalog.packs.map((pack) => (
        <PackCard key={pack.id} pack={pack} state={states[pack.id]} />
      ))}
    </AppPage>
  );
}
