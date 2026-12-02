// 데모용 샘플 이미지를 SVG로 그려 PNG로 저장합니다.
// 외부에서 이미지를 내려받지 않습니다. 본인 사진을 쓰고 싶으면 images/ 폴더에 넣으세요.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

export const SAMPLE_DIR = "./samples";

const svgs: Record<string, string> = {
  // 바다 위 노을
  "sunset.png": `
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2b1a4a"/><stop offset="0.55" stop-color="#f2784b"/><stop offset="1" stop-color="#ffcf6b"/>
  </linearGradient></defs>
  <rect width="640" height="300" fill="url(#sky)"/>
  <circle cx="320" cy="300" r="70" fill="#ffdd88"/>
  <rect y="300" width="640" height="180" fill="#1f3b63"/>
  <rect x="250" y="320" width="140" height="6" fill="#ffdd88" opacity="0.7"/>
  <rect x="270" y="345" width="100" height="5" fill="#ffdd88" opacity="0.5"/>
  <rect x="290" y="370" width="60" height="4" fill="#ffdd88" opacity="0.4"/>
</svg>`,
  // 막대 차트
  "bar-chart.png": `
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480">
  <rect width="640" height="480" fill="#ffffff"/>
  <text x="40" y="50" font-family="Helvetica, Arial" font-size="26" fill="#18212c">Monthly revenue</text>
  <line x1="60" y1="420" x2="600" y2="420" stroke="#5a6574" stroke-width="2"/>
  <line x1="60" y1="80" x2="60" y2="420" stroke="#5a6574" stroke-width="2"/>
  <rect x="90" y="300" width="60" height="120" fill="#2451c7"/>
  <rect x="180" y="250" width="60" height="170" fill="#2451c7"/>
  <rect x="270" y="270" width="60" height="150" fill="#2451c7"/>
  <rect x="360" y="190" width="60" height="230" fill="#2451c7"/>
  <rect x="450" y="120" width="60" height="300" fill="#bf2a3a"/>
  <text x="100" y="450" font-family="Helvetica, Arial" font-size="18" fill="#5a6574">Jan    Feb     Mar     Apr     May</text>
</svg>`,
  // 빨간 원
  "red-circle.png": `
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480">
  <rect width="480" height="480" fill="#f3f5f8"/>
  <circle cx="240" cy="240" r="160" fill="#d62f3f"/>
</svg>`,
  // 에러 화면 (데모 2에서도 사용)
  "error-screenshot.png": errorScreenshotSvg(),
};

function errorScreenshotSvg(): string {
  const lines: Array<[string, string]> = [
    ["#97a2b1", "$ ./gradlew bootRun"],
    ["#97a2b1", "2026-11-25 10:31:04.112  INFO 4821 --- [main] c.e.shop.ShopApplication : Started in 4.2s"],
    ["#ff7d8a", "2026-11-25 10:31:09.874 ERROR 4821 --- [nio-8080-exec-3] o.a.c.c.C.[dispatcherServlet]"],
    ["#ff7d8a", "java.lang.NullPointerException: Cannot invoke &quot;Order.getItems()&quot; because &quot;order&quot; is null"],
    ["#e3e8ee", "    at com.example.shop.order.OrderService.calculateTotal(OrderService.java:88)"],
    ["#e3e8ee", "    at com.example.shop.order.OrderService.place(OrderService.java:42)"],
    ["#e3e8ee", "    at com.example.shop.order.OrderController.create(OrderController.java:31)"],
    ["#97a2b1", "    at java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(Unknown Source)"],
    ["#97a2b1", "    at org.springframework.web.servlet.FrameworkServlet.service(FrameworkServlet.java:885)"],
    ["#97a2b1", "    ... 48 common frames omitted"],
  ];
  const text = lines
    .map(([color, t], i) => `<text x="28" y="${96 + i * 34}" fill="${color}">${t}</text>`)
    .join("\n");
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="480">
  <rect width="1280" height="480" fill="#0e1318"/>
  <rect width="1280" height="44" fill="#151c24"/>
  <circle cx="26" cy="22" r="7" fill="#ff5f57"/><circle cx="50" cy="22" r="7" fill="#febc2e"/><circle cx="74" cy="22" r="7" fill="#28c840"/>
  <text x="560" y="28" font-family="Helvetica, Arial" font-size="15" fill="#97a2b1">terminal — shop-api</text>
  <g font-family="Menlo, Monaco, monospace" font-size="17">
${text}
  </g>
</svg>`;
}

export async function makeSamples(): Promise<string[]> {
  fs.mkdirSync(SAMPLE_DIR, { recursive: true });
  const out: string[] = [];
  for (const [name, svg] of Object.entries(svgs)) {
    const file = `${SAMPLE_DIR}/${name}`;
    if (!fs.existsSync(file)) await sharp(Buffer.from(svg)).png().toFile(file);
    out.push(file);
  }
  return out;
}

// `npm run samples`로 직접 실행했을 때만 파일을 만들고 목록을 출력합니다.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = await makeSamples();
  console.log("샘플 이미지를 만들었습니다:\n" + files.map((f) => `  ${f}`).join("\n"));
}
