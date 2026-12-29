import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
const out = "event-site/out";
const root = "/VISTARAX-2K26-";
const html = readFileSync(out + "/index.html", "utf8");
const { deploymentId, formId } = JSON.parse(readFileSync("event-site/registration.json"));
const portal = formId ? "https://docs.google.com/forms/d/e/" + formId + "/viewform" : deploymentId && "https://script.google.com/macros/s/" + deploymentId + "/exec";
assert.ok(!portal || html.includes('href="' + portal + '"'));
if (!portal) assert.ok(html.includes("Registration is currently closed"));
else {
  assert.ok(html.includes("Register now") && html.includes("Open registration form"));
  assert.doesNotMatch(html,/docs\.google\.com\/spreadsheets|drive\.google\.com|\/edit\b|[?&]entry\./i);
  assert.equal(html.split('href="'+portal+'"').length-1,2);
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
  assert(asset.startsWith(root + "/_next/") && existsSync(out + asset.slice(root.length)), asset);
}
assert.doesNotMatch(html, /<form|<input|upi:\/\/|\/api\/|\/admin|\/login|\/dashboard|\/register|\[Update/i);
assert(readdirSync(out, {recursive: true}).every(p => !/\.gs$|\.env|\.db$|\.map$|^storage|^prisma/.test(p)));
console.log("Pages export OK", links.length, "links and", assets.length, "assets");
assert(html.includes("₹300 per participant"));
assert.equal(html.includes("Demo only"), !portal);
assert(html.includes("mailto:techtitan@gmail.com"));
assert(html.includes("tel:+919791557351"));
