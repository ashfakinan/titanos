import { useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { MobileTopHeader } from "@/components/account-badge";
import { AppSidebar, MobileNav } from "@/components/app-sidebar";
import { ConfettiCanvas, registerConfetti, type ConfettiHandle } from "@/components/confetti";
import { ErrorBoundary } from "@/components/error-boundary";
import { Toaster } from "@/components/ui/sonner";
import { StoreProvider } from "@/lib/store";
import { DashboardPage } from "@/pages/DashboardPage";
import { WorkoutPage } from "@/pages/WorkoutPage";
import { CoachPage } from "@/pages/CoachPage";
import { CaloriesPage } from "@/pages/CaloriesPage";
import { CustomizePage } from "@/pages/CustomizePage";
import { LibraryPage } from "@/pages/LibraryPage";
import { ProgressPage } from "@/pages/ProgressPage";
import { ToolsPage } from "@/pages/ToolsPage";
import { SettingsPage } from "@/pages/SettingsPage";

export function App() {
  const confettiRef = useRef<ConfettiHandle>(null);

  useEffect(() => {
    registerConfetti(confettiRef.current);
    return () => registerConfetti(null);
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <StoreProvider>
          <div className="flex min-h-screen w-full overflow-x-clip">
            <AppSidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <MobileTopHeader />
              <main className="w-full max-w-full flex-1 overflow-x-hidden pb-36 sm:pb-24 lg:pb-6">
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/workout" element={<WorkoutPage />} />
                  <Route path="/coach" element={<CoachPage />} />
                  <Route path="/calories" element={<CaloriesPage />} />
                  <Route path="/customize" element={<CustomizePage />} />
                  <Route path="/library" element={<LibraryPage />} />
                  <Route path="/progress" element={<ProgressPage />} />
                  <Route path="/tools" element={<ToolsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </div>
          <MobileNav />
          <ConfettiCanvas ref={confettiRef} />
          <Toaster theme="dark" position="top-right" />
        </StoreProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
