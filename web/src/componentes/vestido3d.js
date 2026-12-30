// Vestidos de muestra en 3D, dibujados por codigo sobre un maniqui de costura.
// Sirven para que se vea como quedaria la tienda: se parecen a la prenda, pero no
// son una copia. Los de verdad salen de escanear la prenda (archivo .glb).
import * as THREE from 'three'

// Cuerpo del maniqui: [altura, medio ancho, medio fondo, cuanto va hacia adelante].
const CUERPO = [
  [-0.06, 0.176, 0.142, 0], [0.04, 0.188, 0.15, -0.006], [0.13, 0.186, 0.148, -0.01], [0.24, 0.158, 0.122, -0.002], [0.35, 0.124, 0.097, 0.004],
  [0.45, 0.136, 0.105, 0.006], [0.55, 0.158, 0.13, 0.02], [0.61, 0.16, 0.13, 0.022], [0.68, 0.162, 0.106, 0.008], [0.745, 0.17, 0.08, 0],
  [0.785, 0.145, 0.068, -0.004], [0.815, 0.088, 0.06, -0.004], [0.84, 0.056, 0.055, -0.002], [0.93, 0.05, 0.05, 0.004],
]
const curva = (n) => new THREE.CatmullRomCurve3(CUERPO.map((f) => new THREE.Vector3(f[0], f[n], 0)), false, 'centripetal')
const [ANCHO, FONDO, ADELANTE] = [1, 2, 3].map((n) => curva(n).getPoints(600))
function medida(tabla, y) {
  let i = 1
  while (i < tabla.length - 1 && tabla[i].x < y) i++
  const [a, z] = [tabla[i - 1], tabla[i]]
  return a.y + (z.y - a.y) * THREE.MathUtils.clamp((y - a.x) / (z.x - a.x || 1), 0, 1)
}

// Punto del cuerpo a una altura y un angulo (0 es el frente), separado `aire`.
function enElCuerpo(y, angulo, aire = 0) {
  return [Math.sin(angulo) * (medida(ANCHO, y) + aire), y, Math.cos(angulo) * (medida(FONDO, y) + aire) + medida(ADELANTE, y)]
}

function malla(vueltas, altos, punto) {
  const puntos = []
  const caras = []
  for (let j = 0; j <= altos; j++) for (let i = 0; i <= vueltas; i++) puntos.push(...punto((i / vueltas) * Math.PI * 2 - Math.PI, j / altos))
  for (let j = 0; j < altos; j++) {
    for (let i = 0; i < vueltas; i++) {
      const a = j * (vueltas + 1) + i
      caras.push(a, a + 1, a + vueltas + 1, a + 1, a + vueltas + 2, a + vueltas + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3))
  g.setIndex(caras)
  g.computeVertexNormals()
  // La costura de atras comparte normal, para que no se vea una linea.
  const n = g.attributes.normal
  for (let j = 0; j <= altos; j++) {
    const [a, z] = [j * (vueltas + 1), j * (vueltas + 1) + vueltas]
    const v = new THREE.Vector3(n.getX(a) + n.getX(z), n.getY(a) + n.getY(z), n.getZ(a) + n.getZ(z)).normalize()
    n.setXYZ(a, v.x, v.y, v.z)
    n.setXYZ(z, v.x, v.y, v.z)
  }
  return g
}

const suave = THREE.MathUtils.smoothstep
// Altura del borde de arriba segun el angulo.
const ESCOTES = {
  // Halter: sube hacia el cuello adelante, baja en los costados y deja la espalda libre.
  halter: (hondo) => (a) => {
    const x = Math.abs(a)
    const frente = hondo + (0.735 - hondo) * suave(x, 0.02, 0.42)
    const costado = THREE.MathUtils.lerp(frente, 0.55, suave(x, 0.46, 1.25))
    return THREE.MathUtils.lerp(costado, 0.31, suave(x, 1.4, 2.5))
  },
  // Strapless: recto, con una curva apenas marcada adelante.
  strapless: () => (a) => 0.655 - 0.022 * Math.exp(-(a * a) / 0.03) - 0.05 * suave(Math.abs(a), 0.9, 2.2),
}

const MODELOS = {
  'vestido-valentina': { color: '#43101b', escote: 'halter', hondo: 0.545, cascada: true, frunce: 0.0036, brillos: 1500, rugosidad: 0.42 },
  'vestido-rubi': { color: '#430f19', escote: 'strapless', frunce: 0.002, brillos: 9000, rugosidad: 0.5 },
  'vestido-canela': { color: '#35190f', escote: 'halter', hondo: 0.5, frunce: 0.002, brillos: 9000, rugosidad: 0.5 },
}

export function crearVestido(id) {
  const m = MODELOS[id]
  const grupo = new THREE.Group()
  const borde = ESCOTES[m.escote](m.hondo)
  const bajo = -0.115

  /* Maniqui y pie. */
  const lino = new THREE.MeshStandardMaterial({ color: '#d9cdbf', roughness: 0.95 })
  grupo.add(new THREE.Mesh(malla(96, 120, (a, v) => enElCuerpo(-0.06 + v * 0.99, a)), lino))
  const metal = new THREE.MeshStandardMaterial({ color: '#23201f', metalness: 0.7, roughness: 0.35 })
  const pieza = (geometria, y, material = metal) => {
    const p = new THREE.Mesh(geometria, material)
    p.position.y = y
    grupo.add(p)
    return p
  }
  pieza(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 48), 0.937)
  pieza(new THREE.SphereGeometry(0.02, 24, 16), 0.962)
  pieza(new THREE.CylinderGeometry(0.011, 0.011, 0.42, 24), -0.26)
  pieza(new THREE.CylinderGeometry(0.15, 0.16, 0.016, 64), -0.47)
  pieza(new THREE.CylinderGeometry(0.176, 0.176, 0.004, 64).scale(1, 1, 0.807), -0.06, lino)

  /* Tela. */
  const tela = new THREE.MeshPhysicalMaterial({ color: m.color, roughness: m.rugosidad, metalness: 0.15, sheen: 0.4, sheenRoughness: 0.4, sheenColor: new THREE.Color(m.color).lerp(new THREE.Color('#ffffff'), 0.35), side: THREE.DoubleSide })
  const enLaTela = (a, v) => {
    const y = bajo + (borde(a) - bajo) * v
    // Frunces en diagonal, mas marcados en la cintura, y el ruedo apenas suelto.
    const cintura = Math.exp(-((y - 0.3) ** 2) / 0.035)
    let aire = 0.0075 + m.frunce * (0.35 + cintura) * (Math.sin(y * 78 + a * 3.2 + Math.sin(a * 2 + y * 9) * 1.6) + 0.5 * Math.sin(y * 161 - a * 5))
    aire += 0.014 * suave(-y, -0.1, 0.115) * (1 + 0.35 * Math.sin(a * 9 + 1))
    // Escote cascada: pliegues que cuelgan en U entre los dos breteles.
    if (m.cascada) {
      const centro = Math.exp(-(a * a) / 0.16) * suave(y, 0.43, 0.54)
      aire += centro * (0.015 + 0.008 * Math.sin((y - a * a * 0.3) * 115))
    }
    return enElCuerpo(y, a, Math.max(aire, 0.003))
  }
  const forma = malla(260, 200, enLaTela)
  grupo.add(new THREE.Mesh(forma, tela))

  /* Ribete del escote y del ruedo; en el halter, los breteles que se atan atras. */
  const cordon = (puntos, cerrado, grosor) => grupo.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos, cerrado), 240, grosor, 10, cerrado), tela))
  const vuelta = (v) => Array.from({ length: 120 }, (_, i) => new THREE.Vector3(...enLaTela((i / 120) * Math.PI * 2 - Math.PI, v)))
  cordon(vuelta(1), true, 0.0035)
  cordon(vuelta(0), true, 0.003)
  if (m.escote === 'halter') {
    for (const lado of [-1, 1]) {
      const cuello = [1.05, 1.5, 2, 2.6, Math.PI].map((a, i) => new THREE.Vector3(...enElCuerpo(0.846 + i * 0.007, lado * a, 0.006)))
      cordon([new THREE.Vector3(...enLaTela(lado * 0.44, 0.985)), new THREE.Vector3(...enElCuerpo(0.775, lado * 0.46, 0.008)), ...cuello], false, 0.0065)
    }
  }

  /* Lentejuelas: siempre en el mismo lugar, apoyadas sobre la tela. */
  let semilla = 7
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647)
  const lentejuela = new THREE.InstancedMesh(
    new THREE.CircleGeometry(m.brillos > 5000 ? 0.0036 : 0.0029, 8),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(m.color).lerp(new THREE.Color('#ffb9a8'), 0.4), metalness: 1, roughness: 0.18, side: THREE.DoubleSide }),
    m.brillos,
  )
  const { position, normal } = forma.attributes
  const objeto = new THREE.Object3D()
  const lugar = new THREE.Vector3()
  const hacia = new THREE.Vector3()
  for (let i = 0; i < m.brillos; i++) {
    const k = Math.floor(azar() * position.count)
    lugar.fromBufferAttribute(position, k)
    hacia.fromBufferAttribute(normal, k)
    objeto.position.copy(lugar).addScaledVector(hacia, 0.0016)
    // Cada una mira apenas para otro lado: por eso titilan al girar.
    hacia.x += (azar() - 0.5) * 0.7
    hacia.y += (azar() - 0.5) * 0.7
    hacia.z += (azar() - 0.5) * 0.7
    objeto.lookAt(lugar.add(hacia))
    objeto.updateMatrix()
    lentejuela.setMatrixAt(i, objeto.matrix)
  }
  grupo.add(lentejuela)
  return grupo
}
