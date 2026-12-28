// Đổi sáng/tối: quầng sáng loang ra từ nút, hoặc rút ngược về nút, trong khi cả trang vẫn chạy bình thường.
// Cực quang và sao tự vẽ cả nửa tối lẫn nửa sáng (aurora.js, stars.js đọc window.themeWave). File này lo quầng sáng,
// chữ và kính: mép sáng đi qua khối nào thì khối đó đổi màu. main.js vẫn là nơi duy nhất đổi theme.
(function () {
  // ---------------- Tuỳ chỉnh ----------------
  const DURATION = 900; // thời gian loang (ms)
  const SOFT = 0.55; // độ mềm của mép sáng (tỉ lệ cạnh ngắn màn hình)
  const SNAP = 0.35; // chữ và kính đổi màu trong bao nhiêu phần bề rộng của mép (nhỏ = gọn, ít lúc chữ lẫn vào nền)
  // -------------------------------------------

  // Mỗi khối đổi màu một lượt, lúc mép sáng đi qua tâm của nó.
  const BLOCKS = ".site-header .glass, .button, .hero-meta > *, .eyebrow, h3, .split p, .contact-line, #copy, .profile, .expertise, summary, .form-glass, label, .technologies h2, .technologies li, footer > *";
  // Quá rộng để đổi một lượt: cắt đúng theo mép sáng, xem split().
  const WIDE = "#home h1, .role";
  // Những thứ khác nhau giữa hai theme, chia theo cách pha.
  const COLORS = ["color", "--ink", "--body", "--muted", "--line", "--outline", "--accent", "--ice", "--green", "--panel", "--bg", "--glass-tint", "--glass-bg", "--hover"];
  const NUMBERS = ["--btn-glow", "--btn-glow-rgb", "--logo-lift"];
  const LISTS = ["text-shadow", "--glass-shadow"];

  const root = document.documentElement;
  const button = document.getElementById("theme");
  const sky = document.getElementById("auroraBg");
  const nameFilters = document.querySelector(".name-glass-defs");

  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !CSS.supports("color", "color-mix(in srgb, red, blue)")) return;

  let scene = null; // các khối đang đổi màu
  const smooth = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

  /* ---------- quầng sáng ---------- */
  function makeWave(way) {
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const soft = Math.min(innerWidth, innerHeight) * SOFT;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(innerHeight, sky.clientHeight) - y) + soft; // cao bằng cả màn hình, kể cả khi thanh địa chỉ điện thoại thu lại giữa chừng
    let last = performance.now();
    return {
      x, y, soft, way, // way: 1 = đang loang ra, -1 = đang rút về nút
      at: way > 0 ? 0 : 1, // đã đi tới đâu: 0 = tối hẳn, 1 = sáng hẳn
      spread: way > 0 ? 0 : reach, // bán kính ngoài (px)
      advance(now) {
        if (now <= last) return; // ba file cùng gọi trong một khung hình, chỉ tính một lần
        // máy khựng thì quầng sáng chậm lại chứ không nhảy cóc
        this.at = Math.min(1, Math.max(0, this.at + (this.way * Math.min(now - last, 40)) / DURATION));
        last = now;
        this.spread = reach * (this.at * 2 + smooth(this.at)) / 3; // đối xứng, nên chiều về đúng là tua ngược chiều đi
      },
    };
  }

  /* ---------- màu của từng khối ở hai theme ---------- */
  // lấy cả khối đang ở ngoài màn hình: lúc đang loang vẫn cuộn được, bấm menu là nhảy tới tận cuối trang
  const shown = (el) => el.getBoundingClientRect().width > 0;
  const read = (el) => {
    const css = getComputedStyle(el);
    return Object.fromEntries([...COLORS, ...NUMBERS, ...LISTS, "filter", "--turn"].map((name) => [name, css.getPropertyValue(name).trim()]));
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
  function mixColor(night, day) {
    const [a, b] = [channels(night), channels(day)];
    if (!a || !b) return `color-mix(in srgb, ${night}, ${day} calc(var(--day) * 100%))`;
    return `rgba(${[0, 1, 2, 3].map((i) => `calc(${a[i] ?? 1} + ${(b[i] ?? 1) - (a[i] ?? 1)} * var(--day))`).join(", ")})`;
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
        if (night[name] !== day[name]) el.style.setProperty(name, mix(night[name], day[name]));
      }
    }
  }
  function untint(el) {
    [...COLORS, ...NUMBERS, ...LISTS, "--turn", "--day"].forEach((name) => el.style.removeProperty(name));
  }

  // Thế chỗ bằng hai bản sao chồng khít, một tối một sáng, mỗi bản chỉ hiện ở nửa của mình (mặt nạ trong effects.css).
  // Khung mặt nạ rộng hơn chữ để không cắt mất bóng và nét tràn, nhưng không ra ngoài trang kẻo sinh thanh cuộn ngang.
  const ROOM = 64;
  function place(el) {
    const box = el.getBoundingClientRect();
    const base = el.offsetParent.getBoundingClientRect();
    const side = Math.max(0, Math.min(ROOM, box.left, root.clientWidth - box.right));
    // Khung đặt ở toạ độ chẵn 20px của trang, phần lẻ dồn vào chữ bên trong: chẵn cả với màn hình phóng 110%, 125%, 150%,
    // không thì lớp riêng bị làm tròn khác chữ gốc và tên nhích đi một chút.
    const snap = (v) => Math.floor(v / 20) * 20;
    const left = snap(box.left - side);
    const top = snap(box.top + scrollY - ROOM) - scrollY;
    return { el, box, base, side, left, top, opening: el.getAnimations() };
  }
  function split({ el, box, base, side, left, top, opening }, looks) {
    const halves = Object.entries(looks).map(([theme, look]) => {
      const half = document.createElement("div");
      const text = el.cloneNode(true);
      half.className = "wave-half " + theme;
      half.setAttribute("aria-hidden", "true");
      Object.assign(half.style, {
        left: `${left - base.left}px`, top: `${top - base.top}px`,
        width: `${box.right + side - left}px`, height: `${box.bottom + ROOM - top}px`,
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
  function start(way) {
    capture();
    const { dark, light } = scene;
    // Đo hết trước, ghi hết sau: xen kẽ thì mỗi lần đo trình duyệt lại phải tính lại cả trang, bấm nút là khựng.
    // Kính ở nền sáng làm dịu màu phía sau (--turn trong effects.css): đang đổi thì mỗi nửa kính cần một kiểu, nên tạm bỏ nó ra và aurora.js vẽ sẵn màu đã dịu.
    scene.glass = scene.blocks.flatMap((el, i) => {
      const css = getComputedStyle(el);
      if (!el.matches(".glass") || dark.blocks[i]["--turn"] === light.blocks[i]["--turn"] || css.visibility === "hidden") return [];
      const corner = css.borderTopLeftRadius;
      return [{ el, corner: parseFloat(corner), percent: corner.endsWith("%") }];
    });
    // chỗ chữ thật sự nằm: khung của khối có thể rộng hơn chữ nhiều, tính theo khung thì chữ đổi màu trước khi mép sáng tới
    scene.shapes = scene.blocks.map((el) => {
      if (el.matches(".glass, .button, .profile, .form-glass")) return el;
      const text = document.createRange();
      text.selectNodeContents(el);
      return text;
    });
    scene.days = [];
    scene.width = innerWidth;
    const places = scene.wide.map(place);
    window.themeWave = Object.assign(makeWave(way), { glass: glassOnScreen });
    const seen = look();

    nameFilters.after(dark.filters, light.filters);
    scene.blocks.forEach((el, i) => tint(el, dark.blocks[i], light.blocks[i]));
    scene.glass.forEach(({ el }) => el.style.setProperty("--turn", " "));
    scene.splits = places.map((at, i) => split(at, { dark: dark.wide[i], light: light.wide[i] }));
    paint(seen);
    requestAnimationFrame(step); // aurora.js cũng vẽ lại nền sau kính trong đúng khung hình đó
  }

  // Các tấm kính đang thấy. aurora.js gọi ngay lúc vẽ, vì trang có thể vừa cuộn.
  function glassOnScreen() {
    return scene.glass.flatMap(({ el, corner, percent }) => {
      const box = el.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= innerHeight) return [];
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
    const { x, y } = window.themeWave;
    const distances = scene.blocks.map((el, i) => {
      const box = scene.shapes[i].getBoundingClientRect();
      // khối thò xuống dưới màn hình thì tính phần đang thấy, vì quầng sáng chỉ loang tới góc màn hình
      const bottom = Math.max(box.top, Math.min(innerHeight, box.bottom));
      return Math.hypot(box.left + box.width / 2 - x, (box.top + bottom) / 2 - y);
    });
    return { distances, boxes: scene.wide.map((el) => el.getBoundingClientRect()) };
  }
  function paint({ distances, boxes }) {
    const { x, y, spread, soft } = window.themeWave;
    root.style.colorScheme = window.themeWave.at < 0.5 ? "dark" : "light"; // thanh cuộn
    distances.forEach((distance, i) => {
      const day = smooth(((spread - distance) / soft - 0.5) / SNAP + 0.5);
      if (day !== scene.days[i]) scene.blocks[i].style.setProperty("--day", (scene.days[i] = day));
    });
    boxes.forEach((box, i) => {
      const { halves, dx, dy } = scene.splits[i];
      for (const { style } of halves) {
        style.setProperty("--wave-x", `${x - box.left + dx}px`);
        style.setProperty("--wave-y", `${y - box.top + dy}px`);
        style.setProperty("--wave-in", `${spread - soft * (0.5 + SNAP / 2)}px`);
        style.setProperty("--wave-out", `${spread - soft * (0.5 - SNAP / 2)}px`);
      }
    });
  }

  function step(now) {
    const wave = window.themeWave;
    if (!wave) return;
    wave.advance(now);
    paint(look());
    if (wave.at === (wave.way > 0 ? 1 : 0)) finish();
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
    const way = root.dataset.theme === "light" ? 1 : -1;
    if (window.themeWave) window.themeWave.way = way; // bấm lại giữa chừng: quay đầu
    else if (scene) start(way);
  });

  window.addEventListener("resize", () => {
    if (window.themeWave && innerWidth !== scene.width) finish(); // xoay máy, kéo cửa sổ: chữ đã dời chỗ, đổi xong luôn
  });
})();
