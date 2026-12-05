// node foxpos.cjs t1,t2,… → JSON [[sx, sy, z, face], …] — где лиса на экране (для обрезки плотных рядов)
const fs = require("fs"), path = require("path"), vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const cfg = html.match(/const CFG = (\{.*?\});<\/script>/)[1];
let Motion; try { Motion = require(path.join(__dirname, "../../../../utils/node_modules/motion")); } catch (e) { Motion = {}; }
const ctx = { Motion, console, Math };
vm.createContext(ctx);
const src = ["core.js", "paper.js", "fox.js", "world.js", "scenes.js"].map((f) => fs.readFileSync(path.join(__dirname, "src", f), "utf8")).join("\n");
vm.runInContext(`const CFG = ${cfg};\n${src}\ntry { initWorld(); } catch (e) {}\ninitScenes();\nthis.__f = (t) => { const s = foxAt(t), c = camAt(t); if (!s) return null; return [(s.x - c[0]) * c[2] + 960, (s.y - c[1]) * c[2] + 540, c[2], s.face || 1, ((s.groundY || GROUND) - c[1]) * c[2] + 540]; };`, ctx);
console.log(JSON.stringify(process.argv[2].split(",").map((t) => ctx.__f(+t))));
