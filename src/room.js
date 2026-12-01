// RoomRenderer — a single living room built only from Three.js primitives.
// No external model files, so first paint stays fast and the build is self-contained.
// Every mesh that a Scheme can recolour is registered under its element name.

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildShelf } from './alu/buildShelf.js'

const MATERIAL_PROPS = {
  matte: { roughness: 0.95, metalness: 0.0 },
  fabric: { roughness: 1.0, metalness: 0.0 },
  wood: { roughness: 0.7, metalness: 0.0 },
  metal: { roughness: 0.35, metalness: 0.8 }
}

function box (w, h, d, color, material = 'matte') {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, ...MATERIAL_PROPS[material] })
  )
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function at (mesh, x, y, z) { mesh.position.set(x, y, z); return mesh }

export function createRoom (container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#1a1a1a')
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.set(4.6, 3.4, 5.2)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 0.9, 0)
  controls.enableDamping = true

  scene.add(new THREE.AmbientLight(0xffffff, 0.55))
  const sun = new THREE.DirectionalLight(0xfff2dd, 1.4)
  sun.position.set(4, 6, 3)
  sun.castShadow = true
  scene.add(sun)
  const lampLight = new THREE.PointLight(0xffd9a0, 12, 6)
  lampLight.position.set(-2.2, 1.9, -1.6)
  scene.add(lampLight)

  // element -> meshes, so RoomRenderer.apply only recolours, never removes furniture
  const parts = { wall: [], floor: [], sofa: [], curtain: [], rug: [], lamp: [], decor: [] }
  const room = new THREE.Group()

  // floor (6 x 5) and two walls; the other two sides stay open for the camera
  parts.floor.push(at(box(6, 0.1, 5, '#A67C52', 'wood'), 0, -0.05, 0))
  parts.wall.push(at(box(6, 3, 0.12, '#E8DCC8'), 0, 1.5, -2.5))
  parts.wall.push(at(box(0.12, 3, 5, '#E8DCC8'), -3, 1.5, 0))

  // window opening feel on the back wall: a darker frame + two curtain panels
  const frame = at(box(2.4, 1.5, 0.06, '#3a3a3a', 'metal'), 0.6, 1.7, -2.44)
  room.add(frame)
  parts.curtain.push(at(box(0.55, 1.9, 0.08, '#F2E8D5', 'fabric'), -0.85, 1.55, -2.4))
  parts.curtain.push(at(box(0.55, 1.9, 0.08, '#F2E8D5', 'fabric'), 2.05, 1.55, -2.4))

  // rug
  parts.rug.push(at(box(2.8, 0.04, 1.9, '#C9B18C', 'fabric'), 0.2, 0.02, -0.3))

  // sofa: base + back + two arms + two cushions (all one element, one colour family)
  const sofa = new THREE.Group()
  sofa.add(at(box(2.4, 0.45, 0.95, '#D9C7A7', 'fabric'), 0, 0.32, 0))
  sofa.add(at(box(2.4, 0.85, 0.22, '#D9C7A7', 'fabric'), 0, 0.75, -0.38))
  sofa.add(at(box(0.22, 0.65, 0.95, '#D9C7A7', 'fabric'), -1.09, 0.62, 0))
  sofa.add(at(box(0.22, 0.65, 0.95, '#D9C7A7', 'fabric'), 1.09, 0.62, 0))
  sofa.add(at(box(0.55, 0.38, 0.18, '#D9C7A7', 'fabric'), -0.55, 0.62, -0.28))
  sofa.add(at(box(0.55, 0.38, 0.18, '#D9C7A7', 'fabric'), 0.55, 0.62, -0.28))
  sofa.position.set(0.2, 0, -1.55)
  sofa.children.forEach((m) => parts.sofa.push(m))
  room.add(sofa)

  // coffee table: wood top + metal legs
  const table = new THREE.Group()
  table.add(at(box(1.3, 0.06, 0.7, '#8C6D4F', 'wood'), 0, 0.42, 0))
  ;[[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]].forEach(([x, z]) =>
    table.add(at(box(0.05, 0.42, 0.05, '#555555', 'metal'), x, 0.21, z)))
  table.position.set(0.2, 0, -0.3)
  room.add(table)

  // floor lamp: pole + shade + glowing bulb (bulb colour follows the lamp element)
  const lamp = new THREE.Group()
  lamp.add(at(box(0.05, 1.7, 0.05, '#555555', 'metal'), 0, 0.85, 0))
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.4, 24),
    new THREE.MeshStandardMaterial({ color: '#C96F4A', roughness: 0.9 })
  )
  shade.position.y = 1.85
  shade.castShadow = true
  lamp.add(shade)
  parts.lamp.push(shade)
  lamp.position.set(-2.2, 0, -1.6)
  room.add(lamp)

  // decor: two cushions on the sofa + a small vase on the table
  parts.decor.push(at(box(0.42, 0.42, 0.12, '#C96F4A'), -0.55, 0.78, -1.32))
  parts.decor.push(at(box(0.42, 0.42, 0.12, '#C96F4A'), 0.55, 0.78, -1.32))
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, 0.3, 16),
    new THREE.MeshStandardMaterial({ color: '#C96F4A', roughness: 0.6 })
  )
  vase.position.set(-0.2, 0.6, -0.3)
  vase.castShadow = true
  parts.decor.push(vase)
  room.add(vase)

  // MODULO shelf (vendored from zhoushimiaov/alu-extrusion-configurator, MIT —
  // see src/alu/): 2 bays x 3 levels, 1.14 m wide x 1.40 m high, against the
  // left wall, clear of the sofa, curtains and rug. Rotated so its width runs
  // along Z and its front faces into the room. It is NOT one of the 7 Scheme
  // elements: validateScheme never sees it, only its frame metal follows the
  // current Scheme's accent colour.
  const shelf = buildShelf({ bays: 2, levels: 3, series: '2040', color: 'silver', sidePanels: true }, true)
  shelf.group.rotation.y = Math.PI / 2
  shelf.group.position.set(-2.70, 0, 1.15)
  room.add(shelf.group)
  // The anodised aluminium frame material is the only one carrying the brushed
  // roughnessMap, so collect it by that marker (one clone per instanced mesh).
  const shelfAluMats = []
  shelf.group.traverse((o) => {
    if (!o.isMesh) return
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      if (m && m.roughnessMap) shelfAluMats.push(m)
    }
  })

  Object.values(parts).flat().forEach((m) => { if (!room.children.includes(m) && !m.parent) room.add(m) })
  // meshes already parented via groups above are in the room through their groups;
  // loose floor/wall/rug/curtain meshes need adding explicitly:
  ;[parts.floor, parts.wall, parts.rug, parts.curtain].flat().forEach((m) => room.add(m))
  scene.add(room)

  function resize () {
    const w = container.clientWidth || 800
    const h = container.clientHeight || 500
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)

  let raf = 0
  function tick () {
    raf = requestAnimationFrame(tick)
    controls.update()
    renderer.render(scene, camera)
  }
  tick()

  // Apply a validated Scheme: recolour / re-material only, never remove furniture.
  // On failure the current view is left untouched (caller validates first).
  function apply (scheme) {
    for (const [element, item] of Object.entries(scheme.elements)) {
      for (const mesh of parts[element] || []) {
        mesh.material.color.set(item.color)
        const props = MATERIAL_PROPS[item.material] || MATERIAL_PROPS.matte
        mesh.material.roughness = props.roughness
        mesh.material.metalness = props.metalness
      }
    }
    if (scheme.elements.lamp) lampLight.color.set(scheme.elements.lamp.color)
    // MODULO frame metal follows the Scheme accent; the shelf itself is not a
    // Scheme element and never participates in validation.
    if (scheme.palette && scheme.palette.accent) {
      for (const m of shelfAluMats) m.color.set(scheme.palette.accent)
    }
  }

  return { apply, dispose: () => { cancelAnimationFrame(raf); shelf.dispose() } }
}
