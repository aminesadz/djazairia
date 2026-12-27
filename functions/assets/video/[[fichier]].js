// Cloudflare Pages répond 200 aux demandes de morceaux (Range) ; Safari et l'iPhone veulent un 206 pour lire une vidéo.
export async function onRequestGet({ request, env }) {
  const source = await env.ASSETS.fetch(new Request(request.url));
  if (!source.ok) return source;
  const entetes = new Headers(source.headers);
  entetes.set('Accept-Ranges', 'bytes'); entetes.set('Cache-Control', 'public, max-age=604800');
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!m || (!m[1] && !m[2])) return new Response(source.body, { headers: entetes });
  const octets = await source.arrayBuffer(), total = octets.byteLength;
  const debut = m[1] ? +m[1] : Math.max(0, total - +m[2]), fin = m[1] && m[2] ? Math.min(+m[2], total - 1) : total - 1;
  if (debut >= total || debut > fin) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
  entetes.set('Content-Range', `bytes ${debut}-${fin}/${total}`); entetes.set('Content-Length', String(fin - debut + 1));
  return new Response(octets.slice(debut, fin + 1), { status: 206, headers: entetes });
}
