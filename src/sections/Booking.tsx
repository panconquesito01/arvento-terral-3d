import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { PAINTS, type PaintId } from '@/lib/paints'

type Field = 'nombre' | 'correo' | 'ciudad' | 'acepto'
type Errors = Partial<Record<Field, string>>
const ORDER: Field[] = ['nombre', 'correo', 'ciudad', 'acepto']

function validate(data: FormData): Errors {
  const get = (k: Field) => String(data.get(k) ?? '').trim()
  const errors: Errors = {}
  if (get('nombre').length < 2) errors.nombre = 'Escribe tu nombre, con dos letras como mínimo.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(get('correo'))) errors.correo = 'Escribe un correo completo, como ana@ejemplo.com.'
  if (!get('ciudad')) errors.ciudad = 'Elige la ciudad donde quieres conducirlo.'
  if (!data.get('acepto')) errors.acepto = 'Marca la casilla para continuar.'
  return errors
}

const control = 'mt-2 block min-h-13 w-full border-2 border-current/60 bg-transparent px-4 text-lg hover:border-current aria-invalid:border-current aria-invalid:shadow-[inset_0_0_0_3px_currentColor]'

function Row({ id, label, error, children }: { id: Field; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold">{label}</label>
      {children}
      <FieldError id={id} error={error} />
    </div>
  )
}

const FieldError = ({ id, error }: { id: Field; error?: string }) =>
  error ? (
    <p id={`${id}-error`} className="mt-2 flex gap-2 font-medium">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-1 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="10" cy="10" r="8.5" /><path d="M10 5.5v5.5M10 14.4v.1" /></svg>
      {error}
    </p>
  ) : null

export default function Booking({ paint }: { paint: PaintId }) {
  const form = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [done, setDone] = useState<{ nombre: string; ciudad: string } | null>(null)
  const paintName = PAINTS.find((p) => p.id === paint)!.name.toLowerCase()
  const aria = (id: Field) => ({ id, name: id, 'aria-invalid': errors[id] ? true : undefined, 'aria-describedby': errors[id] ? `${id}-error` : undefined })

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const found = validate(data)
    setErrors(found)
    const first = ORDER.find((f) => found[f])
    if (first) return form.current?.querySelector<HTMLElement>(`#${first}`)?.focus()
    setDone({ nombre: String(data.get('nombre')).trim(), ciudad: String(data.get('ciudad')) })
  }
  const recheck = () => { if (Object.keys(errors).length && form.current) setErrors(validate(new FormData(form.current))) }

  return (
    <section id="prueba" aria-labelledby="prueba-t" className="px-5 py-24 sm:px-10 sm:py-36">
      <div className="mx-auto grid max-w-[88rem] gap-12 md:grid-cols-[1fr_1.1fr] md:gap-20">
        <div>
          <h2 id="prueba-t" className="titular">Condúcelo una mañana.</h2>
          <p className="mt-6 max-w-[42ch] text-lg">Una hora por carretera de montaña, con un ingeniero al lado y sin prisa por volver.</p>
        </div>
        {done ? (
          <div role="status" className="self-center border-2 border-current p-8">
            <p className="text-2xl font-semibold">Todo correcto, {done.nombre}.</p>
            <p className="mt-3 max-w-[46ch]">Pediste un Terral en {paintName} en {done.ciudad}. Esto es una demostración: tus datos no han salido de esta página.</p>
            <button type="button" onClick={() => setDone(null)} className="mt-6 min-h-11 font-semibold underline decoration-2 underline-offset-8">Rellenar otra vez</button>
          </div>
        ) : (
          <form ref={form} noValidate onSubmit={submit} onChange={recheck} className="grid gap-6">
            <p>Todos los campos son obligatorios.</p>
            <Row id="nombre" label="Nombre" error={errors.nombre}><input {...aria('nombre')} autoComplete="name" className={control} /></Row>
            <Row id="correo" label="Correo" error={errors.correo}><input {...aria('correo')} type="email" inputMode="email" autoComplete="email" className={control} /></Row>
            <Row id="ciudad" label="Ciudad" error={errors.ciudad}>
              <select {...aria('ciudad')} defaultValue="" className={`${control} [&>option]:bg-white [&>option]:text-black`}>
                <option value="" disabled>Elige una ciudad</option>
                <option>Granada</option><option>Bilbao</option><option>Girona</option>
              </select>
            </Row>
            <div>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input {...aria('acepto')} type="checkbox" className="size-6 shrink-0 accent-current" />
                Entiendo que es una demostración y que no se envía nada.
              </label>
              <FieldError id="acepto" error={errors.acepto} />
            </div>
            <button type="submit" className="min-h-14 justify-self-start bg-(--tinta) px-8 text-lg font-semibold text-(--campo) transition-transform duration-200 ease-salida hover:-translate-y-0.5 active:translate-y-0">
              Pedir prueba en {paintName}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
