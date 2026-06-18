// サービスワーカーによる静的ファイルの簡易キャッシュ設計
const CACHE_NAME = 'quiet-portal-cache-v1';
const ASSETS_TO_CACHE = [
  'index.html',
  'manifest.json'
];

// サービスワーカーのインストール処理
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Cache opened');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .then(() => self.skipWaiting())
  );
});

// 新しいサービスワーカーが有効化された際の古いキャッシュの削除処理
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Old cache cleared:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// オフライン対応用のフェッチハンドラ
self.addEventListener('fetch', (event) => {
  // ブラウザ拡張機能（chrome-extension://など）からのリクエストを意図的に除外し、ネットワークエラーを回避する
  if (!event.request.url.startsWith('http://') && !event.request.url.startsWith('https://')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // レスポンスが正常な場合はキャッシュにクローンして保存
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        // オフラインなどの失敗時にキャッシュから取り出す
        return caches.match(event.request);
      })
  );
});