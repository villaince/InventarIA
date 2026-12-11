// Convierte los errores del backend en texto legible
export function textoError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (m.includes('Failed to fetch')) return 'No se pudo conectar con el servidor.';
  try {
    const d = JSON.parse(m);
    // Errores 422 de FastAPI: lista de {loc, msg}
    if (Array.isArray(d)) {
      return d
        .map((x) => `${(x.loc ?? []).filter((p: unknown) => p !== 'body').join('.')}: ${x.msg}`)
        .join('\n');
    }
  } catch {
    // no era JSON, se deja el texto como está
  }
  return m;
}