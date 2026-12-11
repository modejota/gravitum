import { ORBITS } from '@gravitum/physics/orbits'
import Link from 'next/link'

import { ActionLink } from '#/features/book/action-link.tsx'
import { Plate } from '#/features/book/plate.tsx'
import { ApplePlate } from '#/features/home/apple-plate.tsx'
import { ORBIT_NAMES } from '#/features/three-body/orbit-names.ts'
import { ArrowIcon } from '#/lib/arrow-icon.tsx'

const LAW_TERMS = [
  ['F', 'la fuerza con que se atraen los dos cuerpos'],
  ['G', 'la constante de gravitación, la misma en todo el universo'],
  ['m₁, m₂', 'sus masas: con el doble de masa, el doble de fuerza'],
  ['d', 'la distancia entre ellos: al doble de distancia, la cuarta parte de fuerza'],
] as const

const CHAPTERS = [
  ['I', 'Atracción', 'todo lo que tiene masa atrae a todo lo demás'],
  ['II', 'Masa', 'más masa, más fuerza'],
  ['III', 'Distancia', 'el doble de lejos, la cuarta parte de fuerza'],
  ['IV', 'Órbita', 'caer sin llegar nunca al suelo'],
] as const

export function Home() {
  return (
    <main className="flex-1">
      <div className="mx-auto grid max-w-330 gap-10 px-5 pt-8 pb-16 sm:px-8 lg:grid-cols-[5fr_6fr] lg:gap-16 lg:pt-14 lg:pb-24">
        <section aria-labelledby="proposition" className="flex flex-col gap-8 lg:order-2 lg:pt-4">
          <h1
            id="proposition"
            className="font-heading text-[2rem] leading-[1.12] text-balance sm:text-4xl lg:text-[2.75rem]"
          >
            <span className="text-rubric">Proposición.</span> Dos cuerpos cualesquiera se atraen con una fuerza
            proporcional al producto de sus masas e inversamente proporcional al cuadrado de la distancia que los
            separa.
          </h1>

          <div className="flex flex-col gap-6 border-y border-border py-6 sm:flex-row sm:items-center sm:gap-10">
            <p className="font-heading text-4xl whitespace-nowrap italic sm:text-5xl">
              <span className="sr-only">F igual a G por m uno por m dos, dividido entre d al cuadrado</span>
              <span aria-hidden className="flex items-center gap-4">
                <span>F = G</span>
                <span className="inline-flex flex-col items-center leading-none">
                  <span className="px-2 pb-2">m₁ m₂</span>
                  <span className="w-full border-t-2 border-ink pt-2 text-center">d²</span>
                </span>
              </span>
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base leading-snug">
              {LAW_TERMS.map(([term, meaning]) => (
                <div key={term} className="contents">
                  <dt className="font-heading text-lg italic">{term}</dt>
                  <dd className="text-muted-foreground">{meaning}</dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="max-w-[56ch] text-xl leading-relaxed">
            La misma fuerza que hace caer una manzana mantiene a la Luna girando alrededor de la Tierra. Aquí la verás
            funcionar, calculada en vivo, en dos libros.
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ActionLink href="/gravity">Empezar por el libro I</ActionLink>
            <Link href="/orbits" className="text-lg italic underline underline-offset-4 hover:text-rubric">
              o ver las órbitas del libro II
            </Link>
          </div>
        </section>

        <div className="lg:order-1">
          <Plate
            figure="Fig. 1"
            caption="La manzana cae de A a B. Marcada a intervalos iguales de tiempo, recorre 1, 4, 9, 16 y 25 veces la primera distancia: cae cada vez más deprisa, porque la Tierra no deja de tirar de ella."
          >
            <ApplePlate />
          </Plate>
        </div>
      </div>

      <section aria-labelledby="contents" className="border-t border-border">
        <div className="mx-auto flex max-w-330 flex-col gap-10 px-5 py-16 sm:px-8 lg:py-24">
          <h2 id="contents" className="text-center font-heading text-2xl tracking-[0.24em] text-rubric uppercase">
            Índice
          </h2>

          <div className="grid gap-14 lg:grid-cols-2 lg:gap-0">
            <article aria-labelledby="book-one" className="flex flex-col gap-5 lg:border-r lg:border-border lg:pr-14">
              <h3 id="book-one" className="font-heading text-3xl md:text-4xl">
                Libro I. La gravedad, paso a paso
              </h3>
              <p className="max-w-[56ch] text-lg leading-relaxed">
                Cambia masas y distancias, mide la fuerza y dispara un cañón hasta ponerlo en órbita. No hace falta
                saber física.
              </p>
              <ol className="flex flex-col">
                {CHAPTERS.map(([numeral, title, gist]) => (
                  <li key={numeral} className="flex items-baseline gap-4 border-b border-border py-2.5 text-lg">
                    <span className="w-8 shrink-0 font-heading text-rubric">{numeral}.</span>
                    <span>
                      {title}
                      <span className="text-muted-foreground italic">, {gist}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <BookLink href="/gravity">Abrir el libro I</BookLink>
            </article>

            <article aria-labelledby="book-two" className="flex flex-col gap-5 lg:pl-14">
              <h3 id="book-two" className="font-heading text-3xl md:text-4xl">
                Libro II. El problema de los tres cuerpos
              </h3>
              <p className="max-w-[56ch] text-lg leading-relaxed">
                Con tres cuerpos no hay fórmula que valga, pero algunos comienzos exactos se repiten para siempre. Seis
                de ellos, de 1772 a 2013.
              </p>
              <ol className="flex flex-col">
                {ORBITS.map(orbit => (
                  <li key={orbit.slug} className="flex items-baseline gap-3 border-b border-border py-2.5 text-lg">
                    <span className="italic">{ORBIT_NAMES[orbit.slug]}</span>
                    <span aria-hidden className="flex-1 border-b border-dotted border-ink/40" />
                    <span>{orbit.discoveredIn}</span>
                  </li>
                ))}
              </ol>
              <BookLink href="/orbits">Abrir el libro II</BookLink>
            </article>
          </div>
        </div>
      </section>
    </main>
  )
}

function BookLink({ href, children }: { href: '/gravity' | '/orbits'; children: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 self-start text-lg underline underline-offset-4 hover:text-rubric"
    >
      {children}
      <ArrowIcon className="size-5 transition-transform duration-300 ease-out-expo group-hover:translate-x-1" />
    </Link>
  )
}
