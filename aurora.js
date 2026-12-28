(async function () {
  const root = document.documentElement;
  const canvas = document.getElementById("auroraBg");
  if (!canvas || root.classList.contains("plain")) return;

  // ---------------- Tuỳ chỉnh ----------------
  const CFG = {
    level: 0.5, // độ cao trung bình của dải (0 = trên, 1 = dưới màn hình)
    roam: 0.75, // dải đi lên xuống bao xa quanh độ cao đó (0 = đứng yên, 1 = hết chiều cao màn hình)
    depthMin: 0.04, // chỗ trũng nông nhất (gần như dải phẳng)
    depthMax: 0.5, // chỗ trũng sâu nhất (chữ V sâu, hai cánh lên tới góc trên)
    tiltMax: 0.32, // độ nghiêng tối đa (dải chạy chéo)
    shapeTime: 8, // số giây trung bình để hình dạng lớn đổi hẳn (nhỏ = đổi nhanh)
    ripple: 0.2, // độ gợn của mép (chi tiết nhỏ trôi trái → phải)
    flow: 0.08, // tốc độ chi tiết nhỏ trôi sang phải
    morph: 1, // tốc độ biến hình / gấp nếp
    smoke: 0.5, // độ cuộn xoáy như khói (0 = tắt, 0.2 = cuộn rất mạnh)
    smokeDensity: 0.6, // mật độ khói không đều: chỗ đặc chỗ loãng (0 = đều)
    smokeSpeed: 0.5, // tốc độ khói trôi & cuộn
    cycle: 0, // mỗi bao nhiêu giây thì tắt rồi hiện lại với hình mới (0 = không bao giờ tắt)
    fadeOut: 1.2, // thời gian tắt dần (giây)
    dark: 0.9, // thời gian tối hẳn (giây)
    fadeIn: 1.8, // thời gian hiện lại (giây)
    speed: 0.5, // tốc độ chung (2 = nhanh gấp đôi)
    intensity: 1, // độ sáng tổng
    pointerPull: 1, // cực quang uốn theo con trỏ / ngón tay (0 = tắt mọi hiệu ứng con trỏ)
    pointerWake: 1, // vệt gợn để lại khi rê nhanh (0 = tắt)
    pointerGlow: 0.35, // độ rực quanh con trỏ (0 = tắt)
    pointerIdle: 4, // đứng yên bao nhiêu giây thì hiệu ứng tan dần
    resolution: 0.5, // tỉ lệ độ phân giải vẽ (cực quang mềm nên 0.5 giữ nguyên độ mượt hình mà giảm ~61% GPU)
    paletteInterval: 6, // mỗi bao nhiêu giây thì đổi sang bộ màu kế tiếp (0 = cố định bộ đầu)
    paletteFade: 4, // thời gian chuyển màu mượt giữa hai bộ (giây)
    themeEase: 0.08, // tốc độ chuyển sáng ↔ tối khi không có quầng sáng loang (lớn = nhanh)
    // --- hiệu năng ---
    adaptive: true, // máy yếu (rớt dưới ~50fps liên tục 2 giây) → tự giảm độ phân giải vẽ
    minResolution: 0.35, // độ phân giải thấp nhất khi tự giảm
    plainBelow: 45, // điện thoại chạy dưới ngần này hình/giây liên tục 2 giây → bỏ nền động, để nền đen / trắng
  };

  // Các bộ màu mát lạnh, dịu mắt, dùng chung cho cả hai chế độ (sắp theo vòng sắc độ lạnh liền mạch)
  const PALETTES = [
    {
      name: "Nordic Mist",
      pink: [0.68, 0.86, 0.96],
      violet: [0.45, 0.72, 0.92],
      blue: [0.30, 0.56, 0.82],
      teal: [0.38, 0.84, 0.76],
      deep: [0.22, 0.36, 0.62],
    },
    {
      name: "Glacier Mint",
      pink: [0.74, 0.94, 0.96],
      violet: [0.46, 0.84, 0.90],
      blue: [0.28, 0.66, 0.80],
      teal: [0.56, 0.94, 0.84],
      deep: [0.18, 0.42, 0.58],
    },
    {
      name: "Moonlit Sage",
      pink: [0.76, 0.92, 0.84],
      violet: [0.46, 0.78, 0.70],
      blue: [0.28, 0.60, 0.66],
      teal: [0.62, 0.88, 0.74],
      deep: [0.18, 0.36, 0.44],
    },
    {
      name: "Fjord Emerald",
      pink: [0.62, 0.90, 0.86],
      violet: [0.32, 0.76, 0.72],
      blue: [0.20, 0.56, 0.68],
      teal: [0.48, 0.92, 0.78],
      deep: [0.14, 0.34, 0.48],
    },
    {
      name: "Botanical Watercolor",
      pink: [0.68, 0.88, 0.82],
      violet: [0.48, 0.78, 0.74],
      blue: [0.42, 0.66, 0.78],
      teal: [0.58, 0.84, 0.70],
      deep: [0.36, 0.54, 0.66],
    },
    {
      name: "Misty Pine",
      pink: [0.74, 0.84, 0.82],
      violet: [0.48, 0.64, 0.64],
      blue: [0.32, 0.48, 0.52],
      teal: [0.54, 0.74, 0.72],
      deep: [0.20, 0.30, 0.34],
    },
    {
      name: "Arctic Lagoon",
      pink: [0.64, 0.88, 0.96],
      violet: [0.34, 0.74, 0.90],
      blue: [0.22, 0.54, 0.80],
      teal: [0.42, 0.88, 0.86],
      deep: [0.16, 0.34, 0.58],
    },
    {
      name: "Cobalt Frost",
      pink: [0.70, 0.86, 0.96],
      violet: [0.40, 0.64, 0.92],
      blue: [0.24, 0.46, 0.78],
      teal: [0.36, 0.80, 0.90],
      deep: [0.16, 0.28, 0.54],
    },
    {
      name: "Ocean Velvet",
      pink: [0.58, 0.76, 0.95],
      violet: [0.38, 0.54, 0.86],
      blue: [0.26, 0.42, 0.74],
      teal: [0.34, 0.76, 0.84],
      deep: [0.22, 0.24, 0.56],
    },
    {
      name: "Frosted Periwinkle",
      pink: [0.74, 0.82, 0.96],
      violet: [0.52, 0.64, 0.92],
      blue: [0.36, 0.50, 0.84],
      teal: [0.54, 0.82, 0.92],
      deep: [0.24, 0.32, 0.62],
    },
    {
      name: "Polar Indigo",
      pink: [0.68, 0.78, 0.96],
      violet: [0.46, 0.52, 0.88],
      blue: [0.30, 0.42, 0.78],
      teal: [0.42, 0.80, 0.88],
      deep: [0.20, 0.24, 0.54],
    },
    {
      name: "Bright Violet",
      across: 1, // pink, violet, blue, deep chạy từ trái sang phải màn hình thay vì xếp lớp theo bề dày của dải
      pink: [0.44, 0.32, 0.99],
      violet: [0.35, 0.24, 0.74],
      blue: [0.29, 0.22, 0.58],
      deep: [0.26, 0.24, 0.51],
      edge: [0.87, 0.81, 0.94], // mép trên
      teal: [0.88, 0.69, 1.53], // vệt loang bên trong
    },
    {
      name: "Smoky Slate",
      pink: [0.78, 0.81, 0.86],
      violet: [0.56, 0.60, 0.67],
      blue: [0.40, 0.44, 0.52],
      teal: [0.66, 0.72, 0.78],
      deep: [0.24, 0.27, 0.34],
    },
    {
      name: "Ash & Ice",
      pink: [0.80, 0.86, 0.90],
      violet: [0.54, 0.64, 0.72],
      blue: [0.38, 0.48, 0.58],
      teal: [0.58, 0.76, 0.80],
      deep: [0.22, 0.29, 0.38],
    },
    {
      name: "Silver Silk",
      pink: [0.86, 0.90, 0.96],
      violet: [0.64, 0.70, 0.80],
      blue: [0.44, 0.52, 0.64],
      teal: [0.72, 0.80, 0.90],
      deep: [0.26, 0.31, 0.42],
    },
  ];

  // Dáng cực quang của từng phần trang; chuyển mượt khi cuộn qua ranh giới hai phần.
  //   light = độ sáng, thick = độ dày, level = cộng thêm vào độ cao,
  //   side = dồn sáng quanh vị trí ngang sideX (0 = trải đều), strand = tách thành sợi mảnh,
  //   glow = độ rực quanh con trỏ (thấp ở phần nhiều chữ),
  //   narrow = giá trị thay thế trên màn hẹp: chỉ có một cột nên bớt dồn sáng sang bên
  const LOOKS = {
    home:    { light: 1,    thick: 0.3,  level: 0,     side: 0,    sideX: 0.75, strand: 0, glow: 1 },
    about:   { light: 0.34, thick: 0.13, level: -0.04, side: 0.85, sideX: 0.92, strand: 0, glow: 0.2, narrow: { light: 0.22, side: 0.5 } },
    skills:  { light: 0.17, thick: 0.42, level: -0.06, side: 0,    sideX: 0.75, strand: 1, glow: 0.2 },
    contact: { light: 0.2,  thick: 0.32, level: -0.06, side: 0.9,  sideX: 0.75, strand: 0, glow: 0.1, narrow: { light: 0.18, side: 0 } }, // sideX = giữa khung liên hệ, tự đo
  };
  // -------------------------------------------

  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    premultipliedAlpha: false,
    depth: false, // shader 2D không cần bộ đệm độ sâu / stencil → đỡ bộ nhớ GPU
    stencil: false,
  });
  if (!gl) {
    canvas.classList.add("aurora-fallback");
    return;
  }

  const vert = `
    attribute vec2 p;
    void main() { gl_Position = vec4(p, 0.0, 1.0); }
  `;

  const NOISE = 128; // cạnh của bảng số ngẫu nhiên, hết bảng thì lặp lại (rộng hơn màn hình nhiều lần)
  const frag = `
    #define NOISE ${NOISE}.0
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uTop;      // y of the arms' top
    uniform float uDepth;    // how deep the dip is
    uniform float uDip;      // x of the dip
    uniform float uTilt;     // diagonal tilt
    uniform float uRound;    // roundness of the dip bottom (small = V, large = U)
    uniform float uRipple;
    uniform float uFlow;
    uniform float uThick;
    uniform float uMorph;
    uniform float uDetail;   // 0 = plain violet band, 1 = full folds & colours
    uniform float uSeed;
    uniform float uIntensity; // độ sáng gốc
    uniform float uSmoke;
    uniform float uSmokeDensity;
    uniform float uSmokeSpeed;
    uniform float uLight;    // 0 = chế độ tối (cực quang màu), 1 = chế độ sáng
    uniform vec4 uWave;      // đang đổi sáng/tối: tâm, bán kính và bề rộng mép quầng sáng (px của canvas, gốc ở góc trên trái); bề rộng 0 = không đổi
    uniform vec3 uPaper;     // màu nền chế độ sáng (= biến CSS --paper)
    uniform vec4 uGlass[12];    // đang đổi sáng/tối: các tấm kính trên màn hình, tâm xy + nửa bề rộng, nửa bề cao zw (px của canvas)
    uniform float uGlassCorner[12]; // góc bo; số âm = hết danh sách
    uniform vec3 uPointer;   // con trỏ: x, y (0 = trên), độ mạnh 0..1
    uniform float uBend;     // dải uốn lên / xuống về phía con trỏ
    uniform vec4 uTrail[6];  // vệt rê: vị trí xy (đơn vị chiều cao) + vận tốc zw
    uniform float uGlow;
    uniform float uReveal;   // mở màn: mép sáng đang chạy tới đâu (1 = mép phải)
    uniform vec2 uSide;      // vị trí ngang + mức dồn sáng
    uniform float uStrand;   // 0 = tấm sáng, 1 = sợi mảnh
    uniform vec3 uPink;
    uniform vec3 uViolet;
    uniform vec3 uBlue;
    uniform vec3 uTeal;
    uniform vec3 uDeep;
    uniform float uAcross;   // 0 = màu xếp lớp theo bề dày của dải, 1 = chạy từ trái sang phải màn hình
    uniform vec3 uEdge;      // khi chạy ngang: màu của mép trên

    // Nền sáng nhìn qua kính: đúng phép tính --turn trong effects.css, vẽ sẵn ở đây lúc đang đổi sáng/tối.
    vec3 behindGlass(vec3 v) { return clamp(mix(vec3(dot(v, vec3(0.213, 0.715, 0.072))), v, 0.65), 0.0, 1.0); }
    vec3 daylight(vec3 v, vec2 px) {
      if (uWave.w <= 0.0) return v;
      for (int i = 0; i < 12; i++) {
        if (uGlassCorner[i] < 0.0) break;
        vec2 d = abs(px - uGlass[i].xy) - uGlass[i].zw + uGlassCorner[i];
        float gap = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - uGlassCorner[i]; // < 0 là bên trong tấm kính
        if (gap < 0.5) return mix(v, behindGlass(v), clamp(0.5 - gap, 0.0, 1.0));
      }
      return v;
    }

    // Số ngẫu nhiên ở bốn góc của mỗi ô nằm sẵn trong một điểm ảnh (xem noiseTable), khỏi tính sin() bốn lần.
    uniform sampler2D uNoise;
    float noise(vec2 p) {
      vec2 i = floor(p), f = p - i;
      vec2 u = f * f * (3.0 - 2.0 * f);
      vec4 h = texture2D(uNoise, (i + 0.5) / NOISE);
      vec2 v = mix(h.xz, h.yw, u.x);
      return mix(v.x, v.y, u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
      return v;
    }

    // smooth low-detail noise for the smoke field (big soft curls, no crinkles)
    float fbm2(vec2 p) { return 0.65 * noise(p) + 0.35 * noise(p * 2.03 + 3.1); }

    // iridescent bands, indexed by depth inside the sheet (0 = top edge)
    vec3 palette(float h, float detail, float streak) {
      vec3 c = mix(uPink, uViolet, smoothstep(0.02, 0.12, h));
      c = mix(c, uBlue, smoothstep(0.14, 0.34, h));
      c = mix(c, uTeal, smoothstep(0.36, 0.55, h) * (1.0 - smoothstep(0.62, 0.85, h)) * detail * streak);
      c = mix(c, uDeep, smoothstep(0.75, 1.0, h));
      // while a new aurora is still forming it is a plain violet band
      c = mix(mix(uViolet, uDeep, h), c, detail);
      if (uAcross <= 0.0) return c;
      float s = gl_FragCoord.x / uRes.x * 3.0;
      vec3 across = mix(mix(uPink, uViolet, clamp(s, 0.0, 1.0)), mix(uBlue, uDeep, clamp(s - 2.0, 0.0, 1.0)), clamp(s - 1.0, 0.0, 1.0));
      across = mix(across, uTeal, smoothstep(0.2, 0.45, h) * (1.0 - smoothstep(0.65, 0.95, h)) * streak * 0.75);
      across = mix(across, uEdge, (1.0 - smoothstep(0.02, 0.26, h)) * 0.7);
      return mix(c, across, uAcross);
    }


    // One sheet of light. y: 0 = top, 1 = bottom.
    vec3 sheet(float x, float y, float aspect, float t, float s,
               float top, float depth, float dip, float tilt, float thick, float rimK) {
      // big shape: a dip (V / U / flat) at x = dip, plus a tilt
      // straight arms + rounded bottom (hyperbola) → no kinks; uRound: V ↔ U
      float dx = x - dip;
      float valley = 1.0 - (sqrt(dx * dx + uRound * uRound) - uRound) / 0.55;
      float baseEdge = top + depth * valley + tilt * (x - 0.5);

      // Loại sớm theo khung bao toán học TRƯỚC khi tính bất kỳ fbm() nào (giống hệt pixel đầu ra)
      float edgeMargin = uRipple + 0.10;
      if (y <= baseEdge - edgeMargin - 0.05 || y >= baseEdge + edgeMargin + thick * 2.38) {
        return vec3(0.0);
      }

      vec2 p = vec2(x * aspect, y);
      float m = t * uMorph;
      float det = uDetail;

      // domain warp X (dùng cho biên trên); chỉ tính q.y sau khi chắc chắn nằm trong dải
      float qx = fbm(p * 0.9 + vec2(-m * 0.16, m * 0.05) + s);
      float edge = baseEdge
        // small details travelling LEFT -> RIGHT
        + uRipple * (fbm(vec2(x * 1.1 - t * uFlow, s)) - 0.5) * 2.0
        + 0.025 * sin(x * 4.0 - t * 0.6 + s)
        + 0.14 * (qx - 0.5) * det;

      float d = y - edge;                                    // > 0 inside the sheet
      if (d <= -0.05) return vec3(0.0);                      // ngoài mép trên → topEdge = 0

      vec2 q = vec2(qx, fbm(p * 0.9 + vec2(5.2 - m * 0.13, 1.3 + m * 0.07) + s));

      // thickness swings between a thin ribbon and a wide sheet
      float th = thick * (0.35 + 1.4 * fbm(vec2(x * 1.1 - t * uFlow * 1.4, s + 3.0) + q * 0.6));
      if (d >= th * 1.35) return vec3(0.0);                  // ngoài mép dưới → bottom = 0

      float topEdge = smoothstep(-0.05, 0.05, d);            // soft, smoky upper edge
      float bottom = 1.0 - smoothstep(th * 0.55, th * 1.35, d);
      float body = topEdge * bottom;

      // folds: darker creases that open and close inside the sheet
      float crease = fbm(vec2(x * 1.7 - t * uFlow * 2.0, d * 3.2) + q * 1.6 + s * 0.3);
      body *= mix(1.0, mix(0.62, 1.05, smoothstep(0.3, 0.62, crease)), det);

      // sợi mảnh chạy dọc theo dải
      if (uStrand > 0.001) {
        float sd = d + (q.y - 0.5) * 0.12;
        float line = pow(0.5 + 0.5 * cos(sd * 170.0), 5.0);
        float vary = 0.35 + 0.65 * (0.5 + 0.5 * cos(sd * 47.0 + x * 5.0 + s));
        body *= mix(1.0, line * vary * 1.9, uStrand);
      }

      // brighter toward the upper part
      body *= 0.75 + 0.45 * exp(-max(d, 0.0) / (th * 0.6));

      // iridescent colour bands following the edge, drifting with the warp
      float h = clamp(d / max(th, 0.02), 0.0, 1.2) + (q.y - 0.5) * 0.3 * det;
      // teal appears as broken streaks drifting along the band (front sheet only; back sheet skips fbm)
      float streak = rimK > 0.0
        ? smoothstep(0.42, 0.68, fbm(vec2(x * 1.3 - t * uFlow * 2.5, d * 7.0) + q * 1.2 + s)) * rimK
        : 0.0;
      vec3 col = palette(clamp(h, 0.0, 1.0), det, streak);

      // thin bright pink-violet line right on the top edge (front sheet only)
      if (rimK > 0.0) {
        float rim = exp(-abs(d - 0.004) / 0.024);
        col = mix(col, mix(uPink, col, uAcross) * 1.15, rim * 0.45 * rimK * det);
      }

      return col * body;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      float x = uv.x;
      float y = 1.0 - uv.y;
      float aspect = uRes.x / uRes.y;
      float t = uTime;
      vec2 screen = vec2(x, y);

      // điểm này đang là đêm (0) hay ngày (1); lúc đổi sáng/tối thì tính theo quầng sáng quanh nút
      float day = uLight;
      if (uWave.w > 0.0) {
        day = smoothstep(0.0, 1.0, (uWave.z - distance(screen * uRes, uWave.xy)) / uWave.w);
      }

      // --- con trỏ: uốn dải về phía chuột, hút nhẹ quanh con trỏ, kéo lê theo vệt rê
      vec2 pt = vec2(x * aspect, y);
      vec2 toPt = pt - vec2(uPointer.x * aspect, uPointer.y);
      float near = 0.0;
      vec2 push = vec2(0.0);
      float wake = 0.0;
      if (uPointer.z > 0.004) {                              // chuột nghỉ thì bỏ qua cả khối này
        near = exp(-dot(toPt, toPt) / 0.05) * uPointer.z;
        for (int i = 0; i < 6; i++) {
          vec2 dp = pt - uTrail[i].xy;
          float g = exp(-dot(dp, dp) / 0.022);
          push += uTrail[i].zw * g;
          wake += length(uTrail[i].zw) * g;
        }
        push *= 0.16 / (0.16 + length(push));
        wake = wake / (0.25 + wake);
        pt += toPt * near * 0.35 - push;
        pt.y -= uBend * exp(-toPt.x * toPt.x / 0.16);
        pt.y += sin(length(toPt) * 34.0 - t * 9.0) * wake * 0.014;
      }
      x = pt.x / aspect;
      y = pt.y;

      // --- SMOKE FIELD: two-level domain warp (noise fed into noise) that
      //     slowly rises and drifts right. Everything is displaced through it,
      //     so the sheet billows, curls and frays into wisps like smoke.
      vec2 sp = vec2(x * aspect, y) * 0.85;
      float st = t * uSmokeSpeed;
      vec2 sq = vec2(
        fbm2(sp + vec2(-st * 0.10, st * 0.16) + uSeed),
        fbm2(sp + vec2(5.2 - st * 0.08, 1.3 + st * 0.12) + uSeed)
      );
      vec2 sr = vec2(
        fbm2(sp + 2.6 * sq + vec2(1.7 - st * 0.07, 9.2 + st * 0.15)),
        fbm2(sp + 2.6 * sq + vec2(8.3 - st * 0.06, 2.8 + st * 0.13))
      );
      vec2 w = (sr - 0.5) * 2.0 * uSmoke;
      float xw = x + w.x / aspect;
      float yw = y + w.y;

      // dimmer sheet behind (depth), then the main sheet in front — both carried by the smoke
      vec3 back = sheet(xw, yw, aspect, t * 0.75, uSeed + 23.0,
                        uTop + 0.12, uDepth * 0.8, 1.0 - uDip, -uTilt * 0.6, uThick * 1.3, 0.0);
      vec3 front = sheet(xw, yw, aspect, t, uSeed,
                         uTop, uDepth, uDip, uTilt, uThick, 1.0);
      vec3 c = (back * 0.14 + front) * uIntensity;
      float sx = (screen.x - uSide.x) / 0.3;
      c *= mix(1.0, 0.05 + 0.95 * exp(-sx * sx), uSide.y);
      float glow = (near + wake * 0.35) * uGlow;
      c *= 1.0 + glow * 0.6;
      // mở màn: ánh sáng chạy từ trái sang phải, đầu vệt sáng hơn
      float headX = (screen.x - uReveal + 0.16) / 0.07;
      c *= (1.0 - smoothstep(uReveal - 0.22, uReveal, screen.x)) * (1.0 + 0.8 * exp(-headX * headX));

      // Vùng trời trống (không có cực quang): bỏ qua dens fbm2, exp() và pha màu nền sáng
      if (max(c.r, max(c.g, c.b)) <= 0.0005) {
        gl_FragColor = vec4(daylight(uPaper, screen * uRes) * day, 1.0);
        return;
      }

      // uneven smoke density: thick clumps and thin gaps that drift and morph
      float dens = 0.3 + 1.1 * fbm2(sp * 1.4 + sr * 2.2 + vec2(-st * 0.1, st * 0.12));
      c *= mix(1.0, dens, uSmokeDensity);

      // hue-preserving tone-map: compress by the brightest channel so colours stay saturated
      float mx = max(c.r, max(c.g, c.b));
      c *= (1.0 - exp(-mx * 2.4)) / max(mx, 0.0001);
      c += uPink * max(c.r, max(c.g, c.b)) * glow * 0.15;

      // Ban ngày: vẫn dải này, màu này, chỉ chỗ nào ánh sáng nhạt đi thì hiện nền giấy thay vì nền đen.
      // Màu nào vốn nhạt (gần trắng) thì đậm lên một chút, không thì chìm mất trên giấy.
      float lum = min(1.0, max(c.r, max(c.g, c.b)));
      vec3 hue = c / max(lum, 0.001);
      hue = pow(hue, vec3(1.0 + 0.8 * smoothstep(0.3, 0.8, min(hue.r, min(hue.g, hue.b)))));
      c = mix(c, daylight(mix(uPaper, mix(hue, uPaper, 0.18 + 0.12 * uAcross), smoothstep(0.0, 0.95, lum)), screen * uRes), day);
      gl_FragColor = vec4(c, 1.0);
    }
  `;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const vs = compile(gl.VERTEX_SHADER, vert);
  const fs = compile(gl.FRAGMENT_SHADER, frag);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  // Card đồ hoạ dịch shader ở luồng riêng: đợi xong rồi mới hỏi kết quả, hỏi sớm thì cả trang đứng hình lúc mở màn.
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const parallel = !reduce && gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) await new Promise(requestAnimationFrame);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("Aurora shader:", gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs), gl.getProgramInfoLog(prog));
    canvas.classList.add("aurora-fallback");
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  // noiseTable: ô (x, y) giữ số ngẫu nhiên của bốn góc (x, y), (x+1, y), (x, y+1), (x+1, y+1)
  const hash = (x, y) => {
    const v = Math.sin((x % NOISE) * 127.1 + (y % NOISE) * 311.7) * 43758.5453;
    return (v - Math.floor(v)) * 255;
  };
  const noiseTable = new Uint8Array(NOISE * NOISE * 4);
  for (let y = 0, i = 0; y < NOISE; y++) {
    for (let x = 0; x < NOISE; x++) {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) noiseTable[i++] = hash(x + dx, y + dy);
    }
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NOISE, NOISE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTable);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const U = {};
  [
    "uRes", "uTime", "uTop", "uDepth", "uDip", "uTilt", "uRound", "uRipple", "uFlow",
    "uThick", "uMorph", "uDetail", "uSeed", "uIntensity",
    "uSmoke", "uSmokeDensity", "uSmokeSpeed",
    "uLight", "uWave", "uPaper", "uGlass", "uGlassCorner",
    "uPointer", "uBend", "uTrail", "uGlow", "uReveal", "uSide", "uStrand",
    "uPink", "uViolet", "uBlue", "uTeal", "uDeep", "uAcross", "uEdge",
  ].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  let resolution = CFG.resolution; // có thể tự giảm trên máy yếu (xem loop)
  let winH = window.innerHeight || 1;
  let scrollYCached = window.scrollY || 0;
  function resize() {
    const s = resolution;
    // Cao 100lvh (effects.css): thanh địa chỉ điện thoại co giãn thì canvas vẫn nguyên cỡ, nền không giật.
    winH = canvas.clientHeight || window.innerHeight || 1;
    const w = Math.max(1, Math.round(window.innerWidth * s));
    const h = Math.max(1, Math.round(winH * s));
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
  }
  window.addEventListener("scroll", () => {
    scrollYCached = window.scrollY || 0;
  }, { passive: true });

  /* ---------- vị trí các phần trang (chỉ đo lại khi bố cục đổi) ---------- */
  const nameNode = document.querySelector("#home h1");
  const sectionNodes = Object.keys(LOOKS).map((id) => document.getElementById(id));
  const formNode = document.querySelector("#contact form");
  let sectionTops = [];
  let looks = []; // dáng của từng phần với cỡ màn hình hiện tại
  let shownW = 1; // cỡ canvas hiện ra trên trang (px, không tính thanh cuộn)
  let shownH = 1;
  function measure() {
    const top = window.scrollY || 0;
    const w = window.innerWidth || 1;
    shownW = canvas.clientWidth || 1;
    shownH = canvas.clientHeight || 1;
    sectionTops = sectionNodes.map((n) => n.getBoundingClientRect().top + top);
    const f = formNode.getBoundingClientRect();
    LOOKS.contact.sideX = (f.left + f.width / 2) / w;
    looks = Object.values(LOOKS).map((v) => (w <= 900 ? { ...v, ...v.narrow } : v));
  }

  const look = { ...LOOKS.home };
  function updateLook(dt) {
    const mark = scrollYCached + winH * 0.55;
    const half = winH * 0.28;
    const ease = 1 - Math.exp(-dt * 5);
    for (const key in look) {
      let v = looks[0][key];
      for (let i = 1; i < looks.length; i++) {
        v += (looks[i][key] - v) * smooth(sectionTops[i] - half, sectionTops[i] + half, mark);
      }
      look[key] += (v - look[key]) * ease;
    }
  }

  /* ---------- con trỏ / ngón tay ---------- */
  const mouse = { x: 0.5, y: 0.5, last: -Infinity };
  const pointer = { x: 0.5, y: 0.5, k: 0, bend: 0 };
  const trail = Array.from({ length: 6 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const trailData = new Float32Array(24);
  function onPointer(e) {
    const p = e.touches ? e.touches[0] : e;
    if (!p) return;
    mouse.x = p.clientX / window.innerWidth;
    mouse.y = p.clientY / winH;
    mouse.last = performance.now();
    // hiệu ứng đã tan hết thì hiện ngay tại chỗ mới, không bay từ chỗ cũ sang
    if (pointer.k < 0.02) {
      pointer.x = mouse.x;
      pointer.y = mouse.y;
      const aspect = window.innerWidth / winH;
      trail.forEach((n) => Object.assign(n, { x: mouse.x * aspect, y: mouse.y, vx: 0, vy: 0 }));
    }
  }

  // Mở màn: CSS chạy mép sáng (--front) trên tên, cực quang đọc lại đúng vị trí đó nên luôn khớp nhau.
  let opening = root.classList.contains("opening");
  function revealAt() {
    if (!opening) return 10;
    if (!nameNode.getAnimations().some((a) => a.playState !== "finished")) {
      opening = false;
      root.classList.remove("opening");
      return 10;
    }
    return parseFloat(getComputedStyle(nameNode).getPropertyValue("--front")) / window.innerWidth || 0;
  }

  function updatePointer(now, dt, edgeAt) {
    const aspect = canvas.width / canvas.height;
    const active = now - mouse.last < CFG.pointerIdle * 1000;
    pointer.k += ((active ? 1 : 0) - pointer.k) * (1 - Math.exp(-dt * (active ? 4 : 1.2)));
    const follow = 1 - Math.exp(-dt * 7);
    const px = pointer.x;
    const py = pointer.y;
    pointer.x += (mouse.x - px) * follow;
    pointer.y += (mouse.y - py) * follow;

    // chuỗi 6 điểm bám nhau: rê nhanh thì kéo dài, dừng tay thì co lại và tan
    let vx = ((pointer.x - px) * aspect) / dt;
    let vy = (pointer.y - py) / dt;
    const cap = Math.min(1, 1.6 / Math.max(0.001, Math.hypot(vx, vy)));
    let lead = { x: pointer.x * aspect, y: pointer.y, vx: vx * cap * 0.05 * CFG.pointerWake, vy: vy * cap * 0.05 * CFG.pointerWake };
    const lag = 1 - Math.exp(-dt * 9);
    trail.forEach((n, i) => {
      for (const key in n) n[key] += (lead[key] - n[key]) * lag;
      lead = n;
      trailData.set([n.x, n.y, n.vx, n.vy], i * 4);
    });

    const want = Math.max(-0.2, Math.min(0.2, (pointer.y - edgeAt(pointer.x)) * 0.5));
    pointer.bend += (want * pointer.k * CFG.pointerPull - pointer.bend) * (1 - Math.exp(-dt * 5));
  }

  /* ---------- smooth random signals that drive the big shape ---------- */
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  // sum of 3 sines with random periods around `period` → smooth value in [0, 1]
  function signal(period) {
    const w = [0.5, 0.3, 0.2].map((amp) => ({
      amp,
      f: TAU / (period * rand(0.7, 1.6)),
      p: rand(0, TAU),
    }));
    return (t) => 0.5 + 0.5 * w.reduce((s, v) => s + v.amp * Math.sin(v.f * t + v.p), 0);
  }
  const sDepth = signal(CFG.shapeTime);
  const sDip = signal(CFG.shapeTime * 1.3);
  const sTilt = signal(CFG.shapeTime * 1.1);
  const sLevel = signal(CFG.shapeTime * 1.7);
  const sRound = signal(CFG.shapeTime * 0.9);

  const smooth = (e0, e1, v) => {
    const k = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
    return k * k * (3 - 2 * k);
  };

  const touch = window.matchMedia("(pointer: coarse)").matches;
  const start = performance.now();
  const baseSeed = Math.random() * 100;
  let lastRender = 0;
  // có mở màn thì chỉ mờ dần rất ngắn, phòng khi file này tải xong muộn hơn lúc mở màn
  const fadeIn = opening ? 0.3 : CFG.fadeIn;

  /* ---------- chế độ sáng / tối (main.js phát sự kiện "themechange") ---------- */
  const isLight = () => document.documentElement.getAttribute("data-theme") === "light";
  let lightTarget = isLight() ? 1 : 0;
  let light = lightTarget;
  // Safari có lúc chạy file này trước khi effects.css tới: chưa thấy --paper thì khung hình sau đọc lại, không thì nền sáng ra màu sai.
  let paperRead = false;
  function readPaper() {
    const hex = getComputedStyle(root).getPropertyValue("--paper").trim();
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    const n = parseInt(hex.slice(1), 16);
    gl.uniform3f(U.uPaper, (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
    paperRead = true;
  }
  // Gửi các uniform hằng số 1 lần duy nhất thay vì mỗi khung hình
  gl.uniform1f(U.uRipple, CFG.ripple);
  gl.uniform1f(U.uFlow, CFG.flow);
  gl.uniform1f(U.uMorph, CFG.morph);
  gl.uniform1f(U.uSmoke, CFG.smoke);
  gl.uniform1f(U.uSmokeDensity, CFG.smokeDensity);
  gl.uniform1f(U.uSmokeSpeed, CFG.smokeSpeed);
  window.addEventListener("themechange", () => {
    lightTarget = isLight() ? 1 : 0;
    // theme.js đang cho quầng sáng loang thì shader tự chia hai nửa, không cần chuyển dần cả màn hình
    if (reduce || window.themeWave) light = lightTarget;
    if (reduce) render(start + 5000);
  });

  const glassAt = new Float32Array(48);
  const glassCorner = new Float32Array(12);
  // theme.js gọi lúc đổi sáng/tối xong, để nền và kính đổi trong cùng một khung hình
  window.redrawAurora = () => {
    if (window.themeWave || lightTarget === light) render(performance.now());
  };

  const COLORS = ["pink", "violet", "blue", "teal", "deep"].map((key) => [U["u" + key[0].toUpperCase() + key.slice(1)], key]);

  function render(now) {
    if (!paperRead) readPaper();
    const elapsed = Math.max(0, (now - start) / 1000);
    const sec = elapsed * CFG.speed;
    const t = sec + 20.0;

    // --- xoay vòng các bộ màu mỗi CFG.paletteInterval giây (chuyển mượt ở cuối chu kỳ)
    let pA = PALETTES[0];
    let pB = PALETTES[0];
    let pK = 0;
    if (!reduce && CFG.paletteInterval > 0 && PALETTES.length > 1) {
      const step = CFG.paletteInterval;
      const idx = Math.floor(elapsed / step) % PALETTES.length;
      const ph = elapsed % step;
      const fade = Math.min(CFG.paletteFade, step);
      pA = PALETTES[idx];
      pB = PALETTES[(idx + 1) % PALETTES.length];
      pK = fade > 0 ? smooth(step - fade, step, ph) : 0;
    }

    // --- fade cycle: fade in → visible → fade out → dark → new shape
    let env = 1;
    let detail = 1;
    let cycleIdx = 0;
    if (!reduce && CFG.cycle > 0) {
      cycleIdx = Math.floor(sec / CFG.cycle);
      const ph = sec - cycleIdx * CFG.cycle; // seconds into this cycle
      const outStart = CFG.cycle - CFG.dark - CFG.fadeOut;
      env = smooth(0, CFG.fadeIn, ph) * (1 - smooth(outStart, outStart + CFG.fadeOut, ph));
      // a new aurora starts as a plain band, folds & colours grow in afterwards
      detail = smooth(CFG.fadeIn * 0.3, CFG.fadeIn * 1.8, ph);
    } else if (!reduce) {
      env = smooth(0, fadeIn, sec);
    }
    // new random shape after every blackout
    const seed = baseSeed + cycleIdx * 17.31;
    const shapeT = sec + cycleIdx * 37.7;

    // --- big shape from the smooth random signals
    const dep = Math.pow(sDepth(shapeT), 0.8);
    const depth = CFG.depthMin + (CFG.depthMax - CFG.depthMin) * dep;
    const dt = Math.min(0.1, Math.max(0.001, (now - (lastRender || now - 16)) / 1000));
    lastRender = now;
    if (!reduce) updateLook(dt);
    const level = CFG.level + look.level + (sLevel(shapeT) - 0.5) * CFG.roam;
    const top = level - depth * 0.85; // deeper dip → arms rise toward the top corners
    const dip = 0.5 + (sDip(shapeT) - 0.5) * 0.5;
    const tilt = (sTilt(shapeT) - 0.5) * 2 * CFG.tiltMax;
    const round = 0.05 + 0.25 * sRound(shapeT);

    if (!reduce) {
      // mép dải tại hoành độ x (cùng công thức với shader) + một nửa độ dày
      updatePointer(now, dt, (x) =>
        top + depth * (1 - (Math.hypot(x - dip, round) - round) / 0.55) + tilt * (x - 0.5) + look.thick * 0.4);
    }

    light += (lightTarget - light) * CFG.themeEase;
    if (Math.abs(lightTarget - light) < 0.001) light = lightTarget;

    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uTop, top);
    gl.uniform1f(U.uDepth, depth);
    gl.uniform1f(U.uDip, dip);
    gl.uniform1f(U.uTilt, tilt);
    gl.uniform1f(U.uThick, look.thick);
    gl.uniform1f(U.uStrand, look.strand);
    gl.uniform1f(U.uGlow, CFG.pointerGlow * look.glow);
    gl.uniform2f(U.uSide, look.sideX, look.side);
    gl.uniform3f(U.uPointer, pointer.x, pointer.y, pointer.k * CFG.pointerPull);
    gl.uniform1f(U.uBend, pointer.bend);
    gl.uniform1f(U.uReveal, revealAt());
    gl.uniform4fv(U.uTrail, trailData);
    gl.uniform1f(U.uRound, round);
    gl.uniform1f(U.uDetail, detail);
    gl.uniform1f(U.uSeed, seed);
    gl.uniform1f(U.uLight, light);
    // Quầng sáng của theme.js tính bằng px của trang, đổi sang px của canvas (canvas vẽ nhỏ hơn rồi phóng lên).
    const wave = window.themeWave;
    if (wave) {
      wave.advance(now);
      const kx = canvas.width / shownW;
      const ky = canvas.height / shownH;
      const k = Math.max(kx, ky);
      gl.uniform4f(U.uWave, wave.x * kx, wave.y * ky, wave.spread * k, wave.soft * k);
      glassCorner.fill(-1);
      wave.glass().slice(0, 12).forEach(({ x, y, w, h, corner }, i) => {
        glassAt.set([x * kx, y * ky, w * kx, h * ky], i * 4);
        glassCorner[i] = corner * k;
      });
      gl.uniform4fv(U.uGlass, glassAt);
      gl.uniform1fv(U.uGlassCorner, glassCorner);
    } else {
      gl.uniform4f(U.uWave, 0, 0, 0, 0);
    }
    for (const [loc, key] of COLORS) gl.uniform3fv(loc, pA[key].map((v, i) => v + (pB[key][i] - v) * pK));
    const acrossA = pA.across || 0;
    gl.uniform1f(U.uAcross, acrossA + ((pB.across || 0) - acrossA) * pK);
    gl.uniform3fv(U.uEdge, pA.edge || pB.edge || pA.pink);
    gl.uniform1f(U.uIntensity, CFG.intensity * env * look.light * (0.5 + 0.5 * detail));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    window.auroraDrawn?.(canvas); // stars.js nhìn dải sáng để biết sao nào đang nằm trên dải
  }

  /* Đo nhịp màn hình trên mọi khung: máy tính yếu thì giảm độ phân giải vẽ, điện thoại không chạy mượt nổi thì bỏ nền động. */
  let frameMs = 16.7; // khoảng cách trung bình giữa các khung hình (ms)
  let minFrameMs = Infinity; // ≈ chu kỳ quét của màn hình
  let lastNow = 0;
  let slowSince = 0;
  let rafId = 0;

  function loop(now) {
    rafId = 0;
    if (document.visibilityState === "hidden") return;
    const dt = now - lastNow;
    lastNow = now;
    if (dt > 3 && dt < 500) {
      frameMs += (dt - frameMs) * 0.05;
      minFrameMs = Math.min(minFrameMs, dt);
    }

    if (CFG.adaptive && (touch || resolution > CFG.minResolution)) {
      const slow = frameMs > (touch ? 1000 / CFG.plainBelow : Math.max(minFrameMs * 1.6, 20));
      if (!slow || window.themeWave || window.warming) slowSince = 0; // đang đổi sáng/tối hay vẽ nháp (warm.js) thì khung hình chậm không tính là máy yếu
      else if (!slowSince) slowSince = now;
      else if (now - slowSince > 2000) {
        if (touch) {
          root.classList.add("plain"); // effects.css cho nền động mờ đi, stars.js cũng dừng
          try { sessionStorage.setItem("bhl_portfolio_plain", "1"); } catch {}
          return;
        }
        resolution = Math.max(CFG.minResolution, resolution * 0.8);
        resize();
        slowSince = now;
      }
    }

    render(now);
    rafId = requestAnimationFrame(loop);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!reduce && !rafId && !root.classList.contains("plain")) {
      lastNow = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  });

  function relayout() {
    resize();
    measure();
    if (reduce) render(start + 5000);
  }
  window.addEventListener("resize", relayout);
  new ResizeObserver(relayout).observe(canvas); // effects.css tới muộn thì cỡ đo lần đầu bị sai
  if (!reduce) {
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("touchmove", onPointer, { passive: true });
  }
  // phông tải xong, đổi ngôn ngữ, mở mục Experience… đều làm các phần trang dời chỗ
  new ResizeObserver(measure).observe(document.body);

  resize();
  measure();
  if (reduce) render(start + 5000);
  else rafId = requestAnimationFrame(loop);
})();
