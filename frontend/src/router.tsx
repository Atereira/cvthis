import { createBrowserRouter, Navigate } from "react-router";
import { LoginPage } from "./auth/LoginPage.tsx";
import { ProtectedRoute } from "./auth/ProtectedRoute.tsx";
import { JobsPage } from "./jobs/JobsPage.tsx";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [{ path: "/jobs", element: <JobsPage /> }],
  },
  { path: "*", element: <Navigate to="/jobs" replace /> },
]);
