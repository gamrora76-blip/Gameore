import {createElement as h} from "react";
import {createRoot} from "react-dom/client";
import AdminLogin from "./pages/AdminLogin.js";
import Dashboard from "./pages/Dashboard.js";
import "./styles/main.css";
import "./styles/dashboard.css";

const dashboard = location.pathname === "/dashboard" || location.hash.startsWith("#dashboard");
if (location.pathname.startsWith("/signup")) history.replaceState(null, "", "/login");
document.title = dashboard ? "Admin dashboard | Gameora" : "Admin login | Gameora";
document.body.classList.toggle("admin", dashboard);
createRoot(document.getElementById("root")).render(h(dashboard ? Dashboard : AdminLogin));
