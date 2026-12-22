import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { applyTokens } from "./lib/tokens";
import { applyTheme } from "./lib/theme";
import "./styles.css";

applyTokens();
applyTheme();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
