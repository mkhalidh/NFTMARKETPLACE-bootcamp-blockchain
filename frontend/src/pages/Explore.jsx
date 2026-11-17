import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { useProjects } from '../hooks/chain'
import ProjectPlate from '../components/ProjectPlate'
import { EmptyProjects, ErrorState, NotConfigured } from '../components/states'
import { PlateSkeleton } from '../components/ui'

export default function Explore() {
  const { loading, error, projects, notConfigured, reload } = useProjects()
  const grid = useRef(null)

  useEffect(() => {
    if (loading || !projects.length) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const ctx = gsap.context(() => {
      gsap.from('[data-plate]', {
        y: 16,
        opacity: 0,
        duration: 0.55,
        ease: 'power3.out',
        stagger: 0.06,
      })
    }, grid)
    return () => ctx.revert()
  }, [loading, projects.length])

  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hair/70 pb-7">
        <div>
          <h1 className="text-title font-semibold text-fg">Explore projects</h1>
          <p className="mt-2.5 text-[15px] text-fg-dim">
            Every project deployed through the factory, read live from the chain.
          </p>
        </div>
        {!loading && !notConfigured && !error && (
          <span className="label">
            <span className="nums text-fg">{projects.length}</span> deployed
          </span>
        )}
      </div>

      {notConfigured ? (
        <NotConfigured />
      ) : loading ? (
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <PlateSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : projects.length === 0 ? (
        <EmptyProjects />
      ) : (
        <div ref={grid} className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <div data-plate key={p.id}>
              <ProjectPlate p={p} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
