// The "set" the demo is filmed on: a branded 1920x1080 backdrop holding the
// real app inside a phone frame, plus the side panel, captions and title
// cards. Served same-origin via route interception so the app's SameSite=Lax
// session cookie still flows into the iframe.
import fs from "node:fs/promises";
import path from "node:path";

const FONTS = {
  fraunces: "node_modules/@fontsource/fraunces/files/fraunces-latin-700-normal.woff2",
  inter400: "node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2",
  inter600: "node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2",
  inter700: "node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2",
};

async function fontFace(family, weight, file) {
  const b64 = (await fs.readFile(path.resolve(file))).toString("base64");
  return `@font-face{font-family:"${family}";font-weight:${weight};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
}

export async function stageHtml(appOrigin) {
  const faces = [
    await fontFace("Fraunces", 700, FONTS.fraunces),
    await fontFace("Inter", 400, FONTS.inter400),
    await fontFace("Inter", 600, FONTS.inter600),
    await fontFace("Inter", 700, FONTS.inter700),
  ].join("");

  return `<!doctype html><html><head><meta charset="utf-8"><style>
${faces}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;overflow:hidden;background:#0d211b}
body{font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}

/* ---------- backdrop ---------- */
#bg{position:fixed;inset:0;background:
  radial-gradient(1200px 900px at 18% 30%, #2d6a54 0%, transparent 60%),
  radial-gradient(900px 800px at 88% 78%, #1b4b3c 0%, transparent 62%),
  linear-gradient(142deg,#102b23 0%,#17332b 48%,#0c1f19 100%)}
#grain{position:fixed;inset:0;opacity:.055;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/></filter><rect width='180' height='180' filter='url(%23n)'/></svg>")}
#vign{position:fixed;inset:0;background:radial-gradient(70% 60% at 50% 45%,transparent 40%,rgba(0,0,0,.42) 100%)}

/* ---------- brand bar ---------- */
#brand{position:fixed;top:44px;left:84px;right:84px;display:flex;align-items:center;
  justify-content:space-between;z-index:40;opacity:0;transition:opacity .5s ease}
#brand.on{opacity:1}
#mark{display:flex;align-items:center;gap:14px}
#dot{width:13px;height:13px;border-radius:50%;background:#d8b85c;box-shadow:0 0 18px rgba(216,184,92,.75)}
#wordmark{font-family:Fraunces,Georgia,serif;font-size:27px;letter-spacing:.18em;color:#f8f5ee}
#tagline{font-size:16px;letter-spacing:.14em;text-transform:uppercase;color:rgba(248,245,238,.46)}

/* ---------- phone ---------- */
#stageRow{position:fixed;inset:0;display:flex;align-items:center;gap:92px;padding:0 96px}
#phoneWrap{flex:0 0 auto;transform-origin:center center;
  transition:transform 1.15s cubic-bezier(.22,.8,.26,1);will-change:transform}
#phone{position:relative;width:402px;height:872px;border-radius:56px;background:
  linear-gradient(155deg,#3a3a3c,#131314 42%,#2a2a2c);padding:11px;
  box-shadow:0 60px 120px -24px rgba(0,0,0,.72),0 0 0 1px rgba(255,255,255,.09),
             0 0 90px -20px rgba(216,184,92,.16)}
#screen{position:relative;width:380px;height:850px;border-radius:46px;overflow:hidden;background:#f8f5ee}
#app{width:380px;height:850px;border:0;display:block}
#island{position:absolute;top:13px;left:50%;transform:translateX(-50%);width:104px;height:28px;
  border-radius:16px;background:#0b0b0c;z-index:5;pointer-events:none;opacity:.92}
#glare{position:absolute;inset:0;border-radius:46px;pointer-events:none;z-index:4;
  background:linear-gradient(118deg,rgba(255,255,255,.16) 0%,transparent 26%,transparent 76%,rgba(255,255,255,.05) 100%)}

/* ---------- side panel ---------- */
#panel{flex:1 1 auto;max-width:860px;color:#f8f5ee;opacity:0;transform:translateY(16px);
  transition:opacity .55s ease,transform .55s cubic-bezier(.22,.8,.26,1)}
#panel.on{opacity:1;transform:none}
#section{display:inline-flex;align-items:center;gap:11px;font-size:17px;letter-spacing:.17em;
  text-transform:uppercase;color:#d8b85c;margin-bottom:26px}
#section::before{content:"";width:34px;height:2px;background:#d8b85c;opacity:.75}
#headline{font-family:Fraunces,Georgia,serif;font-size:62px;line-height:1.1;margin-bottom:24px;
  letter-spacing:-.015em}
#body{font-size:27px;line-height:1.55;color:rgba(248,245,238,.78);max-width:760px}
#stats{display:flex;flex-wrap:wrap;gap:18px;margin-top:40px}
#stats.grid2{max-width:620px}   /* four cards read better as a 2x2 block */
.stat{background:rgba(248,245,238,.075);border:1px solid rgba(248,245,238,.14);
  border-radius:20px;padding:22px 28px;min-width:200px;backdrop-filter:blur(7px);
  opacity:0;transform:translateY(14px) scale(.97);
  transition:opacity .5s ease,transform .5s cubic-bezier(.22,.8,.26,1)}
.stat.on{opacity:1;transform:none}
.sv{font-family:Fraunces,Georgia,serif;font-size:44px;color:#d8b85c;line-height:1;margin-bottom:9px}
.sl{font-size:17px;color:rgba(248,245,238,.66);line-height:1.35;max-width:240px}
#source{margin-top:28px;font-size:15px;color:rgba(248,245,238,.4);letter-spacing:.03em}

/* ---------- caption ----------
   Sits in the right-hand column so it never collides with the phone, and
   above the title card (z-index) so the opening and closing lines stay
   subtitled too. */
#cap{position:fixed;left:592px;right:84px;bottom:46px;transform:translateY(10px);z-index:95;
  background:rgba(8,20,16,.84);border:1px solid rgba(248,245,238,.1);
  color:#f8f5ee;padding:17px 34px;border-radius:15px;font-size:25px;line-height:1.4;
  text-align:center;backdrop-filter:blur(10px);opacity:0;transition:opacity .35s ease,transform .35s ease}
#cap.center{left:300px;right:300px}
#cap.on{opacity:1;transform:none}

/* ---------- progress ---------- */
#prog{position:fixed;left:0;bottom:0;height:4px;width:0;z-index:70;
  background:linear-gradient(90deg,#d8b85c,#f0d58a);transition:width .6s linear;opacity:.85}

/* ---------- title card ---------- */
#title{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;
  align-items:center;justify-content:center;gap:0;opacity:0;pointer-events:none;
  background:radial-gradient(1000px 700px at 50% 42%,#2d6a54 0%,transparent 62%),
             linear-gradient(150deg,#102b23,#17332b 52%,#0b1d17);
  transition:opacity .8s ease}
#title.on{opacity:1}
#tEyebrow{font-size:19px;letter-spacing:.3em;text-transform:uppercase;color:rgba(248,245,238,.5);margin-bottom:34px}
#tTitle{font-family:Fraunces,Georgia,serif;font-size:152px;letter-spacing:.09em;color:#f8f5ee;line-height:1}
#tRule{width:0;height:2px;background:#d8b85c;margin:36px 0;transition:width 1.3s cubic-bezier(.22,.8,.26,1)}
#title.on #tRule{width:330px}
#tSub{font-family:Fraunces,Georgia,serif;font-size:40px;font-style:normal;color:#d8b85c;letter-spacing:.02em}
#tTitle,#tEyebrow,#tSub{opacity:0;transform:translateY(20px);
  transition:opacity .9s ease,transform .9s cubic-bezier(.22,.8,.26,1)}
#title.on #tEyebrow{opacity:1;transform:none;transition-delay:.15s}
#title.on #tTitle{opacity:1;transform:none;transition-delay:.3s}
#title.on #tSub{opacity:1;transform:none;transition-delay:.6s}

/* ---------- tap ripple ---------- */
.ripple{position:fixed;z-index:80;width:74px;height:74px;margin:-37px 0 0 -37px;border-radius:50%;
  border:3px solid rgba(216,184,92,.95);background:rgba(216,184,92,.2);pointer-events:none;
  animation:rip .72s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes rip{0%{transform:scale(.25);opacity:0}28%{opacity:1}100%{transform:scale(1.45);opacity:0}}
</style></head><body>
<div id="bg"></div><div id="grain"></div><div id="vign"></div>

<div id="brand"><div id="mark"><div id="dot"></div><div id="wordmark">HISAARA</div></div>
<div id="tagline">Every Promise, Remembered.</div></div>

<div id="stageRow">
  <div id="phoneWrap"><div id="phone"><div id="screen">
    <iframe id="app" name="app" src="${appOrigin}/onboarding"></iframe>
    <div id="island"></div><div id="glare"></div>
  </div></div></div>
  <div id="panel">
    <div id="section"></div><div id="headline"></div><div id="body"></div>
    <div id="stats"></div><div id="source"></div>
  </div>
</div>

<div id="cap"></div><div id="prog"></div>

<div id="title"><div id="tEyebrow"></div><div id="tTitle"></div>
  <div id="tRule"></div><div id="tSub"></div></div>

<script>
const $ = (id) => document.getElementById(id);
window.__stage = {
  brand(on){ $("brand").classList.toggle("on", !!on); },

  async setBeat(b){
    const p = $("panel");
    p.classList.remove("on");
    await new Promise(r => setTimeout(r, 260));
    $("section").textContent = b.section || "";
    $("section").style.display = b.section ? "inline-flex" : "none";
    $("headline").textContent = b.headline || "";
    $("body").textContent = b.body || "";
    $("source").textContent = b.source || "";
    const st = $("stats");
    st.innerHTML = "";
    st.classList.toggle("grid2", (b.stats || []).length === 4);
    (b.stats || []).forEach(s => {
      const d = document.createElement("div");
      d.className = "stat";
      d.innerHTML = '<div class="sv"></div><div class="sl"></div>';
      d.querySelector(".sv").textContent = s.value;
      d.querySelector(".sl").textContent = s.label;
      st.appendChild(d);
    });
    p.classList.add("on");
  },

  // Called once the app has actually produced the numbers, so the stat cards
  // land as confirmation of what just happened on the phone.
  revealStats(){
    [...$("stats").children].forEach((c, i) =>
      setTimeout(() => c.classList.add("on"), i * 130));
  },

  caption(text, centered){
    const c = $("cap");
    if (!text) { c.classList.remove("on"); return; }
    c.textContent = text;
    c.classList.toggle("center", !!centered);
    c.classList.add("on");
  },

  zoom(z){
    $("phoneWrap").style.transform = z
      ? \`scale(\${z.scale}) translate(\${z.x || 0}px, \${z.y || 0}px)\`
      : "none";
  },

  progress(frac){ $("prog").style.width = (frac * 100).toFixed(2) + "%"; },

  async title(t){
    $("tEyebrow").textContent = t.eyebrow || "";
    $("tTitle").textContent = t.title || "";
    $("tSub").textContent = t.sub || "";
    $("title").classList.add("on");
  },
  hideTitle(){ $("title").classList.remove("on"); },

  ripple(x, y){
    const d = document.createElement("div");
    d.className = "ripple";
    d.style.left = x + "px";
    d.style.top = y + "px";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 760);
  },

  appSrc(url){ $("app").src = url; },
};
</script></body></html>`;
}
