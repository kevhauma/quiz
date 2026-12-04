import { createRoot } from "react-dom/client";
// Self-hosted fonts (no Google Fonts CDN: PRODUCT.md promises no tracking).
import "@fontsource/alfa-slab-one/400.css";
import "@fontsource/josefin-sans/600.css";
import "@fontsource/josefin-sans/700.css";
import "./index.css";
import { App } from "./App.tsx";

createRoot(document.getElementById("root")!).render(<App />);
