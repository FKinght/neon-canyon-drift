import * as THREE from 'three'
import track from '../assets/track-canyon.json'
import spec from '../assets/vehicle-spec.json'
import { advance, neutral, spawn } from './sim/vehicle.js'

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(47, 1, 1, 4000)
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setClearColor(0x090f23)
document.body.append(renderer.domElement)
camera.position.set(690, 910, 800)
camera.lookAt(305, 0, 0)

const points = track.points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
const guide = new THREE.BufferGeometry().setFromPoints(points)
scene.add(new THREE.LineLoop(guide, new THREE.LineBasicMaterial({ color: 0x67ffe8 })))
scene.add(new THREE.Points(guide, new THREE.PointsMaterial({ color: 0xf5599c, size: 13 })))
const grid = new THREE.GridHelper(1600, 40, 0x295080, 0x152447)
grid.position.set(300, -25, 0)
scene.add(grid)

function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  renderer.render(scene, camera)
}
window.addEventListener('resize', resize)
resize()

// TODO R1–R12. Start by replacing the stationary simulation and polygonal guide.
const vehicle = spawn()
advance(vehicle, neutral(), spec, 0, track.width)
