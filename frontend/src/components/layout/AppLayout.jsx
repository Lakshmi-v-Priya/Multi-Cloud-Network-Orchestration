
import { useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

function AppLayout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div className="app-shell min-h-screen">

      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="min-h-screen lg:pl-72">

        <Topbar
          onMenuClick={() => setIsSidebarOpen(true)}
        />

        <main className="app-main min-h-[calc(100vh-5rem)] p-5 text-slate-800 sm:p-8">

          {children}

        </main>

      </div>
    </div>
  )
}

export default AppLayout
