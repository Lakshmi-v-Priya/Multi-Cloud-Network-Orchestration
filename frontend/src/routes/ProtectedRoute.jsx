
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../context/useAuth'

function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  // Wait until the initial session restoration is complete.
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1023]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-400/20 border-t-cyan-400" />

          <p className="mt-4 text-sm text-slate-300">
            Restoring your session...
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    )
  }

  return <Outlet />
}

export default ProtectedRoute
