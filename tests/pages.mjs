import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
const out = "event-site/out";
const root = "/VISTARAX-2K26-";
const html = readFileSync(out + "/index.html", "utf8");
const { deploymentId } = JSON.parse(readFileSync("event-site/registration.json"));
const portal = deploymentId && root + "/registration/";
assert.ok(!portal || html.includes('href="' + portal + '"'));
if (!portal) assert.ok(html.includes("Registration is currently closed"));
else {
  assert.ok(html.includes("Register now") && html.includes("Register or check status"));
  assert.doesNotMatch(html,/docs\.google\.com\/spreadsheets|drive\.google\.com|\/edit\b|[?&]entry\./i);
  assert.equal(html.split('href="'+portal+'"').length-1,3);
  assert.doesNotMatch(html,/Registration is currently closed|Registration and payments are closed/i);
}
const ids = new Set(Array.from(html.matchAll(/ id="([^"]+)"/g), m => m[1]));
const links = [...html.matchAll(/<a\b[^>]* href="([^"]+)"/g)];
assert(links.length >= 15);
for (const [,link] of links) {
  assert(["mailto:techtitan@gmail.com", "tel:+919791557351"].includes(link) || link === portal || (link.startsWith("#") && ids.has(link.slice(1))), link);
}
const assets = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)];
assert(assets.length > 5);
for (const [,asset] of assets) {
  if(asset === portal)continue;
  assert(asset.startsWith(root + "/_next/") && existsSync(out + asset.slice(root.length)), asset);
}
assert.doesNotMatch(html, /<form|<input|upi:\/\/|\/api\/|\/admin|\/login|\/dashboard|\/register|\[Update/i);
assert(readdirSync(out, {recursive: true}).every(p => !/\.gs$|\.env|\.db$|\.map$|^storage|^prisma/.test(p)));
console.log("Pages export OK", links.length, "links and", assets.length, "assets");
assert(html.includes("₹300 per participant"));
assert(html.includes("history.scrollRestoration") && html.includes("pageshow"));
assert.doesNotMatch(html, /\sautofocus[\s=>]/i);
assert.equal(html.includes("Demo only"), !portal);
assert(html.includes("mailto:techtitan@gmail.com"));
assert(html.includes("tel:+919791557351"));

const entry = readFileSync(out + "/registration/index.html", "utf8");
assert(entry.includes("New entry") && entry.includes("Check status") && entry.includes('href="'+root+'/"'));
const chunks = readdirSync(out+"/_next/static/chunks",{recursive:true})
  .filter(p=>p.endsWith(".js")).map(p=>readFileSync(out+"/_next/static/chunks/"+p,"utf8")).join("\n");
if(deploymentId) assert(chunks.includes(deploymentId) && chunks.includes("Submit for bank review"));
assert.doesNotMatch(html+entry+chunks, /docs\.google\.com\/(forms|spreadsheets)|drive\.google\.com|forms\.gle|Google Form|Sign in with Google/i);
assert.doesNotMatch(readFileSync("index.html","utf8"), /docs\.google\.com/);

if(deploymentId){
  assert(chunks.includes("sendStatusOtp") && chunks.includes("verifyStatusOtp"));
  assert(chunks.includes("Registered email address") && chunks.includes("Verify and view status"));
  assert.doesNotMatch(html+entry+chunks,/Save your private (access )?code|Keep your private access code|old access code|Previously saved code|Year of study/i);
}
