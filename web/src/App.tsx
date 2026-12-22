import { useEffect } from "react";
import { BottomNav } from "./components/BottomNav";
import { SiteHeader } from "./components/SiteHeader";
import { startModels } from "./lib/models";
import { useRoute } from "./lib/router";
import { TASKS } from "./lib/tasks";
import { Home } from "./screens/Home";
import { Models } from "./screens/Models";
import { States } from "./screens/States";
import { Task } from "./screens/Task";

const TABS = ["/", "/models"];

function Screen({ route }: { route: string }) {
  const taskId = route.match(/^\/task\/(\w+)$/)?.[1];
  const index = TASKS.findIndex((t) => t.id === taskId);
  if (index >= 0) return <Task task={TASKS[index]} index={index} />;
  if (route === "/models") return <Models />;
  if (route === "/states" && import.meta.env.DEV) return <States />;
  return <Home />;
}

export default function App() {
  const route = useRoute();
  useEffect(() => {
    void startModels();
  }, []);
  return (
    <div className="app">
      <SiteHeader route={route} />
      <main className={route === "/" ? "screen wide" : "screen"} key={route}>
        <Screen route={route} />
      </main>
      {TABS.includes(route) && <BottomNav route={route} />}
    </div>
  );
}
