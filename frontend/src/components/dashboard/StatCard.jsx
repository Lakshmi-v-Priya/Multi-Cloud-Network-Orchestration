
import { useEffect, useState } from 'react'

const colorStyles = {
  blue: {
    icon: 'bg-blue-500/15 text-blue-400',
    glow: 'group-hover:shadow-blue-500/20',
    accent: 'bg-blue-500',
  },
  emerald: {
    icon: 'bg-emerald-500/15 text-emerald-400',
    glow: 'group-hover:shadow-emerald-500/20',
    accent: 'bg-emerald-500',
  },
  violet: {
    icon: 'bg-violet-500/15 text-violet-400',
    glow: 'group-hover:shadow-violet-500/20',
    accent: 'bg-violet-500',
  },
  amber: {
    icon: 'bg-amber-500/15 text-amber-400',
    glow: 'group-hover:shadow-amber-500/20',
    accent: 'bg-amber-500',
  },
}

function StatCard({ title, value, description, icon: Icon, color = 'blue' }) {
  const [displayValue, setDisplayValue] = useState(value)

  const numericValue =
    typeof value === 'number'
      ? value
      : /^\d+$/.test(String(value))
        ? Number(value)
        : null

  useEffect(() => {
    if (numericValue === null) {
      setDisplayValue(value)
      return
    }

    let animationFrame
    let startTime = null

    const duration = 1000
    const originalValue = String(value)
    const hasLeadingZero =
      originalValue.length > 1 && originalValue.startsWith('0')

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp

      const progress = Math.min((timestamp - startTime) / duration, 1)
      const easedProgress = 1 - Math.pow(1 - progress, 3)
      const currentValue = Math.floor(easedProgress * numericValue)

      setDisplayValue(
        hasLeadingZero
          ? String(currentValue).padStart(originalValue.length, '0')
          : currentValue
      )

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate)
      } else {
        setDisplayValue(value)
      }
    }

    setDisplayValue(
      hasLeadingZero ? String(0).padStart(originalValue.length, '0') : 0
    )

    animationFrame = requestAnimationFrame(animate)

    return () => cancelAnimationFrame(animationFrame)
  }, [value, numericValue])

  const styles = colorStyles[color] || colorStyles.blue

  return (
    <div
      className={`stat-card group relative overflow-hidden rounded-xl
        border border-indigo-400/25 bg-[#101937] p-5
        shadow-lg shadow-black/20 backdrop-blur-xl
        transition-all duration-300 ease-out
        hover:-translate-y-1 hover:border-cyan-400/50
        hover:shadow-xl hover:shadow-blue-500/10 ${styles.glow}`}
    >
      {/* Top accent */}
      <div
        className={`absolute left-0 top-0 h-1 w-full opacity-0
          transition-opacity duration-300 group-hover:opacity-100
          ${styles.accent}`}
      />

      {/* Background glow */}
      <div
        className="pointer-events-none absolute -right-8 -top-8
          h-24 w-24 rounded-full bg-blue-100/30 blur-2xl
          opacity-0 transition-opacity duration-300
          group-hover:opacity-100"
      />

      {/* Icon and indicator */}
      <div className="relative z-10 flex items-start justify-between">
        <div
          className={`flex h-11 w-11 items-center justify-center
            rounded-xl transition-transform duration-300
            group-hover:scale-110 ${styles.icon}`}
        >
          {Icon && <Icon size={21} strokeWidth={1.8} />}
        </div>

        <span className="h-2 w-2 rounded-full bg-slate-200
          transition-colors duration-300 group-hover:bg-blue-400"
        />
      </div>

      {/* Card content */}
      <div className="relative z-10 mt-5">
        <p className="stat-card__title text-sm font-medium">
          {title}
        </p>

        <h3 className="stat-card__value mt-2 text-2xl font-bold tracking-tight tabular-nums">
          {displayValue}
        </h3>

        <p className="stat-card__description mt-2 text-xs">
          {description}
        </p>
      </div>
    </div>
  )
}

export default StatCard
