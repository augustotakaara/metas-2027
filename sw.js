/*
  sw.js: faz o app abrir sem internet.
  Na primeira visita ele guarda uma cópia dos arquivos do app no aparelho.
  Depois disso o app abre a partir dessa cópia, com ou sem internet.

  Ele guarda só os ARQUIVOS do app (telas e regras). Os seus registros
  ficam em outro lugar do aparelho e não passam por aqui.

  IMPORTANTE: ao publicar uma versão nova do app, troque o número abaixo
  (v1 -> v2...). É isso que avisa o iPhone para buscar os arquivos novos.
*/
const COPIA = 'metas2027-v4';

const ARQUIVOS = [
  './',
  'estilo.css',
  'logica.js',
  'app.js',
  'manifest.webmanifest',
  'icone-180-v2.png',
  'icone-192-v2.png',
  'icone-512-v2.png',
  'icone-512-recorte-v2.png',
];

// Instalação: baixa tudo de uma vez. Se faltar um arquivo, não instala pela metade.
self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(COPIA)
      .then(function (copia) {
        return copia.addAll(ARQUIVOS.map(function (endereco) {
          return new Request(endereco, { cache: 'reload' });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

// Ativação: apaga as cópias de versões antigas do app.
self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys()
      .then(function (nomes) {
        return Promise.all(nomes.map(function (nome) {
          return nome.indexOf('metas2027-') === 0 && nome !== COPIA ? caches.delete(nome) : null;
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

// Pedidos: primeiro a cópia guardada; se não tiver, a internet.
self.addEventListener('fetch', function (evento) {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  if (new URL(pedido.url).origin !== self.location.origin) return;

  evento.respondWith(
    caches.open(COPIA).then(function (copia) {
      return copia.match(pedido, { ignoreSearch: true }).then(function (guardado) {
        if (guardado) return guardado;
        return fetch(pedido).catch(function () {
          // Sem internet e sem cópia: se era para abrir o app, abre a tela principal.
          if (pedido.mode === 'navigate') return copia.match('./');
          return Response.error();
        });
      });
    })
  );
});
