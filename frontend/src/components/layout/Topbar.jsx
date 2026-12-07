
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  CircleHelp,
} from 'lucide-react'

function Topbar({ onMenuClick }) {
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between
      border-b border-indigo-400/15 bg-[#0B1023]/95 px-5 text-white
      shadow-[0_4px_25px_rgba(0,0,0,0.18)]
      backdrop-blur-xl sm:px-8">

      {/* LEFT SECTION */}
      <div className="flex items-center gap-4">

        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-300 transition
            hover:bg-indigo-500/15 hover:text-cyan-300 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={23} />
        </button>

        <div>
          <p className="text-sm font-semibold tracking-wide text-white">
            Cloud Infrastructure Platform
          </p>

          <p className="hidden text-xs text-slate-400 sm:block">
            Manage, compare and optimize your cloud resources
          </p>
        </div>

      </div>

      {/* RIGHT SECTION */}
      <div className="flex items-center gap-3 sm:gap-5">

        {/* SEARCH */}
        <div className="hidden items-center gap-2 rounded-xl
          border border-indigo-400/25 bg-[#151D3A]/80 px-3 py-2
          shadow-inner shadow-indigo-500/5 transition
          hover:border-cyan-400/50 md:flex">

          <Search size={17} className="text-cyan-300" />

          <input
            type="text"
            placeholder="Search intents, deployments, resources..."
            className="w-40 bg-transparent text-xs text-white
              outline-none placeholder:text-slate-500
              lg:w-64"
          />

          <span className="whitespace-nowrap rounded-md
            border border-indigo-300/20 bg-indigo-400/10
            px-2 py-1 text-[10px] text-slate-400">
            Ctrl + K
          </span>

        </div>

        {/* HELP */}
        <button
          className="hidden rounded-full p-2 text-slate-400
            transition hover:bg-indigo-500/15 hover:text-cyan-300 sm:block"
          aria-label="Help"
        >
          <CircleHelp size={20} />
        </button>

        {/* NOTIFICATIONS */}
        <button
          className="relative rounded-full p-2 text-slate-300
            transition hover:bg-indigo-500/15 hover:text-cyan-300"
          aria-label="Notifications"
        >
          <Bell size={21} />

          <span className="absolute right-1.5 top-1.5 h-2 w-2
            rounded-full bg-pink-500 ring-2 ring-[#0B1023]" />
        </button>

        <div className="hidden h-8 border-l border-indigo-400/20 sm:block" />

        {/* USER PROFILE */}
        <button className="flex items-center gap-2 rounded-xl
          border border-indigo-400/15 bg-[#151D3A]/70
          px-2 py-1.5 transition hover:border-purple-400/50
          hover:bg-indigo-500/15 sm:gap-3 sm:px-3">

          <div className="flex h-9 w-9 items-center justify-center
            rounded-full bg-gradient-to-br from-blue-500
            via-violet-600 to-pink-500 text-sm font-bold
            text-white shadow-lg shadow-purple-500/25">
            LP
          </div>

          <div className="hidden text-left sm:block">
            <p className="text-xs font-semibold text-white">
              Project Admin
            </p>

            <p className="text-[10px] text-slate-400">
              Administrator
            </p>
          </div>

          <ChevronDown
            size={16}
            className="hidden text-slate-400 sm:block"
          />

        </button>

      </div>
    </header>
  )
}

export default Topbar
