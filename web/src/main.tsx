import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { applyTokens } from "./lib/tokens";
import "./styles.css";

applyTokens();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
