import type { Metadata } from 'next'

import { Plate } from '#/features/book/plate.tsx'
import { LazyOrbitModel } from '#/features/three-body/lazy-orbit-model.tsx'
import { OrbitFigures } from '#/features/three-body/orbit-figures.tsx'
import { WorkInProgress } from '#/features/work-in-progress/work-in-progress.tsx'

export const metadata: Metadata = {
  title: 'Órbitas de tres cuerpos',
  description: 'Soluciones periódicas del problema de los tres cuerpos, calculadas en tu navegador.',
}

export default function OrbitsPage() {
  return (
    <main className="flex-1">
      <WorkInProgress
        title="Libro II. El problema de los tres cuerpos"
        summary="Con tres cuerpos no hay fórmula que valga, pero algunos comienzos exactos se repiten para siempre. Aquí estarán las seis órbitas, cada una con su propia página."
      >
        <Plate
          figure="Fig. 3"
          caption="La figura de ocho, en perspectiva. Tres masas iguales recorren la misma curva sin chocar nunca."
        >
          <div className="aspect-square w-full">
            <LazyOrbitModel
              slug="figure-eight"
              label="Tres cuerpos de igual masa recorren una misma trayectoria en forma de ocho."
            />
          </div>
        </Plate>
      </WorkInProgress>
      <OrbitFigures />
    </main>
  )
}
