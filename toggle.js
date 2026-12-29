// Nút sáng/tối. Sang sáng: mặt trăng lăn ra, tia lửa từ mặt trời bay ra khắp trang.
// Sang tối: mặt trăng lăn sang che mặt trời, tia lửa từ ngoài màn hình bị hút về nút, tia cuối cùng bị nuốt là lúc thành nhật thực.
// Tia đi đúng theo mép của theme.js nên tia tới đâu thì nền đổi màu tới đó. Bấm lại giữa chừng thì tất cả quay đầu.
// Lúc đứng yên mọi thứ nằm trong effects.css và đi theo data-theme, nên vừa mở trang đã đúng, kể cả khi file này chưa tới.
(function () {
  "use strict";

  // ---------------- Tuỳ chỉnh ----------------
  const ROLL = { light: 800, dark: 1100 }; // mặt trăng lăn trong bao lâu (ms). Đổi số của dark thì chỉnh theo lúc mặt trời tắt trong effects.css
  const SPARKS = [1000, 2600]; // số tia ở điện thoại và ở màn hình rộng
  const REST = 650; // mép đi hết trang rồi thì tia còn sót tắt dần trong bao lâu (ms)
  const TRAIL = 700; // lúc bị hút về, tia kéo dài sau mép bao xa (px)
  const TURN = 240; // bấm lại giữa chừng: tia quay đầu trong bao lâu (ms)
  // Màu của tia theo thời gian. Trên giấy trắng thì cùng thứ tự nhưng đậm hơn: màu sáng sẽ chìm vào giấy.
  const NIGHT = ["#fff1c0", "#ffd37a", "#ffae55", "#ff8a4a", "#f9685f", "#ee5592", "#c966dc", "#9a83fa", "#a3a8fb", "#d0d8fa"];
  const DAY = ["#f2ac3a", "#f19a3a", "#ef8240", "#ed6d50", "#e95f78", "#d75fae", "#ac68da", "#8a74e4", "#8a8ce6", "#a3abea"];
  // -------------------------------------------

  const root = document.documentElement;
  const button = document.getElementById("theme");
  const moon = button.querySelector(".moon");
  const canvas = moon.firstElementChild;
  const surface = canvas.getContext("2d", { willReadFrequently: true }); // điểm ảnh do file này tự tính, không cần card đồ hoạ
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const isDark = () => root.dataset.theme === "dark";
  const clamp = (k) => Math.min(1, Math.max(0, k));
  const smooth = (from, to, x) => { const k = clamp((x - from) / (to - from)); return k * k * (3 - 2 * k); };

  /* ---------- bề mặt mặt trăng ---------- */
  // Số ngẫu nhiên cố định theo toạ độ, nên lần nào mở trang cũng là đúng một mặt trăng.
  function random(x, y, z) {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1103515245);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, z) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const k = Math.floor(z);
    const a = smooth(0, 1, x - i);
    const b = smooth(0, 1, y - j);
    const row = (y, z) => random(i, y, z) * (1 - a) + random(i + 1, y, z) * a;
    const back = row(j, k) * (1 - b) + row(j + 1, k) * b;
    const front = row(j, k + 1) * (1 - b) + row(j + 1, k + 1) * b;
    return back + (front - back) * smooth(0, 1, z - k);
  }
  // Hố thiên thạch: hướng của tâm hố và bán kính (radian). Vài hố lớn, còn lại nhỏ.
  const CRATERS = Array.from({ length: 46 }, (_, i) => {
    const y = random(i, 1, 7) * 1.7 - 0.85;
    const turn = random(i, 2, 7) * Math.PI * 2;
    const flat = Math.sqrt(1 - y * y);
    return { x: flat * Math.sin(turn), y, z: flat * Math.cos(turn), size: i < 8 ? 0.1 + 0.06 * random(i, 3, 7) : 0.04 + 0.04 * random(i, 3, 7) };
  });

  const SEED = 14.7; // đổi số này là ra một mặt trăng khác
  // Bán kính mặt trăng và quãng đường lăn (px). Đo sẵn: vừa dời mặt trăng vừa hỏi cỡ nút thì trình duyệt phải tính lại cả trang mỗi khung hình.
  let unit = 0;
  let path = 0;
  let ball = null; // bề mặt trải phẳng (kinh độ × vĩ độ) và chỗ của từng điểm ảnh trên quả cầu
  function build() {
    unit = canvas.clientWidth / 2;
    path = button.clientWidth - button.clientHeight;
    const size = Math.round(unit * 2 * devicePixelRatio);
    if (!size || size === ball?.size) return false;
    canvas.width = canvas.height = size;
    const radius = size / 2;
    const w = Math.round(Math.PI * size * 0.29) * 4;
    const h = Math.round(w / 2);
    const height = new Float32Array(w * h);
    const tone = new Float32Array(w * h);
    const tilt = new Float32Array(w * h);
    for (let row = 0, i = 0; row < h; row++) {
      const lat = ((row + 0.5) / h - 0.5) * Math.PI;
      const flat = Math.cos(lat);
      const y = Math.sin(lat);
      const near = CRATERS.filter((crater) => Math.abs(y - crater.y) < crater.size * 1.6);
      // biển đá sẫm: mảng lớn, mép gồ ghề. Đủ mềm để chỉ tính mỗi 4 điểm một lần rồi nối lại.
      const seas = Array.from({ length: w / 4 + 1 }, (_, n) => {
        const lon = (n / (w / 4)) * Math.PI * 2;
        const x = flat * Math.sin(lon);
        const z = flat * Math.cos(lon);
        return noise(x * 1.5 + SEED, y * 1.5, z * 1.5) * 0.7 + noise(x * 4, y * 4 + SEED, z * 4) * 0.3;
      });
      for (let col = 0; col < w; col++, i++) {
        const lon = (col / w) * Math.PI * 2;
        const x = flat * Math.sin(lon);
        const z = flat * Math.cos(lon);
        const sea = seas[col >> 2] + (seas[(col >> 2) + 1] - seas[col >> 2]) * ((col % 4) / 4);
        const grain = random(col >> 1, row >> 1, 3);
        tone[i] = 1.03 - 0.34 * smooth(0.42, 0.65, sea) + 0.05 * (grain - 0.5);
        for (const crater of near) {
          const facing = x * crater.x + y * crater.y + z * crater.z;
          if (facing < 0.96) continue;
          const d = Math.acos(Math.min(1, facing)) / crater.size;
          if (d > 1.6) continue;
          // lòng chảo, bờ hố nhô lên rồi thoải ra ngoài
          height[i] += crater.size * (d < 1 ? 0.5 * d * d - 0.36 : 0.14 * (1 - smooth(1, 1.6, d)));
          tone[i] += d < 0.8 ? -0.07 : 0.05 * (1 - smooth(1, 1.6, d));
        }
      }
    }
    // độ dốc hướng về phía ánh sáng (từ bên phải, hơi chếch lên)
    for (let row = 0, i = 0; row < h; row++) {
      const flat = Math.max(0.3, Math.cos(((row + 0.5) / h - 0.5) * Math.PI));
      for (let col = 0; col < w; col++, i++) {
        const across = height[row * w + ((col + 1) % w)] - height[row * w + ((col + w - 1) % w)];
        const down = height[Math.min(h - 1, row + 1) * w + col] - height[Math.max(0, row - 1) * w + col];
        tilt[i] = ((-across / flat) * 0.85 + down * 0.5) * (w / (Math.PI * 4));
      }
    }
    const spots = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let nx = (x + 0.5 - radius) / radius;
        let ny = (y + 0.5 - radius) / radius;
        const far = Math.hypot(nx, ny);
        const cover = clamp((1 - far) * radius + 0.5); // mép mịn
        if (!cover) continue;
        if (far > 0.995) { nx *= 0.995 / far; ny *= 0.995 / far; }
        const nz = Math.sqrt(1 - nx * nx - ny * ny);
        const row = Math.min(h - 1, Math.floor((Math.asin(ny) / Math.PI + 0.5) * h));
        spots.push({ at: (y * size + x) * 4, nx, nz, row: row * w, lon: (Math.atan2(nx, nz) / (Math.PI * 2)) * w, cover: cover * 255, sky: (0.55 + 0.45 * nz) * (1 - 0.14 * ny - 0.1 * nx) });
      }
    }
    ball = { size, w, tone, tilt, spots, image: surface.createImageData(size, size) };
    return true;
  }

  // at: 0 = nằm bên trái, 1 = đã che kín mặt trời. dim: 0 = trời sáng, 1 = trời tối.
  function paint(at, dim) {
    dim = 1 - (1 - dim) ** 1.4;
    const { size, w, tone, tilt, spots, image } = ball;
    const { data } = image;
    const shift = 2 * w - ((at * path) / unit) * (w / (Math.PI * 2)); // lăn không trượt: quãng đường chia bán kính = góc quay
    // Mặt trời nằm thấp hơn mặt trăng: càng tới gần thì nó chỉ còn chiếu được phần khuất phía dưới, nên vệt nắng hẹp dần rồi mất.
    const gap = (1 - at) * 40;
    const reach = Math.hypot(gap, 13);
    const [lx, lz] = [gap / reach, -13 / reach];
    const sky = 0.11 + 0.61 * (1 - dim) ** 1.4;
    const [skyR, skyG, skyB] = [sky * (0.985 - 0.18 * dim), sky * (0.99 - 0.08 * dim), sky * (1.02 + 0.2 * dim)];
    const sun = 1 - smooth(0.6, 0.97, at);
    const [sunG, sunB] = [0.93 - 0.11 * dim, 0.8 - 0.28 * dim]; // nắng ngả cam khi trời tối
    for (const spot of spots) {
      const place = spot.lon + shift;
      const left = Math.floor(place);
      const k = place - left;
      const a = spot.row + (left % w);
      const b = spot.row + ((left + 1) % w);
      const slope = tilt[a] + (tilt[b] - tilt[a]) * k;
      const color = tone[a] + (tone[b] - tone[a]) * k;
      const day = smooth(-0.08, 0.6, spot.nx * lx + spot.nz * lz + slope * 0.3) * sun * (0.72 + 0.2 * dim);
      const shade = spot.sky * Math.max(0.5, 1 + slope * 0.36);
      data[spot.at] = 255 * color * (skyR * shade + day);
      data[spot.at + 1] = 255 * color * (skyG * shade + day * sunG);
      data[spot.at + 2] = 255 * color * (skyB * shade + day * sunB);
      data[spot.at + 3] = spot.cover;
    }
    surface.putImageData(image, 0, 0);
  }

  /* ---------- tia lửa ---------- */
  // Card đồ hoạ tự tính chỗ, màu và vẽ cả đám trong một lệnh: vẽ từng tia một thì điện thoại hụt hơi.
  // Mỗi tia là một hình chữ nhật mảnh (4 góc) kéo từ chỗ nó vừa ở tới chỗ nó đang ở.
  const HALO = 2.4; // vầng sáng rộng bằng mấy lần bán kính mặt trăng
  const vec3 = (hex) => `vec3(${hex.match(/\w\w/g).map((c) => (parseInt(c, 16) / 255).toFixed(3))})`;
  const VERTEX = `#version 300 es
    in vec4 aFly;  // hướng, bám sát mép tới đâu (1 = ngay trên mép), mép lan tới đâu thì bung ra (px), vệt dài bao nhiêu (px)
    in vec3 aLook; // đổi màu sớm hay muộn, độ sáng, bề rộng (px)
    uniform vec2 uSize, uSun; // cỡ màn hình, tâm mặt trời (px)
    uniform float uScale;     // bán kính mặt trăng (px)
    uniform float uDots;      // mỗi px là mấy điểm ảnh
    uniform float uFront;     // mép đã lan tới đâu (px)
    uniform float uPull;      // 0 = đang bay ra, 1 = đang bị hút về
    uniform float uAge;       // 0 = vừa bung ra, 1 = mép đi hết trang
    uniform float uFade;
    uniform vec2 uEdge;       // edge của theme.js
    uniform bool uGlow;       // đang vẽ vầng sáng chứ không phải tia lửa
    const vec3 NIGHT[] = vec3[](${NIGHT.map(vec3)});
    const vec3 DAY[] = vec3[](${DAY.map(vec3)});
    out vec2 vAt;
    out vec3 vStreak; // dọc theo vệt (0 = đuôi, 1 = đầu), ngang (điểm ảnh), nửa bề dày (điểm ảnh)
    flat out vec4 vColor;
    flat out float vDay;
    ${window.wavefront}

    vec2 fly(float far) { float turn = aFly.x - curl(far); return far * vec2(cos(turn), sin(turn)); } // bay ra dọc theo cánh xoắn
    void main() {
      vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
      vec2 at = vec2(0);
      vStreak = vec3(0);
      vColor = vec4(0);
      vDay = 0.0;
      if (uGlow) {
        at = (corner * 2.0 - 1.0) * ${HALO} * uScale;
      }
      float pull = smoothstep(0.0, 1.0, uPull);
      float lag = 1.05 - aFly.y; // rớt lại sau mép bao nhiêu: bay ra thì nằm phía trong, bị hút về thì nằm phía ngoài
      float left = uFront + lag * ${TRAIL.toFixed(1)} * pull - aFly.z * (1.0 - 0.88 * pull); // chưa tới lượt bung (hoặc đã bị nuốt) thì bốn góc chụm lại, không vẽ gì
      if (!uGlow && left > 0.0) {
        float far = uScale * 0.9 + arm(aFly.x) * mix(uFront * aFly.y, uFront * 0.98 + lag * ${TRAIL.toFixed(1)}, pull);
        vec2 head = fly(far);
        vec2 step = head - fly(max(uScale * 0.8, far - aFly.w * smoothstep(-40.0, 420.0, far) * (1.0 - 2.4 * pull))); // đuôi luôn ở phía sau
        float size = length(step) + 1e-4;
        vec2 along = step / size;
        float thick = max(aLook.z * (0.6 + 0.4 * smoothstep(0.0, 500.0, far)) * uDots, 0.65) * 0.5;
        float side = (corner.y * 2.0 - 1.0) * (thick + 1.0);
        vStreak = vec3(corner.x, side, thick);
        at = head - step * (1.0 - corner.x) + vec2(-along.y, along.x) * side / uDots;
        vDay = smoothstep(0.3, 0.7, (uEdge.x - away(head)) / uEdge.y); // chỗ này đang ở nửa sáng hay nửa tối
        float age = clamp(uAge * 0.85 + aLook.x, 0.0, 1.0) * ${NIGHT.length - 1.001};
        int n = int(age);
        vColor = vec4(mix(mix(NIGHT[n], NIGHT[n + 1], fract(age)), mix(DAY[n], DAY[n + 1], fract(age)), vDay), aLook.y * smoothstep(0.0, 50.0, left) * uFade);
      }
      vAt = at / uScale;
      gl_Position = vec4((uSun + at) / uSize * 2.0 - 1.0, 0, 1);
      gl_Position.y *= -1.0;
    }`;
  const FRAGMENT = `#version 300 es
    precision highp float;
    in vec2 vAt;
    in vec3 vStreak;
    flat in vec4 vColor;
    flat in float vDay;
    uniform float uScale, uDots, uMoon; // chỗ mặt trăng, tính từ mặt trời
    uniform vec2 uShine;         // độ đậm của vầng sáng và của chớp sáng
    uniform bool uGlow;
    out vec4 color;
    void main() {
      float behind = clamp((length(vAt - vec2(uMoon, 0)) - 1.0) * uScale * uDots + 0.5, 0.0, 1.0); // chui ra từ sau mặt trăng, không đè lên nó
      if (uGlow) {
        // Vầng sáng quanh mặt trăng lúc vừa che kín, và chớp sáng ở mép phải lúc tia cuối cùng bị nuốt (hiện tượng "nhẫn kim cương").
        float far = length(vAt);
        float off = max(0.0, far - 1.0);
        float halo = (0.8 * exp(-off * 14.0) + 0.42 * exp(-off * 3.0)) * (1.0 - smoothstep(${(HALO * 0.75).toFixed(2)}, ${HALO.toFixed(1)}, far));
        float spot = length(vAt - vec2(0.97, 0)) / 1.1;
        float flash = min(1.0, 0.012 / pow(spot + 1e-3, 2.2)) * (1.0 - smoothstep(0.75, 1.0, spot));
        color = vec4(1, 0.98, 0.93, 1) * max(halo * behind * uShine.x, flash * uShine.y);
        return;
      }
      float tail = vStreak.x;
      float body = pow(tail, 0.6) * (1.0 - smoothstep(0.92, 1.04, tail)); // đuôi mờ và thon, đầu sáng
      float edge = clamp(vStreak.z * (0.5 + 0.6 * tail) + 0.5 - abs(vStreak.y), 0.0, 1.0);
      float white = 0.3 * tail * tail * tail * (1.0 - vDay); // đầu tia gần như trắng, chỉ khi ở nền tối
      float bright = mix(1.5, 1.1, vDay); // nét mảnh hơn một điểm ảnh thì nhạt đi: bù lại trên nền tối
      color = vec4(mix(vColor.rgb, vec3(1), white), 1) * min(1.0, vColor.a * body * edge * bright) * behind;
    }`;

  let gl = null; // tấm canvas của tia lửa: dựng sẵn một lần, chỉ nằm trên trang lúc đang cháy
  let fire = null; // đợt tia lửa đang cháy: mép đã lan tới đâu và được bao lâu
  let count = 0; // số tia
  const uniforms = {};
  async function prepare() {
    const pen = document.createElement("canvas").getContext("webgl2", { antialias: false, depth: false, stencil: false });
    if (!pen) return; // vẫn có nhật thực, chỉ không có tia lửa
    pen.canvas.className = "sparks";
    pen.canvas.setAttribute("aria-hidden", "true");
    const program = pen.createProgram();
    for (const [type, code] of [[pen.VERTEX_SHADER, VERTEX], [pen.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = pen.createShader(type);
      pen.shaderSource(shader, code);
      pen.compileShader(shader);
      pen.attachShader(program, shader);
    }
    pen.linkProgram(program);
    // Card đồ hoạ dịch shader ở luồng riêng: đợi xong rồi mới hỏi kết quả, như aurora.js.
    const parallel = pen.getExtension("KHR_parallel_shader_compile");
    while (parallel && !pen.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise(requestAnimationFrame);
    if (!pen.getProgramParameter(program, pen.LINK_STATUS)) {
      console.warn("Toggle shader:", pen.getProgramInfoLog(program));
      return;
    }
    pen.useProgram(program);
    for (const name of ["uSize", "uSun", "uScale", "uDots", "uFront", "uPull", "uAge", "uFade", "uEdge", "uGlow", "uMoon", "uShine"]) uniforms[name] = pen.getUniformLocation(program, name);

    const wide = Math.hypot(innerWidth, innerHeight);
    count = SPARKS[innerWidth > 740 ? 1 : 0];
    const sparks = Array.from({ length: count }, () => {
      const lag = Math.random() ** 3.2; // phần lớn bay ngay trên mép nên chính chúng làm thành cái mép, càng rớt lại sau càng thưa và mờ
      return [
        Math.random() * Math.PI * 2, 1.05 - 0.07 * Math.random() - 0.75 * lag, Math.random() * 0.6 * wide, 20 + 60 * Math.random() ** 1.5,
        0.16 * (Math.random() - 0.35) + 0.12 * lag, (0.65 + 0.35 * Math.random()) * (1 - 0.6 * lag), 1.1 + 1.7 * Math.random() ** 2,
      ];
    });
    pen.bindBuffer(pen.ARRAY_BUFFER, pen.createBuffer());
    pen.bufferData(pen.ARRAY_BUFFER, new Float32Array(sparks.flat()), pen.STATIC_DRAW);
    for (const [name, size, from] of [["aFly", 4, 0], ["aLook", 3, 4]]) {
      const at = pen.getAttribLocation(program, name);
      pen.enableVertexAttribArray(at);
      pen.vertexAttribPointer(at, size, pen.FLOAT, false, 28, from * 4);
      pen.vertexAttribDivisor(at, 1); // mỗi tia một bộ số, dùng chung cho cả 4 góc
    }
    pen.enable(pen.BLEND);
    pen.blendFunc(pen.ONE, pen.ONE_MINUS_SRC_ALPHA);
    gl = pen;
    fit();
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); // vẽ nháp để lần bấm đầu tiên không khựng
  }

  // Tấm canvas phủ cả màn hình.
  function fit() {
    const box = button.getBoundingClientRect();
    const dots = Math.min(2, devicePixelRatio); // vệt mảnh và bay nhanh, nét hơn nữa mắt không thấy mà điện thoại phải vẽ gấp đôi
    const page = gl.canvas;
    const view = [root.clientWidth, innerHeight];
    const size = view.map((v) => Math.round(v * dots));
    if (page.width !== size[0] || page.height !== size[1]) [page.width, page.height] = size; // gán lại cỡ cũ cũng tốn công cấp bộ nhớ mới
    Object.assign(page.style, { width: `${view[0]}px`, height: `${view[1]}px` });
    gl.viewport(0, 0, ...size);
    gl.uniform2f(uniforms.uSize, ...view);
    gl.uniform2f(uniforms.uSun, box.right - box.height / 2, box.top + box.height / 2);
    gl.uniform1f(uniforms.uScale, unit);
    gl.uniform1f(uniforms.uDots, dots);
  }
  function burn() {
    if (!gl.canvas.isConnected) { // lúc bấm máy đã bận đổi màu cả trang, nên tới khi có tia đầu tiên mới đặt canvas vào
      fit();
      document.body.append(gl.canvas);
    }
    const { spread, soft, edge, age, rest, pull } = fire;
    const fade = 1 - smooth(0, REST, rest);
    const night = isDark() ? 1 - smooth(0, 160, spread) : 0; // quanh nút đã tối tới đâu
    const halo = smooth(0.95, 1, place) * night * fade;
    const flash = smooth(0.9, 0.96, place) * night * (1 - smooth(0, 220, rest));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uniforms.uFront, spread - soft / 2);
    gl.uniform1f(uniforms.uPull, pull);
    gl.uniform1f(uniforms.uAge, age);
    gl.uniform1f(uniforms.uFade, fade);
    gl.uniform2f(uniforms.uEdge, ...edge);
    gl.uniform1f(uniforms.uMoon, ((place - 1) * path) / unit);
    gl.uniform2f(uniforms.uShine, halo, flash);
    gl.uniform1i(uniforms.uGlow, 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.uniform1i(uniforms.uGlow, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
  }
  function quench() {
    gl?.canvas.remove();
    fire = null;
  }

  /* ---------- chạy ---------- */
  let place = isDark() ? 1 : 0; // mặt trăng đang ở đâu: 0 = trái, 1 = phải
  let dusk = place; // trời đang tối tới đâu
  let speed = 0; // phần đường mỗi ms
  let trip = null; // chuyến lăn đang đi
  let last = 0;
  let ticking = 0;
  let width = innerWidth;

  function roll(dt) {
    trip.time += dt;
    const u = 1 - (1 - Math.min(1, trip.time / trip.length)) ** 1.35; // lấy đà nhanh, dừng lại từ từ
    // Đường cong đi tiếp đúng vận tốc đang có: bấm lại giữa chừng thì mặt trăng chậm lại rồi mới quay đầu.
    const next = clamp(trip.to + (trip.from - trip.to) * (1 - u) ** 2 * (1 + 2 * u) + trip.push * u * (1 - u) ** 2);
    speed = (next - place) / dt;
    place = next;
    moon.style.transform = `translateX(${place * path}px)`;
    if (u < 1) return;
    trip = null;
    speed = 0;
    moon.style.transform = ""; // từ đây CSS giữ đúng chỗ này
  }

  function tick(now) {
    ticking = 0;
    const dt = Math.min(40, now - last); // máy khựng thì chậm lại chứ không nhảy cóc, như theme.js
    last = now;
    const to = isDark() ? 1 : 0;
    if (dt > 0) {
      const still = !trip && dusk === to; // mặt trăng xong phần của nó rồi, chỉ còn tia lửa: khỏi vẽ lại
      if (trip) roll(dt);
      // mặt trăng sẫm dần khi đã che bớt mặt trời, sáng lại khi mặt trời đã ló ra
      if (to ? place > 0.5 : place < 0.8) dusk = clamp(dusk + (to ? dt / 620 : -dt / 950));
      if (!still) paint(place, dusk);
      if (fire) {
        const wave = window.themeWave;
        if (wave) {
          wave.advance(now);
          const { spread, soft, edge, time } = wave;
          Object.assign(fire, { speed: (spread - fire.spread) / dt, spread, soft, edge, age: time / wave.length });
        } else { // trang đã đổi xong: tia còn sót bay nốt ra ngoài (hoặc vào nút) rồi tắt
          fire.spread += fire.speed * dt;
          fire.edge[0] += fire.speed * dt;
          fire.rest += dt;
        }
        fire.pull = clamp(fire.pull + (to ? dt : -dt) / TURN);
        if (fire.rest >= REST) quench();
        else if (fire.rest || (fire.age > 0 && fire.age < 1)) burn();
      }
    }
    if (trip || fire || dusk !== to) ticking = requestAnimationFrame(tick);
  }

  window.addEventListener("themechange", () => {
    const to = isDark() ? 1 : 0;
    if (reduce.matches) {
      paint((place = to), (dusk = to));
      return;
    }
    const length = ROLL[root.dataset.theme];
    trip = { from: place, to, push: (speed * length) / 1.35, length, time: 0 };
    moon.style.transform = `translateX(${place * path}px)`; // CSS vừa đổi theo theme mới: giữ mặt trăng ở chỗ cũ
    if (gl && window.themeWave && !(fire && fire.rest === 0)) fire = { spread: 0, soft: 1, edge: [0, 1], age: 0, speed: 0, rest: 0, pull: to };
    if (!ticking) {
      last = performance.now();
      ticking = requestAnimationFrame(tick);
    }
  });
  window.addEventListener("resize", () => {
    if (innerWidth !== width) quench(); // nút đã dời chỗ (thanh địa chỉ điện thoại thụt vào thì không)
    width = innerWidth;
    if (build()) paint(place, dusk); // đổi cỡ nút hoặc phóng to trang: vẽ lại cho nét
  });

  build();
  paint(place, dusk);
  // dựng sẵn tia lửa lúc máy rảnh, để lần bấm đầu tiên không phải chờ
  if (!reduce.matches) window.addEventListener("load", () => (window.requestIdleCallback || setTimeout)(prepare), { once: true });
})();
