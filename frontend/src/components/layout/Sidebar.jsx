
import { NavLink } from 'react-router-dom'

import {
  LayoutDashboard,
  MessageSquareText,
  ClipboardList,
  Cloud,
  Calculator,
  BrainCircuit,
  Network,
  Server,
  Activity,
  FileBarChart,
  Settings,
  ShieldCheck,
  DollarSign,
  Workflow,
  X,
  Sparkles,
  Boxes,
} from 'lucide-react'

const navigation = [
  {
    title: 'MAIN MENU',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'New Intent', path: '/intents/new', icon: MessageSquareText },
      { name: 'Saved Intents', path: '/intents', icon: ClipboardList },
      { name: 'Cloud Comparison', path: '/comparison', icon: Cloud },
      { name: 'Cost Analysis', path: '/cost-analysis', icon: Calculator },
      { name: 'AWS Pricing', path: '/aws-pricing', icon: DollarSign },
      { name: 'Optimization', path: '/optimization', icon: BrainCircuit },
    ],
  },
  {
    title: 'INFRASTRUCTURE',
    items: [
      { name: 'Network Topology', path: '/networking', icon: Network },
      { name: 'Orchestration', path: '/orchestration', icon: Workflow },
      { name: 'Deployments', path: '/deployments', icon: Server },
      { name: 'Monitoring', path: '/monitoring', icon: Activity },
      { name: "Cloud Digital Twin", path: "/digital-twin", icon: Boxes },
    ],
  },
  {
    title: 'MANAGEMENT',
    items: [
      { name: 'Reports', path: '/reports', icon: FileBarChart },
      { name: 'Settings', path: '/settings', icon: Settings },
    ],
  },
]

function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* MOBILE OVERLAY */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72
          flex-col overflow-hidden border-r border-indigo-400/15
          bg-[#0B1023] text-white
          shadow-[8px_0_35px_rgba(0,0,0,0.25)]
          transition-transform duration-300 lg:translate-x-0
          ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >

        {/* SUBTLE BACKGROUND GLOW */}
        <div className="pointer-events-none absolute -left-24 top-24
          h-64 w-64 rounded-full bg-blue-600/10 blur-[100px]" />

        <div className="pointer-events-none absolute -bottom-20
          -right-20 h-64 w-64 rounded-full bg-purple-600/10 blur-[100px]" />

        {/* BRAND HEADER */}
        <div className="relative flex h-20 shrink-0 items-center
          justify-between border-b border-indigo-400/15 px-6">

          <div className="flex items-center gap-3">

            <div className="relative flex h-11 w-11 items-center
              justify-center rounded-xl
              bg-gradient-to-br from-blue-500 via-violet-600
              to-cyan-400 shadow-lg shadow-purple-500/25">

              <Cloud size={24} className="text-white" />

              <span className="absolute -bottom-1 -right-1
                h-3 w-3 rounded-full border-2 border-[#0B1023]
                bg-emerald-400" />
            </div>

            <div>
              <h1 className="text-base font-bold tracking-wide text-white">
                MultiCloud
              </h1>

              <p className="text-[11px] font-medium text-cyan-300/80">
                Network Orchestrator
              </p>
            </div>

          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400
              transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X size={21} />
          </button>

        </div>

        {/* AI LABEL */}
        <div className="relative mx-4 mt-5 flex items-center gap-2
          rounded-lg border border-purple-400/20
          bg-gradient-to-r from-blue-500/10
          via-purple-500/10 to-cyan-500/10 px-3 py-2">

          <Sparkles size={15} className="text-cyan-300" />

          <span className="text-[11px] font-semibold tracking-wide
            text-purple-200">
            AI-POWERED MULTI-CLOUD
          </span>

        </div>

        {/* NAVIGATION */}
        <nav className="relative flex-1 space-y-7
          overflow-y-auto px-4 py-7
          sidebar-scrollbar">

          {navigation.map((section) => (
            <div key={section.title}>

              <p className="mb-3 px-3 text-[10px]
                font-bold tracking-[0.2em] text-slate-500">
                {section.title}
              </p>

              <div className="space-y-1">

                {section.items.map((item) => {
                  const Icon = item.icon

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      end={item.path === '/intents'}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3
                        overflow-hidden rounded-xl px-3 py-3
                        text-sm font-medium transition-all duration-300
                        ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600 via-violet-600 to-purple-600 text-white shadow-lg shadow-purple-900/35'
                            : 'text-slate-400 hover:translate-x-1 hover:bg-indigo-400/10 hover:text-cyan-200'
                        }`
                      }
                    >

                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute inset-0
                              bg-gradient-to-r from-white/10
                              to-transparent" />
                          )}

                          <Icon
                            size={19}
                            strokeWidth={1.8}
                            className={`relative z-10 shrink-0 transition-all duration-300
                              ${
                                isActive
                                  ? 'text-white'
                                  : 'text-slate-400 group-hover:text-cyan-300'
                              }`}
                          />

                          <span className="relative z-10">
                            {item.name}
                          </span>

                          {isActive && (
                            <span className="relative z-10 ml-auto
                              h-2 w-2 rounded-full bg-cyan-300
                              shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
                          )}
                        </>
                      )}

                    </NavLink>
                  )
                })}

              </div>

            </div>
          ))}

        </nav>

        {/* SECURE WORKSPACE */}
        <div className="relative shrink-0 border-t
          border-indigo-400/15 p-4">

          <div className="rounded-xl border border-indigo-400/20
            bg-gradient-to-br from-[#172449]
            to-[#111A37] p-3 shadow-lg">

            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 items-center
                justify-center rounded-xl border border-cyan-400/20
                bg-cyan-400/10 text-cyan-300">
                <ShieldCheck size={21} />
              </div>

              <div>
                <p className="text-xs font-semibold text-white">
                  Secure Workspace
                </p>

                <p className="mt-1 text-[10px] text-slate-400">
                  Multi-cloud management
                </p>
              </div>

            </div>

            <div className="mt-3 h-1 overflow-hidden rounded-full
              bg-slate-700/70">
              <div className="h-full w-2/3 rounded-full
                bg-gradient-to-r from-blue-500
                via-violet-500 to-cyan-400" />
            </div>

          </div>

        </div>

      </aside>
    </>
  )
}

export default Sidebar
