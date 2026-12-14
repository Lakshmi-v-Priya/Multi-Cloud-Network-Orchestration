
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'

import Login from './pages/auth/Login'
import ProtectedRoute from './routes/ProtectedRoute'
import RoleRoute from './routes/RoleRoute'

import { ROLES } from './config/permissions'

import AppLayout from './components/layout/AppLayout'
import Dashboard from './pages/dashboard/Dashboard'
import PagePlaceholder from './pages/PagePlaceholder'
import IntentForm from './pages/intents/IntentForm'
import IntentList from './pages/intents/IntentList'
import Comparison from './pages/comparison/Comparison'
import CostAnalysis from './pages/cost-analysis/CostAnalysis'
import Optimization from './pages/optimization/Optimization'
import Orchestration from './pages/orchestration/Orchestration'
import Deployment from './pages/deployments/Deployment'
import NetworkTopology from './pages/networking/NetworkTopology'
import Monitoring from './pages/monitoring/Monitoring'
import Reports from './pages/reports/Reports'
import Settings from './pages/settings/Settings'
import AwsPricing from './pages/aws-pricing/AwsPricing'
import Register from './pages/auth/Register'
import DigitalTwin from "./pages/digital-twin/DigitalTwin";


const ADMIN_DEVELOPER = [
  ROLES.ADMIN,
  ROLES.DEVELOPER,
]

const ALL_ROLES = [
  ROLES.ADMIN,
  ROLES.DEVELOPER,
  ROLES.VIEWER,
]

const modulePages = []

function Unauthorized() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="rounded-2xl border border-red-400/20 bg-red-500/10 p-6">
        <h1 className="text-2xl font-bold text-red-300">
          Access Denied
        </h1>

        <p className="mt-3 max-w-md text-sm text-slate-400">
          You do not have permission to access this page.
          Contact your administrator if you believe this is an error.
        </p>
      </div>
    </div>
  )
}

function App() {
  return (
    <Routes>
      {/* Public login page */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      {/* All dashboard routes require authentication */}
      <Route element={<ProtectedRoute />}>
        <Route
          element={
            <AppLayout>
              <Outlet />
            </AppLayout>
          }
        >
          <Route
            path="/"
            element={<Navigate to="/dashboard" replace />}
          />

          {/* Pages available to all roles */}
          <Route element={<RoleRoute allowedRoles={ALL_ROLES} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/monitoring" element={<Monitoring />} />
            <Route path="/reports" element={<Reports />} />
          </Route>

          {/* Development and administration pages */}
          <Route element={<RoleRoute allowedRoles={ADMIN_DEVELOPER} />}>
       
            <Route path="/intents" element={<IntentList />} />
            <Route path="/intents/new" element={<IntentForm />} />

            <Route path="/comparison" element={<Comparison />} />
            <Route path="/cost-analysis" element={<CostAnalysis />} />
            <Route path="/aws-pricing" element={<AwsPricing />} />
            <Route path="/optimization" element={<Optimization />} />

            <Route path="/networking" element={<NetworkTopology />} />
            <Route path="/orchestration" element={<Orchestration />} />
            <Route path="/deployments" element={<Deployment />} />
            <Route path="/digital-twin" element={<DigitalTwin />} />
          </Route>

          {/* Admin-only pages */}
          <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/settings" element={<Settings />} />
          </Route>

          {/* Access denied */}
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Other modules */}
          {modulePages.map((page) => (
            <Route
              key={page.path}
              path={page.path}
              element={
                <PagePlaceholder
                  title={page.title}
                  description={page.description}
                />
              }
            />
          ))}

          {/* 404 */}
          <Route
            path="*"
            element={
              <PagePlaceholder
                title="Page Not Found"
                description="The requested page does not exist."
              />
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
