import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { LanguageProvider } from "./i18n/LanguageProvider";
import { LoadingSkeleton } from "./components/LoadingSkeleton";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";

const DonorDashboardPage = lazy(() =>
  import("./pages/DonorDashboardPage").then((m) => ({ default: m.DonorDashboardPage })),
);
const BatchFormPage = lazy(() =>
  import("./pages/BatchFormPage").then((m) => ({ default: m.BatchFormPage })),
);
const BatchDetailPage = lazy(() =>
  import("./pages/BatchDetailPage").then((m) => ({ default: m.BatchDetailPage })),
);
const RecipientDashboardPage = lazy(() =>
  import("./pages/RecipientDashboardPage").then((m) => ({ default: m.RecipientDashboardPage })),
);
const AdminDashboardPage = lazy(() =>
  import("./pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage })),
);
const MapPage = lazy(() =>
  import("./pages/MapPage").then((m) => ({ default: m.MapPage })),
);
const TrackingPage = lazy(() =>
  import("./pages/TrackingPage").then((m) => ({ default: m.TrackingPage })),
);

function RouteFallback() {
  return (
    <main className="min-h-screen bg-canvas p-6 sm:p-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <LoadingSkeleton variant="stats" />
        <LoadingSkeleton rows={4} />
      </div>
    </main>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />

                  <Route path="/donor" element={<DonorDashboardPage />} />
                  <Route path="/donor/batches/new" element={<BatchFormPage mode="create" />} />
                  <Route path="/donor/batches/:batchId" element={<BatchDetailPage />} />
                  <Route path="/donor/batches/:batchId/edit" element={<BatchFormPage mode="edit" />} />

                  <Route path="/recipient" element={<RecipientDashboardPage section="overview" />} />
                  <Route path="/recipient/offers" element={<RecipientDashboardPage section="offers" />} />
                  <Route path="/recipient/profile" element={<RecipientDashboardPage section="profile" />} />

                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="/map" element={<MapPage />} />
                  <Route path="/tracking" element={<TrackingPage />} />
                  <Route path="/tracking/:batchId" element={<TrackingPage />} />

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
