import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import "./styles.css";
import "./styles/home.css";
import "./styles/footer.css";
import "./styles/pages.css";
import "./styles/contact.css";
import "./styles/about.css";
import "./styles/services.css";
import "./styles/news.css";
import "./styles/projects.css";
import "./styles/auth.css";
import "./styles/portal.css";
import "./styles/dashboard.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);