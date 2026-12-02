import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Lightformer } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

/** Capelo (chapéu de formatura) modelado com primitivas */
function Mortarboard({ primary, accent, position, scale }) {
  const group = useRef()
  const tassel = useRef()

  useFrame((state) => {
    const { x, y } = state.pointer
    const t = state.clock.elapsedTime
    if (group.current) {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, -0.5 + x * 0.5 + Math.sin(t * 0.4) * 0.25, 0.05)
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, 0.42 - y * 0.2, 0.05)
      group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, -0.12 + x * 0.06, 0.05)
    }
    if (tassel.current) tassel.current.rotation.z = Math.sin(t * 2.2) * 0.16
  })

  const cloth = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: primary, roughness: 0.55, metalness: 0.05, sheen: 1, sheenColor: new THREE.Color(primary).lerp(new THREE.Color('#ffffff'), 0.35), sheenRoughness: 0.5 }),
    [primary],
  )
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: accent, metalness: 1, roughness: 0.25 }), [accent])

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh material={cloth} rotation={[0, Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[2.6, 0.08, 2.6]} />
      </mesh>
      <mesh material={cloth} position={[0, -0.42, 0]} castShadow>
        <cylinderGeometry args={[0.9, 1, 0.78, 48, 1, true]} />
      </mesh>
      <mesh material={gold} position={[0, 0.08, 0]}>
        <sphereGeometry args={[0.1, 24, 24]} />
      </mesh>
      <group ref={tassel} position={[0, 0.08, 0]}>
        <mesh material={gold} position={[0.92, 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 1.84, 8]} />
        </mesh>
        <mesh material={gold} position={[1.84, -0.32, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.76, 8]} />
        </mesh>
        <mesh material={gold} position={[1.84, -0.8, 0]}>
          <coneGeometry args={[0.12, 0.44, 16]} />
        </mesh>
      </group>
    </group>
  )
}

/** Confete 3D caindo (instanced): dourado, cor institucional e branco */
function Confetti({ count = 140, colors }) {
  // menos partículas em telas pequenas
  const mesh = useRef()
  const { viewport } = useThree()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const parts = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 14,
        y: Math.random() * 10 - 5,
        z: (Math.random() - 0.5) * 4 - 1,
        speed: 0.25 + Math.random() * 0.55,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 3,
        sway: Math.random() * Math.PI * 2,
        s: 0.06 + Math.random() * 0.07,
      })),
    [count],
  )

  useLayoutEffect(() => {
    const c = parts.map((_, i) => new THREE.Color(colors[i % colors.length]))
    c.forEach((col, i) => mesh.current.setColorAt(i, col))
    mesh.current.instanceColor.needsUpdate = true
  }, [parts, colors])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const top = viewport.height / 2 + 1
    parts.forEach((p, i) => {
      p.y -= p.speed * delta
      if (p.y < -top) p.y = top
      p.rot += p.spin * delta
      dummy.position.set(p.x * (viewport.width / 12) + Math.sin(t + p.sway) * 0.25, p.y, p.z)
      dummy.rotation.set(p.rot, p.rot * 0.7, p.rot * 0.3)
      dummy.scale.set(p.s, p.s * 1.6, p.s)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial side={THREE.DoubleSide} metalness={0.6} roughness={0.35} />
    </instancedMesh>
  )
}

function Rig({ primary, accent }) {
  const { viewport } = useThree()
  const wide = viewport.width > 7
  // Desktop: capelo à direita do convite. Celular: pequeno, no topo.
  const position = wide ? [viewport.width * 0.37, 0.6, 0] : [viewport.width * 0.3, viewport.height * 0.39, 0]
  const scale = wide ? Math.min(0.62, viewport.width / 17) : Math.min(0.3, viewport.width / 12)
  return (
    <>
      <Float speed={1.4} rotationIntensity={0.3} floatIntensity={0.9}>
        <Mortarboard primary={primary} accent={accent} position={position} scale={scale} />
      </Float>
      {wide && (
        <Float speed={1.1} rotationIntensity={0.4} floatIntensity={0.7}>
          <Mortarboard primary={primary} accent={accent} position={[-viewport.width * 0.36, -0.9, -1.5]} scale={scale * 0.6} />
        </Float>
      )}
      <ContactShadows position={[position[0], position[1] - 1.6 * scale - 0.6, 0]} opacity={0.18} scale={4} blur={2.8} far={3} color={primary} />
    </>
  )
}

export default function Scene3D({ primary = '#14284b', accent = '#b8893b' }) {
  const colors = useMemo(() => [accent, accent, primary, '#ffffff', accent], [primary, accent])
  return (
    <Canvas camera={{ position: [0, 0, 7], fov: 40 }} dpr={[1, 1.8]} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 6, 5]} intensity={1.6} />
      <Rig primary={primary} accent={accent} />
      <Confetti colors={colors} count={typeof window !== 'undefined' && window.innerWidth < 640 ? 70 : 140} />
      <Environment resolution={256}>
        <Lightformer intensity={2.5} position={[0, 5, -5]} scale={[10, 3, 1]} color="#ffffff" />
        <Lightformer intensity={2} position={[-5, 1, 2]} scale={[2, 6, 1]} color={accent} />
        <Lightformer intensity={1.5} position={[5, 1, 3]} scale={[3, 6, 1]} color="#ffffff" />
      </Environment>
    </Canvas>
  )
}
