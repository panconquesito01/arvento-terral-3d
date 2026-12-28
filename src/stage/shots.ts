/**
 * Guion de la toma. Cada plano es una posición de cámara en órbita alrededor de un punto del coche.
 * az/el en grados (az 0 = de frente, crece hacia su izquierda), d en metros, shift en fracción de pantalla.
 */
export type Cam = { az: number; el: number; d: number; t: [number, number, number]; shift: [number, number] }
export type Shot = { id: string; wide: Cam; tall: Cam; room: string | null; ink: string | null; speed: number; brake: number; steer: number }

export const FOV = 28
/** Proporciones de referencia: por debajo de ellas la imagen se reduce para que el coche quepa. */
export const REF = { wide: 16 / 9, tall: 0.5 }

const TIZA = '#fff3ee'
export const SHOTS: Shot[] = [
  { id: 'inicio', room: '#98131c', ink: TIZA, speed: 0, brake: 0, steer: 1,
    wide: { az: 40, el: 6, d: 6.5, t: [0, 0.5, 0], shift: [0, -0.06] }, tall: { az: 38, el: 7, d: 16.6, t: [0, 0.5, 0], shift: [0, -0.02] } },
  { id: 'detalle', room: '#5e0a11', ink: TIZA, speed: 0, brake: 0, steer: 1,
    wide: { az: 24, el: 9, d: 4.6, t: [0.3, 0.55, 1.4], shift: [0.24, -0.04] }, tall: { az: 24, el: 10, d: 6.6, t: [0.45, 0.6, 1.5], shift: [0, -0.12] } },
  { id: 'cifras', room: '#1b0609', ink: TIZA, speed: 0.35, brake: 0, steer: 0,
    wide: { az: 66, el: 4, d: 4.3, t: [0.9, 0.42, 0.75], shift: [0.24, -0.02] }, tall: { az: 62, el: 5, d: 7, t: [0.9, 0.42, 1.2], shift: [0, -0.12] } },
  { id: 'velocidad', room: '#14070a', ink: TIZA, speed: 1, brake: 0, steer: 0,
    wide: { az: 96, el: 3, d: 6.9, t: [0, 0.5, 0], shift: [0, -0.15] }, tall: { az: 104, el: 5, d: 17.5, t: [0, 0.5, 0], shift: [0, -0.08] } },
  { id: 'peso', room: '#e9dcd3', ink: '#2a0a0d', speed: 0, brake: 0, steer: 0,
    wide: { az: 142, el: 74, d: 10.6, t: [0, 0.3, 0], shift: [0.2, -0.02] }, tall: { az: 170, el: 78, d: 15.5, t: [0, 0.3, 0], shift: [0, -0.15] } },
  { id: 'zaga', room: '#3a070c', ink: TIZA, speed: 0, brake: 1, steer: 0,
    wide: { az: 194, el: 7, d: 6.9, t: [0, 0.55, 0], shift: [0.23, -0.05] }, tall: { az: 192, el: 8, d: 13, t: [0, 0.6, 0], shift: [0, -0.12] } },
  { id: 'pintura', room: null, ink: null, speed: 0, brake: 0, steer: 0.6,
    wide: { az: 322, el: 8, d: 7.2, t: [0, 0.5, 0], shift: [0.1, -0.02] }, tall: { az: 322, el: 9, d: 16.5, t: [0, 0.5, 0], shift: [0, 0] } },
]

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Casi quieta en cada plano y rápida entre ellos, pero sin llegar a pararse nunca. */
export function glide(t: number) {
  const s = clamp((t - 0.12) / 0.76)
  return 0.1 * t + 0.9 * s * s * s * (s * (s * 6 - 15) + 10)
}
export function sample(u: number, wide: boolean) {
  const x = clamp(u, 0, SHOTS.length - 1)
  const i = Math.min(SHOTS.length - 2, Math.floor(x))
  const t = glide(x - i)
  const A = SHOTS[i], B = SHOTS[i + 1]
  const a = wide ? A.wide : A.tall, b = wide ? B.wide : B.tall
  return {
    i, t, A, B,
    az: lerp(a.az, b.az, t), el: lerp(a.el, b.el, t), d: lerp(a.d, b.d, t),
    target: a.t.map((v, k) => lerp(v, b.t[k], t)), shift: a.shift.map((v, k) => lerp(v, b.shift[k], t)),
    speed: lerp(A.speed, B.speed, t), brake: lerp(A.brake, B.brake, t), steer: lerp(A.steer, B.steer, t),
  }
}
