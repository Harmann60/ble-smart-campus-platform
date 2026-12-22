import { useLayoutEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import gsap from 'gsap'

export default function useMotion(pathname) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({
        lerp: 0.14,
        prevent: (node) =>
          node.matches?.('select, textarea, [data-lenis-prevent]') ||
          Boolean(document.querySelector('dialog[open]')),
      })
      const tick = (seconds) => lenis.raf(seconds * 1000)
      gsap.ticker.add(tick)
      const targets = document.querySelectorAll('main [data-enter]')
      gsap.from(targets.length ? targets : 'main', {
        y: 14,
        opacity: 0,
        duration: 0.45,
        stagger: 0.055,
        ease: 'power3.out',
        clearProps: 'opacity,transform',
      })
      const art = document.querySelector('.campus-art')
      if (art) {
        gsap.from(art, { scale: 1.05, transformOrigin: '70% 15%', duration: 1.25, ease: 'power2.out' })
      }
      return () => {
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    })
    return () => mm.revert()
  }, [pathname])
}
