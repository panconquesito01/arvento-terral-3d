import { useState } from 'react'
import Header from './sections/Header'
import Film, { StillFilm } from './sections/Film'
import Booking from './sections/Booking'
import type { PaintId } from './lib/paints'
import { useMediaQuery } from './lib/useMediaQuery'

export default function App() {
  const [paint, setPaint] = useState<PaintId>('carmin')
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  return (
    <>
      <a href="#contenido" className="fixed left-4 top-4 z-50 -translate-y-24 opacity-0 bg-tiza px-4 py-3 text-carmin focus:translate-y-0 focus:opacity-100">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido">
        {reduced ? <StillFilm paint={paint} onPaint={setPaint} /> : <Film paint={paint} onPaint={setPaint} />}
        <div className="sala" data-pintura={paint}>
          <Booking paint={paint} />
        </div>
      </main>
      <footer className="bg-noche px-5 py-12 text-[0.9375rem] sm:px-10">
        <div className="mx-auto flex max-w-[88rem] flex-col gap-6 md:flex-row md:justify-between">
          <p className="max-w-[52ch]">Arvento y Terral son ficticios. Las cifras también. Esta página existe para probar herramientas de diseño web.</p>
          <p className="max-w-[60ch]">
            Imágenes renderizadas a partir de{' '}
            <a className="underline underline-offset-4" href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept">Car Concept</a>, de Khronos Group (modificado: sin logotipos), con licencia{' '}
            <a className="underline underline-offset-4" href="https://creativecommons.org/licenses/by/4.0/deed.es">CC BY 4.0</a>. Componentes de{' '}
            <a className="underline underline-offset-4" href="https://reactbits.dev/">React Bits</a>.
          </p>
        </div>
      </footer>
    </>
  )
}
