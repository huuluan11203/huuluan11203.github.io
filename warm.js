// Vẽ nháp: lần đầu gặp một kiểu nội dung (kính khúc xạ, logo, bóng chữ, mảnh chữ đang mờ dần...) card đồ hoạ phải dừng lại
// chuẩn bị, mỗi lần chừng 20 đến 100ms, và mấy lần đó dồn hết vào lượt cuộn đầu tiên. File này diễn thử cả ba mục một lượt,
// gần như trong suốt, lúc màn mở đầu đã xong và chưa ai đụng gì, nên tới khi cuộn thì mọi thứ đã sẵn. Rồi tới đầu trang lúc rê chuột vào nút
// và lúc sang nền sáng: lần đầu rê chuột, bấm nút sáng/tối hay đổi ngôn ngữ cũng khựng hơn 0,1 giây như vậy.
// Phải đứng ngay trước liquid-glass.js: file đó chỉ dựng kính cho những phần tử đã có lúc nó chạy.
(function () {
  "use strict";

  // ---------------- Tuỳ chỉnh ----------------
  const SEE = 0.0025; // độ đậm của bản nháp: lệch tối đa 1/255 nên không thấy được, dưới 0.002 thì trình duyệt bỏ qua không vẽ
  const CALM = 2500; // có thao tác thì dừng ngay, yên chừng này (ms) mới vẽ tiếp: đủ để cuộn xong và hiệu ứng xuất hiện diễn xong
  // Từng món một cho mỗi lần khựng được ngắn. Món có kính để sau, chờ kính dựng xong.
  const PARTS = ["#about .split > div", ".technologies", ".profile", "#contact form", "#contact .split > div", "#skills .split"];
  const MOMENTS = [200, 400, 650, 900, 1300]; // Reveal.still (reveal.js) đứng hình hiệu ứng xuất hiện ở những thời điểm này (ms)
  // Dáng của nút lúc rê chuột (effects.css): sáng lên, dải màu trong chữ, bóng sáng chung quanh.
  const HOVER = { filter: "brightness(1.08)", color: "transparent", textShadow: "none", backgroundSize: "100% 100%", boxShadow: "inset 0 1px 1px #fff4, 0 0 18px #fff6, 0 0 44px #fff3" };
  // -------------------------------------------

  // Chỉ Chromium có kính khúc xạ. Điện thoại thì thôi: aurora.js thấy khung hình chậm sẽ tưởng máy yếu mà bỏ nền động.
  if (!navigator.userAgentData || matchMedia("(pointer: coarse)").matches) return;

  const stage = document.createElement("div");
  stage.inert = true;
  stage.ariaHidden = "true";
  // Nằm trên cùng: xen vào giữa thì trình duyệt phải chia lại lớp cho những thứ nằm trên nó.
  stage.style.cssText = "position:fixed;inset:0;z-index:999;pointer-events:none;visibility:hidden;will-change:opacity;display:none";
  for (const section of document.querySelectorAll("#about, #skills, #contact")) {
    const copy = section.cloneNode(true);
    copy.style.cssText = "position:absolute;inset:0 0 auto;will-change:transform";
    stage.append(copy);
  }
  const parts = PARTS.flatMap((selector) => [...stage.querySelectorAll(selector)]);
  stage.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  // Tấm lớn thì bỏ lớp nền: trình duyệt coi ảnh vệt sáng trên đó là nội dung lớn nhất của trang, điểm LCP (Lighthouse) tụt oan.
  // Không mất gì, các nút kính nhỏ cũng vẽ đúng những lớp nền ấy.
  stage.querySelectorAll(".glass:not(a, button)").forEach((el) => (el.style.background = "none"));
  // Đầu trang: giữ nguyên id, vì mấy nút trên cùng được tô theo id. Ảnh thì đang hiện sẵn trên trang, không cần.
  const top = document.querySelector("#home").cloneNode(true);
  top.style.cssText = "position:absolute;inset:0 0 auto;will-change:transform";
  top.querySelector("picture").remove();
  top.prepend(document.querySelector("header").cloneNode(true));
  const name = top.querySelector("h1");
  const layer = document.createElement("div"); // tên có lúc nằm trong một lớp riêng: khi cuộn, khi theme.js chẻ đôi nó
  layer.style.cssText = "will-change:transform;scale:.7"; // thu nhỏ: bằng cỡ tên thật thì trình duyệt coi nó là nội dung lớn nhất của trang, LCP tụt oan
  name.replaceWith(layer);
  layer.append(name);
  // chữ đang mờ dần trong khung bo góc, như các món trong thẻ hồ sơ lúc xuất hiện
  top.querySelectorAll(".button > *").forEach((el) => (el.style.cssText = "will-change:transform;opacity:.9"));
  stage.append(top);
  document.body.append(stage);

  let calmAt = 0;
  const busy = () => performance.now() < calmAt;
  const using = new AbortController();
  for (const type of ["scroll", "wheel", "pointerdown", "keydown", "resize", "visibilitychange"]) {
    addEventListener(type, () => {
      calmAt = performance.now() + CALM;
      stage.style.display = "none";
    }, { passive: true, signal: using.signal });
  }

  const frame = () => new Promise(requestAnimationFrame);
  const raw = ".glass:not(.is-refract, .is-glass-nested)"; // kính chưa dựng xong

  async function drawTop() {
    const hold = async (ms) => {
      for (const end = performance.now() + ms; performance.now() < end && !busy(); ) await frame();
    };
    window.warming = true;
    top.style.visibility = "visible";
    stage.style.opacity = 0; // tên to, cũng bị tính vào LCP: bày xong lúc trong suốt hẳn rồi mới cho hiện
    await hold(100);
    stage.style.opacity = SEE;
    await frame();
    top.querySelectorAll(".button, #language").forEach((button) => Object.assign(button.style, HOVER));
    await hold(800); // dải màu trong chữ trễ 0,3 giây mới hiện, rồi còn chờ card đồ hoạ
    top.dataset.theme = "light";
    await hold(300);
    top.style.visibility = "";
    window.warming = false;
    return !busy();
  }

  // Trả về false nếu bị ngắt giữa chừng.
  async function draw(part) {
    window.warming = true; // aurora.js: khung hình chậm lúc này không phải do máy yếu
    const section = part.closest("section");
    section.style.transform = "none";
    const { top, height } = part.getBoundingClientRect();
    const put = (y) => (section.style.transform = `translateY(${Math.round(y - top)}px)`);
    put(90);
    for (const late = performance.now() + 500; (part.matches(raw) || part.querySelector(raw)) && performance.now() < late; ) await frame();
    part.style.visibility = "visible";
    // Bị mép dưới màn hình cắt ngang là một cách vẽ khác, nên lần thì nằm trọn, lần thì thò ra. Chỉ thò một chút: xa quá thì
    // liquid-glass.js tắt khúc xạ.
    const low = innerHeight - height + Math.min(60, height / 2);
    // Mỗi tư thế một khung hình. Hai lần cuối không có thời điểm: đứng yên, như lúc đã diễn xong. Lúc đó chữ liền thành đoạn, cũng
    // đủ lớn để bị tính vào LCP, nên bày xong lúc trong suốt hẳn rồi khung hình sau mới cho hiện.
    for (const [i, moment] of [...MOMENTS, undefined, undefined].entries()) {
      put(i % 2 ? 90 : low);
      window.Reveal?.still(part, moment);
      stage.style.opacity = moment ? SEE : 0;
      await frame();
      if (!moment) {
        stage.style.opacity = SEE;
        await frame();
      }
      if (busy()) break;
    }
    window.Reveal?.still(part);
    part.style.visibility = "";
    window.warming = false;
    return !busy();
  }

  async function run() {
    for (const step of [...parts.map((part) => () => draw(part)), drawTop]) {
      do {
        while (busy()) await new Promise((done) => setTimeout(done, calmAt - performance.now()));
        await new Promise((done) => requestIdleCallback(done));
        stage.style.display = "";
      } while (!(await step()));
    }
  }

  function clear() {
    window.warming = false;
    using.abort();
    // Bộ lọc kính của bản sao cũng bỏ: liquid-glass.js đánh số lg-1, lg-2... theo thứ tự trong trang, bản sao đứng cuối.
    const real = document.querySelectorAll(".glass").length - stage.querySelectorAll(".glass").length;
    document.querySelectorAll('filter[id^="lg-"]').forEach((el) => el.id.slice(3) > real && el.remove());
    stage.remove();
  }

  // load: logo tải xong mới vẽ được.
  const opened = document.querySelector("#home h1").getAnimations().map((a) => a.finished);
  Promise.allSettled([...opened, new Promise((done) => addEventListener("load", done, { once: true }))]).then(run).finally(clear);
})();
