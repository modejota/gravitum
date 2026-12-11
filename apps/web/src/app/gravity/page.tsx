import type { Metadata } from 'next'

import { Plate } from '#/features/book/plate.tsx'
import { CannonPlate } from '#/features/gravity/cannon-plate.tsx'
import { WorkInProgress } from '#/features/work-in-progress/work-in-progress.tsx'

export const metadata: Metadata = {
  title: 'La gravedad, paso a paso',
  description: 'Experimenta con la ley de gravitación universal de Newton: masa, distancia y órbitas.',
}

export default function GravityLessonPage() {
  return (
    <main className="flex-1">
      <WorkInProgress
        title="Libro I. La gravedad, paso a paso"
        summary="Cambia masas y distancias, mide la fuerza y dispara un cañón hasta ponerlo en órbita, en cuatro capítulos: atracción, masa, distancia y órbita."
      >
        <Plate
          figure="Fig. 2"
          caption="Cinco disparos desde la cima V. Cuanto más rápido sale la bala, más lejos cae: en D, en E, en F, en G. El quinto no llega a caer nunca y vuelve por H a la montaña. Eso es una órbita."
        >
          <CannonPlate />
        </Plate>
      </WorkInProgress>
    </main>
  )
}
