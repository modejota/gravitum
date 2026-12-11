import { ORBITS } from '@gravitum/physics/orbits'

import { formatMeasure, ORBIT_INKS, ORBIT_NAMES, STABILITY_NAMES } from '#/features/three-body/orbit-names.ts'
import { orbitOutline } from '#/features/three-body/orbit-outline.ts'

const FIRST_FIGURE = 4

export function OrbitFigures() {
  return (
    <section aria-labelledby="six-solutions" className="border-t border-border">
      <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-20">
        <h2 id="six-solutions" className="font-heading text-3xl md:text-4xl">
          Seis soluciones exactas
        </h2>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3">
          {ORBITS.map((orbit, index) => {
            const outline = orbitOutline(orbit)

            return (
              <li key={orbit.slug}>
                <figure className="flex flex-col gap-3">
                  <div className="plate-mark p-4 sm:p-6">
                    <svg
                      role="img"
                      aria-label={`Trayectorias de ${ORBIT_NAMES[orbit.slug]}`}
                      viewBox={outline.viewBox}
                      className="aspect-square w-full"
                      fill="none"
                    >
                      {outline.paths.map((path, body) => (
                        <path key={ORBIT_INKS[body]} d={path} stroke={ORBIT_INKS[body]} strokeWidth="0.55" />
                      ))}
                    </svg>
                  </div>
                  <figcaption className="text-base leading-snug">
                    <span className="font-heading text-rubric">Fig. {FIRST_FIGURE + index}.</span>{' '}
                    <span className="italic">{ORBIT_NAMES[orbit.slug]}</span>, {orbit.discoveredIn}.{' '}
                    {STABILITY_NAMES[orbit.stability]}. Periodo {formatMeasure(orbit.period)}.
                  </figcaption>
                </figure>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
