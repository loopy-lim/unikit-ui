// 앱이 Metro에 실제로 보내는 요청 줄을 받아 적는 투명 프록시 — run-smoke.sh의 예열
// URL(prewarm_url)이 앱 요청과 어긋나 CI가 "번들 예열 캐시 미스" 경고를 내면 이걸로
// 다시 받아 갱신한다. Metro 로그에는 URL이 찍히지 않고, adb reverse는 에뮬레이터의
// localhost:8081을 호스트 8081로 잇는다 — 그 사이에 끼운다.
//
//   bun .maestro/capture-bundle-url.js            # 8081 → 8082
//   bun .maestro/capture-bundle-url.js 8081 8082  # ( listen upstream )
//
// 다른 터미널에서: Metro를 8082에 띄운다(apps/expo에서 bun x expo start --port
// 8082) → adb reverse tcp:8081 tcp:8081(기기가 여러 대면 ANDROID_SERIAL 지정) →
// 앱을 기동한다. .bundle 요청 줄이 찍히면 prewarm_url에 그대로 옮긴다(앞의
// http://localhost:8081은 붙인다).
const net = require("net");

const listenPort = Number(process.argv[2] || 8081);
const upstreamPort = Number(process.argv[3] || 8082);
const requestLine = /\r\n(?:GET|POST) [^\r\n]+ HTTP\/1\.[01]/g;
const overlapBytes = 4096;

net
  .createServer((client) => {
    const upstream = net.connect(upstreamPort, "127.0.0.1");
    let tail = "\r\n";
    client.on("data", (chunk) => {
      const text = tail + chunk.toString("latin1");
      for (const match of text.matchAll(requestLine)) {
        if (match.index + match[0].length <= tail.length) continue;
        const time = new Date().toISOString().slice(11, 8);
        console.log(`${time} ${match[0].trim()}`);
      }
      tail = text.slice(-overlapBytes);
      upstream.write(chunk);
    });
    upstream.on("data", (chunk) => client.write(chunk));
    const close = () => {
      client.destroy();
      upstream.destroy();
    };
    client.on("close", close);
    upstream.on("close", close);
    client.on("error", close);
    upstream.on("error", close);
  })
  .listen(listenPort, "127.0.0.1", () => {
    console.log(`capture-bundle-url: ${listenPort} → ${upstreamPort} — 앱을 기동한다`);
  });
