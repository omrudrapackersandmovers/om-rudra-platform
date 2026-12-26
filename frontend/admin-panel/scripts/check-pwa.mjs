import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const manifest = JSON.parse(await readFile("dist/manifest.webmanifest", "utf8"));
assert.equal(manifest.id, "/"); assert.equal(manifest.display, "standalone"); assert.equal(manifest.scope, "/");
assert.equal(manifest.theme_color, "#b51b35");
for (const icon of manifest.icons) {
  const image = await readFile(`dist${icon.src}`);
  assert.equal(image.subarray(1,4).toString(), "PNG");
  assert.equal(`${image.readUInt32BE(16)}x${image.readUInt32BE(20)}`, icon.sizes);
}
assert(manifest.icons.some(icon => icon.purpose === "maskable" && icon.sizes === "512x512"));
const generated = await readFile("dist/sw.js", "utf8");
assert(generated.includes("push-worker.js"), "Push handler must be part of the actual generated worker");
assert(generated.includes("SKIP_WAITING"), "User can apply a waiting update");
assert(!generated.includes("api.omrudrapackersandmovers.com"), "Private API must not be runtime cached");
const handlers = {}, notices = [], messages = []; let opened, navigated;
const windowClient = { id: "visible-tab", url: "https://admin.omrudrapackersandmovers.com/leads", visibilityState: "visible", focused: true, postMessage: data=>messages.push(data), navigate: async target=>{navigated=target;}, focus: async()=>{} };
let clients = [windowClient];
const worker = { addEventListener: (type, handler)=>{handlers[type]=handler;}, location: { origin: "https://admin.omrudrapackersandmovers.com" }, navigator: {}, registration: { showNotification: async (title, options)=>notices.push({title,options}), getNotifications: async()=>[] }, clients: { matchAll: async()=>clients, openWindow: async url=>{opened=url;} } };
vm.runInNewContext(await readFile("dist/push-worker.js", "utf8"), { self: worker, URL });
async function push(data) { let pending; handlers.push({data:{json:()=>data},waitUntil: promise=>{pending=promise;}}); await pending; }
await push({title:"New moving enquiry",url:"/leads/42",tag:"lead-42",body:"Sensitive customer information"});
assert.equal(notices.at(-1).options.data.path,"/leads/42");
assert(!JSON.stringify(notices).includes("Sensitive"));
assert.equal(notices.at(-1).options.silent,true,"Foreground app uses its optional ping, not two simultaneous sounds");
assert.equal(messages.at(-1).playSound,true);
clients=[]; await push({title:"New contact enquiry",url:"/support",tag:"support-9"});
assert.equal(notices.at(-1).options.silent,false,"Background requests normal system notification sound");
await push({title:"Private customer name",url:"https://evil.invalid/",tag:"secret"});
assert.equal(notices.at(-1).title,"Om Rudra Admin");assert.equal(notices.at(-1).options.data.path,"/app");
let pending;
handlers.notificationclick({notification:{close(){},data:{path:"https://evil.invalid/"}},waitUntil:promise=>{pending=promise;}});await pending;
assert.equal(opened,"https://admin.omrudrapackersandmovers.com/app");
clients=[windowClient];handlers.notificationclick({notification:{close(){},data:{path:"/support"}},waitUntil:promise=>{pending=promise;}});await pending;
assert.equal(navigated,"https://admin.omrudrapackersandmovers.com/support");
console.log("PWA checks passed: real icon sizes, install manifest, worker registration, private-data cache exclusion, safe alert content/navigation and foreground/background sound behavior.");
