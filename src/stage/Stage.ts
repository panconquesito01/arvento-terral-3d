import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, Box3, CircleGeometry, Color, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, Texture, TextureLoader, Vector3, WebGLRenderer,
  type Object3D,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { PaintId } from '@/lib/paints'
import { FOV, REF, sample } from './shots'

type Finish = { color: [number, number, number]; rough: number; coat: number; irid: number; normal: number }
const FINISHES: Record<PaintId, { main: Finish; second: Finish; seats: [number, number, number] }> = {
  carmin: { main: { color: [0.666, 0, 0], rough: 0.25, coat: 1, irid: 0, normal: 0.16 }, second: { color: [0.038, 0.038, 0.038], rough: 0.3, coat: 0.25, irid: 0, normal: 0.3 }, seats: [0.216, 0.005, 0] },
  perla: { main: { color: [0.52, 0.52, 0.53], rough: 0.32, coat: 0.3, irid: 0.8, normal: 0.05 }, second: { color: [0.4, 0.4, 0.4], rough: 0.25, coat: 0, irid: 0, normal: 0.05 }, seats: [0.9, 0.9, 0.9] },
  grafito: { main: { color: [0.13, 0.13, 0.135], rough: 0.32, coat: 0, irid: 0, normal: 0.05 }, second: { color: [0.06, 0.06, 0.06], rough: 0.2, coat: 0, irid: 0, normal: 0.05 }, seats: [0.02, 0.05, 0.1] },
}
const WHEELS = ['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR']
const CENTER = new Vector3(0.005217, 0.000241, -0.238462)
const breathe = () => new Promise<void>((r) => setTimeout(r))
const damp = (a: number, b: number, k: number, dt: number) => MathUtils.damp(a, b, k, dt)

/** Estudio con cajas de luz: es lo que se ve reflejado en la carrocería. */
function studio(renderer: WebGLRenderer) {
  const room = new Scene()
  room.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#1d1517', side: BackSide })))
  const box = (x: number, y: number, z: number, w: number, h: number, power: number, tint = '#ffffff') => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power), side: 2 }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m)
  }
  box(0, 6, 0, 2.6, 9, 10)
  box(-7, 2.4, 1, 8, 0.9, 9, '#fff1e6'); box(7, 2.4, -1, 8, 0.9, 7, '#fff1e6')
  box(3, 2, 8, 5, 0.5, 6); box(-3, 2.6, -8, 6, 0.6, 7)
  box(-6, 5, -6, 2, 2, 9, '#ffd9c7'); box(6, 5, 6, 2, 2, 7, '#e8f0ff')
  const floor = new Mesh(new CircleGeometry(12, 32), new MeshBasicMaterial({ color: '#120c0d' }))
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.2; room.add(floor)
  const pmrem = new PMREMGenerator(renderer)
  const texture = pmrem.fromScene(room, 0.012).texture
  pmrem.dispose()
  return texture
}

export async function createStage(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  const scene = new Scene()
  await breathe()
  scene.environment = studio(renderer)
  await breathe()
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60)

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [gltf, shadowMap] = await Promise.all([loader.loadAsync(`${import.meta.env.BASE_URL}media/terral.glb`), new TextureLoader().loadAsync(`${import.meta.env.BASE_URL}media/shadow.webp`)])
  const car = new Group()
  gltf.scene.position.copy(CENTER)
  car.add(gltf.scene)
  scene.add(car)
  car.updateMatrixWorld(true)
  await breathe()

  const shadowMaterial = new MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, toneMapped: false })
  const shadow = new Mesh(new PlaneGeometry(8, 8), shadowMaterial)
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.004
  car.add(shadow)

  // Materiales que cambian en vivo
  const paint: { mat: MeshPhysicalMaterial; key: 'main' | 'second' }[] = []
  const seats: MeshStandardMaterial[] = []
  let brakeMat: MeshStandardMaterial | undefined
  const physical = (from: MeshStandardMaterial) => {
    const m = new MeshPhysicalMaterial({ color: from.color, metalness: 1, normalMap: from.normalMap })
    m.iridescenceIOR = 1.2; Object.assign(m, { iridescenceThicknessMinimum: 870, iridescenceThicknessMaximum: 870 })
    return m
  }
  const swaps = new Map<string, MeshStandardMaterial>()
  car.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh || mesh === shadow) return
    const mat = mesh.material as MeshStandardMaterial
    if (mat.name.startsWith('Paint')) {
      let next = swaps.get(mat.name) as MeshPhysicalMaterial | undefined
      if (!next) { next = physical(mat); swaps.set(mat.name, next); paint.push({ mat: next, key: mat.name.startsWith('Paint 1') ? 'main' : 'second' }) }
      mesh.material = next
    } else if (mat.name.startsWith('Interior 3')) { if (!seats.includes(mat)) seats.push(mat) }
    else if (mat.name === 'Brakelight') { brakeMat = mat; mat.emissive.setRGB(1, 0, 0.015); mat.color.set('#5a0505') }
  })

  // Ruedas: el eje se deduce de la geometría, porque el modelo trae las delanteras giradas
  const wheels = WHEELS.map((name) => {
    const parts: Object3D[] = []
    gltf.scene.traverse((o) => { if (o.name.startsWith(name) && !parts.includes(o.parent!)) parts.push(o) })
    const rim = parts.find((p) => p.name.endsWith('Rim'))!
    const center = new Box3().setFromObject(rim, true).getCenter(new Vector3())
    const v = new Vector3()
    let xx = 0, zz = 0, xz = 0
    rim.traverse((o) => {
      const pos = (o as Mesh).geometry?.attributes.position
      for (let i = 0; pos && i < pos.count; i += 3) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).sub(center); xx += v.x * v.x; zz += v.z * v.z; xz += v.x * v.z }
    })
    const angle = 0.5 * Math.atan2(2 * xz, zz - xx) // giro del volante respecto al eje del coche
    const steer = new Group(), spin = new Group()
    steer.position.copy(center); steer.rotation.y = angle
    steer.add(spin); car.add(steer); car.updateMatrixWorld(true)
    for (const p of parts) (p.name.includes('BrakePad') ? steer : spin).attach(p)
    return { steer, spin, angle }
  })

  // Estelas de luz sobre el suelo
  const STREAKS = 36
  const streakMat = new MeshBasicMaterial({ color: '#ffb9a3', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  const streaks = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), streakMat, STREAKS)
  streaks.frustumCulled = false
  const lanes = Array.from({ length: STREAKS }, (_, i) => {
    const r = (n: number) => { const s = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return s - Math.floor(s) }
    const side = i % 2 ? 1 : -1
    return { x: side * (1.35 + r(1) * 3.6), z: r(2) * 24 - 12, len: 1.5 + r(3) * 4, w: 0.012 + r(4) * 0.035, v: 0.7 + r(5) * 0.6 }
  })
  scene.add(streaks)

  const finish = { id: 'carmin' as PaintId, settled: false }
  const applyFinish = (k: number) => {
    let far = 0
    const step = (a: number, b: number) => { const n = Math.abs(b - a) < 0.002 ? b : lerpTo(a, b, k); far = Math.max(far, Math.abs(b - n)); return n }
    for (const { mat, key } of paint) {
      const f = FINISHES[finish.id][key]
      mat.color.setRGB(step(mat.color.r, f.color[0]), step(mat.color.g, f.color[1]), step(mat.color.b, f.color[2]))
      mat.roughness = step(mat.roughness, f.rough)
      mat.clearcoat = step(mat.clearcoat, Math.max(0.001, f.coat)); mat.clearcoatRoughness = 0.03
      mat.iridescence = step(mat.iridescence, f.irid)
      const n = step(mat.normalScale.x, f.normal); mat.normalScale.set(n, n)
    }
    const s = FINISHES[finish.id].seats
    for (const m of seats) m.color.setRGB(step(m.color.r, s[0]), step(m.color.g, s[1]), step(m.color.b, s[2]))
    finish.settled = far === 0
  }
  const lerpTo = (a: number, b: number, k: number) => a + (b - a) * k

  let width = 1, height = 1, ratio = Math.min(window.devicePixelRatio || 1, 1.5)
  const resize = () => {
    width = canvas.clientWidth || 1; height = canvas.clientHeight || 1
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false)
    state.dirty = true
  }
  const state = { u: -1, yaw: 0, px: 0, py: 0, dirty: true, roll: 0, speed: 0, target: 0, yawTo: 0, pxTo: 0, pyTo: 0 }

  const place = (u: number) => {
    const wide = width >= height
    const s = sample(u, wide)
    const az = MathUtils.degToRad(s.az + state.yaw + state.px * 2.4), el = MathUtils.degToRad(Math.max(1.5, s.el - state.py * 1.4))
    const [tx, ty, tz] = s.target
    camera.position.set(tx + s.d * Math.sin(az) * Math.cos(el), ty + s.d * Math.sin(el), tz + s.d * Math.cos(az) * Math.cos(el))
    camera.up.set(0, 1, 0); camera.lookAt(tx, ty, tz)
    const fit = Math.min(1, width / height / (wide ? REF.wide : REF.tall))
    camera.aspect = width / height; camera.zoom = wide && fit < 0.85 ? fit * 0.92 : fit; camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = -2 * (s.shift[0] + (wide && fit < 0.85 ? s.shift[0] * 0.3 : 0))
    camera.projectionMatrix.elements[9] = -2 * s.shift[1]
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    scene.environmentRotation.y = u * 0.55 + state.roll * 0.012
    for (const w of wheels) { w.steer.rotation.y = w.angle * s.steer; w.spin.rotation.x = state.roll }
    if (brakeMat) brakeMat.emissiveIntensity = 0.25 + s.brake * 0.9
    streakMat.opacity = s.speed * s.speed * 0.75
    streaks.visible = s.speed > 0.03
    return s
  }
  const M = new Matrix4()
  const flow = (dt: number, speed: number) => {
    state.roll += speed * 13 * dt
    lanes.forEach((l, i) => {
      l.z -= speed * 26 * l.v * dt
      if (l.z < -13) l.z += 26
      M.makeScale(l.w, 1, l.len * (0.4 + speed)).setPosition(l.x, 0.006, l.z)
      streaks.setMatrixAt(i, M)
    })
    streaks.instanceMatrix.needsUpdate = true
  }

  resize()
  finish.id = 'carmin'; applyFinish(1); flow(0, 0)
  // El barniz nunca llega a 0 para que Carmín y Grafito compartan sombreador. El de Perla (iridiscente)
  // es más caro: se prepara aparte, en reposo, con warmPearl().
  place(3); streaks.visible = true
  await breathe()
  await renderer.compileAsync(scene, camera)
  // Sube texturas y piezas de una en una para no bloquear la página
  const textures = new Set<Texture>()
  const meshes: Mesh[] = []
  scene.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    meshes.push(m)
    for (const v of Object.values(m.material)) if (v instanceof Texture) textures.add(v)
  })
  for (const t of textures) { renderer.initTexture(t); await breathe() }
  meshes.forEach((m) => { m.visible = false })
  for (let i = 0; i < meshes.length; i += 6) {
    meshes.slice(i, i + 6).forEach((m) => { m.visible = true })
    renderer.render(scene, camera)
    await breathe()
  }
  finish.settled = true

  /** Prepara el sombreador iridiscente sin tocar lo que se ve. */
  const warmPearl = async () => {
    const probe = new Scene()
    probe.environment = scene.environment
    for (const { mat } of paint) {
      const m = mat.clone(); m.iridescence = 0.5
      const mesh = new Mesh(new PlaneGeometry(1, 1), m)
      probe.add(mesh)
    }
    await renderer.compileAsync(probe, camera)
  }

  const slow = { n: 0, sum: 0 }
  return {
    resize,
    warmPearl,
    setPaint(id: PaintId) { if (finish.id !== id) { finish.id = id; finish.settled = false } },
    pointer(x: number, y: number) { state.pxTo = x; state.pyTo = y },
    turn(deg: number) { state.yawTo += deg },
    /** Dibuja solo si algo se ha movido. Devuelve true si ha dibujado. */
    tick(u: number, dt: number, maxU: number) {
      const step = Math.min(dt, 0.05)
      const first = state.u < 0
      const free = sampleWeight(u, maxU)
      if (free === 0) state.yawTo = Math.round(state.yaw / 360) * 360
      state.u = first ? u : damp(state.u, u, 9, step)
      state.yaw = damp(state.yaw, state.yawTo, 7, step)
      state.px = damp(state.px, state.pxTo, 3.5, step); state.py = damp(state.py, state.pyTo, 3.5, step)
      const target = sample(state.u, width >= height).speed
      const moving = Math.abs(state.u - u) > 0.0004 || Math.abs(state.yaw - state.yawTo) > 0.02 || Math.abs(state.px - state.pxTo) + Math.abs(state.py - state.pyTo) > 0.002 || target > 0.02 || !finish.settled || state.dirty || first
      if (!moving) { slow.n = slow.sum = 0; return false }
      if (!finish.settled) applyFinish(1 - Math.exp(-5 * step))
      if (target > 0.02) flow(step, target)
      place(state.u)
      renderer.render(scene, camera)
      state.dirty = false
      // Si el equipo no llega a 50 fps sostenidos, baja resolución antes que fluidez
      if (dt < 0.2) { slow.n++; slow.sum += dt }
      if (slow.n >= 40) {
        if (slow.sum / slow.n > 0.02 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.85); resize() }
        slow.n = slow.sum = 0
      }
      return true
    },
    get u() { return state.u },
    get ratio() { return ratio },
    /** Fotograma fijo de un plano (para las imágenes de reserva). */
    still(u: number, w: number, h: number, id: PaintId, quality = 0.82) {
      const keep: [number, number, number] = [width, height, ratio]
      ;[width, height] = [w, h]
      renderer.setPixelRatio(1); renderer.setSize(w, h, false)
      finish.id = id; applyFinish(1); state.yaw = state.px = state.py = 0
      place(u); renderer.render(scene, camera)
      const url = canvas.toDataURL('image/webp', quality)
      ;[width, height, ratio] = keep
      resize()
      return url
    },
    dispose() { renderer.dispose() },
  }
}
const sampleWeight = (u: number, maxU: number) => (u > maxU - 0.45 ? 1 : 0)
export type Stage = Awaited<ReturnType<typeof createStage>>
