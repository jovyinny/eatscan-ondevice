import { MOODS } from "../components/Mascot";
import { StateView } from "../components/StateView";
import { AppPage } from "../components/Ui";

/** Dev-only gallery of every mascot state, for design review. */
export function States() {
  return (
    <AppPage title="States" withBack>
      <div className="grid-2">
        {MOODS.map((mood) => (
          <div key={mood} className="card">
            <StateView mood={mood} size={96} />
          </div>
        ))}
      </div>
    </AppPage>
  );
}
