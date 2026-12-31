import fs from "node:fs";
import path from "node:path";

const file = path.resolve("public/index.html");
let html = fs.readFileSync(file, "utf8");
const note = /<p class="reminder-note">[\s\S]*?<\/p>/;
if (!note.test(html)) throw new Error("Não foi possível localizar a observação dos lembretes.");
html = html.replace(note, '<p class="reminder-note">Mantenha esta página aberta em uma aba do navegador para que os horários sejam conferidos e os lembretes apareçam.</p>');
fs.writeFileSync(file, html, "utf8");
console.log("Orientação dos lembretes simplificada e mantida transparente.");
