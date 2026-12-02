import { Direction, Tooltip } from "radix-ui";
import { lazy, type ReactNode } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { can, type Area } from "@/data/logic";
import { StoreProvider, useStore } from "@/lib/store";
import { LoginPage } from "@/pages/Login";
import { SetPasswordPage } from "@/pages/SetPassword";
import { NoAccess, NotFound } from "@/pages/System";
const DashboardPage = lazy(() => import("@/pages/Dashboard").then((m) => ({ default: m.DashboardPage })));
const InboxPage = lazy(() => import("@/pages/Inbox").then((m) => ({ default: m.InboxPage })));
const MyTeamPage = lazy(() => import("@/pages/MyTeam").then((m) => ({ default: m.MyTeamPage })));
const TeamsPage = lazy(() => import("@/pages/Teams").then((m) => ({ default: m.TeamsPage })));
const TeamDetailPage = lazy(() => import("@/pages/Teams").then((m) => ({ default: m.TeamDetailPage })));
const EmployeesPage = lazy(() => import("@/pages/Employees").then((m) => ({ default: m.EmployeesPage })));
const EmployeeProfilePage = lazy(() => import("@/pages/Employees").then((m) => ({ default: m.EmployeeProfilePage })));
const CandidatesPage = lazy(() => import("@/pages/Candidates").then((m) => ({ default: m.CandidatesPage })));
const CandidateDetailPage = lazy(() => import("@/pages/CandidateDetail").then((m) => ({ default: m.CandidateDetailPage })));
const NewCandidatePage = lazy(() => import("@/pages/NewCandidate").then((m) => ({ default: m.NewCandidatePage })));
const StageFormPage = lazy(() => import("@/pages/StageForm").then((m) => ({ default: m.StageFormPage })));
const ProbationFormPage = lazy(() => import("@/pages/ProbationForm").then((m) => ({ default: m.ProbationFormPage })));
const PositionsPage = lazy(() => import("@/pages/Positions").then((m) => ({ default: m.PositionsPage })));
const FormsPage = lazy(() => import("@/pages/Forms").then((m) => ({ default: m.FormsPage })));
const FormBuilderPage = lazy(() => import("@/pages/Forms").then((m) => ({ default: m.FormBuilderPage })));
const CatalogPage = lazy(() => import("@/pages/Catalog").then((m) => ({ default: m.CatalogPage })));
const SettingsPage = lazy(() => import("@/pages/Settings").then((m) => ({ default: m.SettingsPage })));

function RequireAuth({ children }: { children: ReactNode }) {
  const { me, session } = useStore();
  if (!me || !session) return <Navigate to="/login" replace />;
  if (session.mustSetPassword) return <Navigate to="/set-password" replace />;
  if (!me.roles.length) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function Guard({ area, children }: { area: Area; children: ReactNode }) {
  const { me } = useStore();
  return can(me, area) ? <>{children}</> : <NoAccess />;
}

function ThemedToaster() {
  const { resolvedTheme } = useStore();
  return (
    <Toaster
      dir="rtl"
      position="bottom-left"
      theme={resolvedTheme}
      toastOptions={{ style: { fontFamily: "var(--font-sans)", fontSize: 14, borderRadius: 14 } }}
      richColors={false}
      closeButton
    />
  );
}

export default function App() {
  return (
    <Direction.Provider dir="rtl">
      <Tooltip.Provider delayDuration={250}>
        <StoreProvider>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/set-password" element={<SetPasswordPage />} />
              <Route
                element={
                  <RequireAuth>
                    <AppShell />
                  </RequireAuth>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="inbox" element={<Guard area="inbox"><InboxPage /></Guard>} />
                <Route path="my-team" element={<Guard area="myTeam"><MyTeamPage /></Guard>} />
                <Route path="teams" element={<Guard area="teams"><TeamsPage /></Guard>} />
                <Route path="teams/:id" element={<Guard area="teams"><TeamDetailPage /></Guard>} />
                <Route path="employees" element={<Guard area="employees"><EmployeesPage /></Guard>} />
                <Route path="employees/:id" element={<Guard area="employees"><EmployeeProfilePage /></Guard>} />
                <Route path="employees/:id/review" element={<Guard area="myTeam"><ProbationFormPage /></Guard>} />
                <Route path="candidates" element={<Guard area="candidates"><CandidatesPage /></Guard>} />
                <Route path="candidates/new" element={<Guard area="candidateCreate"><NewCandidatePage /></Guard>} />
                <Route path="candidates/:id" element={<Guard area="candidates"><CandidateDetailPage /></Guard>} />
                <Route path="candidates/:id/stage/:stageId" element={<Guard area="candidates"><StageFormPage /></Guard>} />
                <Route path="positions" element={<Guard area="positions"><PositionsPage /></Guard>} />
                <Route path="forms" element={<Guard area="forms"><FormsPage /></Guard>} />
                <Route path="forms/new" element={<Guard area="formsEdit"><FormBuilderPage /></Guard>} />
                <Route path="forms/:id" element={<Guard area="forms"><FormBuilderPage /></Guard>} />
                <Route path="catalog" element={<Guard area="catalog"><CatalogPage /></Guard>} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
            <ThemedToaster />
          </HashRouter>
        </StoreProvider>
      </Tooltip.Provider>
    </Direction.Provider>
  );
}
