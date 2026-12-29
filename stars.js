(async function () {
  const root = document.documentElement;
  const box = document.getElementById("stars");
  if (!box || root.classList.contains("plain")) return;

  // ---------------- Tuỳ chỉnh ----------------
  const AREA = 22000; // một ngôi sao cho mỗi bao nhiêu px² (lớn = thưa hơn)
  const DUST = 6; // số hạt bụi sao đi kèm mỗi ngôi sao: lúc nghỉ gần như vô hình, bị chuột hút mới sáng lên
  const MAX = 3000; // tổng số sao và bụi tối đa
  const TWINKLE = 0.3; // bao nhiêu phần sao nhỏ nhấp nháy (sao có tia thì luôn nhấp nháy)

  // Chuột hút sao, như lưới chấm trước đây
  const LENS = 0.32; // bán kính vùng hút (tỉ lệ cạnh ngắn màn hình)
  const LENS_MIN = 110; // bán kính tối thiểu (px)
  const LENS_MAX = 240; // bán kính tối đa (px)
  const PULL = 0.55; // lực hút (0 = tắt, 0.6 = rất mạnh)
  const FOLLOW = 9; // độ bám theo chuột (nhỏ = trễ và mượt hơn)
  const IDLE_MS = 3500; // chuột đứng yên bao lâu thì nhả sao ra
  const GLOW = 0.85; // độ sáng thêm khi bị hút
  const CALM = 0.5; // ở các phần nhiều chữ bên dưới, sao còn sáng bao nhiêu so với phần đầu trang
  // Ngôi sao lấp lánh: lõi sáng, sao to có thêm bốn tia mảnh. Trên nền tối và trên dải màu sao là ánh sáng,
  // trên giấy trắng thì ánh sáng không hiện được nên sao thành mực tím nhạt.
  const TINTS = [[255, 255, 255], [214, 226, 255], [232, 222, 255]]; // ánh sáng: trắng, trắng xanh, trắng tím
  const INKS = [[122, 142, 232], [104, 158, 240], [150, 132, 230]]; // mực trên giấy, cùng thứ tự
  const RAY_FROM = 0.8; // sao to từ cỡ này trở lên thì có tia (cỡ sao từ 0.5 tới 1.35)
  const RAY = 9; // tia dài bao nhiêu lần bán kính sao
  const LOOKS_PER_SEC = 10; // mỗi giây nhìn lại dải sáng mấy lần (dải trôi chậm nên không cần nhìn từng khung hình)

  const METEOR_FIRST = 10; // sao băng đầu tiên sau bao nhiêu giây
  const METEOR_GAP = [30, 60]; // khoảng nghỉ giữa hai sao băng (giây)
  const METEOR_TAIL = 150; // đuôi sao băng (px), khớp với #stars i trong effects.css
  // -------------------------------------------

  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, stencil: false });
  if (!gl) return; // không có WebGL thì cũng không có cực quang, chỉ còn nền tĩnh

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isLight = () => root.dataset.theme === "light";
  const rand = (a, b) => a + Math.random() * (b - a);

  // Kính bẻ cong sao thành vệt bẩn nên sao đi ra sau kính thì tắt; sao đứng sát mấy dòng chữ nhỏ
  // ở đầu trang trông như dấu câu nên cũng tắt, chỉ sáng khi bị hút.
  const glassNodes = document.querySelectorAll(".glass");
  const labelNodes = document.querySelectorAll(".role, .hero-meta > span");

  // Card đồ hoạ tự tính chỗ đứng của từng sao, nên hút cả nghìn hạt mà máy vẫn nhẹ.
  const vec3 = (color) => `vec3(${color.map((c) => (c / 255).toFixed(3)).join(", ")})`;
  const pick = (colors) => `(kind < 1.0 ? ${vec3(colors[0])} : kind < 2.0 ? ${vec3(colors[1])} : ${vec3(colors[2])})`;
  const vert = `
    attribute vec4 aStar;  // vị trí (0..1), bán kính, độ sáng
    attribute vec4 aKind;  // màu nào (0..3), lực hút riêng, độ sâu và nhịp nhấp nháy
    uniform vec2 uView;    // cỡ màn hình (px)
    uniform float uDpr;
    uniform vec4 uLens;    // tâm vùng hút, bán kính, độ mạnh
    uniform float uClock;
    uniform float uLight;  // 1 = đang ở chế độ sáng
    uniform vec4 uWave;    // đang đổi sáng/tối: tâm (px) và hai số edge của theme.js; số cuối 0 = không đổi
    uniform float uCalm;
    uniform sampler2D uSky; // cực quang vừa vẽ, chỉ dùng ở chế độ sáng
    uniform vec2 uSkyView;  // cỡ của cực quang trên màn hình (px)
    uniform vec4 uGlass[${glassNodes.length}]; // khung kính: trái, trên, phải, dưới (px)
    uniform vec2 uPlanet; // hành tinh của aurora.js: tâm y, bán kính (px); bán kính 0 = không có
    uniform vec4 uLabel[${labelNodes.length}]; // khung chữ nhỏ
    varying vec4 vColor;   // màu, độ sáng
    varying vec4 vForm;    // bán kính, tầm tia, cỡ ô vẽ (px thật), độ rõ của tia
    varying float vGlow;   // độ đậm của quầng

    // 1 = ở trong khung, giảm dần về 0 trong khoảng soft px quanh khung
    float inside(vec4 frame, vec2 p, float soft) {
      vec2 d = max(frame.xy - p, p - frame.zw);
      return 1.0 - smoothstep(0.0, soft, max(d.x, d.y));
    }

    void main() {
      vec2 at = aStar.xy * uView;
      vec2 to = uLens.xy - at;
      float k = max(0.0, 1.0 - length(to) / uLens.z);
      float near = k * uLens.w;
      at += to * min(0.9, ${PULL.toFixed(3)} * aKind.y * near * k * (3.0 - 2.0 * k));

      float day = uLight; // ngôi sao này đang ở nửa sáng (1) hay nửa tối (0)
      if (uWave.w != 0.0) day = smoothstep(0.0, 1.0, (uWave.z - distance(at, uWave.xy)) / uWave.w);
      float ink = day; // 1 = mực trên giấy, 0 = ánh sáng
      if (day > 0.0) {
        vec3 sky = texture2D(uSky, at / uSkyView).rgb;
        float band = max(sky.r, max(sky.g, sky.b)) - min(sky.r, min(sky.g, sky.b)); // giấy gần như không màu, dải thì đậm màu
        ink *= 1.0 - smoothstep(0.16, 0.36, band);
      }

      float glass = 0.0;
      float label = 0.0;
      for (int i = 0; i < ${glassNodes.length}; i++) glass = max(glass, inside(uGlass[i], at, 8.0));
      for (int i = 0; i < ${labelNodes.length}; i++) label = max(label, inside(uLabel[i], at, 16.0));

      float beat = 1.0 - aKind.z * (0.5 + 0.5 * sin(uClock * aKind.w + aStar.x * 90.0));
      float alpha = min(1.0, aStar.w * (1.0 - label) * beat + near * ${GLOW.toFixed(3)}) * uCalm * (1.0 - glass);
      alpha *= smoothstep(-1.0, 1.0, distance(at, vec2(uView.x * 0.5, uPlanet.x)) - uPlanet.y);
      float radius = aStar.z * (1.0 + near * 0.7) * mix(1.0, 1.15, ink) * uDpr;
      float ray = smoothstep(${RAY_FROM.toFixed(3)}, ${(RAY_FROM + 0.18).toFixed(3)}, aStar.z + near * 0.25);
      float reach = max(3.0, ${RAY.toFixed(3)} * ray * (0.55 + 0.45 * beat)); // nhấp nháy thì tia dài ra ngắn lại
      float kind = aKind.x;
      vColor = vec4(mix(${pick(TINTS)}, ${pick(INKS)}, ink), alpha);
      vGlow = mix(0.30, 0.10, ink) * step(0.8, aStar.z);
      vForm = vec4(radius, reach * radius, 2.0 * (reach * radius + 1.5), ray);
      gl_PointSize = vForm.z;
      gl_Position = vec4(at / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
      if (alpha < 0.004) gl_Position.x = 2.0; // không thấy được thì đẩy ra ngoài màn hình cho khỏi vẽ
    }
  `;
  const frag = `
    precision mediump float;
    varying vec4 vColor;
    varying vec4 vForm;
    varying float vGlow;
    void main() {
      vec2 p = abs(gl_PointCoord - 0.5) * vForm.z;
      float d = length(p);
      float r = vForm.x;
      float core = clamp(r + 0.5 - d, 0.0, 1.0);
      float along = max(p.x, p.y) / vForm.y;
      float t = max(0.0, 1.0 - along);
      float thin = min(p.x, p.y) / (0.35 + 0.75 * t); // tia thon dần về đầu
      float ray = vForm.w * t * t * exp(-thin * thin);
      float glow = max(0.0, 1.0 - d / vForm.y);
      gl_FragColor = vec4(vColor.rgb, 1.0) * vColor.a * max(core, max(ray, vGlow * glow * glow));
    }
  `;
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  // đợi card đồ hoạ dịch xong ở luồng riêng rồi mới hỏi kết quả, như aurora.js
  const parallel = !reduce && gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise(requestAnimationFrame);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Stars shader:", gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // Vị trí tính theo tỉ lệ màn hình: đổi kích thước cửa sổ không làm sao nhảy lung tung.
  // Sao to là sao gần: sáng hơn và bị hút mạnh hơn, nên bầu trời có chiều sâu.
  const stars = new Float32Array(MAX * 8);
  for (let i = 0; i < MAX; i++) {
    const near = Math.random();
    const dust = i % (DUST + 1) > 0;
    const size = dust ? 0.5 + near * 0.3 : 0.5 + near * near * 0.85;
    stars.set([
      Math.random(),
      Math.random(),
      size,
      dust ? 0.02 + near * 0.06 : 0.3 + near * 0.6,
      Math.floor(Math.random() * 3) + 0.5,
      0.75 + near * 0.5,
      size > RAY_FROM ? 0.6 : !dust && Math.random() < TWINKLE ? 0.75 : 0,
      rand(0.6, 1.5),
    ], i * 8);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
  [["aStar", 4, 0], ["aKind", 4, 16]].forEach(([name, size, offset]) => {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, offset);
  });
  const [uView, uDpr, uLens, uClock, uLight, uWave, uCalm, uSkyView, uGlass, uLabel, uPlanet] =
    ["uView", "uDpr", "uLens", "uClock", "uLight", "uWave", "uCalm", "uSkyView", "uGlass", "uLabel", "uPlanet"].map((name) => gl.getUniformLocation(program, name));

  // Sao nhìn dải sáng: aurora.js vẽ xong thì gọi, chép thẳng trong card đồ hoạ. Lúc chưa có gì thì coi như toàn giấy trắng.
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
  for (const [name, value] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"]]) {
    gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + name], gl[value]);
  }
  let skyAt = -Infinity;
  let rest = 0; // nghỉ bao lâu trước lần nhìn kế tiếp (ms)
  window.auroraDrawn = (sky) => {
    const now = performance.now();
    if ((!light && !window.themeWave) || (!reduce && now - skyAt < rest)) return;
    skyAt = now;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sky);
    gl.uniform2f(uSkyView, sky.clientWidth, sky.clientHeight);
    // Firefox và Safari phải chờ card đồ hoạ vẽ xong rồi mới chép được: chép càng lâu thì nhìn càng thưa.
    rest = Math.min(1000, Math.max(1000 / LOOKS_PER_SEC, (performance.now() - now) * 100));
    if (reduce) draw(); // giảm chuyển động thì không có vòng lặp nào vẽ lại sao
  };

  let w = 0;
  let h = 0;
  let reach = 0; // bán kính vùng hút (px)
  let light = isLight();
  let clock = 0; // giây; dừng khi vòng lặp nghỉ, để sao nhấp nháy tiếp đúng chỗ cũ
  const mouse = { x: 0, y: 0, last: -Infinity, inside: false };
  const lens = { x: 0, y: 0, k: 0 }; // k = độ mạnh hiện tại 0..1

  // Khung kính và khung chữ nhỏ, đo một lần rồi dời theo trang cuộn: hỏi trình duyệt lại từng khung hình thì nó phải tính lại cả trang giữa chừng.
  // Khối đang bay vào (reveal.js) thì vẫn đo từng khung hình; mở menu, đổi ngôn ngữ thì 0,2 giây đo một lần là kịp.
  const MEASURE_MS = 200;
  const frames = [...glassNodes, ...labelNodes].map((node) => ({ node, text: node.matches(".role, .hero-meta > span"), pinned: !!node.closest("header"), box: null }));
  const edges = new Float32Array(frames.length * 4); // trái, trên, phải, dưới (px)
  const textRange = document.createRange();
  let scrolled = window.scrollY;
  let measuredAt = -Infinity;
  function measure() {
    scrolled = window.scrollY;
    for (const frame of frames) {
      if (frame.text) textRange.selectNodeContents(frame.node); // ôm sát dòng chữ, không lấy cả bề ngang của khối
      const { left, top, right, bottom } = (frame.text ? textRange : frame.node).getBoundingClientRect();
      const from = frame.pinned ? 0 : scrolled; // thanh menu đứng yên khi cuộn
      frame.box = [left, top + from, right, bottom + from];
    }
  }
  function placeFrames() {
    const now = performance.now();
    if (now - measuredAt > MEASURE_MS || window.Reveal?.busy) {
      measuredAt = now;
      measure();
    }
    frames.forEach(({ pinned, box: [left, top, right, bottom] }, i) => {
      const gone = pinned ? 0 : scrolled;
      edges.set([left, top - gone, right, bottom - gone], i * 4);
    });
    gl.uniform4fv(uGlass, edges.subarray(0, glassNodes.length * 4));
    gl.uniform4fv(uLabel, edges.subarray(glassNodes.length * 4));
  }

  function draw() {
    const wave = window.themeWave; // theme.js: mép đang lan, mỗi ngôi sao tự biết mình ở nửa nào (tính theo hình tròn, sao nhỏ nên không thấy khác)
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(uLens, lens.x, lens.y, reach, lens.k);
    gl.uniform1f(uClock, clock);
    gl.uniform1f(uLight, light ? 1 : 0);
    if (wave) gl.uniform4f(uWave, wave.x, wave.y, ...wave.edge);
    else gl.uniform4f(uWave, 0, 0, 0, 0);
    placeFrames();
    const below = Math.min(1, Math.max(0, scrolled / h - 0.3) * 2); // 0 = đầu trang, 1 = các phần bên dưới
    gl.uniform2fv(uPlanet, window.auroraPlanet || [-9, 0]);
    gl.uniform1f(uCalm, 1 - (1 - CALM) * below);
    gl.drawArrays(gl.POINTS, 0, Math.min(MAX, Math.round((w * h) / AREA) * (DUST + 1)));
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = box.clientWidth; // không tính thanh cuộn, để sao và chuột khớp nhau
    h = box.clientHeight;
    reach = Math.max(LENS_MIN, Math.min(LENS_MAX, Math.min(w, h) * LENS));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uView, w, h);
    gl.uniform1f(uDpr, dpr);
    gl.uniform2f(uSkyView, w, h);
    measuredAt = -Infinity;
    draw();
  }

  /* ---------- mỗi khung hình ---------- */
  let rafId = 0;
  let last = 0;
  let drawnAt = 0;
  let scrolledAt = -Infinity;
  function frame(now) {
    if (root.classList.contains("plain")) return; // aurora.js vừa bỏ nền động trên máy này
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const wave = window.themeWave;
    wave?.advance(now);
    clock += dt;
    const active = mouse.inside && now - mouse.last < IDLE_MS;
    const pulled = lens.k > 0;
    if (active && !pulled) Object.assign(lens, { x: mouse.x, y: mouse.y }); // hiện ngay tại chuột, không bay từ chỗ cũ sang
    const follow = 1 - Math.exp(-dt * FOLLOW);
    lens.x += (mouse.x - lens.x) * follow;
    lens.y += (mouse.y - lens.y) * follow;
    lens.k += ((active ? 1 : 0) - lens.k) * (1 - Math.exp(-dt * (active ? 6 : 3)));
    if (!active && lens.k < 0.004) lens.k = 0;
    // không hút, không cuộn, không đổi sáng/tối thì chỉ còn nhấp nháy chậm, vẽ 20 lần mỗi giây là đủ
    if (wave || pulled || lens.k > 0 || now - scrolledAt < 150 || now - drawnAt > 50) {
      draw();
      drawnAt = now;
    }
    rafId = requestAnimationFrame(frame);
  }
  function wake() {
    if (reduce || rafId) return;
    last = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  box.appendChild(canvas);
  resize();
  wake();
  new ResizeObserver(resize).observe(box); // Safari có lúc chạy file này trước khi effects.css tới, nên cỡ đo lần đầu có thể sai
  window.addEventListener("scroll", () => {
    scrolledAt = performance.now();
    scrolled = window.scrollY;
    if (reduce) draw();
  }, { passive: true });
  window.addEventListener("themechange", () => {
    light = isLight();
    // sao băng đang bay thì tắt nhanh, vì màu của nó không hợp với nền mới
    box.querySelectorAll("i").forEach((streak) => streak.animate({ opacity: 0 }, { duration: 150, fill: "forwards" }));
    if (reduce) draw();
    drawnAt = 0; // vẽ lại ngay ở khung hình tới; vẽ luôn tại đây thì phải đo lại cả trang thêm một lần
    wake();
  });
  if (reduce) return;

  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.last = performance.now();
    mouse.inside = true;
    wake();
  }, { passive: true });
  root.addEventListener("pointerleave", () => { mouse.inside = false; });

  /* ---------- sao băng ---------- */
  const TEXT = "header, h1, h2, h3, p, a, button, li, dl, form, picture, summary, .hero-meta span";
  // đường bay ngẫu nhiên không cắt qua chữ; thử vài lần, không có chỗ trống thì bỏ lượt này
  function findPath() {
    for (let tries = 0; tries < 30; tries++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const angle = rand(0.25, 0.6);
      const length = Math.min(rand(0.2, 0.32) * w, 420);
      const x = rand(0.04, 0.96) * w;
      const y = rand(0.04, 0.5) * h;
      const dx = Math.cos(angle) * length * dir;
      const dy = Math.sin(angle) * length;
      let clear = x + dx > 0 && x + dx < w;
      // dò từ cuối đuôi tới đầu sao băng
      for (let at = -METEOR_TAIL; clear && at <= length; at += 25) {
        const node = document.elementFromPoint(x + (dx * at) / length, y + (dy * at) / length);
        clear = !node?.closest(TEXT);
      }
      if (clear) return { x, y, dx, dy, turn: Math.atan2(dy, dx) };
    }
    return null;
  }
  function meteor() {
    if (root.classList.contains("plain")) return;
    const path = !document.hidden && !window.themeWave && findPath();
    if (path) {
      const streak = document.createElement("i");
      box.appendChild(streak);
      const at = (k) => `translate(${path.x + path.dx * k}px, ${path.y + path.dy * k}px) rotate(${path.turn}rad) translateX(-100%)`;
      streak.animate(
        [
          { transform: at(0) + " scaleX(.2)", opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { opacity: 0.9, offset: 0.6 },
          { transform: at(1), opacity: 0 },
        ],
        { duration: 1100, easing: "cubic-bezier(.3,.1,.6,1)" }
      ).finished.finally(() => streak.remove());
    }
    setTimeout(meteor, rand(...METEOR_GAP) * 1000);
  }
  setTimeout(meteor, METEOR_FIRST * 1000);
})();
