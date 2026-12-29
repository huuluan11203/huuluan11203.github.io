// Hiệu ứng xuất hiện khi cuộn tới: khối chưa tới thì giấu, khối nào ló vào màn hình thì diễn màn của nó, lần lượt từ trên xuống.
// Chỉ dời, xoay, phóng và làm mờ, là những thứ card đồ hoạ tự làm được mà không phải vẽ lại trang. Phần CSS ở cuối effects.css.
(function () {
  "use strict";

  // ---------------- Tuỳ chỉnh (ms) ----------------
  const WAIT = 120; // khối vừa ló vào màn hình thì chờ một nhịp cho nó vào sâu hơn rồi mới diễn
  const GAP = 90; // nhiều khối tới cùng lúc thì khối sau trễ hơn khối trước
  const WORDS = 220; // cả tiêu đề ra trong bấy nhiêu, chia đều cho các từ: tiêu đề dài cũng kịp ra trước đoạn văn
  const LINE = 40; // dòng chữ sau trễ hơn dòng trước
  const ROW = 90; // hàng, ô nhập, nút sau trễ hơn cái trước
  const LOGO = 60; // logo sau trễ hơn logo trước
  const POP = "cubic-bezier(.3, 1.4, .5, 1)"; // icon bật quá cỡ một chút rồi về
  // ------------------------------------------------

  /* ---------- động tác dùng chung (t: lượt diễn, xem play) ---------- */
  // Hiện dần trong lúc đi từ chỗ `from` về đúng chỗ của nó.
  const come = (t, node, from, delay = 0, more) => t.play(node, { opacity: [0, 1], transform: [from, "none"] }, { delay, duration: 800, ...more });
  const pop = (t, icon, delay) => come(t, icon, "scale(.3) rotate(-24deg)", delay, { duration: 700, easing: POP });
  const pane = (t, glass) => come(t, glass, "translateY(56px) scale(.965)", 0, { duration: 1100 });
  // Nét kẻ tự vẽ từ trái sang phải: nét tạm nằm đúng chỗ nét thật, nét thật ẩn đi tới lúc diễn xong.
  const rule = (t, row, delay, edge = "") => t.play(t.add(row, "fx-rule" + edge), { transform: ["scaleX(0)", "none"] }, { delay });
  // Từng dòng một; điện thoại thì cả đoạn cùng lên cho nhẹ máy.
  const lines = (t, el, delay) =>
    (t.phone ? [[el]] : t.lines(el)).forEach((line, i) => line.forEach((piece) => come(t, piece, "translateY(18px)", delay + i * LINE)));

  /* ---------- mỗi loại khối một màn ---------- */
  // Mờ cả khối thì tấm kính bên trong mất nền phía sau, nên khối có kính thì từng món tự hiện.
  const SCENES = {
    // Chữ giấu sau mép cắt thì giấu sâu thêm một đoạn, không thì bóng của nó ló ra trước.
    ".eyebrow"(el, t) {
      const [number, name] = el.children;
      come(t, number, "translateX(-8px)", 0, { duration: 600 });
      t.play(el, { transform: ["scaleX(0)", "none"] }, { pseudo: "::before", delay: 40, duration: 700 });
      t.lines(name, true).flat().forEach((piece) => t.play(piece, { transform: ["translateX(calc(-100% - 28px))", "none"] }, { delay: 140 }));
    },
    ".split h3"(el, t) {
      t.words(el).forEach((word, i, all) => t.play(word, { transform: ["translateY(130%) rotate(5deg)", "none"] }, { delay: (i * WORDS) / all.length, duration: 1000 }));
    },
    ".split > div > p"(el, t) {
      lines(t, el, 60); // nhường tiêu đề ló ra trước
    },
    ".profile"(el, t) {
      pane(t, el);
      [...el.children].forEach((row, i) => {
        const at = 160 + i * ROW;
        const [term, value] = row.children;
        const [icon, name] = term.children;
        if (i) rule(t, row, at - 40);
        pop(t, icon, at);
        come(t, name, "translateX(-10px)", at + 40);
        come(t, value, "translateX(16px)", at + 40);
      });
    },
    ".expertise"(el, t) {
      [...el.children].forEach((row, i) => {
        const at = i * ROW;
        const [head, body] = row.children;
        const [icon, name] = head.children;
        rule(t, head, at);
        pop(t, icon, at + 40);
        come(t, name, "translateX(-12px)", at + 60);
        come(t, head, "rotate(-180deg) scale(.3)", at + 100, { pseudo: "::after" }); // dấu cộng, dấu trừ
        if (row.open) lines(t, body, at + 120);
      });
      rule(t, el, el.children.length * ROW, " low");
    },
    ".technologies"(el, t) {
      const [name, logos] = el.children;
      come(t, name, "translateX(-20px)");
      [...logos.children].forEach((item, i) => {
        come(t, item, "translateX(-12px)", 80 + i * LOGO, { duration: 700 });
        pop(t, item.firstElementChild, 80 + i * LOGO);
      });
    },
    ".contact-line"(el, t) {
      const [icon, text, copy] = el.children;
      pop(t, icon, 0);
      come(t, text, "translateX(-12px)", 40);
      if (copy) come(t, copy, "translateX(-12px) scale(.9)", 160);
    },
    ".profiles"(el, t) {
      [...el.children].forEach((button, i) => come(t, button, "translateY(22px) scale(.94)", i * ROW));
    },
    "#contact-form"(el, t) {
      const [glass, ...parts] = el.children;
      pane(t, glass);
      parts.forEach((part, i) => come(t, part, "translateY(24px)", 160 + i * ROW));
    },
  };

  const scenes = new Map(); // khối → màn diễn của nó
  const turn = new Map(); // mục → lúc khối kế tiếp của mục đó được bắt đầu
  const running = new Map(); // khối đang diễn → hàm dừng ngang

  /* ---------- tách chữ ---------- */
  // Mỗi dòng đang thấy (hoặc mỗi từ) thành một mảnh. Trả về mảng các dòng, mỗi dòng là mảng các mảnh: chữ đậm, chữ nghiêng nằm
  // giữa dòng là mảnh riêng. boxed: mảnh nằm trong một ô cắt (.fx-box) để trồi lên từ sau mép.
  function split(el, byWord, boxed, undo) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode);
    const range = document.createRange();
    const middles = []; // giữa của từng dòng
    // Đo hết trước rồi mới sửa, để trình duyệt chỉ phải tính bố cục một lần.
    const cuts = nodes.map((node) => {
      const out = [];
      for (const { 0: word, index } of node.data.matchAll(byWord ? /\S+/g : /[^\s-]+-*|-+/g)) {
        range.setStart(node, index);
        range.setEnd(node, index + word.length);
        const box = range.getClientRects()[0];
        if (!box) continue;
        const middle = box.top + box.height / 2;
        let line = middles.findIndex((m) => Math.abs(m - middle) < box.height / 2);
        if (line < 0) line = middles.push(middle) - 1;
        const last = out.at(-1);
        if (!byWord && last?.line === line) last.end = index + word.length;
        else out.push({ line, start: index, end: index + word.length, left: box.left });
      }
      return out;
    });
    const lines = middles.map(() => []);
    const places = [];
    let row = 0;
    nodes.forEach((node, i) => {
      const put = [];
      let at = 0;
      for (const { line, start, end, left } of cuts[i]) {
        if (start > at) put.push(document.createTextNode(node.data.slice(at, start)));
        if (line !== row) put.push(document.createElement("br")); // giữ đúng chỗ xuống dòng, không thì Safari dồn từ lẻ lên dòng trên
        row = line;
        const piece = document.createElement("span");
        piece.className = "fx-piece";
        piece.textContent = node.data.slice(start, end);
        lines[line].push(piece);
        const box = boxed ? document.createElement("span") : piece;
        if (boxed) {
          box.className = "fx-box";
          box.append(piece);
        }
        put.push(box);
        places.push([box, left]);
        at = end;
      }
      if (at < node.data.length) put.push(document.createTextNode(node.data.slice(at)));
      node.replaceWith(...put);
      // Đổi ngôn ngữ giữa chừng thì main.js đã thay chữ mới, không ghép chữ cũ vào nữa.
      undo.push(() => {
        if (!put[0].isConnected) return;
        put[0].before(node);
        put.forEach((n) => n.remove());
      });
    });
    // Tách rời thì khoảng cách giữa hai từ lệch chừng nửa điểm ảnh: bù lại để lúc ghép không thấy nhích.
    // Chỉ Chrome và Edge (có userAgentData): Safari làm tròn số đo của chữ nên bù theo đó lại thành lệch.
    if (navigator.userAgentData) {
      places
        .map(([box, left]) => [box, left - box.getBoundingClientRect().left])
        .filter(([, off]) => Math.abs(off) > 0.05)
        .forEach(([box, off]) => (box.style.cssText = `position:relative;left:${off}px`));
    }
    return lines;
  }

  /* ---------- diễn một khối ---------- */
  function play(el) {
    const anims = [];
    const undo = []; // những thứ phải trả lại lúc diễn xong
    scenes.get(el)(el, {
      phone: innerWidth <= 740,
      play(target, frames, { pseudo = null, ...timing }) {
        anims.push(target.animate(frames, { duration: 900, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "backwards", pseudoElement: pseudo, ...timing }));
      },
      lines: (node, boxed = false) => split(node, false, boxed, undo),
      words: (node) => split(node, true, true, undo).flat(),
      add(parent, className) {
        const node = document.createElement("i");
        node.className = className;
        node.ariaHidden = "true";
        parent.append(node);
        undo.push(() => node.remove());
        return node;
      },
    });
    el.classList.remove("unseen");
    const tidy = () => {
      undo.splice(0).forEach((f) => f());
      if (running.get(el) === stop) running.delete(el);
    };
    const stop = () => {
      anims.forEach((a) => a.cancel());
      tidy();
    };
    running.set(el, stop);
    Promise.allSettled(anims.map((a) => a.finished)).then(tidy);
    return anims;
  }

  /* ---------- khối nào tới lượt ---------- */
  const inOrder = (a, b) => a.top - b.top || a.left - b.left;

  const observer = new IntersectionObserver((entries) => {
    const now = performance.now();
    const came = entries.filter((entry) => entry.isIntersecting);
    came.sort((a, b) => inOrder(a.boundingClientRect, b.boundingClientRect));
    for (const { target } of came) {
      observer.unobserve(target);
      const section = target.closest("section");
      const at = Math.max(now + WAIT, turn.get(section) ?? 0); // mỗi mục xếp hàng riêng: bấm menu lướt qua mục khác không phải chờ mục đó
      turn.set(section, at + GAP);
      setTimeout(begin, at - now, target);
    }
  }, { rootMargin: "100000px 0px 0px" }); // nới hẳn lên trên: khối bị nhảy qua cũng tính là đã tới

  function begin(el) {
    const { top, bottom } = el.getBoundingClientRect();
    if (bottom <= 0) el.classList.remove("unseen"); // đã bị cuộn qua mất, khỏi diễn
    else if (top >= innerHeight) observer.observe(el); // cuộn ngược lên trước khi tới lượt: để lần sau
    else play(el);
  }

  // Cho warm.js: đứng hình các khối nằm trong part ở đúng thời điểm ms kể từ lúc chúng ló vào. Không có ms: dọn sạch, về như lúc diễn xong.
  window.Reveal = {
    get busy() { return running.size > 0; }, // cho stars.js: đang có khối bay vào
    still(part, ms) {
      const mine = [...scenes.keys()].filter((el) => part.contains(el));
      mine.forEach((el) => running.get(el)?.());
      if (ms === undefined) return;
      const seen = mine.map((el) => ({ el, box: el.getBoundingClientRect() })).filter(({ box }) => box.top < innerHeight && box.bottom > 0);
      seen.sort((a, b) => inOrder(a.box, b.box));
      seen.forEach(({ el }, i) => {
        play(el).forEach((a) => {
          a.pause();
          a.currentTime = ms - WAIT - i * GAP;
        });
      });
    },
  };

  // Chờ warm.js nhân bản xong các mục: bản sao cũng phải có màn diễn, mà không được chép nhầm lúc khối đang bị giấu.
  document.addEventListener("DOMContentLoaded", () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const [selector, scene] of Object.entries(SCENES)) document.querySelectorAll(selector).forEach((el) => scenes.set(el, scene));
    // Chỉ giấu những khối còn nằm dưới màn hình: tải lại giữa trang thì phần đang xem không bị chớp.
    const below = [...scenes.keys()].filter((el) => el.getBoundingClientRect().top > innerHeight);
    below.forEach((el) => {
      el.classList.add("unseen");
      observer.observe(el);
    });
  });
})();
