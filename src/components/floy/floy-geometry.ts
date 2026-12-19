// Geometria do Floy, extraída da página "Floy · mascote" do design system no Figma.
// Tudo é medido numa caixa de 200 × 200, a mesma dos símbolos do Figma.
//
// O corpo é um losango (o quadrado dos blocos do logo girado 45°), descrito por:
// - centro (cx, cy);
// - meias diagonais (sx na horizontal, sy na vertical), que achatam ou esticam o losango;
// - rotação extra (rot, em graus), além dos 45° que já fazem dele um losango;
// - raio de cada canto (k), de 0 (canto vivo) a 1 (meio lado), na ordem topo, direita, base, esquerda.
// Como todos os estados têm a mesma estrutura, o motion consegue interpolar um no outro.

export const FLOY_STATES = [
  'oi',
  'ocioso',
  'ouvindo',
  'pensando',
  'falando',
  'pronto',
  'ops',
  'dormindo',
] as const

export type FloyState = (typeof FLOY_STATES)[number]

export const FLOY_STATE_LABELS: Record<FloyState, string> = {
  oi: 'Oi!',
  ocioso: 'Ocioso',
  ouvindo: 'Ouvindo',
  pensando: 'Pensando',
  falando: 'Falando',
  pronto: 'Pronto!',
  ops: 'Ops',
  dormindo: 'Dormindo',
}

export const FLOY_VIEWBOX = 200

/** Abaixo deste tamanho (px) o vidro e o desfoque somem e entra o ícone. */
export const FLOY_ICON_MAX_SIZE = 64

export type FloyCorners = [
  top: number,
  right: number,
  bottom: number,
  left: number,
]

export type FloyBody = {
  cx: number
  cy: number
  sx: number
  sy: number
  rot: number
  k: FloyCorners
}

export const FLOY_BODIES: Record<FloyState, FloyBody> = {
  oi: {
    cx: 100,
    cy: 99,
    sx: 70,
    sy: 71.4,
    rot: -9,
    k: [0.78, 0.62, 0.34, 0.62],
  },
  ocioso: {
    cx: 100,
    cy: 104,
    sx: 70,
    sy: 70,
    rot: 0,
    k: [0.42, 0.42, 0.42, 0.42],
  },
  ouvindo: {
    cx: 100,
    cy: 104,
    sx: 73.49,
    sy: 67.91,
    rot: 0,
    k: [0.3, 0.86, 0.3, 0.86],
  },
  pensando: {
    cx: 100,
    cy: 102,
    sx: 70,
    sy: 70.01,
    rot: 5,
    k: [0.1, 0.72, 0.48, 0.24],
  },
  falando: {
    cx: 100,
    cy: 103,
    sx: 68.6,
    sy: 72.81,
    rot: 0,
    k: [0.48, 0.5, 0.86, 0.5],
  },
  pronto: {
    cx: 100,
    cy: 98,
    sx: 73.49,
    sy: 67.2,
    rot: 0,
    k: [0.94, 0.94, 0.94, 0.94],
  },
  ops: {
    cx: 100,
    cy: 104,
    sx: 70,
    sy: 70,
    rot: 0,
    k: [0.03, 0.03, 0.03, 0.03],
  },
  dormindo: { cx: 100, cy: 113, sx: 78.39, sy: 58.8, rot: 0, k: [1, 1, 1, 1] },
}

/** Fator dos pontos de controle da Bézier em cada canto (o mesmo em todos os estados). */
const CORNER_CONTROL = 0.552

type Point = [number, number]

const round = (value: number) => Math.round(value * 100) / 100

function bodyVertices({ cx, cy, sx, sy, rot }: FloyBody): Point[] {
  const angle = (rot * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const local: Point[] = [
    [0, -sy],
    [sx, 0],
    [0, sy],
    [-sx, 0],
  ]
  return local.map(([x, y]) => [cx + x * cos - y * sin, cy + x * sin + y * cos])
}

/**
 * Monta o `d` do corpo. `scale` converte da caixa de 200 para pixels (usado no
 * `clip-path` do vidro) e `offsetY` desloca o desenho (usado no brilho).
 */
export function buildBodyPath(body: FloyBody, scale = 1, offsetY = 0): string {
  const vertices = bodyVertices(body)
  const halfSide = Math.hypot(body.sx, body.sy) / 2

  const corners = vertices.map((vertex, index) => {
    const previous = vertices[(index + 3) % 4]
    const next = vertices[(index + 1) % 4]
    const tangent = Math.min(Math.max(body.k[index], 0), 1) * halfSide
    const toward = (target: Point): Point => {
      const length = Math.hypot(target[0] - vertex[0], target[1] - vertex[1])
      return [
        vertex[0] + ((target[0] - vertex[0]) / length) * tangent,
        vertex[1] + ((target[1] - vertex[1]) / length) * tangent,
      ]
    }
    const start = toward(previous)
    const end = toward(next)
    const control = (point: Point): Point => [
      point[0] + (vertex[0] - point[0]) * CORNER_CONTROL,
      point[1] + (vertex[1] - point[1]) * CORNER_CONTROL,
    ]
    return { start, end, c1: control(start), c2: control(end) }
  })

  const fmt = ([x, y]: Point) =>
    `${round(x * scale)} ${round((y + offsetY) * scale)}`

  // Começa no fim do canto do topo e dá a volta: direita, base, esquerda e topo.
  let d = `M${fmt(corners[0].end)}`
  for (const index of [1, 2, 3, 0]) {
    const corner = corners[index]
    d += `L${fmt(corner.start)}C${fmt(corner.c1)} ${fmt(corner.c2)} ${fmt(corner.end)}`
  }
  return `${d}Z`
}

// Olhos. Os "pills" são cápsulas (centro, largura, altura e inclinação); os "arcs"
// são traços (^ ^ e ‿ ‿). Arcos têm sempre a mesma estrutura (M + C), então o
// motion interpola o `d` de um no outro.

export type FloyPill = {
  x: number
  y: number
  w: number
  h: number
  rot: number
}

export type FloyEyes =
  | { kind: 'pill'; left: FloyPill; right: FloyPill; shine?: boolean }
  | { kind: 'arc'; left: string; right: string; strokeWidth: number }

export const FLOY_EYES: Record<FloyState, FloyEyes> = {
  oi: {
    kind: 'arc',
    left: 'M75.65 101.84C79.34 93.16 84.27 92.38 90.46 99.5',
    right: 'M109.23 96.52C112.92 87.84 117.85 87.06 124.04 94.18',
    strokeWidth: 5.5,
  },
  ocioso: {
    kind: 'pill',
    left: { x: 83, y: 99, w: 12, h: 26, rot: 0 },
    right: { x: 117, y: 99, w: 12, h: 26, rot: 0 },
  },
  ouvindo: {
    kind: 'pill',
    left: { x: 82.15, y: 99, w: 14, h: 29, rot: 0 },
    right: { x: 117.85, y: 99, w: 14, h: 29, rot: 0 },
    shine: true,
  },
  pensando: {
    kind: 'pill',
    left: { x: 89, y: 90, w: 12, h: 23, rot: 5 },
    right: { x: 122.87, y: 92.96, w: 12, h: 23, rot: 5 },
  },
  falando: {
    kind: 'pill',
    left: { x: 83.34, y: 98, w: 12, h: 19, rot: 0 },
    right: { x: 116.66, y: 98, w: 12, h: 19, rot: 0 },
  },
  pronto: {
    kind: 'arc',
    left: 'M74.65 97C79.65 89 84.65 89 89.65 97',
    right: 'M110.35 97C115.35 89 120.35 89 125.35 97',
    strokeWidth: 5.5,
  },
  ops: {
    kind: 'pill',
    left: { x: 83, y: 99, w: 12, h: 19, rot: 18 },
    right: { x: 117, y: 99, w: 12, h: 19, rot: -18 },
  },
  dormindo: {
    kind: 'arc',
    left: 'M73.46 106.5C78.46 111.5 83.46 111.5 88.46 106.5',
    right: 'M111.54 106.5C116.54 111.5 121.54 111.5 126.54 106.5',
    strokeWidth: 5,
  },
}

/** Brilho branco do olho no estado Ouvindo: deslocamento a partir do centro do olho. */
export const FLOY_EYE_SHINE = { dx: -2, dy: -6, r: 2.2 }

// Cores: três manchas desfocadas dentro do corpo (ciano, verde e âmbar, nesta
// ordem de desenho) e um reflexo branco por cima.

export type FloyBlob = { cx: number; cy: number; r: number }

export type FloyColors = {
  cyan: FloyBlob
  green: FloyBlob
  amber: FloyBlob
  reflexY: number
  /** Nos estados sem cor dominante as três giram devagar, como no Flow Loading. */
  spin: boolean
}

export const FLOY_COLORS: Record<FloyState, FloyColors> = {
  oi: {
    cyan: { cx: 138.3, cy: 131.14, r: 34 },
    green: { cx: 53.02, cy: 116.12, r: 34 },
    amber: { cx: 102.43, cy: 85.21, r: 66 },
    reflexY: 48,
    spin: false,
  },
  ocioso: {
    cyan: { cx: 140, cy: 104, r: 44 },
    green: { cx: 80.01, cy: 138.65, r: 44 },
    amber: { cx: 80.01, cy: 69.35, r: 44 },
    reflexY: 53,
    spin: true,
  },
  ouvindo: {
    cyan: { cx: 86.84, cy: 99.21, r: 66 },
    green: { cx: 138.29, cy: 71.85, r: 34 },
    amber: { cx: 108.67, cy: 153.24, r: 34 },
    reflexY: 53,
    spin: false,
  },
  pensando: {
    cyan: { cx: 80, cy: 136.64, r: 44 },
    green: { cx: 79.99, cy: 67.37, r: 44 },
    amber: { cx: 140, cy: 102.01, r: 44 },
    reflexY: 51,
    spin: true,
  },
  falando: {
    cyan: { cx: 120, cy: 68.36, r: 44 },
    green: { cx: 120.01, cy: 137.63, r: 44 },
    amber: { cx: 60, cy: 102.99, r: 44 },
    reflexY: 52,
    spin: true,
  },
  pronto: {
    cyan: { cx: 91.32, cy: 48.76, r: 34 },
    green: { cx: 113.16, cy: 102.78, r: 66 },
    amber: { cx: 61.69, cy: 130.13, r: 34 },
    reflexY: 47,
    spin: false,
  },
  ops: {
    cyan: { cx: 125, cy: 147.3, r: 34 },
    green: { cx: 50, cy: 104.02, r: 34 },
    amber: { cx: 107, cy: 91.88, r: 66 },
    reflexY: 53,
    spin: false,
  },
  dormindo: {
    cyan: { cx: 60, cy: 113, r: 44 },
    green: { cx: 119.99, cy: 78.35, r: 44 },
    amber: { cx: 119.99, cy: 147.65, r: 44 },
    reflexY: 62,
    spin: true,
  },
}

export const FLOY_REFLEX = { cx: 75, rx: 45, ry: 35 }
