// Visor 3D: se gira con el dedo o el mouse. Se baja recien cuando la clienta toca
// "Ver en 3D", porque la libreria pesa mas que el resto de la tienda.
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { crearVestido } from './vestido3d.js'

export default function Modelo3D({ prenda }) {
  const caja = useRef(null)
  const visor = useRef(null)
  const [falla, setFalla] = useState(false)

  useEffect(() => {
    const lugar = caja.current
    let dibujante
    try {
      dibujante = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      setFalla(true)
      return
    }
    dibujante.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    dibujante.toneMapping = THREE.ACESFilmicToneMapping
    dibujante.toneMappingExposure = 1.05
    lugar.append(dibujante.domElement)

    const escena = new THREE.Scene()
    const luces = new THREE.PMREMGenerator(dibujante)
    const ambiente = luces.fromScene(new RoomEnvironment(), 0.03).texture
    escena.environment = ambiente
    escena.environmentIntensity = 0.6
    const foco = new THREE.DirectionalLight('#fff1e6', 2.2)
    foco.position.set(1.2, 1.8, 2)
    const contra = new THREE.DirectionalLight('#ffd3ea', 1.4)
    contra.position.set(-1.6, 1, -1.6)
    escena.add(foco, contra, crearVestido(prenda.id))

    const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 20)
    camara.position.set(0.7, 0.5, 3.1)
    const control = new OrbitControls(camara, dibujante.domElement)
    control.target.set(0, 0.25, 0)
    Object.assign(control, { enablePan: false, enableZoom: false, enableDamping: true, minPolarAngle: 0.9, maxPolarAngle: 1.75, autoRotateSpeed: 2.2, autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches })
    // Deslizar hacia arriba o abajo sigue moviendo la pagina; de costado, gira.
    dibujante.domElement.style.touchAction = 'pan-y'
    control.addEventListener('start', () => { control.autoRotate = false })
    visor.current = {
      acercar(cuanto) { camara.zoom = THREE.MathUtils.clamp(camara.zoom * cuanto, 1, 2.6); camara.updateProjectionMatrix() },
      girar(angulo) {
        control.autoRotate = false
        camara.position.sub(control.target).applyAxisAngle(camara.up, angulo).add(control.target)
      },
    }

    const medir = new ResizeObserver(() => {
      const { clientWidth: ancho, clientHeight: alto } = lugar
      if (!ancho || !alto) return
      dibujante.setSize(ancho, alto)
      camara.aspect = ancho / alto
      camara.updateProjectionMatrix()
    })
    medir.observe(lugar)
    dibujante.setAnimationLoop(() => {
      control.update()
      dibujante.render(escena, camara)
    })

    return () => {
      dibujante.setAnimationLoop(null)
      medir.disconnect()
      control.dispose()
      escena.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose() })
      ambiente.dispose()
      luces.dispose()
      dibujante.dispose()
      dibujante.domElement.remove()
      visor.current = null
    }
  }, [prenda.id])

  if (falla) return <p className="grid h-full place-items-center p-8 text-center text-sm">Este teléfono o navegador no puede mostrar el 3D. Mirá las fotos.</p>
  const boton = 'grid size-11 place-items-center rounded-full bg-white text-xl leading-none font-semibold shadow-sm hover:bg-neutral-100'
  return (
    <>
      <div ref={caja} tabIndex={0} role="img" aria-label={`${prenda.nombre} en 3D. Se gira con las flechas izquierda y derecha.`} className="absolute inset-0 cursor-grab active:cursor-grabbing [&>canvas]:block"
        onKeyDown={(e) => {
          const lado = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key]
          if (!lado) return
          e.preventDefault()
          visor.current?.girar(lado)
        }} />
      <div className="absolute right-3 bottom-3 flex gap-2">
        <button type="button" className={boton} aria-label="Alejar" onClick={() => visor.current?.acercar(1 / 1.3)}>−</button>
        <button type="button" className={boton} aria-label="Acercar" onClick={() => visor.current?.acercar(1.3)}>+</button>
      </div>
    </>
  )
}
