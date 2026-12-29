// Đổi sáng/tối. Sang sáng: tia lửa từ mặt trời ở nút (toggle.js) bay ra khắp trang, tia tới đâu thì nền sáng tới đó.
// Sang tối thì ngược lại: tia và phần sáng bị hút về nút. Cả trang vẫn chạy bình thường.
// Cực quang và sao tự vẽ cả nửa tối lẫn nửa sáng (aurora.js, stars.js đọc window.themeWave). File này lo cái mép đang lan,
// chữ và kính: mép đi qua khối nào thì khối đó đổi màu. main.js vẫn là nơi duy nhất đổi theme.
(function () {
  // ---------------- Tuỳ chỉnh ----------------
  const DURATION = 1150; // từ lúc tia bung ra tới lúc cả trang đổi xong (ms)
  const WAIT = { light: 180, dark: 100 }; // sang sáng: chờ mặt trời vừa ló ra rồi tia mới bung; sang tối: chờ máy làm xong việc lúc vừa bấm rồi mới hút về (ms)
  const SOFT = 0.085; // độ mềm của mép (tỉ lệ cạnh ngắn màn hình)
  const TEXT = 130; // chữ và kính đổi màu xong trong lúc mép đi được chừng này (px)
  // Mép không tròn mà thành các cánh xoắn: số cánh, vươn xa thêm bao nhiêu phần, lệch góc.
  const ARMS = [[3, 0.07, 1.1], [7, 0.05, 4.0], [17, 0.026, 2.2], [43, 0.012, 0.5], [101, 0.008, 3.1], [233, 0.008, 1.7], [389, 0.008, 5.2]];
  const CURL = 0.6; // cánh xoắn nhiều hay ít (0 = tia thẳng)
  const EMBER = [[255, 190, 96], [255, 128, 84], [238, 92, 150], [150, 118, 245]]; // màu hắt ở mép, theo màu của tia
  // -------------------------------------------

  // Mỗi khối đổi màu một lượt, lúc mép đi qua tâm của nó.
  const BLOCKS = ".site-header .glass, nav a, .button, .hero-meta > *, .eyebrow, h3, .split p, .contact-line, #copy, .profile, .expertise, summary, .form-glass, label, .technologies h2, .technologies li, footer > *";
  // Quá rộng để đổi một lượt: cắt đúng theo mép, xem split().
  const WIDE = "#home h1, .role";
  // Những thứ khác nhau giữa hai theme, chia theo cách pha.
  const COLORS = ["color", "--ink", "--body", "--muted", "--line", "--outline", "--accent", "--ice", "--green", "--panel", "--bg", "--glass-tint", "--glass-bg", "--hover"];
  const NUMBERS = ["--btn-glow", "--btn-glow-rgb", "--logo-lift"];
  const LISTS = ["text-shadow", "--glass-shadow"];

  // Hình của mép, để aurora.js và toggle.js dùng đúng một công thức với file này.
  // arm: cánh ở hướng này vươn xa gấp mấy lần; curl: ra xa chừng này thì đã xoắn đi bao nhiêu; away: cách tâm bao xa nếu duỗi các cánh thành hình tròn.
  const arm = (turn) => ARMS.reduce((sum, [n, far, shift]) => sum + far * Math.sin(n * turn + shift), 1);
  const away = (x, y) => {
    const far = Math.hypot(x, y);
    return far / arm(Math.atan2(y, x) + CURL * Math.log(1 + far / 90));
  };
  const float = (n) => n.toFixed(4);
  window.wavefront = `
    float arm(float turn) { return 1.0${ARMS.map(([n, far, shift]) => ` + ${float(far)} * sin(${float(n)} * turn + ${float(shift)})`).join("")}; }
    float curl(float far) { return ${float(CURL)} * log(1.0 + far / 90.0); }
    float away(vec2 to) { float far = length(to); return far / arm(atan(to.y, to.x) + curl(far)); }`;

  const root = document.documentElement;
  const button = document.getElementById("theme");
  const sky = document.getElementById("auroraBg");
  const nameFilters = document.querySelector(".name-glass-defs");

  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !CSS.supports("color", "color-mix(in srgb, red, blue)")) return;

  let scene = null; // các khối đang đổi màu
  const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

  /* ---------- mép đang lan ---------- */
  function makeWave(theme) {
    const box = button.getBoundingClientRect();
    const x = box.right - box.height / 2; // tâm mặt trời
    const y = box.top + box.height / 2;
    const thick = Math.min(innerWidth, innerHeight) * SOFT;
    const tall = Math.max(innerHeight, sky.clientHeight); // cao bằng cả màn hình, kể cả khi thanh địa chỉ điện thoại thu lại giữa chừng
    const out = theme === "light";
    let reach = 0;
    if (out) {
      const slack = 1 - ARMS.reduce((sum, [, far]) => sum + far, 0); // chỗ cánh ngắn nhất cũng phải tới được góc xa nhất
      reach = Math.hypot(Math.max(x, innerWidth - x), tall - y) / slack + thick;
    } else { // xuất phát ngay sát ngoài màn hình, để bấm xong là thấy mép vào liền
      for (let k = 0; k <= 1; k += 1 / 64) {
        for (const [px, py] of [[innerWidth * k, 0], [innerWidth * k, tall], [0, tall * k], [innerWidth, tall * k]]) reach = Math.max(reach, away(px - x, py - y));
      }
      reach = reach * 1.03 + thick + TEXT / 2;
    }
    const bend = out ? 0.55 : 0.35; // bung ra: nhanh rồi chậm lại; hút về: càng gần nút càng nhanh
    let last = performance.now();
    return {
      x, y, length: DURATION,
      way: out ? 1 : -1, // 1 = phần sáng đang lan ra, -1 = đang bị hút về nút
      time: out ? -WAIT.light : DURATION + WAIT.dark, // 0 = tối cả trang, DURATION = sáng cả trang; sang tối thì chạy lùi
      spread: 0, soft: 1, // lan tới đâu và mép dày bao nhiêu (px), tính như khi các cánh đã duỗi tròn
      edge: null, // hai số để shader tính: độ sáng = (edge[0] - khoảng cách) / edge[1], từ 1 (sáng) ở trong ra 0 (tối) ở ngoài
      ember: null,
      get done() { return this.way > 0 ? this.time >= DURATION : this.time <= 0; },
      advance(now) {
        if (now <= last && this.edge) return; // ba file cùng gọi trong một khung hình, chỉ tính một lần
        this.time += this.way * Math.min(now - last, 40); // máy khựng thì mép chậm lại chứ không nhảy cóc
        last = now;
        this.place();
      },
      place() {
        const k = Math.max(0, Math.min(1, this.time / DURATION));
        this.spread = reach * k * (1 + bend * (1 - k));
        this.soft = Math.min(thick, 6 + this.spread * 0.4);
        this.edge = [this.spread, this.soft];
        const at = k * (EMBER.length - 1.001);
        const [from, to] = [EMBER[Math.floor(at)], EMBER[Math.floor(at) + 1]];
        this.ember = from.map((v, i) => (v + (to[i] - v) * (at % 1)) / 255);
      },
    };
  }

  /* ---------- màu của từng khối ở hai theme ---------- */
  // lấy cả khối đang ở ngoài màn hình: lúc đang loang vẫn cuộn được, bấm menu là nhảy tới tận cuối trang
  const shown = (el) => el.getBoundingClientRect().width > 0;
  // Khối này, hay thứ gì nằm trong nó, dùng tới những biến nào: dò trong các luật CSS. Phần lớn khối chỉ dùng 2 tới 4 trong 19 thứ kể trên,
  // pha đủ cả 19 thì mỗi khung hình trình duyệt phải tính thêm một đống không ai xem.
  let rules = null;
  const uses = new WeakMap();
  function names(el) {
    if (!uses.has(el)) {
      if (!rules) {
        const all = (list) => [...list].flatMap((rule) => [rule, ...all(rule.cssRules || [])]);
        try {
          rules = all([...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])).filter((rule) => rule.selectorText && rule.style.cssText.includes("var(")).map((rule) => ({
            vars: rule.style.cssText.match(/--[\w-]+/g),
            // Tính cả luật của theme kia, mục đang chọn, lúc rê chuột: coi mọi [thuộc tính] và :hover là đang đúng. ::before, ::after thì tính cho khối chứa nó.
            selector: rule.selectorText.replace(/::[\w-]+/g, "").replace(/\[[^\]]*\]|:(hover|focus-visible|focus)\b/g, ":not(#_)"),
          })).filter(({ selector }) => selector); // ::selection không thuộc khối nào
        } catch { // mở thẳng từ ổ đĩa thì trình duyệt không cho đọc CSS: pha đủ hết
          rules = [{ vars: [...COLORS, ...NUMBERS, ...LISTS], selector: "*" }];
        }
      }
      const found = new Set(rules.filter(({ selector }) => el.matches(selector) || el.querySelector(selector)).flatMap(({ vars }) => vars));
      uses.set(el, [...COLORS, ...NUMBERS, ...LISTS].filter((name) => !name.startsWith("--") || found.has(name)));
    }
    return uses.get(el);
  }
  // dò sẵn lúc máy rảnh, để lần bấm đầu tiên không phải chờ
  window.addEventListener("load", () => (window.requestIdleCallback || setTimeout)(() => document.querySelectorAll(BLOCKS).forEach(names)), { once: true });
  const read = (el) => {
    const css = getComputedStyle(el);
    return Object.fromEntries([...names(el), "filter", "--turn"].map((name) => [name, css.getPropertyValue(name).trim()]));
  };
  // Bộ lọc vẽ tên lấy màu từ CSS của theme: chép lại kèm màu đang có, để tên tối và tên sáng cùng hiện một lúc.
  function copyFilters(theme) {
    const copy = nameFilters.cloneNode(true);
    const paints = nameFilters.querySelectorAll("feFlood");
    copy.querySelectorAll("filter").forEach((filter) => { filter.id += "-" + theme; });
    copy.querySelectorAll("feFlood").forEach((flood, i) => {
      const { floodColor, floodOpacity } = getComputedStyle(paints[i]);
      Object.assign(flood.style, { floodColor, floodOpacity });
    });
    return copy;
  }
  function capture() {
    const theme = root.dataset.theme;
    scene[theme] = {
      blocks: scene.blocks.map(read),
      wide: scene.wide.map(read),
      filters: copyFilters(theme),
    };
  }

  /* ---------- pha màu theo --day: 0 = tối, 1 = sáng ---------- */
  const PAINT = /(?:rgba?|hsla?|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi;
  const NUMBER = /-?[\d.]+/g;
  // Pha thành rgba() thường khi được: màu của color-mix() nằm trong gradient (nền kính) làm card đồ hoạ phải dựng shader mới, khựng 0,1 giây.
  function channels(color) {
    const hex = /^#([0-9a-f]{3,8})$/i.exec(color)?.[1];
    if (hex) return (hex.length < 5 ? [...hex].map((c) => c + c) : hex.match(/../g)).map((c, i) => parseInt(c, 16) / (i < 3 ? 1 : 255));
    return /^rgba?\([^%]*$/.test(color) ? color.match(NUMBER).map(Number) : null;
  }
  function mixColor(night, day, share) {
    const [a, b] = [channels(night), channels(day)];
    if (!a || !b) return `color-mix(in srgb, ${night}, ${day} calc(${share} * 100%))`;
    // bên nào trong suốt hẳn thì mượn màu bên kia, không thì đen sang trắng trong suốt lại đi ngang qua xám
    if (a[3] === 0) a.splice(0, 3, ...b.slice(0, 3));
    else if (b[3] === 0) b.splice(0, 3, ...a.slice(0, 3));
    return `rgba(${[0, 1, 2, 3].map((i) => `calc(${a[i] ?? 1} + ${(b[i] ?? 1) - (a[i] ?? 1)} * ${share})`).join(", ")})`;
  }
  function mixNumbers(night, day) {
    const to = day.match(NUMBER);
    return night.replace(NUMBER, (n) => `calc(${n} + ${to.shift() - n} * var(--day))`);
  }
  // bóng và viền: hai danh sách nằm chồng nhau, cái này mờ đi thì cái kia hiện lên
  const fade = (list, share) => list.replace(PAINT, (paint) => `color-mix(in srgb, ${paint} calc(${share} * 100%), transparent)`);
  const mixLists = (night, day) =>
    [[night, "(1 - var(--day))"], [day, "var(--day)"]].filter(([list]) => list && list !== "none").map((pair) => fade(...pair)).join(", ");

  function tint(el, night, day) {
    for (const [names, mix] of [[COLORS, mixColor], [NUMBERS, mixNumbers], [LISTS, mixLists]]) {
      for (const name of names) {
        if (night[name] === day[name]) continue;
        const veil = name === "--glass-tint" && channels(day[name])?.[3] === 0; // lớp phủ tối của kính, nền sáng không có
        el.style.setProperty(name, mix(night[name], day[name], veil ? "var(--clear, var(--day))" : "var(--day)"));
      }
    }
  }
  function untint(el) {
    [...COLORS, ...NUMBERS, ...LISTS, "--turn", "--day", "--clear"].forEach((name) => el.style.removeProperty(name));
  }

  // Thế chỗ bằng hai bản sao chồng khít, một tối một sáng, mỗi bản chỉ hiện ở nửa của mình (mặt nạ trong effects.css).
  // Khung mặt nạ rộng hơn chữ để không cắt mất bóng và nét tràn, nhưng không ra ngoài trang kẻo sinh thanh cuộn ngang.
  const ROOM = 64;
  function place(el) {
    const box = el.getBoundingClientRect();
    const base = el.offsetParent.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(el);
    const words = text.getBoundingClientRect(); // dòng chức danh rộng cả trang mà chữ chỉ chiếm một đoạn: mặt nạ ôm sát chữ thì đỡ phải vẽ
    const side = Math.max(0, Math.min(ROOM, words.left, root.clientWidth - words.right));
    // Khung đặt ở toạ độ chẵn 20px của trang, phần lẻ dồn vào chữ bên trong: chẵn cả với màn hình phóng 110%, 125%, 150%,
    // không thì lớp riêng bị làm tròn khác chữ gốc và tên nhích đi một chút.
    const snap = (v) => Math.floor(v / 20) * 20;
    const left = snap(words.left - side);
    const top = snap(box.top + scrollY - ROOM) - scrollY;
    return { el, box, base, left, top, right: words.right + side, opening: el.getAnimations() };
  }
  function split({ el, box, base, left, top, right, opening }, looks) {
    const halves = Object.entries(looks).map(([theme, look]) => {
      const half = document.createElement("div");
      const text = el.cloneNode(true);
      half.className = "wave-half " + (theme === "light" ? "inner" : "outer");
      half.setAttribute("aria-hidden", "true");
      Object.assign(half.style, {
        left: `${left - base.left}px`, top: `${top - base.top}px`,
        width: `${right - left}px`, height: `${box.bottom + ROOM - top}px`,
      });
      Object.assign(text.style, {
        position: "absolute", left: `${box.left - left}px`, top: `${box.top - top}px`, width: `${box.width}px`,
        margin: 0, translate: "none", textAlign: "center", whiteSpace: "nowrap",
        color: look.color, textShadow: look["text-shadow"], filter: look.filter.replace(/#name-glass(-sm)?/, `$&-${theme}`),
      });
      // Lớp riêng nằm ngoài chữ: bộ lọc thuỷ tinh chỉ vẽ một lần vào lớp này, mỗi khung hình chỉ còn mặt nạ là đổi.
      const layer = document.createElement("div");
      layer.append(text);
      half.append(layer);
      el.after(half);
      // đang mở màn thì tên hiện tiếp từ đúng chỗ cũ
      if (opening.length) text.getAnimations().forEach((animation, i) => { animation.currentTime = opening[i].currentTime; });
      return half;
    });
    el.style.opacity = 0;
    return { el, halves, dx: box.left - left, dy: box.top - top };
  }

  /* ---------- chạy ---------- */
  function start(theme) {
    capture();
    const { dark, light } = scene;
    // Đo hết trước, ghi hết sau: xen kẽ thì mỗi lần đo trình duyệt lại phải tính lại cả trang, bấm nút là khựng.
    // Kính ở nền sáng làm dịu màu phía sau (--turn trong effects.css): đang đổi thì mỗi nửa kính cần một kiểu, nên tạm bỏ nó ra và aurora.js vẽ sẵn màu đã dịu.
    scene.glass = scene.blocks.flatMap((el, i) => {
      const css = getComputedStyle(el);
      if (!el.matches(".glass") || dark.blocks[i]["--turn"] === light.blocks[i]["--turn"] || css.visibility === "hidden") return [];
      const corner = css.borderTopLeftRadius;
      return [{ el, i, corner: parseFloat(corner), percent: corner.endsWith("%") }];
    });
    // chỗ chữ thật sự nằm: khung của khối có thể rộng hơn chữ nhiều, tính theo khung thì chữ đổi màu trước khi mép tới
    scene.shapes = scene.blocks.map((el) => {
      if (el.matches(".glass, .button, .profile, .form-glass")) return el;
      const text = document.createRange();
      text.selectNodeContents(el);
      return text;
    });
    scene.days = [];
    // Tấm kính rộng: lớp phủ tối chỉ có khi cả tấm nằm trong phần tối, không thì nửa đang sáng bị xám.
    scene.cards = scene.glass.filter(({ el }) => el.offsetWidth > TEXT * 2);
    scene.width = innerWidth;
    scene.fixed = scene.blocks.map((el) => !!el.closest("header"));
    const places = scene.wide.map(place);
    window.themeWave = makeWave(theme);
    window.themeWave.glass = glassOnScreen;
    window.themeWave.place();
    const seen = look();

    // Thanh cuộn nằm cạnh nút nên sáng trước, tối sau cùng. Đổi nó thì cả trang phải tính lại: chỉ đổi lúc vừa bấm hoặc lúc xong, đừng đổi giữa chừng.
    root.style.colorScheme = "light";
    nameFilters.after(dark.filters, light.filters);
    scene.blocks.forEach((el, i) => tint(el, dark.blocks[i], light.blocks[i]));
    scene.glass.forEach(({ el }) => el.style.setProperty("--turn", " "));
    scene.splits = places.map((at, i) => split(at, { dark: dark.wide[i], light: light.wide[i] }));
    paint(seen);
    requestAnimationFrame(step); // aurora.js cũng vẽ lại nền sau kính trong đúng khung hình đó
  }

  // Chỗ của khối thứ i trên màn hình: đo một lần rồi dời theo trang cuộn. Hỏi trình duyệt lại từng khung hình thì nó phải tính lại cả trang giữa chừng.
  // Thỉnh thoảng đo lại là kịp cho những khối đang bay vào, lúc mở menu hay đổi ngôn ngữ (như stars.js).
  const MEASURE_MS = 200;
  let scrolled = 0;
  window.addEventListener("scroll", () => { scrolled = scrollY; }, { passive: true });
  function boxOf(i) {
    const now = performance.now();
    if (!scene.boxes || now - scene.measuredAt > MEASURE_MS) {
      scene.measuredAt = now;
      scene.tall = innerHeight;
      scrolled = scrollY;
      scene.boxes = [...scene.shapes, ...scene.wide].map((shape, n) => {
        const { left, top, width, height } = shape.getBoundingClientRect();
        return { left, top, width, height, from: scene.fixed[n] ? null : scrolled }; // thanh menu đứng yên khi cuộn
      });
    }
    const { left, width, height, from, ...box } = scene.boxes[i];
    const top = from === null ? box.top : box.top + from - scrolled;
    return { left, top, width, height, right: left + width, bottom: top + height };
  }
  const visible = (box) => box.bottom > 0 && box.top < scene.tall;

  // Các tấm kính đang thấy, cho aurora.js.
  function glassOnScreen() {
    return scene.glass.flatMap(({ el, i, corner, percent }) => {
      const box = boxOf(i);
      if (!visible(box)) return [];
      const half = Math.min(box.width, box.height) / 2;
      // Kính khúc xạ không bao giờ lấy ánh sáng từ sát mép: chừa mép ra để màu vẽ sẵn không lem ra ngoài.
      const inset = el.classList.contains("is-refract") ? Math.min(7, half / 10) : 0;
      return [{
        x: box.left + box.width / 2, y: box.top + box.height / 2, // tâm
        w: box.width / 2 - inset, h: box.height / 2 - inset, // nửa bề rộng, nửa bề cao
        corner: Math.max(0, Math.min(half, percent ? (half * corner) / 50 : corner) - inset),
      }];
    });
  }

  function look() {
    const { x, y, spread, soft } = window.themeWave;
    const front = spread - soft / 2;
    const distances = scene.blocks.map((el, i) => {
      const box = boxOf(i);
      // khối thò xuống dưới màn hình thì tính phần đang thấy, vì mép chỉ lan tới góc màn hình
      const bottom = Math.max(box.top, Math.min(scene.tall, box.bottom));
      const distance = away(box.left + box.width / 2 - x, (box.top + bottom) / 2 - y);
      return visible(box) ? distance : distance < front ? -Infinity : Infinity; // ngoài màn hình thì đổi một phát, không ai thấy
    });
    const cards = scene.cards.map(({ i }) => {
      const box = boxOf(i);
      const [left, right, top, bottom] = [box.left - x, box.right - x, box.top - y, Math.max(box.top, Math.min(scene.tall, box.bottom)) - y];
      return away(Math.max(left, Math.min(right, 0)), Math.max(top, Math.min(bottom, 0))); // chỗ gần nút nhất
    });
    return { front, distances, cards, boxes: scene.wide.map((el, i) => boxOf(scene.blocks.length + i)) };
  }
  function paint({ front, distances, cards, boxes }) {
    const { x, y, spread } = window.themeWave;
    distances.forEach((distance, i) => {
      const day = smooth(Math.min((front - distance) / TEXT + 0.5, (spread / TEXT) * 2)); // vế sau: nút nằm ngay tâm vẫn đổi từ từ chứ không nhảy
      if (day !== scene.days[i]) scene.blocks[i].style.setProperty("--day", (scene.days[i] = day));
    });
    cards.forEach((near, i) => {
      const clear = smooth((spread - Math.max(0, near - TEXT)) / TEXT); // hết phủ ngay trước khi mép chạm tới tấm kính
      scene.cards[i].el.style.setProperty("--clear", clear);
    });
    boxes.forEach((box, i) => {
      const { halves, dx, dy } = scene.splits[i];
      // Mặt nạ của chữ là hình tròn, mép thì có cánh: dò dọc dòng chữ xem mép đang cắt ở đâu rồi cho vòng tròn đi qua đúng chỗ đó.
      const middle = box.top + box.height / 2 - y;
      let near = Infinity;
      let radius = 0;
      for (let k = 0; k <= 24; k++) {
        const side = box.left + (box.width * k) / 24 - x;
        const gap = front - away(side, middle);
        if (Math.abs(gap) < near) [near, radius] = [Math.abs(gap), Math.hypot(side, middle) + gap];
      }
      // Mép chưa tới hoặc đã qua hẳn khung chữ thì mặt nạ đứng yên, trình duyệt khỏi vẽ lại nó.
      const [left, right, top, bottom] = [box.left - ROOM - x, box.right + ROOM - x, box.top - ROOM - y, box.bottom + ROOM - y];
      radius = Math.max(radius, Math.hypot(Math.max(left, Math.min(right, 0)), Math.max(top, Math.min(bottom, 0))) - TEXT);
      radius = Math.min(radius, Math.hypot(Math.max(-left, right), Math.max(-top, bottom)) + TEXT);
      const mask = [x - box.left + dx, y - box.top + dy, radius].join();
      if (mask === scene.splits[i].mask) return;
      scene.splits[i].mask = mask;
      for (const { style } of halves) {
        style.setProperty("--wave-x", `${x - box.left + dx}px`);
        style.setProperty("--wave-y", `${y - box.top + dy}px`);
        style.setProperty("--wave-in", `${radius - TEXT / 2}px`);
        style.setProperty("--wave-out", `${radius + TEXT / 2}px`);
      }
    });
  }

  function step(now) {
    const wave = window.themeWave;
    if (!wave) return;
    wave.advance(now);
    paint(look());
    if (wave.done) finish();
    else requestAnimationFrame(step);
  }

  function finish() {
    window.themeWave = null;
    scene.blocks.forEach(untint);
    scene.splits.forEach(({ el, halves }) => {
      halves.forEach((half) => half.remove());
      el.style.opacity = "";
    });
    root.style.colorScheme = "";
    scene.dark.filters.remove();
    scene.light.filters.remove();
    window.redrawAurora?.();
    root.offsetWidth; // nhận màu cuối cùng khi chuyển động của nút còn tắt, không thì viền kính nháy một nhịp
    scene.blocks.forEach((el) => el.classList.remove("wave"));
    scene = null;
  }

  // Chạy trước main.js: ghi lại màu của theme cũ. Lớp .wave tắt transition để theme mới cũng đọc được màu cuối cùng ngay.
  document.addEventListener("click", ({ target }) => {
    if (window.themeWave || !button.contains(target) || sky.classList.contains("aurora-fallback") || root.classList.contains("plain")) return;
    const pick = (selector) => [...document.querySelectorAll(selector)].filter(shown);
    scene = { blocks: pick(BLOCKS), wide: pick(WIDE) };
    scene.blocks.forEach((el) => el.classList.add("wave"));
    capture();
  }, true);

  window.addEventListener("themechange", () => {
    const { theme } = root.dataset;
    if (window.themeWave) window.themeWave.way = theme === "light" ? 1 : -1; // bấm lại giữa chừng: quay đầu
    else if (scene) start(theme);
  });

  window.addEventListener("resize", () => {
    if (window.themeWave && innerWidth !== scene.width) finish(); // xoay máy, kéo cửa sổ: chữ đã dời chỗ, đổi xong luôn
  });
})();
