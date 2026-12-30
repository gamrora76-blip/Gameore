import {createElement as h} from "react";
import {createRoot} from "react-dom/client";
import AdminLogin from "./pages/AdminLogin.js";
import Dashboard from "./pages/Dashboard.js";
import "./styles/main.css";
import "./styles/dashboard.css";

const dashboard = location.pathname === "/admin/dashboard";
document.title = dashboard ? "Admin dashboard | Gameora" : "Gameora Admin";
document.body.classList.toggle("admin", dashboard);
createRoot(document.getElementById("root")).render(h(dashboard ? Dashboard : AdminLogin));
