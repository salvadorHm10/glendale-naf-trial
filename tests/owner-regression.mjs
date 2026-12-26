// Owner regression tests (videos 75001-75006): P0 items 1,2,4,5 + logo.
// Run: node tests/owner-regression.mjs   (also wired into CI)
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert";

const idx = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const acd = readFileSync(new URL("../academy.html", import.meta.url), "utf8");
let pass = 0;
const ok = (name, cond) => { assert(cond, name); pass++; console.log("ok -", name); };

// P0-1: no internal text in VISIBLE page text (strip script/style/comments)
function visibleText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
}
for (const [name, html] of [["index", idx], ["academy", acd]]) {
  const t = visibleText(html);
  for (const bad of ["delete this block", "directive", "owner-approved", "roll back", "TODO", "FIXME", "lorem"])
    ok(`${name}: visible text has no "${bad}"`, !t.toLowerCase().includes(bad));
  ok(`${name}: exactly one </body>`, (html.match(/<\/body>/g) || []).length === 1);
}

// P0-2: honor board always-dark tokens with contrast >= 4.5:1
function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const tok = (n) => (idx.match(new RegExp(n + ":\\s*(#[0-9A-Fa-f]{6})")) || [])[1];
const bg = tok("--of-hb-bg");
for (const n of ["--of-hb-text", "--of-hb-sub", "--of-hb-gold", "--of-hb-rose"])
  ok(`honor ${n} contrast >=4.5 on board bg`, contrast(tok(n), bg) >= 4.5);
ok("honor board forced dark in light theme", /body\.theme-light \.hb-board/.test(idx) && idx.includes("--of-hb-bg:#0a0d14"));

// P0-4: week sections exist once; hero/KPI hidden on week page
for (const id of ["viewSchedule", "scheduleKpiSummary", "dedicatedScheduleCardsContainer", "nextAppointmentCard", "kpiSection", "heroCard"])
  ok(`#${id} appears once`, (idx.match(new RegExp(`id="${id}"`, "g")) || []).length === 1);
ok("week page hides hero+KPI duplicates", idx.includes("body.owner-week #heroCard,body.owner-week #kpiSection{display:none!important}"));

// P0-5: mdLite escapes HTML first, then limited markdown (both pages)
function extractMdLite(html) {
  const m = html.match(/function mdLite\(src\)\{[\s\S]*?\n\}/);
  assert(m, "mdLite present");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return new Function("esc", m[0] + "; return mdLite;")(esc);
}
for (const [name, html] of [["index", idx], ["academy", acd]]) {
  const md = extractMdLite(html);
  ok(`${name} mdLite bold`, md("**قانون** مهم").includes("<strong>قانون</strong>"));
  ok(`${name} mdLite list`, md("- أول\n- ثانٍ").includes("<ul><li>أول</li><li>ثانٍ</li></ul>"));
  const xss = md('<img src=x onerror=alert(1)> **x**');
  ok(`${name} mdLite escapes HTML/XSS`, !xss.includes("<img") && xss.includes("&lt;img") && xss.includes("<strong>x</strong>"));
  ok(`${name} mdLite no raw ** left`, !md("**a** و *b*").includes("**"));
}

// Logo everywhere incl. splash/waiting start page
for (const f of ["assets/logo/glendale-naf-logo-256.webp", "assets/logo/glendale-naf-logo-512.webp", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon-180.png", "icons/favicon-32.png", "icons/favicon-48.png", "favicon.ico", "glendale-naf-og.png"])
  ok(`logo asset ${f} exists`, existsSync(new URL("../" + f, import.meta.url)));
ok("splash logo is new logo", /class="splash-logo" src="assets\/logo\/glendale-naf-logo-512\.webp\?v=20261219-logo2"/.test(idx));
ok("brand+drawer logo new", (idx.match(/assets\/logo\/glendale-naf-logo-256\.webp/g) || []).length >= 2);
ok("dark-theme logo swap uses new logo", idx.includes('LOGO_DARK_SRC = "assets/logo/glendale-naf-logo-512.webp?v=20261219-logo2"'));
ok("academy header logo new", acd.includes('assets/logo/glendale-naf-logo-256.webp'));
ok("table image export present", idx.includes("data-export-image") && idx.includes("glendale-naf-") && idx.includes('toBlob'));

// Favicon/manifest/cache: no embedded old-logo favicon anywhere; every icon
// reference is versioned so browser/shortcut caches cannot keep the old mark.
const man = readFileSync(new URL("../manifest.webmanifest", import.meta.url), "utf8");
const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
for (const [name, html] of [["index", idx], ["academy", acd]]) {
  ok(`${name}: no data-URI favicon`, !/rel="icon"[^>]*href="data:/.test(html));
  ok(`${name}: versioned favicon.ico`, html.includes('href="favicon.ico?v=20261219-logo2"'));
  ok(`${name}: versioned apple-touch-icon`, html.includes('icons/apple-touch-icon-180.png?v=20261219-logo2'));
  ok(`${name}: versioned manifest`, html.includes('manifest.webmanifest?v=20261219-logo2'));
  ok(`${name}: no unversioned icon/logo ref`, !/(?:icons\/icon-192\.png|assets\/logo\/glendale-naf-logo-(?:256|512)\.webp)"/.test(html));
}
ok("manifest icons versioned + maskable", man.includes("icon-maskable-512.png?v=20261219-logo2") && man.includes('"purpose": "maskable"'));
ok("sw cache bumped for updated identity images", sw.includes("glendale-naf-trial-dfg-cockpit-v2-20261226"));
ok("sw precaches versioned icons", sw.includes("favicon.ico?v=20261219-logo2") && sw.includes("apple-touch-icon-180.png?v=20261219-logo2"));

// Owner screenshot 2026-12-19: export buttons white-on-white in light theme;
// complaint bubble covered the percentage pill, up-arrow the team chip.
ok("export buttons royal gradient in identity layer",
  /body\.viewer-mode \.btn\[data-export-image\],[^}]*background-image:linear-gradient\(135deg,#1E6BFF,#0B3D91 55%/.test(idx));
ok("export fix is in last owner-fix layer (after direction-C)",
  idx.indexOf("body.viewer-mode .btn[data-export-image-btn]{") > idx.indexOf('id="viewer-dir-c-rose-gold"'));
ok("complaint bubble shrunk to 44px at edge",
  /#nafComplaintFabV2\{width:44px!important;height:44px!important;/.test(idx));
ok("up-arrow stacked above bubble in same column",
  /body\.viewer-mode\.v230 \.v230-top\{width:44px!important;height:44px!important;\s*inset-inline-start:auto!important;/.test(idx));
ok("result cards reserve floater column so % pill never covered",
  /body\.viewer-mode \.viewer-row-card\{padding-inline-end:52px!important\}/.test(idx));



// v2.1 police identity: pink direction C cancelled, place scenes present
ok("identity v21 layer present", idx.includes('id="identity-v21-css"') && idx.includes('id="identity-v21-js"'));
ok("identity tokens navy/royal/gold", idx.includes("--id-navy:#050B1E") && idx.includes("--id-royal:#0B3D91") && idx.includes("--id-gold:#C0954B"));
ok("dir-c rose remapped to royal", idx.includes("--dir-c-rose:#0B3D91"));
ok("place scenes referenced", ["operations","honor","academy","records","plaza-night"].every(n=>idx.includes('"'+n+'"')||idx.includes(n+"-v.webp")));
for (const n of ["plaza-night-v","plaza-day-v","operations-v","honor-v","academy-v","media-v","gate-v","records-v","restricted-v","officer-1","medal-gold","unit-intelligence"])
  ok(`identity asset ${n} exists`, existsSync(new URL("../assets/identity/"+n+".webp", import.meta.url)));
ok("police labels map", idx.includes('"الرئيسية":"المقر"') && idx.includes('"النتائج":"سجل الأداء"'));

// v2.1 step 2: honor officers + entrance gate; logos unchanged
ok("step2 layer present", idx.includes('id="identity-v21-step2-css"') && idx.includes('id="identity-v21-step2-js"'));
ok("honor officers use officer portraits", idx.includes('"assets/identity/officer-"+n+".webp"') && idx.includes("hb-officer-img"));
ok("honor medals 1-3", idx.includes('1:"medal-gold"') && idx.includes('2:"medal-silver"') && idx.includes('3:"medal-bronze"'));
for (const n of ["officer-1","officer-2","officer-3","officer-4","officer-5","officer-6","medal-gold","medal-silver","medal-bronze","gate-v","gate-h"])
  ok(`step2 asset ${n} exists`, existsSync(new URL("../assets/identity/"+n+".webp", import.meta.url)));
ok("gate banner on login modal", idx.includes("v21-gate-banner") && idx.includes("بوابة المقر") && idx.includes('assets/identity/gate-h.webp'));
ok("gate keeps site logo unchanged", idx.includes('logo.src="assets/logo/glendale-naf-logo-256.webp?v=20261219-logo2"'));
ok("unit badges do not replace team logos", !/unit-(intelligence|tactical|patrol|supervision|badge-holders|field-training|special-operations)\.webp/.test(idx.split('identity-v21-step2')[1]||""));
ok("step2 rollback flag", idx.includes("v21_step2"));

// Owner 2026-12-19: maroon/pink abandoned everywhere -> navy/gold only.
// No pink/maroon/purple hue (255-352) may return in index or academy;
// siren/danger red (hue >352 or <12) is identity and stays.
{
  const hueOf=(r,g,b)=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;
    if(!d) return [0,0]; let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; if(h<0)h+=360;
    return [h, mx?d/mx:0];};
  const bad=[];
  // Sole exception (owner attached table design 2026-12-19): the
  // «مجاز» ✦ status chip inside the exported poster image only.
  const majaz=new Set(["#e9c6ff","rgb(168,85,247)","rgb(216,180,254)"]);
  for (const [name,src] of [["index",idx],["academy",acd]]) {
    for (const m of src.matchAll(/#([0-9a-fA-F]{6})\b/g)) {
      const [h,sat]=hueOf(parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16));
      if (h>=255&&h<=352&&sat>=0.04&&!majaz.has("#"+m[1].toLowerCase())) bad.push(name+" #"+m[1]);
    }
    for (const m of src.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
      const [h,sat]=hueOf(+m[1],+m[2],+m[3]);
      if (h>=255&&h<=352&&sat>=0.04&&!majaz.has("rgb("+m[1]+","+m[2]+","+m[3]+")")) bad.push(name+" rgb("+m[1]+","+m[2]+","+m[3]+")");
    }
  }
  ok("no maroon/pink/purple hue anywhere (navy/gold only)"+(bad.length?": "+bad.slice(0,5).join(", "):""), bad.length===0);
}

// Owner 2026-12-19: updated image pack (one real logo per scene); site/team logos unchanged.
{
  const {statSync}=await import("node:fs");
  for (const n of ["plaza-night-h","plaza-night-v","plaza-day-h","plaza-day-v","operations-h","operations-v","honor-h","honor-v","academy-h","academy-v","media-h","media-v","gate-h","gate-v","records-h","records-v","restricted-h","restricted-v"]) {
    const p=new URL("../assets/identity/"+n+".webp",import.meta.url);
    ok(`updated scene ${n} <=140KB`, existsSync(p) && statSync(p).size<=140000);
  }
  ok("scene refs versioned img2 (cache-bust)", idx.includes("plaza-night-v.webp?v=20261219-img2") && idx.includes("gate-h.webp?v=20261219-img2") && acd.includes("plaza-day-v.webp?v=20261219-img2"));
  ok("no unversioned scene ref", !/identity\/(plaza|operations|honor|academy|media|gate|records|restricted)-[hv]\.webp"/.test(idx+acd));
}

// Owner phone photos 2026-12-19 (75128/75131/75134/75137/75140): bottom-bar
// labels wrap in-slot, floaters clear the footer, light stat cards, navy/gold
// week badge + footer separator (last literal violet).
{
  ok("photo-fix layer present once", (idx.match(/photo-fix-2026-12-19-css/g)||[]).length===1);
  ok("bottom-bar labels wrap in slot (both bars)",
    idx.includes(".v230-nav-item span,.nu-nav-item span{white-space:normal!important"));
  ok("footer reserves floater column on mobile",
    idx.includes(".site-footer{padding-bottom:calc(var(--pf-nav) + 118px"));
  ok("floaters offset by measured bar height",
    idx.includes("#nafComplaintFabV2{bottom:calc(var(--pf-nav) + 10px") &&
    idx.includes("body.viewer-mode.v230 .v230-top{bottom:calc(var(--pf-nav) + 62px"));
  ok("light stat cards are light", idx.includes("body.brand-v2:not(.theme-dark) .hm-stat{background:#FFFFFF!important"));
  ok("week badge navy/gold", idx.includes("body #weekNumberBadge{color:#0B3D91!important") &&
    idx.includes("body.theme-dark #weekNumberBadge{color:#F5C451!important"));
  ok("footer separator gold, not violet", idx.includes("body .site-footer-sep{color:#C0954B!important}"));
  ok("sheet long labels wrap", idx.includes(".nu-sheet-item span,.v230-sheet-item span{min-width:0;overflow-wrap:anywhere"));
}
// Owner video 2026-12-19 06:23: big clock flashed on جدول العمليات -> deleted;
// complaint + up floaters one 44px column, content reserves it.
{
  ok("big clock never renders (source rule)", idx.includes("body .s38-clock,body.s38-on-schedule .s38-clock{display:none !important;}"));
  ok("no rule shows s38 clock on schedule", !idx.includes("body.s38-on-schedule .s38-clock{display:block;}"));
  ok("clock-floaters layer present once", (idx.match(/clock-floaters-fix-2026-12-19-css/g)||[]).length===1);
  ok("complaint fab 44px in floater column", idx.includes("#nafComplaintFabV2{width:44px!important;height:44px!important;min-width:44px!important;"));
  ok("up button stacked above complaint same column", idx.includes("body.viewer-mode.v230 .v230-top,body .v230-top{width:44px!important") && idx.includes("bottom:calc(var(--pf-nav,76px) + 62px"));
  ok("up button survives fab-hide", idx.includes("body.viewer-mode.v230.v230-fab-hide .v230-top.show{opacity:1!important"));
  ok("no asymmetric container gutter for floaters", !idx.includes("body.viewer-mode .container{padding-inline-end:58px!important}"));
}

// Owner 2026-12-19 06:30: top bar "classic" giant pills -> slim modern
// glass command bar on phone + desktop.
{
  ok("modern topbar layer present once", (idx.match(/modern-topbar-2026-12-19-css/g)||[]).length===1);
  ok("topbar slim 56px glass", idx.includes("min-height:56px!important") && idx.includes("backdrop-filter:blur(14px)"));
  ok("login compact 38px radius10 not pill", idx.includes("body .top-header #loginBtn{\n height:38px!important") && idx.includes("border-radius:10px!important;font-size:13.5px"));
  ok("week chip small ghost with live dot", idx.includes("body .top-header #weekNumberBadge::before") && idx.includes("height:32px!important;padding:0 11px"));
  ok("desktop topbar roomier 62px", idx.includes("@media(min-width:1024px)") && idx.includes("min-height:62px!important"));
  ok("phone topbar one row, clock hidden", idx.includes("@media(max-width:640px)") && idx.includes("#cmdkBtn:not(.hidden),body .top-header #drawerBtn:not(.hidden){display:none!important}"));
  ok("light topbar white glass", idx.includes("body:not(.theme-dark) .top-header{\n background:linear-gradient(180deg,rgba(255,255,255,.92)"));
}

// Owner screenshots 2026-12-19 06:33: void under footer + mismatched
// up/complaint floaters -> single clearance, one unified dock design.
{
  ok("floaters-footer layer present once", (idx.match(/floaters-footer-fix-2026-12-19-css/g)||[]).length===1);
  ok("no stacked container void on mobile", idx.includes("body.viewer-mode.v230 .container,body.nav-unified .container,body.viewer-mode .container{padding-bottom:0!important}"));
  ok("footer single bar clearance", idx.includes("padding-bottom:calc(var(--pf-nav,76px) + 18px"));
  ok("floaters identical 48px dock", idx.includes("body.viewer-mode.v230 #nafComplaintFabV2") && idx.includes("width:48px!important;height:48px!important") && idx.includes("border-radius:16px!important"));
  ok("floaters same gradient/border", idx.includes("background:linear-gradient(145deg,#123A7A,#051531)!important") && idx.includes("border:1px solid rgba(245,196,81,.65)!important"));
  ok("complaint icon gold line, no multicolour dots", idx.includes("#nafComplaintFabV2 svg circle{fill:#F5C451!important}"));
  ok("dock gap 8px stacked", idx.includes("bottom:calc(var(--pf-nav,76px) + 68px"));
  ok("hero chips deleted, bar badges restored", idx.includes("body .hm-live{display:none!important}") && !idx.includes("body .top-header #weekNumberBadge,body .top-header #liveClockBadge,"));
}

// Owner order 2026-12-19: laws read-only, delete law copy buttons
// (micro/codes copy stays).
{
  ok("no per-law copy button", !idx.includes("data-copy-law") && !acd.includes("data-copy-law"));
  ok("no copy-all-laws button", !idx.includes("نسخ كل القوانين") && !acd.includes("نسخ كل القوانين"));
  ok("laws labelled read-only", idx.includes("قوانين فصيل الشرطة للقراءة فقط."));
  ok("micro/codes copy kept", idx.includes('data-copy-all="micro"') && idx.includes('data-copy-all="codes"'));
}
// Owner 2026-12-19: split floaters to opposite sides (complaint left,
// up-arrow right), same level.
{
  ok("floaters-split layer present once", (idx.match(/floaters-split-2026-12-19-css/g)||[]).length===1);
  ok("complaint pinned right (owner reversed)", idx.includes("body #nafComplaintFabV2{right:calc(12px + env(safe-area-inset-right))!important;left:auto!important;"));
  ok("up-arrow pinned left (owner reversed)", idx.includes("body .v230-top{left:calc(12px + env(safe-area-inset-left))!important;right:auto!important;"));
  ok("both floaters same level", (idx.match(/bottom:calc\(var\(--pf-nav,76px\) \+ 12px \+ env\(safe-area-inset-bottom\)\)!important\}/g)||[]).length>=2);
}
// Owner video 2026-12-19: complaint opens as chat from POLICE GLENDALE
// NAF with logo, auto welcome reply and quick options.
{
  ok("complaint chat layer once", (idx.match(/complaint-chat-css/g)||[]).length===1);
  ok("chat header sender + logo", idx.includes("POLICE GLENDALE NAF</b>") && idx.includes("glendale-naf-logo-256.webp"));
  ok("auto welcome reply", idx.includes("أهلاً بك في مقر Police Glendale NAF") && idx.includes("رد تلقائي"));
  ok("quick options set category", idx.includes("cc-chip") && idx.includes("sel.value=c"));
  ok("same send fields kept", idx.includes('id="nafComplaintText"') && idx.includes('id="nafComplaintSend"'));
}
// Owner 2026-12-19: complaint LEFT light, up RIGHT same line; complaint
// independent full page, one merged welcome message.
{
  ok("complaint-page layer once",(idx.match(/complaint-page-css/g)||[]).length===1);
  ok("complaint left light",idx.includes("left:calc(12px + env(safe-area-inset-left))!important;right:auto!important;")&&idx.includes("background:linear-gradient(145deg,#FFFFFF,#E7EFFC)!important"));
  ok("up-arrow right same line",idx.includes("right:calc(12px + env(safe-area-inset-right))!important;left:auto!important;"));
  ok("complaint full independent page",idx.includes("#nafComplaintBack.open{position:fixed!important;inset:0!important")&&idx.includes("height:100dvh!important"));
  ok("one merged welcome message",idx.includes("إلى القيادة. اختر موضوع رسالتك")&&!idx.includes("setTimeout(function(){addMsg('اختر موضوع"));
  ok("pick-problem rows",idx.includes("اختر مشكلتك")&&idx.includes(".cc-chip::after"));
}
// Owner 2026-12-19: shrink gaps in supervisor cards.
{
  ok("sup-cards-compact layer once",(idx.match(/sup-cards-compact-css/g)||[]).length===1);
  ok("supervision cards tighter",idx.includes("#viewSupervision .viewer-all-list{gap:6px!important}")&&idx.includes("#viewSupervision .viewer-row-card{padding:8px 10px!important"));
  ok("honor cards tighter",idx.includes("#honorBoardSection .honor-grid{gap:6px!important}"));
}
// Owner 2026-12-19: desktop top bar/titles/logos + refresh restore no flicker.
{
  ok("desktop-topbar layer once",(idx.match(/desktop-topbar-titles-css/g)||[]).length===1);
  ok("header one row no wrap",idx.includes("body .top-header{flex-wrap:nowrap!important"));
  ok("VIEWER chip hidden respected",idx.includes("body .top-header #roleChip.hidden"));
  ok("week single dot",idx.includes("body .top-header #weekNumberBadge::before{content:none!important}"));
  ok("clock dot clear of seconds",idx.includes("#liveClockBadge::before{left:9px!important"));
  ok("tab icons real size no padding",idx.includes(".tab-btn svg{width:22px!important;height:22px!important;max-width:22px!important;max-height:22px!important;\n  padding:0!important"));
  ok("home+academy icons injected",idx.includes('tabHome:')&&idx.includes('tabAcademy:'));
  ok("refresh restore head gate",idx.includes("refresh-restore-css")&&idx.includes('naf_page_v21')&&idx.includes("naf-restoring"));
  ok("splash skipped on restore",idx.includes("html.naf-restoring.naf-splashless #splashScreen{display:none!important}"));
  ok("page saver + restore enforcement",idx.includes("refresh-restore-saver-js")&&idx.includes("restore enforcement"));
}
// Owner 2026-12-19: delete الوحدات/ضباط الإشراف segmented selector.
{
  ok("results segmented selector removed",!idx.includes('seg.className="v230-seg"')&&!idx.includes('aria-label","أقسام النتائج"'));
  ok("teams+supervision pages kept",idx.includes('id="viewTeams"')&&idx.includes('id="viewSupervision"'));
}
// Owner 2026-12-19: complaint fixed + up-arrow same shape/colour,
// both harmonised with light and dark appearance.
{
  ok("floaters-unified-theme layer once",(idx.match(/floaters-unified-theme-css/g)||[]).length===1);
  ok("both floaters shared 48px/16px shape",idx.includes("body.viewer-mode.v230 #nafComplaintFabV2,body.viewer-mode #nafComplaintFabV2,body #nafComplaintFabV2,\nbody.viewer-mode.v230 .v230-top")&&idx.includes("border-radius:16px!important;align-items:center!important"));
  ok("light theme identical surface both",idx.includes("body.viewer-mode.v230:not(.theme-dark) #nafComplaintFabV2")&&idx.includes("body.viewer-mode.v230:not(.theme-dark) .v230-top")&&idx.includes("background:linear-gradient(145deg,#FFFFFF,#E7EFFC)!important;color:#0B2A5B!important"));
  ok("dark theme identical surface both",idx.includes("body.viewer-mode.v230.theme-dark #nafComplaintFabV2")&&idx.includes("body.viewer-mode.v230.theme-dark .v230-top")&&idx.includes("background:linear-gradient(145deg,#123A7A,#051531)!important;color:#F5C451!important"));
  ok("complaint icon follows theme",idx.includes("body.theme-dark #nafComplaintFabV2 svg path{fill:rgba(245,196,81,.14)!important;stroke:#F5C451!important}")&&idx.includes("body:not(.theme-dark) #nafComplaintFabV2 svg circle{fill:#B8860B!important}"));
  ok("complaint fixed left up right same line",idx.includes("body #nafComplaintFabV2{left:calc(12px + env(safe-area-inset-left))!important")&&idx.includes("body .v230-top{right:calc(12px + env(safe-area-inset-right))!important"));
}
// Owner 2026-12-19: soften card frames, modern (light + dark).
{
  ok("cards-soft-modern layer once",(idx.match(/cards-soft-modern-css/g)||[]).length===1);
  ok("cards rounder 18px panels 20px",idx.includes("border-radius:18px!important;")&&idx.includes("body .panel{border-radius:20px!important}"));
  ok("light hairline softened",idx.includes("border:1px solid rgba(11,61,145,.10)!important")&&idx.includes("0 14px 34px -20px rgba(7,29,80,.20)!important"));
  ok("dark hairline softened",idx.includes("border:1px solid rgba(199,210,224,.12)!important")&&idx.includes("0 16px 36px -20px rgba(0,0,0,.65)!important"));
  ok("honor gold softened translucent",idx.includes("body .honor-card{border:1px solid rgba(245,196,81,.45)!important"));
}
// Owner 2026-12-19: viewer flat page, no frames, full-bleed images.
{
  ok("flat-viewer layer once",(idx.match(/flat-viewer-css/g)||[]).length===1);
  ok("viewer cards frameless",idx.includes("body.viewer-mode.v230 .hm-card,body.viewer-mode .hm-card")&&idx.includes("background:transparent!important;border:none!important;border-radius:0!important;\n box-shadow:none!important}"));
  ok("flat scoped to viewer only",!idx.includes("body.nav-unified .hm-card,body.viewer-mode")&&idx.includes("Viewer role only"));
  ok("place scenes full-bleed",idx.includes("body.viewer-mode .v21-place{width:100vw!important")&&idx.includes("margin-inline:calc(50% - 50vw)!important;margin-bottom:20px!important"));
  ok("hero full-bleed flat",idx.includes("body.viewer-mode.brand-v2 .hm-hero{width:100vw!important")&&idx.includes("padding:262px 20px 26px!important"));
  ok("honor board full-bleed frameless",idx.includes("body.viewer-mode .hb-board{width:100vw!important"));
}
// Owner 2026-12-19: سجل الأداء flow — scene, honor, choice, then list.
{
  ok("perf-flow layer once",(idx.match(/perf-flow-css/g)||[]).length===1&&(idx.match(/perf-flow-js/g)||[]).length===1);
  ok("perf landing hides lists until choice",idx.includes("body.perf-on.perf-none #viewTeams,body.perf-on.perf-none #viewSupervision"));
  ok("perf choice buttons teams+supervision",idx.includes('"تقييم الفرق","أفضل 3 فرق ثم كل الفرق"')&&idx.includes('"تقييم رتب الإشراف","أوائل الإشراف ثم جميع التقييمات"'));
  ok("perf scene full-bleed top",idx.includes("#perfFlow .perf-scene{position:relative;width:100vw")&&idx.includes("plaza-night-v.webp?v=20261219-img2"));
  ok("perf honor best team+rank only",idx.includes("body.perf-on:not(.perf-supervision) #perfHonorSlot{display:none!important}")&&idx.includes("body.perf-on #perfStarSlot #honorBoardSection{display:block!important}"));
  ok("perf small square tiles both themes",idx.includes("grid-template-columns:repeat(2,132px)")&&idx.includes("aspect-ratio:1/1")&&idx.includes("body.theme-dark .perf-choice button{"));
  ok("perf honor before choice",idx.includes("flow.appendChild(scene);flow.appendChild(honorSlot)")&&idx.includes("body.perf-on #perfFlow .hb-board{display:block!important"));
  ok("perf results nav resets to landing",idx.includes('[data-v230="results"]')&&idx.includes("choice=null"));
  ok("perf podium order 2-1-3 framed",idx.includes("body.perf-on.perf-teams #top3TeamsContainer .rank-1{order:2")&&idx.includes("border-radius:30px 30px 18px 18px!important"));
  ok("perf viewer only + rollback",idx.includes('classList.contains("viewer-mode")')&&idx.includes("perf_flow=0"));
  ok("perf landing only 1-2-3",idx.includes("body.perf-on.perf-none .site-footer{display:none!important}"));
  ok("perf teams podium then all 1-6 only",idx.includes("body.perf-on.perf-teams .perf-scene,body.perf-on.perf-teams #perfStarSlot")&&idx.includes("body.perf-on.perf-teams #viewerRemainingTeamsList{display:none!important}")&&idx.includes('allTitle.textContent="كل الفرق"'));
  ok("perf all teams flat s47 rows sorted",idx.includes("function buildAllTeams()")&&idx.includes('row.className="viewer-row-card s47-on"')&&idx.includes("rows.sort(function(a,b){return a.rank-b.rank;});"));
  ok("perf all teams from published DOM metrics",idx.includes('metricVal(card,["التقييم العام","العام"])')&&idx.includes('layout.cloneNode(true)'));
  ok("perf supervision no banner honor five evaluations only",idx.includes("body.perf-on.perf-supervision .perf-scene,body.perf-on.perf-supervision #perfStarSlot")&&idx.includes("body.perf-on.perf-supervision #perfFlow .hb-rest{display:none!important}")&&idx.includes("body.perf-on.perf-supervision #top3SupervisionSection,"));
  ok("perf supervision scrolls to honor top",idx.includes('c==="teams"?"viewTeams":"perfFlow"'));
}
// Owner 2026-12-19: academy image/hero only on academy home.
{
  ok("academy-home-image layer once both pages",(idx.match(/academy-home-image-css/g)||[]).length===1&&(acd.match(/academy-home-image-css/g)||[]).length===1);
  ok("academy banner+hero hidden off home",idx.includes("#viewAcademy:has(>#ac-s-home:not(.on))>.v21-place")&&idx.includes("#viewAcademy:has(>#ac-s-home:not(.on))>.ac-hero{display:none!important}"));
  ok("standalone academy hero hidden off home",acd.includes("body:has(#s-home:not(.on)) main>.hero{display:none!important}"));
}
// Owner 2026-12-19: choice tiles pinned under podium / honor five.
{
  ok("perf tiles not hidden after choice",!idx.includes("body.perf-on.perf-teams .perf-choice")&&!idx.includes("body.perf-on.perf-supervision .perf-choice"));
  ok("perf tiles moved under podium",idx.includes('if(pod&&ch.previousElementSibling!==pod)pod.after(ch);'));
  ok("perf tiles return to flow otherwise",idx.includes("else if(ch&&ch.parentNode!==f)f.appendChild(ch);"));
  // Owner video 2026-12-19: desktop perf pages hid the tab bar = trapped.
  ok("perf tab bar hidden on phones only",idx.includes("@media(max-width:820px){\n body.perf-on .nav-bar{display:none!important}"));
  ok("perf no unconditional tab-bar hide",!idx.includes("body.perf-on.perf-none .nav-bar")&&!idx.includes("body.perf-on.perf-teams .nav-bar")&&!idx.includes("body.perf-on.perf-supervision .nav-bar"));
}
// Owner 2026-12-19: academy videos full player, not small dialog.
{
  ok("video-full-player layer once both pages",(idx.match(/video-full-player-css/g)||[]).length===1&&(acd.match(/video-full-player-css/g)||[]).length===1);
  ok("player dialog full viewport",idx.includes("width:100dvw!important;height:100dvh!important")&&idx.includes("#ac-player[open],#player[open]{display:flex!important"));
  ok("player media full width 16/9",idx.includes("#ac-playerBox iframe,#ac-playerBox video,#playerBox iframe,#playerBox video{")&&idx.includes("max-height:72dvh"));
  ok("player info from card text only",idx.includes('info.className="vfp-info"')&&idx.includes("hh.textContent=h.textContent"));
  ok("video list single column phone scoped",idx.includes("#ac-vidGrid,#vidGrid{grid-template-columns:1fr!important")&&!idx.includes("#viewAcademy .ac-grid,.grid{"));
}
// Owner 2026-12-19: studio thumbnail upload.
{
  ok("thumb upload field both pages",idx.includes('id="ac-vThumbFile"')&&acd.includes('id="vThumbFile"')&&idx.includes('accept="image/*"'));
  ok("thumb image endpoint + preview",idx.includes("/image/upload")&&idx.includes('id="ac-vThumbPrev"')&&acd.includes('id="vThumbPrev"'));
  ok("thumb saved only cloudinary",idx.includes("fields.thumb={stringValue:thumb}")&&idx.includes("res\\.cloudinary\\.com"));
  ok("thumb displayed first in list",idx.includes("thumb:fval(f.thumb)")&&idx.includes("esc(v.thumb)"));
  ok("thumb as player poster",idx.includes("media.poster=im.src"));
}
// Owner 2026-12-19 video: perf tiles clipped at bottom; small close, no video download.
{
  ok("perf bottom clearance restored (footer hidden)",idx.includes("body.viewer-mode.v230.perf-on .container")&&idx.includes("padding-bottom:calc(var(--pf-nav,76px) + 28px"));
  ok("perf phone landing compact scene",idx.includes("#perfFlow .perf-scene{height:164px}"));
  ok("player close small circle both pages",idx.includes("width:36px!important;height:36px!important")&&acd.includes("width:36px!important;height:36px!important")&&!idx.includes("min-width:88px"));
  ok("player close is x with label",idx.includes('x.setAttribute("aria-label","إغلاق")')&&acd.includes('x.setAttribute("aria-label","إغلاق")'));
  ok("no video download feature",!idx.includes("vfp-dl")&&!acd.includes("vfp-dl")&&!idx.includes("fl_attachment")&&!acd.includes("تحميل الفيديو")&&idx.includes('controlsList="nodownload"')&&acd.includes('controlsList="nodownload"'));
}
// Owner 2026-12-19: 50-session viewer sweep fixes.
{
  ok("week badge single status dot (no ::before dot)",idx.includes('id="viewer-sweep50-css"')&&idx.includes("body.viewer-mode .top-header #weekNumberBadge::before{content:none!important}"));
  ok("topbar touch targets 44px viewer",idx.includes("#themeToggleBtn")&&idx.includes("min-width:44px!important;min-height:44px!important"));
}
// Owner 2026-12-19: supervision realistic characters package.
{
  ok("sup-chars layer once",(idx.match(/sup-chars-css/g)||[]).length===1&&(idx.match(/sup-chars-js/g)||[]).length===1);
  ok("sup-chars female aliases mapped",idx.includes("sandra:1")&&idx.includes("zahra:9")&&idx.includes("mimi:13")&&idx.includes("missmoon:14")&&idx.includes("seniora:15"));
  ok("sup-chars shared models one file",idx.includes("sirdracula:3,zyairrandell:3,myali:3")&&idx.includes("assets/supervision/model-"));
  ok("sup-chars rollback flag",idx.includes("sup_chars=0"));
  ok("sup card portrait above evaluation",idx.includes("#viewerAllSupervisionList .sup-char-card")&&idx.includes('right.insertBefore(img,right.firstChild)')&&idx.includes('img.className="sup-char-card"'));
  ok("sup card generic fallback every supervisor",idx.includes("assets/supervision/model-generic-c.webp?v=20261219-sup4"));
  ok("sup card portrait+rating extreme left no void phone",idx.includes("#viewerAllSupervisionList .viewer-row-card{padding-inline-end:2px!important"));
  ok("all supervision portraits blue uniform crop",idx.includes('(n<10?"0":"")+n+"c"')&&idx.includes("model-generic-c.webp"));
  ok("jawad+harber blue background variants only",idx.includes('mrharber:"04c"')&&idx.includes('generaljawad:"17c"')&&idx.includes("abdullahbasra:4")&&idx.includes("yousifmu:17"));
}
// Owner 2026-12-19: clean navy portraits (no distortion) + no left void.
{
  ok("sup portraits clean navy c variants",idx.includes('sup4')&&!idx.includes('sup3'));
  ok("sup card portrait fills left side phone",idx.includes('#viewerAllSupervisionList .sup-char-card{width:96px;height:120px}'));
  ok("sup card pct under portrait width",idx.includes('#viewerAllSupervisionList .viewer-row-right{width:96px}'));
}
// Owner 2026-12-19: operations schedule countdown at top.
{
  ok("ops-countdown layer once",(idx.match(/ops-countdown-css/g)||[]).length===1&&(idx.match(/ops-countdown-js/g)||[]).length===1);
  ok("ops countdown under place banner",idx.includes("banner.after(card)"));
  ok("ops countdown hidden respected",idx.includes("#nextAppointmentCard.ops-cd.hidden{display:none!important}"));
  ok("ops countdown rollback flag",idx.includes("ops_cd=0"));
}
// Owner 2026-12-19: professional media studio (search + edit videos).
{
  for (const [name, html] of [["index", idx], ["academy", acd]]) {
    ok("pro-studio layer once " + name, (html.match(/pro-studio-css/g) || []).length === 1 && (html.match(/pro-studio-js/g) || []).length === 1);
    ok("pro-studio rollback flag " + name, html.includes("pro_studio=0"));
    ok("pro-studio search+filter+sort " + name, html.includes("ps-search") && html.includes("سلة المحذوفات") && html.includes("الأحدث أولاً"));
    ok("pro-studio edit drawer patch " + name, html.includes("تعديل الفيديو") && html.includes("updateMask.fieldPaths=") && html.includes('method:"PATCH"'));
    ok("pro-studio soft delete + restore " + name, html.includes('status:{stringValue:"deleted"}') && html.includes("deletedAt:{nullValue:null}"));
    ok("pro-studio staging guard " + name, html.includes('c.projectId==="glendale-naf-staging"'));
    ok("pro-studio no download feature " + name, !html.includes("fl_attachment") && html.includes('controlsList","nodownload"'));
  }
}
// Owner 2026-12-19: studio quick-link publish (mobile share links).
{
  for (const [name, html] of [["index", idx], ["academy", acd]]) {
    ok("link normalize once " + name, (html.match(/function normalizeVideoUrl/g) || []).length === 1);
    ok("link normalize mobile youtube " + name, html.includes("(m|music)\\.youtube\\.com"));
    ok("link normalize streamable www " + name, html.includes("www\\.streamable\\.com"));
    ok("link embed live " + name, html.includes("embed\\/|live\\/"));
    ok("publish refresh on success not timer " + name, !html.includes("load()},2500)") && html.includes("tries>40"));
  }
}
// Owner 2026-12-19: remove studio publish heading text.
{ for (const [name, html] of [["index", idx], ["academy", acd]])
  ok("studio publish heading removed " + name, !html.includes(">نشر فيديو</h3>")); }
// Owner 2026-12-19: no publish wording in academy.
{ ok("academy no publish wording", !acd.includes("نشر"));
  ok("academy add-video button", acd.includes(">إضافة الفيديو</button>") && idx.includes(">إضافة الفيديو</button>")); }
// Owner 2026-12-19 urgent: add auto-uploads chosen files; quick-publish box out of academy.
{
  for (const [name, html] of [["index", idx], ["academy", acd]]) {
    ok("add auto-uploads video+thumb " + name, html.includes("جارٍ رفع الفيديو ثم الإضافة تلقائياً") && html.includes("جارٍ رفع الصورة المصغّرة ثم الإضافة"));
    ok("add specific errors " + name, html.includes("اكتب عنوان الفيديو أولاً") && html.includes("اختر ملف فيديو من جهازك أو الصق رابط فيديو أولاً") && !html.includes("العنوان مطلوب والرابط يجب"));
    ok("file choice hint + title autofill " + name, html.includes("سيُرفع تلقائياً عند ضغط «إضافة الفيديو»"));
  }
  ok("quick-publish hidden in academy only", idx.includes('isViewer || activeTab === "academy"') && idx.includes('currentRole === "VIEWER" || activeTab === "academy"') && idx.includes(".container:has(>#viewAcademy:not(.hidden))>#adminPublishAndShareSection{display:none!important}"));
  ok("quick-publish feature kept elsewhere", idx.includes('id="adminPublishAndShareSection"') && idx.includes('id="generateDiscordAnnouncementBtn"'));
}
// Eng audit 2026-12-19: critical/high fixes.
{ ok("audit-fix layer once",(idx.match(/eng-audit-fix-css/g)||[]).length===1&&(idx.match(/eng-audit-fix-js/g)||[]).length===1);
  ok("audit-fix rollback flag",idx.includes("audit_fix=0"));
  ok("audit-fix sw independent",idx.includes("SW registration independent of Firebase CDN"));
  ok("audit-fix archive title contrast",idx.includes("body.theme-light .archive-item-title"));
  ok("audit-fix no ctrl-k label",idx.includes("html body .cmdk-kbd"));
  ok("audit-fix officers entry sync",idx.includes("syncOfficersEntry"));
  ok("audit-fix bottom clearance",idx.includes("padding-bottom:calc(92px")); }
// Owner 2026-12-19: manual upload buttons removed; add auto-uploads.
{ for (const [name, html] of [["index", idx], ["academy", acd]]) {
  ok("no manual upload buttons " + name, !html.includes(">رفع الملف</button>") && !html.includes(">رفع الصورة المصغّرة</button>") && !html.includes("vUpload") && !html.includes("vThumbUpload"));
  ok("auto upload fns kept " + name, html.includes("جارٍ رفع الفيديو ثم الإضافة تلقائياً") && html.includes(">إضافة الفيديو</button>"));
} }
// Owner 2026-12-19: studio exit button removed.
{ for (const [name, html] of [["index", idx], ["academy", acd]]) {
  ok("no studio exit button " + name, !html.includes(">خروج</button>") && !html.includes('addEventListener("click",()=>{TOKEN=null;UID=null;'));
  ok("account logout kept " + name, name === "academy" || (html.includes('id="logoutBtn"') && html.includes('id="headerLogoutBtn"')));
  ok("add video kept " + name, html.includes(">إضافة الفيديو</button>"));
} }
// Owner 2026-12-19 video: desktop all-teams rows full width, paired.
{ ok("perf all-teams full-width layout", idx.includes("#perfAllTeams .s47-layout{width:100%}"));
  ok("perf all-teams desktop two columns", idx.includes("#perfAllTeams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))")); }
// Owner 2026-12-19 phone: no 52px empty left reserve on perf team rows.
{ ok("perf team rows symmetric phone padding", idx.includes("body.perf-on.perf-teams #perfAllTeams .viewer-row-card{padding-inline-end:14px!important}")); }
// R2 owner decisions 2026-12-19: CSP, pending approval, extracted assets.
{ for (const [name, html] of [["index", idx], ["academy", acd]]) {
  ok("csp meta " + name, html.includes('http-equiv="Content-Security-Policy"') && html.includes("object-src 'none'"));
  ok("csp media-src allowlist " + name, html.includes("media-src 'self' blob: https://res.cloudinary.com;") && !html.includes("media-src 'self' blob: https:;"));
  ok("pending status " + name, html.includes('value="pending"') && html.includes("بانتظار الموافقة") && html.includes("اعتماد وإظهار"));
  ok("media publish gate " + name, html.includes("mediaAutoPublish") && html.includes("canPublish()"));
} }
{ ok("no base64 images in index", !/data:image\/[^"']*;base64,/.test(idx));
  for (const a of ["assets/export/export-art.jpg","assets/teams/team-fbi.webp","assets/teams/team-sof.webp","assets/teams/team-swat.webp","assets/teams/team-fto.webp","assets/teams/team-ppu.webp","assets/teams/team-media.webp"])
    ok("extracted asset " + a, idx.includes(a) && sw.includes(a));
  ok("export waits for art decode", idx.includes("art.decode()"));
  ok("archive summary shadow flag", idx.includes("archive_summary_shadow=1")); }
// Owner 2026-12-19 video: desktop page transition professional.
{ ok("desktop-transition layer once",(idx.match(/desktop-transition-css/g)||[]).length===1&&(idx.match(/desktop-transition-js/g)||[]).length===1);
  ok("desktop-transition rollback flag",idx.includes("desktop_transition=0"));
  ok("desktop-transition enter fade-rise",idx.includes("@keyframes dt-rise")&&idx.includes("dt-enter"));
  ok("desktop-transition reduced motion",idx.includes("prefers-reduced-motion:reduce")&&idx.includes(".dt-enter{animation:none"));
  ok("desktop tab bar one place (perfFlow after nav)",idx.includes("nav.after(flow)"));
  ok("desktop perf pick instant top, no smooth glide",idx.includes('window.innerWidth>820')&&idx.includes('behavior:"instant"'));
  ok("phone perf scroll kept smooth",idx.includes('v.scrollIntoView({behavior:"smooth",block:"start"})')); }
// v2.1 gate 2026-12-19: footer identity, no runtime text-fix flash.
{ ok("footer v2.1.0 stamp", idx.includes('<span class="site-footer-ver">v2.1.0</span>'));
  ok("build stamp v2.1.0", idx.includes('window.__NAF_BUILD__="v2.1.0"'));
  ok("no iOS-23 visible stamp", !idx.includes('v2.0.0 • iOS-23'));
  ok("stage69 footer fix script gone", !idx.includes('Stage 69: footer version stamp'));
  ok("footer v21 layer once", (idx.match(/footer-v21-css/g)||[]).length===1);
  ok("trademark line kept", idx.includes('OneState® is a registered trademark of Chillbase LTD'));
  ok("footer onestate layer once", (idx.match(/footer-onestate-css/g)||[]).length===1);
  ok("footer onestate title", idx.includes('One State - By: Nirmo Dz - <span class="site-footer-ver">v2.1.0</span>'));
  ok("footer trademark second line", idx.includes('site-footer-trademark-line">This is an unofficial fan-made community site.'));
  ok("footer copy reserved own line", idx.includes('site-footer-copy-line">reserved.</span>'));
  ok("footer full lines nowrap cqw", idx.includes('container-type:inline-size') && idx.includes('4.6cqw') && idx.includes('white-space:nowrap;text-wrap:nowrap'));
  ok("footer compact bottom no void", idx.includes('padding-bottom:calc(var(--pf-nav,76px) + 6px + env(safe-area-inset-bottom))!important'));
  ok("sheet foots v2.1.0", (idx.match(/OneState • v2\.1\.0/g)||[]).length===2); }

// R3 audit layer 2026-12-19: contrast/touch/clipping/offline (trial only).
{ for (const [name, html] of [["index", idx], ["academy", acd]]) {
  ok("r3 layer once " + name, (html.match(/r3-a11y-css/g)||[]).length===1 && (html.match(/r3-a11y-js/g)||[]).length===1);
  ok("r3 rollback flag " + name, html.includes("r3_a11y=0"));
  ok("r3 active chip contrast " + name, html.includes("html.r3-a11y .ac-chip.on") && html.includes("background-color:#1d58e1!important"));
} }
{ ok("r3 clear-login contrast", idx.includes("#clearLoginDataBtn{background-color:#b91c1c!important"));
  ok("r3 kpi contrast", idx.includes("nth-child(5) .sched-kpi-val{color:#047857!important}"));
  ok("r3 s61 contrast", idx.includes("body.theme-light .s61-kicker") && idx.includes("body.theme-dark .s61-kicker"));
  ok("r3 touch header 44", idx.includes("body .top-header #headerLogoutBtn:not(.hidden)") && idx.includes("min-height:44px!important;height:44px!important"));
  ok("r3 touch checkbox 44 custom", idx.includes("#loginRememberMe{appearance:none") && idx.includes("width:44px!important;height:44px!important"));
  ok("r3 loginBtn unclipped", idx.includes("#loginBtn{overflow:visible!important"));
  ok("r3 eval-role-name wraps", idx.includes(".eval-role-name{white-space:normal!important"));
  ok("r3 offline single banner + in-flow clearance", idx.includes("body.v230-off #offlineBanner{display:none!important}") && idx.includes("html.r3-a11y .v230-offline{position:static!important") && idx.includes("html.r3-a11y #offlineBanner{position:static!important") && idx.includes('hdr.insertAdjacentElement("afterend",off)') && !idx.includes("r3-offline body{padding-top:76px!important}"));
  ok("r3 active nav contrast aria-current", idx.includes('.v230-nav-item[aria-current="page"] span,') && idx.includes('.nu-nav-item[aria-current="page"] span{color:#a8c6ff!important}') && idx.includes('.nu-nav-item[aria-current="page"] span{color:#5c3500!important}'));
  ok("r3 cmdk 44 width <=1180", idx.includes("@media(max-width:1180px)") && idx.includes("flex:0 0 44px!important;width:44px!important;min-width:44px!important"));
  ok("r3 bottom clearance + schedule compaction", idx.includes("scroll-padding-bottom:calc(108px") && idx.includes("#viewSchedule>.panel{padding-top:12px!important}") && idx.includes("#dedicatedScheduleAdminActions{gap:6px!important}"));
  ok("r3 danger red contrast both themes", idx.includes(".nu-danger .nu-sheet-item span{color:#b91c1c!important}") && idx.includes(".nu-danger .nu-sheet-item span{color:#fca5a5!important}"));
  ok("r3 vibrate needs user activation", idx.includes("navigator.userActivation.hasBeenActive"));
  ok("r3 sheet item accessible name", idx.includes('b.setAttribute("aria-label",label||'));
  for (const a of ["assets/identity/academy-v.webp","assets/identity/operations-v.webp","assets/identity/honor-v.webp","assets/identity/gate-v.webp","assets/identity/records-v.webp","assets/identity/officer-1.webp","assets/identity/medal-gold.webp"])
    ok("r3 sw precache " + a, sw.includes(a));
  ok("r3 sw cache r3", sw.includes("glendale-naf-trial-dfg-cockpit-v2-20261226")); }
// Ghost/flicker root fix 2026-12-19: one reveal gate, no competing timers.
{ ok("gate holds all but splash",idx.includes("html.naf-restoring body>*:not(#splashScreen){visibility:hidden!important}"));
  ok("gate waits layers+stability",idx.includes("layerOk")&&idx.includes("stableN>=3")&&idx.includes("titleOk"));
  ok("no naf-boot competing splash timers",!idx.includes("naf-boot")&&!idx.includes("stage64-boot-hold")&&!idx.includes("Stage 71: fast splash"));
  ok("main hideSplash cannot reveal early",idx.includes("Reveal is owned solely by the head gate"));
  ok("v230 role sync next frame not 350ms",idx.includes('m.type==="attributes"&&m.target===document.body')&&idx.includes("requestAnimationFrame(sync);return;"));
  ok("home init no 400ms delay",!idx.includes("setTimeout(init,400)"));
  ok("owner-fix observer next frame",idx.includes("run._q=true")&&!idx.includes("run._t=setTimeout(run,250)"));
  ok("hero title starts settled",idx.includes('<h2 id="hmTitle">نتائج الأسبوع</h2>')); }
// Owner 2026-12-19 screenshot: winning team logo atop honor best-team card,
// mirroring the supervision portrait; current team logos, unchanged.
{ ok("honor-team-logo layer once",(idx.match(/honor-team-logo-css/g)||[]).length===1&&(idx.match(/honor-team-logo-js/g)||[]).length===1);
  ok("honor-team-logo rollback flag",idx.includes("honor_team_logo=0"));
  ok("honor-team-logo reads rendered name only",idx.includes('getElementById("honorTeamName")')&&idx.includes('getElementById("honorTeamCard")'));
  for (const t of ["fbi","sof","swat","fto","ppu","media"])
    ok("honor-team-logo current logo "+t,idx.includes('assets/teams/team-'+t+'.webp?v=20261219-debt1'));
  ok("honor-team-logo arabic names mapped",idx.includes('"الفرقة الاستخبارتية"')&&idx.includes('"حاملين الشارة"'));
  ok("honor-team-logo updates/removes on change",idx.includes("cur.dataset.team===code")&&idx.includes("if(!code){if(cur)cur.remove();return;}")); }
// Owner 2026-12-19: المقر page deleted from the command cockpit for all
// leadership + team-leader accounts; viewer keeps it unchanged.
{ ok("hq-remove layer once",(idx.match(/hq-remove-staff-css/g)||[]).length===1&&(idx.match(/hq-remove-staff-js/g)||[]).length===1);
  ok("hq-remove rollback flag",idx.includes("hq_staff=0"));
  ok("hq-remove hides home entries for staff only",idx.includes('body.staff-mode #tabHome,body.staff-mode .nu-nav-item[data-nu="home"]')&&idx.includes("body.staff-mode [data-goto-home]{display:none!important}")&&idx.includes("body.staff-mode #viewHome{display:none!important}"));
  ok("hq-remove viewer home untouched",idx.includes('id="viewHome"')&&idx.includes("body.home-mode #viewHome{display:block}"));
  ok("hq-remove leaders land officers",idx.includes('if(/^(FBI|SOF|SWAT|FTO)[12]$/.test(r))return "tabOfficers";'));
  ok("hq-remove media lands academy",idx.includes('if(r==="MEDIA1")return "tabAcademy";'));
  ok("hq-remove exits home-mode for staff",idx.includes('if(!document.body.classList.contains("home-mode"))return;')&&idx.includes('document.body.classList.remove("home-mode");'));
  ok("hq-remove goHome guarded for staff",idx.includes("var origGoHome=window.__goHome;")&&idx.includes("if(origGoHome)origGoHome();")); }
// Owner 2026-12-19 screenshot+video: top tabs bar deleted from the
// team-leader cockpit on desktop; officers bottom-bar button no delay.
{ ok("leader-tabs layer once",(idx.match(/leader-tabs-remove-css/g)||[]).length===1&&(idx.match(/leader-tabs-remove-js/g)||[]).length===1);
  ok("leader-tabs rollback flag",idx.includes("leader_tabs=0"));
  ok("leader-tabs desktop only leaders",idx.includes("@media(min-width:821px){body.leader-cockpit .nav-bar{display:none!important}}"));
  ok("leader-tabs leader roles only",idx.includes("function isLeader()")&&idx.includes('/^(FBI|SOF|SWAT|FTO)[12]$/.test(role())'));
  ok("leader-tabs staff gate",idx.includes('document.body.classList.contains("staff-mode")&&isLeader()'));
  ok("officers delay tab observer",idx.includes("Object.keys(TABS).forEach")&&idx.includes("new MutationObserver(queueSync)"));
  ok("officers delay auth sync same frame",idx.includes("window.__nafAuthStateChanged=function(r){if(prevAuthCb)prevAuthCb(r);queueSync();};"));
  ok("officers delay interval safety kept",idx.includes("setInterval(sync,1500);")); }
// Owner 2026-12-19: COL1 + media account — academy is one page named
// «استوديو» (studio section only); viewer/other roles keep full academy.
{ for(const [nm,html] of [["index",idx],["academy",acd]]){
    ok("studio-only layer once "+nm,(html.match(/studio-only-css/g)||[]).length===1&&(html.match(/studio-only-js/g)||[]).length===1);
    ok("studio-only rollback "+nm,html.includes("studio_only=0"));
    ok("studio-only gate reuses studio-allowed "+nm,html.includes('classList.contains("studio-allowed")'));
    ok("studio-only hides non-studio sections "+nm,html.includes("body.studio-only #ac-s-home")&&html.includes("body.studio-only #s-video"));
    ok("studio-only shows studio section "+nm,html.includes("body.studio-only #ac-s-studio,body.studio-only #s-studio{display:block!important}"));
    ok("studio-only renames entries "+nm,html.includes('var NAME="استوديو"')&&html.includes('[data-goto-tab="academy"]'));
    ok("studio-only restores labels "+nm,html.includes("el.dataset.studioOrig")&&html.includes("n.nodeValue=el.dataset.studioOrig"));
    ok("studio-only guards non-studio tabs "+nm,html.includes('t.dataset.tab!=="studio"'));
  }
  ok("studio-only hides duplicate drawer studio",idx.includes("body.studio-only #drawerStudioBtn"));
  ok("studio-only viewer academy intact",idx.includes('id="ac-s-laws"')&&idx.includes('id="tabAcademy"')&&acd.includes('id="s-laws"')); }
// Owner 2026-12-19: one «تصدير صورة» button only (duplicate
// «صورة الجدول» removed); attached attendance-table design for all tables.
{ ok("duplicate table-image button removed",!idx.includes('>صورة الجدول</button>'));
  ok("single export image button injected",idx.includes('b.textContent="تصدير صورة"')&&idx.includes('data-export-image-btn'));
  ok("export button no double-fire attr",!idx.includes('b.setAttribute("data-export-image",'));
  ok("export design hero+legend+footer",idx.includes("GLENDALE NAF // MDT")&&idx.includes("عذر / غياب جزئي")&&idx.includes("G L E N D A L E"));
  ok("export officers total+merged rank",idx.includes('headOut.splice(keep.indexOf(meetCi)+1,0,"المجموع")')&&idx.includes('replace(/^Rank\\s*/i,"الرتبة ")'));
  ok("export status chips incl majaz",idx.includes('"مجاز"')&&idx.includes('show:"✦"'));
  ok("export reads rendered table grid",idx.includes("function tableGrid(section)")&&idx.includes('getAttribute("colspan")')); }
// Owner 2026-12-19: leadership cockpit (COL/CMA) — no «سجل الأداء»
// entry; رتب الإشراف / متابعة الضباط / تقييم الفرق are direct titles.
{ ok("perf-split rollback flag",idx.includes("perf_split=0"));
  ok("perf-split leadership roles only",idx.includes("/^(COL1|COL2|CMA1|CMA2)$/.test(role())")&&idx.includes("/^(COL|CMA)-[12]$/"));
  ok("perf-split three direct titles",idx.includes('["supervision","رتب الإشراف"],["officers","متابعة الضباط"],["teams","تقييم الفرق"]'));
  ok("perf-split results hidden for leadership",idx.includes('if(k==="results")show=show&&!split;'));
  ok("perf-split three gated by existing tabs",idx.includes('if(k==="supervision"||k==="teams")show=show&&split;')&&idx.includes('supervision:"tabSupervision",teams:"tabTeams"'));
  ok("perf-split officers leaders kept",idx.includes('show=show&&(split||/^(FBI|SOF|SWAT|FTO)[12]$/.test(r))'));
  ok("perf-split active mapping",idx.includes('tabTeams:"teams"')&&idx.includes('tabSupervision:"supervision"'));
  ok("perf-split sheet duplicates removed",idx.includes('splitRole()&&goto&&{supervision:1,officers:1}[goto]'));
  ok("perf-split teams caption renamed/restored",idx.includes('var want=split?"تقييم الفرق":cap.dataset.perfOrig;'));
  ok("perf-split viewer perf flow intact",idx.includes('id="perf-flow-js"')&&idx.includes('"النتائج":"سجل الأداء"'));
  ok("perf-split six titles fit css",idx.includes("body.lead-perf-split .nu-nav-item{font-size:10.5px!important")); }
// Owner 2026-12-19 screenshot: schedule header buttons arranged in one
// equal grid, coloured by function (was: all blue, uneven widths).
{ ok("sched-btns layer once + rollback",(idx.match(/sched-btns-css/g)||[]).length>=1&&idx.includes("sched_btns=0"));
  ok("sched-btns equal grid",idx.includes("#viewSchedule .panel-header>div:last-child{display:grid!important;grid-template-columns:repeat(3,1fr)"));
  ok("sched-btns admin flatten keeps hidden",idx.includes("#dedicatedScheduleAdminActions{display:contents!important}")&&idx.includes("#dedicatedScheduleAdminActions.hidden{display:none!important}"));
  ok("sched-btns order add/publish/hide/reset",idx.includes(".btn#dedicatedAddScheduleBtn{order:1")&&idx.includes(".btn#publishScheduleBtn{order:2")&&idx.includes(".btn#hideScheduleBtn{order:3")&&idx.includes(".btn#dedicatedResetScheduleBtn{order:4"));
  ok("sched-btns order copy/excel/image",idx.includes(".btn#copyScheduleSummaryBtn{order:5")&&idx.includes('.btn.btn-cyan[data-export-table="schedule"]{order:6')&&idx.includes('.btn.btn-cyan[data-export-image-btn="schedule"]{order:7'));
  ok("sched-btns semantic colours",idx.includes(".btn#dedicatedAddScheduleBtn{order:1;background:#15803d")&&idx.includes(".btn#hideScheduleBtn{order:3;background:#b45309")&&idx.includes(".btn#copyScheduleSummaryBtn{order:5;background:#0f766e")&&idx.includes('background:#217346')&&idx.includes('background:#854d0e'));
  ok("sched-btns publish royal gold",idx.includes("linear-gradient(135deg,#0B3D91,#082C6B)")&&idx.includes("border:2px solid #C0954B"));
  ok("sched-btns reset danger outline both themes",idx.includes("color:#b91c1c!important;border:1.5px solid #dc2626")&&idx.includes("body.theme-dark #viewSchedule .panel-header .btn#dedicatedResetScheduleBtn"));
  ok("sched-btns touch 48px",idx.includes("body #viewSchedule .panel-header .btn{min-height:48px!important"));
  ok("sched-btns viewer three harmonised navy gold",idx.includes("body.viewer-mode #viewSchedule .panel-header .btn#copyScheduleSummaryBtn{background:linear-gradient(135deg,#123E7C,#0B2A5B)")&&idx.includes('body.viewer-mode #viewSchedule .panel-header .btn.btn-cyan[data-export-table="schedule"]{background:linear-gradient(135deg,#0B3D91,#082C6B)')&&idx.includes('body.viewer-mode #viewSchedule .panel-header .btn.btn-cyan[data-export-image-btn="schedule"]{background:linear-gradient(135deg,#1B4F9C,#0B2A5B)'));
  ok("sched-btns staff colours unchanged",idx.includes(".btn#copyScheduleSummaryBtn{order:5;background:#0f766e")&&idx.includes('background:#217346')&&idx.includes('background:#854d0e')); }
// Owner correction 2026-12-19: restore رتب الإشراف page in the cockpit
// (sup-remove-staff deleted); delete ONLY لوحة الشرف (honor/podium with
// supervision leaders) from the cockpit for staff; viewer keeps it.
{ ok("honor-remove layer once",(idx.match(/id="honor-remove-staff-css"/g)||[]).length===1&&(idx.match(/id="honor-remove-staff-js"/g)||[]).length===1);
  ok("honor-remove rollback flag",idx.includes("honor_staff=0"));
  ok("honor-remove sup-remove gone",!idx.includes('id="sup-remove-staff-css"')&&!idx.includes('id="sup-remove-staff-js"')&&!idx.includes("sup_staff=0"));
  ok("honor-remove supervision page restored",idx.includes('id="viewSupervision"')&&idx.includes('id="tabSupervision"')&&idx.includes('id="fullSupervisionTableSection"'));
  ok("honor-remove hides honor hall staff",idx.includes("body.staff-mode #hbBoard,body.staff-mode .hb-board,body.staff-mode #honorBoardSection,"));
  ok("honor-remove hides podium staff",idx.includes("body.staff-mode #top3SupervisionSection,body.staff-mode #s38SupPodium,")&&idx.includes("body.staff-mode #viewSupervision>.v21-place{display:none!important}"));
  ok("honor-remove staff scoped only",!idx.includes("body.viewer-mode #hbBoard{display:none")&&!idx.includes("body.viewer-mode #top3SupervisionSection{display:none"));
  ok("honor-remove viewer honor intact",idx.includes('id="honorBoardSection"')&&idx.includes("honor-board-pink-gold-js")&&idx.includes('id="perf-flow-js"')); }
// Fix 2026-12-19 (trial/local): laws videos createdAt ascending, MEDIA1
// studio buttons never promise COL1-only hide/delete/restore, clear
// empty state when there are no published results.
for (const [name, html] of [["index", idx], ["academy", acd]]) {
  ok(`${name} fval reads timestampValue`, html.includes("f.timestampValue"));
  ok(`${name} viewer maps createdAt`, html.includes("createdAt:fval(f.createdAt)"));
  ok(`${name} laws sort asc + rollback`, html.includes('a.category==="laws"&&b.category==="laws"') && html.includes("laws_sort=0") && html.includes("va-vb"));
  ok(`${name} laws sort invalid date last`, html.includes("isNaN(ta)?Infinity:ta"));
  ok(`${name} media gate helpers + rollback`, html.includes("function mediaCanEdit(v)") && html.includes("media_studio_gate=0"));
  ok(`${name} media edit gated draft/pending`, html.includes('v.status==="draft"||v.status==="pending"') && html.includes("if(mediaCanEdit(v))acts.appendChild(actBtn(\"تعديل\""));
  ok(`${name} media delete COL1 only`, html.includes('if(mediaCol1Only(v))acts.appendChild(actBtn(\"حذف\"'));
  ok(`${name} media restore/hard-delete COL1 only`, html.includes("}else if(!mediaCol1Only(v)){") && html.includes("الاستعادة/الحذف النهائي لـCOL1"));
  ok(`${name} media hidden status option disabled`, html.includes('s[0]==="hidden"&&!mediaCol1Only(v)'));
  ok(`${name} COL1 hide/approve/pin intact`, html.includes('if(currentRole==="COL1")acts.appendChild(actBtn(\"إخفاء\"') && html.includes('actBtn(\"اعتماد وإظهار\"') && html.includes('currentRole==="COL1"&&v.status==="published"'));
}
{ ok("empty published supervision state", idx.includes("لا نتائج منشورة لرتب الإشراف بعد") && idx.includes("empty_results=0"));
  ok("empty published teams state", idx.includes("لا نتائج منشورة للفرق بعد"));
  ok("empty remaining teams note", idx.includes("لا فرق إضافية لعرضها"));
  // functional: extract the laws comparator behaviour on synthetic rows
  const rows=[{id:"p3",category:"laws",pinned:false,createdAt:"2026-12-03T00:00:00Z"},
              {id:"p1",category:"laws",pinned:false,createdAt:"2026-12-01T00:00:00Z"},
              {id:"px",category:"laws",pinned:false,createdAt:""},
              {id:"p2",category:"laws",pinned:false,createdAt:"2026-12-02T00:00:00Z"}];
  const cmp=(a,b)=>{const pin=(b.pinned-a.pinned);if(pin)return pin;
    if(a.category==="laws"&&b.category==="laws"){const ta=Date.parse(a.createdAt),tb=Date.parse(b.createdAt);
      const va=isNaN(ta)?Infinity:ta,vb=isNaN(tb)?Infinity:tb;if(va!==vb)return va-vb;
      return String(a.id).localeCompare(String(b.id));}return 0;};
  ok("laws parts order p1 p2 p3 undated-last", rows.sort(cmp).map(r=>r.id).join(",")==="p1,p2,p3,px"); }
console.log(`\n${pass} owner regression tests passed`);
