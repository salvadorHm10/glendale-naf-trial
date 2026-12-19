// Cloudinary preset wiring checks (2026-12-19).
// Run: node tests/cloudinary-wiring.mjs
// Default mode: placeholder branch (preset not wired yet) — upload must
// fail closed and no hardcoded preset literal may remain.
// After wiring the restricted preset name in, run with EXPECT_WIRED=1:
//   EXPECT_WIRED=1 node tests/cloudinary-wiring.mjs
// The preset value itself is never printed; only a sha256 fingerprint.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert";

const PLACEHOLDER = "__REPLACE_WITH_RESTRICTED_PRESET__";
const wired = process.env.EXPECT_WIRED === "1";
let pass = 0;
const ok = (name, cond) => { assert(cond, name); pass++; console.log("ok -", name); };
const fp = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);

const files = [
  ["academy", "CLOUDINARY_UPLOAD_PRESET",
   readFileSync(new URL("../academy.html", import.meta.url), "utf8")],
  ["index", "AC_CLOUDINARY_UPLOAD_PRESET",
   readFileSync(new URL("../index.html", import.meta.url), "utf8")],
];

const values = [];
for (const [name, konst, html] of files) {
  const defs = [...html.matchAll(new RegExp(`const ${konst}="([^"]*)";`, "g"))];
  ok(`${name}: exactly one ${konst} definition`, defs.length === 1);
  const value = defs[0][1];
  values.push(value);
  ok(`${name}: both upload paths use the const`,
     (html.match(new RegExp(`fd\\.append\\("upload_preset",${konst}\\)`, "g")) || []).length === 2);
  ok(`${name}: no hardcoded preset literal in fd.append`,
     !/fd\.append\("upload_preset","/.test(html));
  ok(`${name}: fail-closed placeholder guard on both paths`,
     (html.match(new RegExp(`${konst}\\.startsWith\\("__REPLACE"\\)`, "g")) || []).length === 2);
  ok(`${name}: video upload endpoint kept`, /api\.cloudinary\.com\/v1_1\/[^/"]+\/video\/upload/.test(html));
  ok(`${name}: image upload endpoint kept`, /api\.cloudinary\.com\/v1_1\/[^/"]+\/image\/upload/.test(html));
  ok(`${name}: CSP connect-src allows api.cloudinary.com`,
     /connect-src[^"]*https:\/\/api\.cloudinary\.com/.test(html));
  if (wired) {
    ok(`${name}: placeholder replaced`, value !== PLACEHOLDER && !html.includes(PLACEHOLDER));
    ok(`${name}: preset name shape sane`, /^[A-Za-z0-9][A-Za-z0-9_-]{2,}$/.test(value));
  } else {
    ok(`${name}: placeholder present exactly once (unwired branch)`,
       html.split(PLACEHOLDER).length - 1 === 1 && value === PLACEHOLDER);
  }
}
ok("academy and index use the same preset value", values[0] === values[1]);
// Academy-folder fail-closed guard (production videos rules accept only
// Cloudinary URLs under academy/): both files, video + image + publish.
for (const [name, , html] of files) {
  const helper = name === "academy" ? "isAcademyUploadUrl" : "acIsAcademyUploadUrl";
  ok(`${name}: academy helper defined once`,
     (html.match(new RegExp(`function ${helper}\\(`, "g")) || []).length === 1);
  ok(`${name}: video upload response checked for academy/`,
     html.includes(`${helper}(url,"video")`));
  ok(`${name}: thumb upload response checked for academy/`,
     html.includes(`${helper}(url,"image")`));
  ok(`${name}: publish path rejects non-academy Cloudinary url`,
     (html.match(new RegExp(`${helper}\\(url,"video"\\)`, "g")) || []).length === 2);
  const m = html.match(new RegExp(`function ${helper}\\(u,kind\\)\\{return new RegExp\\("([^"]+)"\\+kind\\+"([^"]+)"\\)`));
  ok(`${name}: academy regex extractable`, !!m);
  const unesc = (t) => t.replace(/\\\\/g, "\\"); // source-text -> string value
  const rx = (kind) => new RegExp(unesc(m[1]) + kind + unesc(m[2]));
  ok(`${name}: versioned academy video url accepted`,
     rx("video").test("https://res.cloudinary.com/demo/video/upload/v123/academy/clip.mp4"));
  ok(`${name}: unversioned academy image url accepted`,
     rx("image").test("https://res.cloudinary.com/demo/image/upload/academy/thumb.jpg"));
  ok(`${name}: root-folder video url rejected (old preset shape)`,
     !rx("video").test("https://res.cloudinary.com/demo/video/upload/v123/clip.mp4"));
  ok(`${name}: other-folder video url rejected`,
     !rx("video").test("https://res.cloudinary.com/demo/video/upload/v123/other/clip.mp4"));
  ok(`${name}: academy-prefixed sibling folder rejected`,
     !rx("video").test("https://res.cloudinary.com/demo/video/upload/v123/academy2/clip.mp4"));
  ok(`${name}: wrong resource type rejected`,
     !rx("video").test("https://res.cloudinary.com/demo/image/upload/v123/academy/thumb.jpg"));
  ok(`${name}: non-cloudinary host rejected`,
     !rx("video").test("https://example.com/video/upload/v123/academy/clip.mp4"));
}
console.log(`preset fingerprint sha256[:12]=${fp(values[0])} wired=${wired}`);
console.log(`${pass}/${pass} cloudinary-wiring checks passed`);
