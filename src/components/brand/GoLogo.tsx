import { useId } from 'react'
import { motion } from 'framer-motion'
import { GO_PATH, GO_VIEWBOX } from './logoPath'

interface GoLogoProps {
  /** flat: usa currentColor · chrome: degradado cromado */
  variant?: 'flat' | 'chrome'
  /** Dibuja el contorno antes de rellenar (preloader). */
  draw?: boolean
  className?: string
  /** Sin título, el logo se trata como decorativo. */
  title?: string
}

export function GoLogo({ variant = 'flat', draw = false, className, title }: GoLogoProps) {
  const id = useId()
  const fill = variant === 'chrome' ? `url(#${id})` : 'currentColor'

  return (
    <svg
      viewBox={GO_VIEWBOX}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {variant === 'chrome' && (
        <defs>
          {/* El corte duro al 50% es lo que hace leer "cromo": horizonte reflejado. */}
          <linearGradient id={id} x1="0" y1="11" x2="0" y2="280" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".34" stopColor="#d9dade" />
            <stop offset=".47" stopColor="#8b8c94" />
            <stop offset=".52" stopColor="#3f4047" />
            <stop offset=".56" stopColor="#f4f4f5" />
            <stop offset=".72" stopColor="#b4b5bc" />
            <stop offset="1" stopColor="#6d6e76" />
          </linearGradient>
        </defs>
      )}
      {draw ? (
        <motion.path
          d={GO_PATH}
          fillRule="evenodd"
          fill={fill}
          stroke="#F4F4F5"
          strokeWidth={1.2}
          initial={{ pathLength: 0, fillOpacity: 0 }}
          animate={{ pathLength: 1, fillOpacity: 1 }}
          transition={{
            pathLength: { duration: 0.8, ease: 'easeInOut' },
            fillOpacity: { delay: 0.6, duration: 0.3 },
          }}
        />
      ) : (
        <path d={GO_PATH} fillRule="evenodd" fill={fill} />
      )}
    </svg>
  )
}
