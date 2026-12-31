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
execFileSync("unzip", ["-q", ".site-bundle.zip", "-d", ".deploy-source"]);

const siteRoot = path.resolve(".deploy-source/caminho-da-palavra-2027");
for (const required of ["index.html", "app.js", "styles.css", "plan.js", "books.js", "sw.js", "manifest.webmanifest"]) {
  if (!fs.existsSync(path.join(siteRoot, required))) throw new Error(`Arquivo obrigatório ausente: ${required}`);
}
fs.cpSync(siteRoot, path.resolve("public"), { recursive: true });
console.log("Caminho da Palavra preparado: public/ contém o site estático completo.");
