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
    resolution: 0.5, // tỉ lệ độ phân giải của phần khói và rèm sáng (mềm nên 0.5 giữ nguyên độ mượt hình mà giảm ~61% GPU)
    sharpness: 1.5, // lượt cuối vẽ đúng độ phân giải màn hình, tối đa ngần này điểm cho mỗi px: viền hành tinh mảnh, vẽ thưa rồi phóng to là răng cưa
    paletteInterval: 6, // mỗi bao nhiêu giây thì đổi sang bộ màu kế tiếp (0 = cố định bộ đầu)
    paletteFade: 4, // thời gian chuyển màu mượt giữa hai bộ (giây)
    themeEase: 0.08, // tốc độ chuyển sáng ↔ tối khi không có mép màu lan ra (lớn = nhanh)
    // --- hiệu năng ---
    adaptive: true, // máy yếu (rớt dưới ~50fps liên tục 2 giây) → tự giảm độ phân giải vẽ
    minResolution: 0.35, // độ phân giải thấp nhất khi tự giảm
    plainBelow: 45, // điện thoại chạy dưới ngần này hình/giây liên tục 2 giây → bỏ nền động, để nền đen / trắng
  };

  // Các bộ màu mát lạnh, dịu mắt của nền tối (sắp theo vòng sắc độ lạnh liền mạch)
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

  // Màu riêng của nền sáng. Trên nền đen màu là ánh sáng cộng vào nhau, đem y vậy lên giấy trắng thì chói; nên ở đây màu là mực loãng, bớt đi từ nền giấy.
  // Mỗi mã là màu nhìn thấy trên giấy ở chỗ mực đậm; hai lớp chồng lên nhau thì đậm hơn chứ không sáng hơn.
  // Hai loại thay phiên nhau: bình minh trước rồi tới xà cừ, mỗi bộ màu đứng CFG.paletteInterval giây.
  const INK = {
    dawn: {
      soak: 2.5, // mực thấm nhanh tới đâu
      deepest: 0.43, // đậm nhất tới đâu
      real: ["#f5bebb", "#daafc6", "#aebee1", "#efadac"], // cực quang ở Experience: chân rèm, lưng chừng, trên cùng, mép dưới
      palettes: [
        { name: "First light", pink: "#f7b4aa", violet: "#dfb2c5", blue: "#bad0ec", teal: "#ebdce9", deep: "#bcc6e6" },
        { name: "Blue hour", pink: "#f3b5b6", violet: "#c6b6d6", blue: "#bdcbe8", teal: "#e7dfef", deep: "#b2cae4" },
        { name: "Sunrise", pink: "#f9bbae", violet: "#e5b5c4", blue: "#c8ceea", teal: "#e9dfed", deep: "#b1c8e3" },
      ],
    },
    pearl: {
      soak: 4.7, // mực thấm nhanh tới đâu
      deepest: 0.4, // đậm nhất tới đâu
      real: ["#a2dcbc", "#bca6e8", "#f0a8b4", "#f0b0ce"], // cực quang ở Experience: chân rèm, lưng chừng, trên cùng, mép dưới
      palettes: [
        { name: "Blush pearl", pink: "#f0b6c2", violet: "#d2b4e8", blue: "#b6bef0", teal: "#a6dfcc", deep: "#deb6de" },
        { name: "Nacre", pink: "#efb8cc", violet: "#c8b2ea", blue: "#aac6f0", teal: "#a6dfc6", deep: "#b8b0e8" },
        { name: "Orchid shell", pink: "#e2b4e2", violet: "#beb4ee", blue: "#a8d0ec", teal: "#aee2ca", deep: "#d6b2e2" },
        { name: "Paua", pink: "#c0b6f0", violet: "#a8c4f0", blue: "#a6d8e0", teal: "#d8bcea", deep: "#b4b2ea" },
        { name: "Moon shell", pink: "#aecbf0", violet: "#b8baf0", blue: "#ceb6ea", teal: "#a8dfca", deep: "#ecb8d2" },
      ],
    },
  };

  // Dáng cực quang của từng phần trang; chuyển mượt khi cuộn qua ranh giới hai phần.
  //   light = độ sáng, thick = độ dày, level = cộng thêm vào độ cao,
  //   side = dồn sáng quanh vị trí ngang sideX (0 = trải đều),
  //   glow = độ rực quanh con trỏ (thấp ở phần nhiều chữ),
  //   narrow = giá trị thay thế trên màn hẹp: chỉ có một cột nên bớt dồn sáng sang bên
  const LOOKS = {
    home:    { light: 1,    thick: 0.3,  level: 0,     side: 0,    sideX: 0.75, glow: 1 },
    about:   { light: 0.34, thick: 0.13, level: -0.04, side: 0.85, sideX: 0.92, glow: 0.2, narrow: { light: 0.22, side: 0.5 } },
    skills:  { light: 0.5,  thick: 0.13, level: -0.04, side: 0,    sideX: 0.92, glow: 0.2, narrow: { light: 0.26 } }, // dải sáng lùi ra xa thành cực quang trên viền trái đất, xem falling
    contact: { light: 0.2,  thick: 0.32, level: -0.06, side: 0.9,  sideX: 0.75, glow: 0.1, narrow: { light: 0.18, side: 0 } }, // sideX = giữa khung liên hệ, tự đo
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
  const LINES = 4096; // ảnh các đường cong (lượt LINES): mỗi hàng một nhóm, dài ngần này điểm
  const ROWS = 7;
  // Mỗi khung hình vẽ nhiều lượt. LINES vẽ sẵn các đường cong chỉ đổi theo một chiều, để hai lượt sau tra lại thay vì tính cho từng điểm. BAND (dải sáng) và VEIL (rèm cực quang trên hành tinh) nặng nhưng mềm nên vẽ cỡ nhỏ, mỗi lượt vào một ảnh;
  // SHOW hoặc PLANET phóng ảnh lên cỡ màn hình rồi pha màu nền, PLANET vẽ thêm hành tinh. Máy không giữ được số lẻ trong ảnh thì vẽ hết trong một lượt (ONCE).
  const frag = (pass) => `
    #extension GL_EXT_shader_texture_lod : enable
    #define ${pass}
    #define READ(image, work) ${pass === "ONCE" ? "work" : "texture2D(image, uv)"}
    #define LINE(row, at, work) ${pass === "ONCE" || pass === "LINES" ? "work" : `PEEK(uLines, vec2(at, (row + 0.5) / ${ROWS}.0))`}
    #define NOISE ${NOISE}.0
    // texture2D() nằm trong if thì Windows bắt mọi điểm ảnh tính cả hai nhánh. Đọc thẳng mức 0 thì if mới thật sự bỏ qua được chỗ không có gì.
    #ifdef GL_EXT_shader_texture_lod
      #define PEEK(image, at) texture2DLodEXT(image, at, 0.0)
    #else
      #define PEEK(image, at) texture2D(image, at)
    #endif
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
    uniform vec4 uWave;      // đang đổi sáng/tối: tâm (px của trang) và hai số edge của theme.js; số cuối 0 = không đổi
    uniform vec3 uEmber;     // màu hắt ở mép đang lan
    uniform vec2 uView;      // cỡ màn hình (px của trang)
    uniform vec3 uPaper;     // màu nền chế độ sáng (= biến CSS --paper)
    uniform vec4 uGlass[12];    // đang đổi sáng/tối: các tấm kính trên màn hình, tâm xy + nửa bề rộng, nửa bề cao zw (px của canvas)
    uniform float uGlassCorner[12]; // góc bo; số âm = hết danh sách
    uniform vec3 uPointer;   // con trỏ: x, y (0 = trên), độ mạnh 0..1
    uniform float uBend;     // dải uốn lên / xuống về phía con trỏ
    uniform vec4 uTrail[6];  // vệt rê: vị trí xy (đơn vị chiều cao) + vận tốc zw
    uniform float uGlow;
    uniform float uReveal;   // mở màn: mép sáng đang chạy tới đâu (1 = mép phải)
    uniform vec2 uSide;      // vị trí ngang + mức dồn sáng
    uniform vec3 uRim;       // hành tinh: đỉnh viền cao tới đâu (0 = trên, 1 = dưới màn hình), bán kính (chiều cao màn hình), zoom tới đâu (1 = cỡ cuối)
    uniform float uGrow;     // 0 = dải sáng, 1 = rèm cực quang
    uniform float uClose;    // rèm đang ở gần mắt, to gấp mấy lần cỡ cuối
    uniform float uWide;     // dải sáng lùi ra xa: thấy rộng ra gấp mấy lần
    uniform float uSettle;   // 0 = rèm nằm theo dải sáng, 1 = đứng hẳn trên viền trái đất và có đủ màu thật
    uniform float uDim;      // độ sáng của trái đất
    uniform float uInk;      // nền sáng: tô đậm tới đâu (0..1)
    uniform float uCurtain;  // độ sáng của rèm cực quang
    uniform vec3 uPink;
    uniform vec3 uViolet;
    uniform vec3 uBlue;
    uniform vec3 uTeal;
    uniform vec3 uDeep;
    uniform float uAcross;   // 0 = màu xếp lớp theo bề dày của dải, 1 = chạy từ trái sang phải màn hình
    uniform vec3 uEdge;      // khi chạy ngang: màu của mép trên
    uniform sampler2D uLines, uBand, uVeil; // các ảnh vẽ sẵn
    // Mực của nền sáng, xem INK: lượng ánh sáng từng màu hút mất (1 = bằng deepest), và đang là loại nào (0 = bình minh, 1 = xà cừ)
    uniform vec3 uInkPink, uInkViolet, uInkBlue, uInkTeal, uInkDeep, uInkReal[4];
    uniform float uShell;
    // Điểm đang vẽ là đêm (0) hay ngày (1) và bộ màu của nó, tính ở đầu main()
    float day, sweep;
    vec3 pink, violet, blue, teal, deep;

    // Nền sáng nhìn qua kính: đúng phép tính --turn trong effects.css, vẽ sẵn ở đây lúc đang đổi sáng/tối.
    vec3 behindGlass(vec3 v) { return clamp(mix(vec3(dot(v, vec3(0.213, 0.715, 0.072))), v, 0.65), 0.0, 1.0); }
    vec3 daylight(vec3 v, vec2 px) {
      if (uWave.w == 0.0) return v;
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
      vec4 h = PEEK(uNoise, (i + 0.5) / NOISE);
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
      vec3 c = mix(pink, violet, smoothstep(0.02, 0.12, h));
      c = mix(c, blue, smoothstep(0.14, 0.34, h));
      c = mix(c, teal, smoothstep(0.36, 0.55, h) * (1.0 - smoothstep(0.62, 0.85, h)) * detail * streak);
      c = mix(c, deep, smoothstep(0.75, 1.0, h));
      // while a new aurora is still forming it is a plain violet band
      c = mix(mix(violet, deep, h), c, detail);
      if (sweep <= 0.0) return c;
      float s = gl_FragCoord.x / uRes.x * 3.0;
      vec3 across = mix(mix(pink, violet, clamp(s, 0.0, 1.0)), mix(blue, deep, clamp(s - 2.0, 0.0, 1.0)), clamp(s - 1.0, 0.0, 1.0));
      across = mix(across, teal, smoothstep(0.2, 0.45, h) * (1.0 - smoothstep(0.65, 0.95, h)) * streak * 0.75);
      across = mix(across, uEdge, (1.0 - smoothstep(0.02, 0.26, h)) * 0.7);
      return mix(c, across, sweep);
    }

    // Mép trên của dải: hình lớn (spine), gợn dọc theo dải (ripples), chỗ lấy số ngẫu nhiên để uốn (warpAt), rồi các nếp nhỏ (folds).
    // big shape: a dip (V / U / flat) at x = dip, plus a tilt
    // straight arms + rounded bottom (hyperbola) → no kinks; uRound: V ↔ U
    float spine(float x, float top, float depth, float dip, float tilt) {
      float dx = x - dip;
      return top + depth * (1.0 - (sqrt(dx * dx + uRound * uRound) - uRound) / 0.55) + tilt * (x - 0.5);
    }
    vec2 warpAt(vec2 at, float aspect, float t, float s) {
      float m = t * uMorph;
      return vec2(at.x * aspect, at.y) * 0.9 + vec2(-m * 0.16, m * 0.05) + s;
    }
    float ripples(float x, float t, float s) {
      return uRipple * (fbm(vec2(x * 1.1 - t * uFlow, s)) - 0.5) * 2.0 // small details travelling LEFT -> RIGHT
        + 0.025 * sin(x * 4.0 - t * 0.6 + s);
    }
    float bandReach() { return uWide * (1.0 + 1.4 * uRes.y / uRes.x); } // hàng 0 dài bao nhiêu màn hình (khói kéo dải ra ngoài mép màn hình)
    float rippled(float x, float t, float s, bool front) {
      vec4 line = LINE(0.0, 0.5 + (x - 0.5) / bandReach(), vec4(ripples(x, t, s)));
      return front ? line.x : line.y;
    }
    float folds(float qx) { return 0.14 * (qx - 0.5) * uDetail; } // từ -0.07 tới 0.0613, vì fbm() không quá 0.9375
    vec2 zoomed(vec2 at) { return vec2(0.5 + (at.x - 0.5) * uWide, at.y); }

    // One sheet of light. y: 0 = top, 1 = bottom.
    vec3 sheet(float x, float y, float aspect, float t, float s,
               float top, float depth, float dip, float tilt, float thick, float rimK) {
      float baseEdge = spine(x, top, depth, dip, tilt);

      // Loại sớm theo khung bao toán học TRƯỚC khi tính bất kỳ fbm() nào (giống hệt pixel đầu ra)
      float edgeMargin = uRipple + 0.10;
      if (y <= baseEdge - edgeMargin - 0.05 || y >= baseEdge + edgeMargin + thick * 2.38) {
        return vec3(0.0);
      }

      vec2 p = vec2(x * aspect, y);
      float m = t * uMorph;
      float det = uDetail;

      // domain warp X (dùng cho biên trên); chỉ tính q.y sau khi chắc chắn nằm trong dải
      float edge = baseEdge + rippled(x, t, s, rimK > 0.0);
      float lowest = thick * 2.2444;                         // dải không bao giờ dày hơn mức này (th * 1.35 với fbm() lớn nhất)
      if (y <= edge - 0.12 || y >= edge + 0.0613 + lowest) return vec3(0.0);
      float qx = fbm(warpAt(vec2(x, y), aspect, t, s));
      edge += folds(qx);

      float d = y - edge;                                    // > 0 inside the sheet
      if (d <= -0.05 || d >= lowest) return vec3(0.0);       // ngoài mép trên → topEdge = 0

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

      // brighter toward the upper part
      body *= 0.75 + 0.45 * exp(-max(d, 0.0) / (th * 0.6));

      // iridescent colour bands following the edge, drifting with the warp
      float h = clamp(d / max(th, 0.02), 0.0, 1.2) + (q.y - 0.5) * 0.3 * det;
      // teal appears as broken streaks drifting along the band (front sheet only; back sheet skips fbm)
      float streak = 0.0;
      if (rimK > 0.0 && h > 0.2 && h < 0.95) streak = smoothstep(0.42, 0.68, fbm(vec2(x * 1.3 - t * uFlow * 2.5, d * 7.0) + q * 1.2 + s)) * rimK; // ngoài khoảng này palette() không dùng tới
      vec3 col = palette(clamp(h, 0.0, 1.0), det, streak);

      // thin bright pink-violet line right on the top edge (front sheet only)
      if (rimK > 0.0) {
        float rim = exp(-abs(d - 0.004) / 0.024);
        col = mix(col, mix(pink, col, sweep) * 1.15, rim * 0.45 * rimK * det);
      }

      return col * body;
    }

    // Khói: đẩy điểm này đi bao xa (xy), sáng bao nhiêu (z), độ rực quanh con trỏ (w). curls để tính tiếp độ đặc loãng
    vec4 smoke(vec2 screen, bool glowOnly, out vec4 curls) {
      curls = vec4(0.0);
      float x = screen.x;
      float y = screen.y;
      float aspect = uRes.x / uRes.y;
      float t = uTime;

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
      float glow = (near + wake * 0.35) * uGlow;
      if (glowOnly) return vec4(0.0, 0.0, 0.0, glow);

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

      float sx = (screen.x - uSide.x) / 0.3;
      float k = uIntensity * mix(1.0, 0.05 + 0.95 * exp(-sx * sx), uSide.y);
      k *= 1.0 + glow * 0.6;
      // mở màn: ánh sáng chạy từ trái sang phải, đầu vệt sáng hơn
      float headX = (screen.x - uReveal + 0.16) / 0.07;
      k *= (1.0 - smoothstep(uReveal - 0.22, uReveal, screen.x)) * (1.0 + 0.8 * exp(-headX * headX));
      curls = vec4(sp, sr);
      return vec4(xw - screen.x, yw - screen.y, k, glow);
    }

    // Dải sáng: dimmer sheet behind (depth), then the main sheet in front — both carried by the smoke. a = độ rực quanh con trỏ
    vec4 band(vec2 screen) {
      bool gone = uIntensity == 0.0; // ở Experience dải sáng đã thành rèm, chỉ còn độ rực quanh con trỏ
      vec4 curls, air = smoke(screen, gone, curls);
      if (gone) return vec4(0.0, 0.0, 0.0, air.w);
      vec2 at = zoomed(screen + air.xy);
      float aspect = uRes.x / uRes.y;
      vec3 back = sheet(at.x, at.y, aspect, uTime * 0.75, uSeed + 23.0,
                        uTop + 0.12, uDepth * 0.8, 1.0 - uDip, -uTilt * 0.6, uThick * 1.3, 0.0);
      vec3 front = sheet(at.x, at.y, aspect, uTime, uSeed,
                         uTop, uDepth, uDip, uTilt, uThick, 1.0);
      vec3 light = back * 0.14 + front;
      if (light == vec3(0.0)) return vec4(light, air.w);
      // uneven smoke density: thick clumps and thin gaps that drift and morph
      float st = uTime * uSmokeSpeed, dens = 0.3 + 1.1 * fbm2(curls.xy * 1.4 + curls.zw * 2.2 + vec2(-st * 0.1, st * 0.12));
      return vec4(light * air.z * mix(1.0, dens, uSmokeDensity), air.w);
    }

    // ===== Cảnh của mục Experience: cực quang dựng trên viền một hành tinh, nằm thấp để không lẫn vào chữ =====
    // cách viền hành tinh bao xa (> 0: trên trời, < 0: trong thân hành tinh), đơn vị là chiều cao màn hình
    float rim(vec2 s) { return length(vec2((s.x - 0.5) * uRes.x / uRes.y, s.y - uRim.x - uRim.y)) - uRim.y; }
    // v = cao tới đâu trong rèm (0 = chân), foot = cách chân rèm bao xa, patch = chỗ này ngả sang màu trên sớm hay muộn
    vec3 tint(float v, float foot, float patch, float real) {
      vec3 page = mix(mix(teal, violet, smoothstep(0.10, 0.9, v)), blue, smoothstep(0.9, 2.0, v));
      // oxy phát xanh lục ở phần lớn rèm và đỏ ở trên cùng, nitơ phát hồng ở mép dưới và tím ở lưng chừng
      vec3 c = mix(mix(vec3(0.26, 0.94, 0.52), uInkReal[0], day), mix(vec3(0.50, 0.36, 0.94), uInkReal[1], day), smoothstep(0.45, 1.25, v + 0.5 * (patch - 0.5)));
      c = mix(c, mix(vec3(0.92, 0.26, 0.46), uInkReal[2], day), smoothstep(1.1, 2.1, v) * 0.85);
      return mix(page, mix(c, mix(vec3(0.96, 0.46, 0.74), uInkReal[3], day), 0.75 * exp(-foot * foot / 0.00005)), real);
    }
    // Các đường cong dọc theo rèm. q, u = chỗ nào trên rèm, f = lớp thứ mấy
    float veilReach() { return (0.5 * uRes.x / uRes.y + 0.7 * (1.0 - uSettle) + 0.01) / uClose; } // rèm dài tới đâu về mỗi bên
    vec4 waves(float q, float f, float t) { // chân rèm lượn, chỗ gấp dày thưa, chỗ đổi màu, rèm lắc
      return vec4(fbm2(vec2(q * 1.9 + t * 0.05, f * 9.0 + 2.0)), noise(vec2(q * 2.2 + t * 0.09, f * 7.0 + t * 0.05)), noise(vec2(q * 1.3 + t * 0.03, 31.0)), noise(vec2(q * 1.1 - t * 0.05, t * 0.04 + f * 5.0)) - 0.5);
    }
    vec4 rays(float u, float f, float t) { // tia sáng tới đâu, cao tới đâu
      return vec4(0.40 * noise(vec2(u * 9.0, t * 0.15 + f)) + 0.34 * noise(vec2(u * 23.0 - t * 0.12, t * 0.22 + f * 3.0)) + 0.26 * noise(vec2(u * 57.0 + t * 0.2, t * 0.3 + f * 6.0)), noise(vec2(u * 4.0 + t * 0.05, f * 2.0 + 8.0)), 0.0, 0.0);
    }
    // Rèm cực quang: ba lớp lượn sóng, chân rèm sáng rõ, tia dựng lên rồi tan dần. Tia to và mềm nên vẽ ở cỡ nhỏ rồi phóng lên.
    // Rèm và dải sáng là một: lúc còn ở gần thì rèm đứng ngay trên thân dải, uốn theo từng nếp của dải; lùi ra xa thì nhỏ lại và đứng lên viền trái đất.
    vec3 veil(vec2 s) {
      if (uGrow == 0.0) return vec3(0.0);
      vec2 at = s;
      float aspect = uRes.x / uRes.y, t = uTime * 0.6, near = 0.0;
      if (uSettle < 1.0) { // đứng lên trái đất rồi thì khói, con trỏ và nếp của dải không kéo đi đâu nữa
        vec4 curls;
        at += smoke(s, false, curls).xy * (1.0 - uSettle);
        vec2 on = zoomed(at);
        near = uThick * 0.9 - on.y + spine(on.x, uTop, uDepth, uDip, uTilt) + rippled(on.x, uTime, uSeed, true) + folds(fbm(warpAt(on, aspect, uTime, uSeed)));
      }
      float up = mix(near, rim(at) - 0.022, uSettle) / uClose, x = (at.x - 0.5) * aspect / uClose;
      vec3 c = vec3(0.0);
      if (up < -0.06 || up > 0.315) return c;
      // hai bộ màu nằm xen nhau dọc theo rèm, ranh giới trôi chậm: 0 = màu của trang, 1 = màu cực quang thật
      float soft = clamp(0.7 / aspect, 0.35, 0.9); // màn hẹp thì ranh giới giữa hai bộ màu mềm hơn, không thì nhìn như miếng dán
      float real = uSettle * smoothstep(-soft, soft, sin(s.x * 8.5 - t * 0.12 + 2.5 * noise(vec2(s.x * 2.6, 17.0 + t * 0.03))));
      t *= 2.0;
      for (int i = 0; i < 3; i++) {
        float f = float(i), size = 1.0 + 0.35 * f, q = x * size + f * 3.7, far = veilReach() * size;
        vec4 wave = LINE(1.0 + f, 0.5 + 0.5 * x * size / far, waves(q, f, t));
        float foot = up - 0.020 * f - 0.062 * (wave.x - 0.5);
        if (foot <= -0.012) continue; // dưới chân rèm
        float u = q + 0.55 * (wave.w + 0.5) + up * wave.w * 0.9; // rèm gấp lại chỗ dày chỗ thưa, tia hơi nghiêng xoè ra
        vec4 line = LINE(4.0 + f, (u - f * 3.7 + far + 0.15) / (2.0 * far + 0.85), rays(u, f, t));
        float v = max(foot, 0.0) / (0.070 * (0.4 + 0.6 * uGrow) * (0.45 + 0.9 * line.y) * (1.0 - 0.15 * f));
        if (v > 6.0) continue; // trên ngọn rèm, tan hết rồi
        float ray = smoothstep(0.18, 0.86, line.x);
        float fold = 0.30 + 1.25 * smoothstep(0.35, 0.8, wave.y);
        float light = smoothstep(-0.012, 0.014, foot) * (exp(-v * 1.5) * (0.14 + 1.08 * ray) + 0.38 * exp(-foot * foot / 0.0004) * (0.2 + ray)) * fold;
        c += tint(v, foot, wave.z, real) * light * (1.0 - 0.24 * f);
      }
      return c * 0.40 * uGrow;
    }
    // Hành tinh: viền sáng mảnh, khí quyển nhiều lớp, mây trôi trên mặt, mặt trời ló ra ở một chỗ và đi chậm dọc theo viền
    vec3 globe(vec2 s) {
      float r = rim(s) / uRim.z, t = uTime * 0.6, wide = uRes.x / uRes.y / uRim.z, along = s.x - 0.5;
      float sunAt = along - 0.26 * uRim.z * sin(t * 0.09 + 0.6), lit = 0.22 + 0.273 * exp(-sunAt * sunAt / 0.075);
      vec3 c = pink * exp(-abs(r) / 0.0022) * 0.75 * lit;
      if (r > 0.0) {
        c += (mix(pink, violet, 0.5) * exp(-r / 0.011) * 0.34 + mix(violet, blue, clamp(r / 0.09, 0.0, 1.0)) * exp(-r / 0.042) * 0.24 + blue * exp(-r / 0.13) * 0.05) * lit;
      } else {
        float cloud = smoothstep(0.38, 0.72, fbm(vec2(along * wide * 4.0 + t * 0.05, sqrt(-r) * 9.0 + 3.0)));
        c += mix(blue, pink, cloud * 0.6) * (0.14 + 0.80 * cloud) * exp(r / 0.060) * 0.46 * lit + deep * exp(r / 0.16) * 0.05;
      }
      float far = length(vec2(sunAt * wide, r - 0.002));
      c += (pink * (0.85 * exp(-far / 0.016) + 0.24 * exp(-far / 0.07)) + violet * 0.10 * exp(-far / 0.22)) * 0.35 * smoothstep(-0.004, 0.003, r);
      return (c + pink * exp(-abs(r) / 0.0045) * exp(-abs(sunAt) / 0.10) * 0.175) * 0.8;
    }
    // Quầng trời quanh hành tinh to và mềm nên vẽ ở cỡ nhỏ chung với rèm; sát viền và trên mặt hành tinh thì nét, phải tính ở từng điểm của màn hình.
    // 1 = nằm hẳn trong ảnh nhỏ, 0 = tính tại chỗ, ở giữa chuyển dần nên không có đường nối. gap = rim()
    float hazy(float gap) { return smoothstep(0.015, 0.045, gap / uRim.z); }
    vec3 sky(vec2 s) {
      float haze = hazy(rim(s));
      vec3 c = veil(s) * uCurtain;
      if (haze > 0.0) c += globe(s) * uDim * haze;
      return c;
    }

    // Ban ngày: màu nước loãng trên giấy. raw là lượng ánh sáng bị mực hút mất, chồng lên nhau thì đậm hơn chứ không sáng hơn nên không chói.
    vec3 dawnInk(vec3 raw) {
      // Đo độ đậm theo độ sáng mắt nhìn thấy (không theo kênh đậm nhất), nhờ vậy hồng cam chuyển qua tím rồi xanh mà không hiện đường viền nhạt ở giữa.
      float ink = max(dot(raw, vec3(0.54, 0.78, 0.23)), 0.0001);
      // Hồng cam gặp xanh thì hút đều cả ba màu, ra xám nâu. Bầu trời thật ở chỗ đó lại nhạt đi và ngả tím hồng: càng xám thì bớt càng nhiều, giữ lại chút tím.
      float grey = min(raw.r, min(raw.g, raw.b)) / ink;
      raw = max(raw - ink * 0.5 * grey * grey * vec3(1.0, 0.75, 1.0), 0.0);
      // Màu nước không đậm đều: lớp mỏng thấm nhanh nên vẫn nhìn rõ, lớp dày lên từ từ nên chỗ đậm chỗ nhạt còn thấy được chứ không bệt thành mảng.
      float wash = ink * ${INK.dawn.soak} * (1.0 + 1.2 * uInk);
      float depth = 0.46 * (1.0 - exp(-wash * 2.8)) + 0.54 * (1.0 - exp(-wash * 0.5));
      return uPaper * exp(-raw * ${INK.dawn.deepest} * depth / ink);
    }
    vec3 pearlInk(vec3 raw, vec2 screen) {
      // Mọi sắc đều nhạt và sáng gần bằng nhau, chỉ khác sắc, nên nhiều màu mà không chói.
      float ink = max(raw.r, max(raw.g, raw.b));
      float film = 1.0 - exp(-ink * ${INK.pearl.soak} * (1.0 + 1.2 * uInk));
      // phần sắc của màu, bỏ phần đậm nhạt; luôn nghiêng về tím nhạt nên hai màu ngược nhau chồng lên không thành xám
      vec3 hue = raw / max(ink, 0.0001);
      hue -= dot(hue, vec3(0.25, 0.65, 0.10));
      // vân xà cừ: lớp dày thêm một chút là đổi sắc, hồng -> tím -> xanh băng -> bạc hà rồi gặp lại hồng.
      // Gần mép thì ranh giới mảnh và rõ như nhiều lá mỏng xếp lên nhau, vào trong lòng dải thì mềm hơn; quanh trái đất thì không có vân
      float order = fract(film * 2.2 + ink * 0.8 + screen.x * 0.9 - screen.y * 0.5 + uTime * 0.01), inside = film * film;
      float leaf = 1.0 - 2.0 * order + 2.0 * smoothstep(mix(0.94, 0.78, inside), 1.0, order);
      leaf *= mix(1.15, 0.85, inside) * mix(1.0, 0.35, min(uGrow * 3.0, 1.0)) * mix(1.0, smoothstep(0.02, 0.30, rim(screen)), uDim);
      hue += vec3(-0.30, 0.125, -0.04) * leaf + vec3(0.02, 0.0, -0.16 + 0.06 * uGrow);
      hue *= (0.44 + 0.05 * uGrow) / (0.14 + length(hue));
      return uPaper * exp(-film * ${INK.pearl.deepest} * (1.0 + 0.12 * uGrow) * (1.0 + 0.17 * leaf) * max(0.50 + hue, 0.0));
    }

    // Chỗ mép đang đi qua hắt màu của tia lửa, không thì giữa đen và trắng là một vệt xám.
    vec3 lit(vec3 v) { return uWave.w == 0.0 ? v : mix(v, uEmber, 1.7 * day * (1.0 - day)); }

    vec3 show(vec2 screen, vec4 light, vec3 curtain) {
      vec3 c = light.rgb;
      float grain = 0.0;
      #ifndef SHOW
        float gap = rim(screen), open = smoothstep(-0.003, 0.003, gap), sharp = 1.0 - hazy(gap); // open: trái đất che phần dải sáng nằm sau nó
        curtain *= mix(open, 1.0, uSettle);
        if (sharp > 0.0) curtain += globe(screen) * uDim * sharp;
        c = c * open + curtain * (1.0 + light.a);
        // quầng sáng to và tối dễ lộ bậc màu: rắc nhiễu nhỏ hơn một bậc cho mịn, cộng sau cùng để màu không xuống dưới 0
        grain = (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))) - 0.5) / 255.0;
      #endif
      // Vùng trời trống (không có cực quang): bỏ qua exp() và pha màu nền sáng
      if (max(c.r, max(c.g, c.b)) <= 0.0003) return lit(daylight(uPaper, screen * uRes) * day) + grain;

      vec3 raw = c;
      // hue-preserving tone-map: compress by the brightest channel so colours stay saturated
      float mx = max(c.r, max(c.g, c.b));
      c *= (1.0 - exp(-mx * 2.4)) / max(mx, 0.0001);
      c += pink * max(c.r, max(c.g, c.b)) * light.a * 0.15;
      if (day <= 0.0) return c + grain;

      vec3 paper = uShell < 1.0 ? dawnInk(raw) : vec3(0.0);
      if (uShell > 0.0) paper = mix(paper, pearlInk(raw, screen), uShell);
      return grain + lit(mix(c, daylight(paper, screen * uRes), day));
    }

    ${window.wavefront}
    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      vec2 screen = vec2(uv.x, 1.0 - uv.y);
      // lúc đổi sáng/tối thì ngày hay đêm tính theo mép đang lan từ nút
      if (uWave.w == 0.0) day = uLight;
      else day = smoothstep(0.0, 1.0, (uWave.z - away(screen * uView - uWave.xy)) / uWave.w);
      pink = mix(uPink, uInkPink, day);
      violet = mix(uViolet, uInkViolet, day);
      blue = mix(uBlue, uInkBlue, day);
      teal = mix(uTeal, uInkTeal, day);
      deep = mix(uDeep, uInkDeep, day);
      sweep = uAcross * (1.0 - day);
      #if defined(LINES)
        // hàng 0: ripples() của dải trước và dải sau; hàng 1-3: waves() của ba lớp rèm; hàng 4-6: rays() của ba lớp. at = chỗ trong hàng (0..1), ngược với cách tra ở trên
        float row = floor(gl_FragCoord.y), at = gl_FragCoord.x / ${LINES}.0, t = uTime * 1.2;
        float f = row < 4.0 ? row - 1.0 : row - 4.0, far = veilReach() * (1.0 + 0.35 * f);
        if (row < 1.0) {
          at = 0.5 + (at - 0.5) * bandReach();
          gl_FragColor = vec4(ripples(at, uTime, uSeed), ripples(at, uTime * 0.75, uSeed + 23.0), 0.0, 1.0);
        } else if (row < 4.0) {
          gl_FragColor = waves((at - 0.5) * 2.0 * far + f * 3.7, f, t);
        } else {
          gl_FragColor = rays(at * (2.0 * far + 0.85) - far - 0.15 + f * 3.7, f, t);
        }
      #elif defined(BAND)
        gl_FragColor = band(screen);
      #elif defined(VEIL)
        gl_FragColor = vec4(sky(screen), 1.0);
      #elif defined(SHOW)
        gl_FragColor = vec4(show(screen, texture2D(uBand, uv), vec3(0.0)), 1.0);
      #else
        gl_FragColor = vec4(show(screen, READ(uBand, band(screen)), READ(uVeil, vec4(sky(screen), 1.0)).rgb), 1.0);
      #endif
    }
  `;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  // Ảnh trung gian phải giữ được số lẻ (half float), vẽ vào được và phóng mịn được.
  gl.getExtension("EXT_shader_texture_lod"); // PEEK trong shader
  const [half, ...others] = ["OES_texture_half_float", "OES_texture_half_float_linear", "EXT_color_buffer_half_float"].map((n) => gl.getExtension(n));
  const IMAGES = ["uLines", "uBand", "uVeil"];
  let frames = []; // khung vẽ của từng ảnh; rỗng = vẽ một lượt
  function sizeImages(w, h) {
    frames.forEach((_, i) => {
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, i ? w : LINES, i ? h : ROWS, 0, gl.RGBA, half.HALF_FLOAT_OES, null);
    });
  }
  if (half && others.every(Boolean)) {
    frames = IMAGES.map((_, i) => {
      const image = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, image);
      for (const name of ["WRAP_S", "WRAP_T"]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + name], gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      const frame = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0);
      return frame;
    });
    sizeImages(1, 1);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) frames = [];
  }
  const vs = compile(gl.VERTEX_SHADER, vert);
  const passes = (frames.length ? ["LINES", "BAND", "VEIL", "PLANET", "SHOW"] : ["ONCE"]).map((name, i) => {
    const fs = compile(gl.FRAGMENT_SHADER, frag(name));
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    return { name, fs, prog, frame: frames[i] || null, w: 0, h: 0 };
  });
  // Card đồ hoạ dịch shader ở luồng riêng: đợi xong rồi mới hỏi kết quả, hỏi sớm thì cả trang đứng hình lúc mở màn.
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const parallel = !reduce && gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !passes.every(({ prog }) => gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR))) await new Promise(requestAnimationFrame);
  const broken = passes.find(({ prog }) => !gl.getProgramParameter(prog, gl.LINK_STATUS));
  if (broken) {
    console.warn("Aurora shader:", gl.getShaderInfoLog(vs), gl.getShaderInfoLog(broken.fs), gl.getProgramInfoLog(broken.prog));
    canvas.classList.add("aurora-fallback");
    return;
  }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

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
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NOISE, NOISE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTable);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const NAMES = [
    "uRes", "uTime", "uTop", "uDepth", "uDip", "uTilt", "uRound", "uRipple", "uFlow",
    "uThick", "uMorph", "uDetail", "uSeed", "uIntensity",
    "uSmoke", "uSmokeDensity", "uSmokeSpeed",
    "uLight", "uWave", "uEmber", "uView", "uPaper", "uGlass", "uGlassCorner",
    "uPointer", "uBend", "uTrail", "uGlow", "uReveal", "uSide", "uRim", "uGrow", "uClose", "uWide", "uSettle", "uDim", "uInk", "uCurtain",
    "uPink", "uViolet", "uBlue", "uTeal", "uDeep", "uAcross", "uEdge",
    "uInkPink", "uInkViolet", "uInkBlue", "uInkTeal", "uInkDeep", "uInkReal", "uShell",
  ];
  // Mỗi lượt là một shader, uniform nào cũng gửi cho mọi lượt; lượt nào không dùng thì card đồ hoạ tự bỏ qua.
  let U; // chỗ nhận uniform của lượt đang vẽ
  function eachPass(work) {
    for (const pass of passes) {
      gl.useProgram(pass.prog);
      U = pass.at;
      work(pass);
    }
  }
  for (const pass of passes) {
    gl.useProgram(pass.prog);
    pass.at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(pass.prog, n)]));
    IMAGES.forEach((n, i) => gl.uniform1i(gl.getUniformLocation(pass.prog, n), i + 1));
  }

  let resolution = CFG.resolution; // có thể tự giảm trên máy yếu (xem loop)
  let winH = window.innerHeight || 1;
  let scrollYCached = window.scrollY || 0;
  function resize() {
    // Cao 100lvh (effects.css): thanh địa chỉ điện thoại co giãn thì canvas vẫn nguyên cỡ, nền không giật.
    winH = canvas.clientHeight || window.innerHeight || 1;
    // Lượt cuối đo theo khung canvas (không tính thanh cuộn) để khớp từng điểm ảnh của màn hình. Máy yếu thì chỉ phần khói và rèm giảm độ phân giải, viền hành tinh vẫn mịn.
    const sharp = Math.min(window.devicePixelRatio || 1, CFG.sharpness);
    const small = [window.innerWidth * resolution, winH * resolution];
    const sizes = passes.map((pass) => (frames.length && !pass.frame ? [canvas.clientWidth * sharp, winH * sharp] : small).map((px) => Math.max(1, Math.round(px))));
    if (passes.every((pass, i) => pass.w === sizes[i][0] && pass.h === sizes[i][1])) return;
    passes.forEach((pass, i) => ([pass.w, pass.h] = sizes[i]));
    sizeImages(...sizes[0]);
    [canvas.width, canvas.height] = sizes[sizes.length - 1];
    eachPass((pass) => gl.uniform2f(U.uRes, pass.w, pass.h));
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
  // Từ About sang Experience: dải sáng chính là cực quang nhìn ở gần, cuộn xuống là lùi ra xa tới khi thấy nó đứng trên viền trái đất.
  // falling: 0 = còn ở gần, 1 = đã lùi hết. Đi theo chỗ đang cuộn như có lò xo, để bấm menu cũng kịp thấy.
  let falling = 0;
  let fallSpeed = 0;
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
    const [, , skills, contact] = sectionTops;
    const goal = smooth(skills - winH * 0.3, skills + winH * 0.5, mark) * (1 - smooth(contact - half, contact + half, mark));
    fallSpeed += ((goal - falling) * 16 - fallSpeed * 8) * Math.min(dt, 0.05);
    falling = Math.min(1, Math.max(0, falling + fallSpeed * Math.min(dt, 0.05)));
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
    const aspect = passes[0].w / passes[0].h;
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
  let warmed = false;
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
    eachPass(() => gl.uniform3f(U.uPaper, (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255));
    paperRead = true;
  }
  const COLORS = ["pink", "violet", "blue", "teal", "deep"].map((key) => [key[0].toUpperCase() + key.slice(1), key]);
  // Mã màu của mực → từng màu đỏ, lục, lam bị hút mất bao nhiêu (1 = bằng deepest)
  const INKS = [INK.dawn, INK.pearl].flatMap(({ deepest, real, palettes }, shell) => {
    const soaked = (hex) => [1, 3, 5].map((i) => -Math.log(parseInt(hex.slice(i, i + 2), 16) / 255) / deepest);
    return palettes.map((set) => ({ shell: [shell], real: real.flatMap(soaked), ...Object.fromEntries(COLORS.map(([, key]) => [key, soaked(set[key])])) }));
  });
  // Gửi các uniform hằng số 1 lần duy nhất thay vì mỗi khung hình
  eachPass(() => {
    gl.uniform1f(U.uFlow, CFG.flow);
    gl.uniform1f(U.uMorph, CFG.morph);
    gl.uniform1f(U.uSmokeDensity, CFG.smokeDensity);
    gl.uniform1f(U.uSmokeSpeed, CFG.smokeSpeed);
  });
  window.addEventListener("themechange", () => {
    lightTarget = isLight() ? 1 : 0;
    // theme.js đang cho mép màu lan ra thì shader tự chia hai nửa, không cần chuyển dần cả màn hình
    if (reduce || window.themeWave) light = lightTarget;
    if (reduce) render(start + 5000);
  });

  const glassAt = new Float32Array(48);
  const glassCorner = new Float32Array(12);
  // theme.js gọi lúc đổi sáng/tối xong, để nền và kính đổi trong cùng một khung hình
  window.redrawAurora = () => {
    if (window.themeWave || lightTarget === light) render(performance.now());
  };

  function render(now) {
    if (!paperRead) readPaper();
    const elapsed = Math.max(0, (now - start) / 1000);
    const sec = elapsed * CFG.speed;
    const t = sec + 20.0;

    // --- xoay vòng các bộ màu mỗi CFG.paletteInterval giây (chuyển mượt ở cuối chu kỳ)
    let turn = 0;
    let pK = 0;
    if (!reduce && CFG.paletteInterval > 0) {
      const step = CFG.paletteInterval;
      const ph = elapsed % step;
      const fade = Math.min(CFG.paletteFade, step);
      turn = Math.floor(elapsed / step);
      pK = fade > 0 ? smooth(step - fade, step, ph) : 0;
    }
    const [pA, pB] = [0, 1].map((next) => PALETTES[(turn + next) % PALETTES.length]);
    const [inkA, inkB] = [0, 1].map((next) => INKS[(turn + next) % INKS.length]);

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
    const dipDepth = CFG.depthMin + (CFG.depthMax - CFG.depthMin) * dep;
    const dt = Math.min(0.1, Math.max(0.001, (now - (lastRender || now - 16)) / 1000));
    lastRender = now;
    if (!reduce) updateLook(dt);
    const landing = falling > 0.998 ? 1 : falling < 0.002 ? 0 : falling;
    const fall = smooth(0, 0.85, landing); // dải sáng: hạ xuống, mỏng dần, bớt cuộn khói, cong theo viền trái đất
    const far = smooth(0.05, 1, landing); // lùi ra xa: mặt đất phẳng cong dần thành trái đất, mọi thứ nhỏ lại
    const grow = smooth(0.12, 0.7, landing); // thân dải tách dần thành tia
    const toward = (from, to) => from + (to - from) * fall;
    const wide = 2.2 ** far;
    const dim = shownW <= 900 ? 0.5 : 1; // màn hẹp thì chữ nằm đè lên cảnh nên cho mờ bớt
    const zoom = 5 ** (1 - far);
    const rimAt = 1.05 + (0.865 - 1.05) * smooth(0.05, 0.75, landing);
    const radius = (2.1 * shownW / shownH + 0.4) * zoom;
    // chỗ dải sáng hạ xuống: ngay trên viền trái đất, hai đầu thấp hơn giữa đúng bằng viền
    const droop = (shownW / shownH) ** 2 / (8 * radius) / ((Math.hypot(wide / 2, 0.3) - 0.3) / 0.55);
    const level = CFG.level + look.level + (sLevel(shapeT) - 0.5) * CFG.roam;
    const top = toward(level - dipDepth * 0.85, rimAt - 0.065 + droop); // deeper dip → arms rise toward the top corners
    const depth = toward(dipDepth, -droop);
    const dip = toward(0.5 + (sDip(shapeT) - 0.5) * 0.5, 0.5);
    const tilt = toward((sTilt(shapeT) - 0.5) * 2 * CFG.tiltMax, 0);
    const round = toward(0.05 + 0.25 * sRound(shapeT), 0.3);
    const thick = toward(look.thick, 0.07);
    const calm = toward(1, 0);

    if (!reduce) {
      // mép dải tại hoành độ x (cùng công thức với shader) + một nửa độ dày
      updatePointer(now, dt, (x) =>
        top + depth * (1 - (Math.hypot(x - dip, round) - round) / 0.55) + tilt * (x - 0.5) + thick * 0.4);
    }

    light += (lightTarget - light) * CFG.themeEase;
    if (Math.abs(lightTarget - light) < 0.001) light = lightTarget;

    // Khung kính của theme.js tính bằng px của trang, đổi sang px của canvas.
    const wave = window.themeWave;
    const kx = canvas.width / shownW;
    const ky = canvas.height / shownH;
    const k = Math.max(kx, ky);
    if (wave) {
      wave.advance(now);
      glassCorner.fill(-1);
      wave.glass().slice(0, 12).forEach(({ x, y, w, h, corner }, i) => {
        glassAt.set([x * kx, y * ky, w * kx, h * ky], i * 4);
        glassCorner[i] = corner * k;
      });
    }
    const front = revealAt();
    const acrossA = pA.across || 0;
    const between = (a, b) => a.map((v, i) => v + (b[i] - v) * pK);
    window.auroraPlanet = landing ? [(rimAt + radius) * shownH, radius * shownH] : null; // stars.js đọc tâm (y) và bán kính (px) để giấu sao phía sau
    // Khung hình đầu vẽ đủ mọi lượt (SHOW vẽ sau cùng, đè lên) để lần đầu cuộn tới hành tinh không bị khựng
    const skip = warmed ? (landing ? ["SHOW"] : ["VEIL", "PLANET"]) : [];
    warmed = true;
    eachPass((pass) => {
      if (skip.includes(pass.name)) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, pass.frame); // null = vẽ ra màn hình
      if (pass.name === "LINES") gl.viewport(0, 0, LINES, landing ? ROWS : 1); // chưa có rèm thì chỉ cần hàng 0
      else gl.viewport(0, 0, pass.w, pass.h);
      gl.uniform1f(U.uTime, t);
      gl.uniform1f(U.uRipple, CFG.ripple * calm);
      gl.uniform1f(U.uSmoke, CFG.smoke * calm);
      gl.uniform1f(U.uTop, top);
      gl.uniform1f(U.uDepth, depth);
      gl.uniform1f(U.uDip, dip);
      gl.uniform1f(U.uTilt, tilt);
      gl.uniform1f(U.uThick, thick);
      gl.uniform3f(U.uRim, rimAt, radius, zoom ** 0.3);
      gl.uniform1f(U.uGrow, grow);
      gl.uniform1f(U.uClose, 2.6 ** (1 - far));
      gl.uniform1f(U.uWide, wide);
      gl.uniform1f(U.uSettle, smooth(0.5, 1, landing));
      gl.uniform1f(U.uDim, smooth(0, 0.4, landing) * dim);
      gl.uniform1f(U.uCurtain, dim);
      gl.uniform1f(U.uInk, smooth(0, 0.3, landing) * (1 - 0.6 * smooth(0.6, 1, landing))); // đậm nhất lúc đang cuộn, đứng yên rồi thì dịu lại
      gl.uniform1f(U.uGlow, CFG.pointerGlow * look.glow);
      gl.uniform2f(U.uSide, look.sideX, look.side);
      gl.uniform3f(U.uPointer, pointer.x, pointer.y, pointer.k * CFG.pointerPull);
      gl.uniform1f(U.uBend, toward(pointer.bend, 0));
      gl.uniform1f(U.uReveal, front);
      gl.uniform4fv(U.uTrail, trailData);
      gl.uniform1f(U.uRound, round);
      gl.uniform1f(U.uDetail, detail);
      gl.uniform1f(U.uSeed, seed);
      gl.uniform1f(U.uLight, light);
      if (wave) {
        gl.uniform4f(U.uWave, wave.x, wave.y, ...wave.edge);
        gl.uniform3fv(U.uEmber, wave.ember);
        gl.uniform2f(U.uView, shownW, shownH);
        gl.uniform4fv(U.uGlass, glassAt);
        gl.uniform1fv(U.uGlassCorner, glassCorner);
      } else {
        gl.uniform4f(U.uWave, 0, 0, 0, 0);
      }
      for (const [name, key] of COLORS) {
        gl.uniform3fv(U["u" + name], between(pA[key], pB[key]));
        gl.uniform3fv(U["uInk" + name], between(inkA[key], inkB[key]));
      }
      gl.uniform3fv(U.uInkReal, between(inkA.real, inkB.real));
      gl.uniform1fv(U.uShell, between(inkA.shell, inkB.shell));
      gl.uniform1f(U.uAcross, acrossA + ((pB.across || 0) - acrossA) * pK);
      gl.uniform3fv(U.uEdge, pA.edge || pB.edge || pA.pink);
      gl.uniform1f(U.uIntensity, CFG.intensity * env * look.light * (1 - grow) * (0.5 + 0.5 * detail));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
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
