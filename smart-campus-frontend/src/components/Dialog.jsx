import { useLayoutEffect, useRef } from 'react'
import { X } from 'lucide-react'
import gsap from 'gsap'

export default function Dialog({ title, onDismiss, children, className = '' }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(dialog, { opacity: 0, y: 10, duration: 0.2, clearProps: 'all' })
    })
    return () => {
      mm.revert()
      dialog.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={className}
      data-lenis-prevent
      aria-label={title}
      onCancel={onDismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss()
      }}
    >
      <div className="dialog-body">
        <div className="row-between">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={onDismiss}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
