// Service worker mínimo: permite instalar o Zelix na tela inicial e mostra
// um aviso amigável quando o aparelho está sem internet. Não guarda dados
// pessoais nem respostas da API em cache.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

const OFFLINE = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zelix — sem conexão</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f5f7fb;color:#14181f;text-align:center;padding:24px">
<div><img src="/icons/icon-192.png" width="88" height="88" alt=""><h1 style="font-size:22px;margin:16px 0 8px">Você está sem internet</h1>
<p style="color:#5b6475;margin:0 0 20px">Verifique sua conexão e tente de novo.</p>
<a href="/#/app" style="display:inline-block;background:#1a5ce5;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:700">Tentar novamente</a></div></body></html>`

self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })))
})
