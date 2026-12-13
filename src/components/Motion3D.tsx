import { useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glowAccent?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

/**
 * Subtle tactile 3D perspective card with pointer-reactive tilt & soft specular sheen.
 * Supports clickable full-page drill-down with full keyboard accessibility.
 */
export function TiltCard3D({
  children,
  className = '',
  maxTilt = 4.5,
  glowAccent = false,
  onClick,
  ariaLabel,
}: TiltCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50, hovered: false });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);
    setTilt({
      rotateX,
      rotateY,
      glowX: Math.round(px * 100),
      glowY: Math.round(py * 100),
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt((prev) => ({ ...prev, rotateX: 0, rotateY: 0, hovered: false }));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      className={`scene-3d h-full ${
        onClick
          ? 'cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-2xl'
          : ''
      }`}
    >
      <div
        className={`tilt-card-inner relative h-full overflow-hidden depth-card-shadow transition-all duration-200 ease-out will-change-transform ${
          onClick ? 'group-hover:border-accent/60' : ''
        } ${className}`}
        style={{
          transform: tilt.hovered
            ? `rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg) translateZ(6px)`
            : 'rotateX(0deg) rotateY(0deg) translateZ(0px)',
        }}
      >
        {/* Subtle specular highlight following pointer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: tilt.hovered ? (glowAccent ? 0.22 : 0.14) : 0,
            background: `radial-gradient(320px circle at ${tilt.glowX}% ${tilt.glowY}%, var(--accent-hi), transparent 70%)`,
          }}
        />
        <div className="relative z-10 h-full flex flex-col">{children}</div>
      </div>
    </div>
  );
}

interface PageTransition3DProps {
  pageKey: string;
  children: ReactNode;
}

/**
 * Dimensional 3D perspective transition when navigating between CRM tabs.
 */
export function PageTransition3D({ pageKey, children }: PageTransition3DProps) {
  return (
    <div className="scene-3d">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pageKey}
          initial={{ opacity: 0, y: 14, rotateX: -4, scale: 0.988 }}
          animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, rotateX: 3, scale: 0.992 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: '50% 0%' }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

interface ModalLayover3DProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel: string;
  maxWidthClass?: string;
  children: ReactNode;
}

/**
 * 3D spring glassmorphic modal layover for forms & detail panels.
 */
export function ModalLayover3D({
  isOpen,
  onClose,
  ariaLabel,
  maxWidthClass = 'max-w-lg',
  children,
}: ModalLayover3DProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 scene-3d"
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-canvas/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={{ opacity: 0, y: 16, scale: 0.96, rotateX: -5 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-2xl border border-hairline glass-layover p-5 sm:p-6`}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
