import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const bundlePath = "bundle/site-bundle.b64";
const encoded = fs.readFileSync(bundlePath, "utf8").trim();
if (!encoded || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
  throw new Error("O pacote base64 está vazio ou inválido.");
}

const archive = Buffer.from(encoded, "base64");
if (archive.length < 50000) throw new Error("O pacote reconstruído parece incompleto.");
fs.writeFileSync(".site-bundle.zip", archive);

fs.rmSync(".deploy-source", { recursive: true, force: true });
fs.rmSync("public", { recursive: true, force: true });
fs.mkdirSync(".deploy-source", { recursive: true });
fs.mkdirSync("public", { recursive: true });
if (process.platform === "win32") {
  execFileSync("powershell.exe", [
    "-NoProfile",
    "-NonInteractive",
    "-Command",
    "Expand-Archive -LiteralPath '.site-bundle.zip' -DestinationPath '.deploy-source' -Force",
  ], { stdio: "inherit" });
} else {
  execFileSync("unzip", ["-q", ".site-bundle.zip", "-d", ".deploy-source"]);
}

const siteRoot = path.resolve(".deploy-source/caminho-da-palavra-2027");
for (const required of ["index.html", "app.js", "styles.css", "plan.js", "books.js", "sw.js", "manifest.webmanifest"]) {
  if (!fs.existsSync(path.join(siteRoot, required))) throw new Error(`Arquivo obrigatório ausente: ${required}`);
}
fs.cpSync(siteRoot, path.resolve("public"), { recursive: true });

// Patch the app source without changing the original verified archive.
execFileSync(process.execPath, ["bundle/app-patch.mjs"], { stdio: "inherit" });
execFileSync(process.execPath, ["bundle/plan-modes-patch.mjs"], { stdio: "inherit" });
execFileSync(process.execPath, ["bundle/resume-patch.mjs"], { stdio: "inherit" });
execFileSync(process.execPath, ["bundle/index-patch.mjs"], { stdio: "inherit" });
execFileSync(process.execPath, ["bundle/reminder-copy-patch.mjs"], { stdio: "inherit" });

// Ensure installed PWAs check a fresh service-worker script after each deploy.
const serviceWorkerPath = path.resolve("public/sw.js");
let serviceWorker = fs.readFileSync(serviceWorkerPath, "utf8");
serviceWorker = serviceWorker.replace("caminho-palavra-2027-v1", "caminho-palavra-2027-v3");
if (!serviceWorker.includes("caminho-palavra-2027-v3")) {
  throw new Error("Não foi possível atualizar a versão do cache offline.");
}
const oldFetchHandler = `self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match('./index.html')))
  );
});`;
const freshFetchHandler = `self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const url = new URL(request.url);
  const isAppCode = /\\/(?:app|books|plan)\\.js$/.test(url.pathname);
  const preferNetwork = request.mode === 'navigate' || isAppCode;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (!preferNetwork) {
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
        return response;
      } catch { return caches.match('./index.html'); }
    }
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (response.ok) await caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    } catch {
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('./index.html');
      throw new Error('Recurso indisponível offline: ' + url.pathname);
    }
  })());
});`;
if (serviceWorker.includes(oldFetchHandler)) {
  serviceWorker = serviceWorker.replace(oldFetchHandler, freshFetchHandler);
} else {
  throw new Error("Não foi possível aplicar a atualização segura do cache offline.");
}
fs.writeFileSync(serviceWorkerPath, serviceWorker, "utf8");
fs.appendFileSync(serviceWorkerPath, "\n// Caminho da Palavra build marker: " + (process.env.COMMIT_REF || process.env.DEPLOY_ID || Date.now()) + "\n", "utf8");

// Keep the refinement inline so it is available with the cached PWA shell,
// including when the app is opened offline after its first successful visit.
const indexPath = path.resolve("public/index.html");
let html = fs.readFileSync(indexPath, "utf8");
const polishCss = fs.readFileSync("bundle/polish.css", "utf8");
const polishJs = fs.readFileSync("bundle/polish.js", "utf8");
const profileCss = fs.readFileSync("bundle/profile.css", "utf8");
const profileJs = fs.readFileSync("bundle/profile.js", "utf8");
const remindersJs = fs.readFileSync("bundle/reminders.js", "utf8");
const planStyleJs = fs.readFileSync("bundle/plan-style.js", "utf8");
if (!html.includes('id="caminho-polish-style"')) {
  html = html.replace("</head>", `<style id="caminho-polish-style">\n${polishCss}\n</style>\n</head>`);
}
if (!html.includes('id="caminho-profile-style"')) {
  html = html.replace("</head>", `<style id="caminho-profile-style">\n${profileCss}\n</style>\n</head>`);
}
// Profile storage routing must run in <head>, before the original app reads its state.
if (!html.includes('id="caminho-profile-system"')) {
  html = html.replace("</head>", `<script id="caminho-profile-system">\n${profileJs}\n</script>\n</head>`);
}
if (!html.includes('id="caminho-polish-motion"')) {
  html = html.replace("</body>", `<script id="caminho-polish-motion">\n${polishJs}\n</script>\n</body>`);
}
if (!html.includes('id="caminho-reminders"')) {
  html = html.replace("</body>", `<script id="caminho-reminders">\n${remindersJs}\n</script>\n</body>`);
}
if (!html.includes('id="caminho-plan-style-onboarding"')) {
  html = html.replace("</body>", `<script id="caminho-plan-style-onboarding">\n${planStyleJs}\n</script>\n</body>`);
}
fs.writeFileSync(indexPath, html, "utf8");

console.log("Caminho da Palavra preparado: site estático completo, com acabamento visual e movimentos acessíveis.");
