export function precisionAtK(retrievedIds: string[], relevantIds: string[], k: number): number {
  const topK = retrievedIds.slice(0, k);
  if (relevantIds.length === 0) {
    return topK.length === 0 ? 1 : 0;
  }
  if (topK.length === 0) {
    return 0;
  }
  const hits = topK.filter((id) => relevantIds.includes(id)).length;
  return hits / k;
}

export function recallAtK(retrievedIds: string[], relevantIds: string[], k: number): number {
  if (relevantIds.length === 0) {
    return retrievedIds.length === 0 ? 1 : 0;
  }
  const topK = retrievedIds.slice(0, k);
  const hits = topK.filter((id) => relevantIds.includes(id)).length;
  return hits / relevantIds.length;
}

export function macroAverage(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
