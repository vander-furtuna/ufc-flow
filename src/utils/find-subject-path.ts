type GraphEdge = { id: string; source: string; target: string }

export type SubjectPathSuggestion = {
  /** Disciplina mais distante que a atual ajuda a liberar. */
  targetId: string
  /** Quantas disciplinas há entre a atual e o alvo, no caminho mais curto. */
  steps: number
  /** Quantos caminhos diferentes levam da atual até o alvo. */
  pathCount: number
  /** Nós e arestas do caminho mais curto, para destacar no diagrama. */
  nodeIds: Set<string>
  edgeIds: Set<string>
}

/** Acima disso a contagem vira "mais de N", só para o texto. */
export const MAX_COUNTED_PATHS = 99

/**
 * Procura, entre as disciplinas que dependem da atual, a que fica mais longe
 * na cadeia de pré-requisitos (o fim da trilha), conta os caminhos até ela e
 * devolve o mais curto. É a dica do Floy na tela da disciplina; não usa IA,
 * só o grafo de pré-requisitos.
 */
export function findFarthestSubjectPath(
  startId: string,
  edges: GraphEdge[],
): SubjectPathSuggestion | null {
  const outgoing = new Map<string, GraphEdge[]>()
  for (const edge of edges) {
    const list = outgoing.get(edge.source) ?? []
    list.push(edge)
    outgoing.set(edge.source, list)
  }

  // Maior distância a partir da atual (a grade é acíclica; `visiting` evita
  // laço infinito se algum dado vier com ciclo).
  const longest = new Map<string, number>()
  const visiting = new Set<string>()
  const depthFrom = (nodeId: string): number => {
    const known = longest.get(nodeId)
    if (known !== undefined) return known
    if (visiting.has(nodeId)) return 0
    visiting.add(nodeId)
    let depth = 0
    for (const edge of outgoing.get(nodeId) ?? []) {
      depth = Math.max(depth, 1 + depthFrom(edge.target))
    }
    visiting.delete(nodeId)
    longest.set(nodeId, depth)
    return depth
  }
  if (depthFrom(startId) === 0) return null

  // Busca em largura: distância mínima e de onde veio cada nó.
  const parentEdge = new Map<string, GraphEdge>()
  const distance = new Map<string, number>([[startId, 0]])
  const queue = [startId]
  while (queue.length > 0) {
    const current = queue.shift() as string
    for (const edge of outgoing.get(current) ?? []) {
      if (distance.has(edge.target)) continue
      distance.set(edge.target, (distance.get(current) ?? 0) + 1)
      parentEdge.set(edge.target, edge)
      queue.push(edge.target)
    }
  }

  // Ordem topológica: numa aresta u → v, u tem cadeia restante maior que v.
  const reachable = [...distance.keys()].sort(
    (a, b) => (longest.get(b) ?? 0) - (longest.get(a) ?? 0),
  )

  // Em ordem topológica: quantos caminhos chegam em cada nó e a maior
  // distância da atual até ele.
  const paths = new Map<string, number>([[startId, 1]])
  const farthest = new Map<string, number>([[startId, 0]])
  for (const nodeId of reachable) {
    const count = paths.get(nodeId) ?? 0
    const reach = farthest.get(nodeId) ?? 0
    for (const edge of outgoing.get(nodeId) ?? []) {
      paths.set(
        edge.target,
        Math.min((paths.get(edge.target) ?? 0) + count, MAX_COUNTED_PATHS + 1),
      )
      farthest.set(
        edge.target,
        Math.max(farthest.get(edge.target) ?? 0, reach + 1),
      )
    }
  }

  // Alvo: o nó mais distante da atual; no empate, o que tem mais caminhos.
  const far = (nodeId: string) => farthest.get(nodeId) ?? 0
  let targetId: string | null = null
  for (const nodeId of reachable) {
    if (nodeId === startId) continue
    if (
      targetId === null ||
      far(nodeId) > far(targetId) ||
      (far(nodeId) === far(targetId) &&
        (paths.get(nodeId) ?? 0) > (paths.get(targetId) ?? 0))
    ) {
      targetId = nodeId
    }
  }
  if (targetId === null) return null

  const nodeIds = new Set<string>([targetId])
  const edgeIds = new Set<string>()
  let cursor = targetId
  while (cursor !== startId) {
    const edge = parentEdge.get(cursor)
    if (!edge) break
    edgeIds.add(edge.id)
    nodeIds.add(edge.source)
    cursor = edge.source
  }

  return {
    targetId,
    steps: distance.get(targetId) ?? 0,
    pathCount: paths.get(targetId) ?? 1,
    nodeIds,
    edgeIds,
  }
}
