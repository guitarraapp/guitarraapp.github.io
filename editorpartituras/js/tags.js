// 11.20: etiquetas con sugerencias. Al escribir en un campo «separadas por comas», propone las que ya existen
// (sin importar mayúsculas ni acentos) y avisa si escribes una casi igual a otra («Amec» y «AMEC»).
import { el } from "./util.js";
import { listPieces } from "./model.js";

const key = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export async function allTags() {
  const counts = new Map();
  try { for (const p of await listPieces()) for (const t of p.tags || []) counts.set(t, (counts.get(t) || 0) + 1); } catch { /* sin biblioteca: sin sugerencias */ }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).map(([t]) => t);
}

// Engancha las sugerencias a un <input>. Devuelve el contenedor de sugerencias (ya colocado tras el input).
export function wireTagInput(input, extra = []) {
  const box = el("div", { class: "tag-sugg", hidden: true });
  input.after(box);
  input.setAttribute("autocomplete", "off");
  let tags = [...new Set(extra)];
  allTags().then(t => { tags = [...new Set([...t, ...extra])]; render(); });
  const parts = () => input.value.split(",");
  const current = () => { const p = parts(); return p[p.length - 1].trim(); };
  const used = () => new Set(parts().slice(0, -1).map(key).filter(Boolean));
  const put = (t) => {
    const p = parts(); p[p.length - 1] = " " + t;
    input.value = p.map(x => x.trim()).filter(Boolean).join(", ") + ", ";
    input.focus();
    render();
  };
  // al salir del campo: si una etiqueta solo cambia en mayúsculas o acentos, se usa la que ya existe
  const unify = () => {
    const byKey = new Map(tags.map(t => [key(t), t]));
    const out = [], seen = new Set();
    for (const x of input.value.split(",").map(x => x.trim()).filter(Boolean)) {
      const k = key(x); if (seen.has(k)) continue; seen.add(k);
      out.push(byKey.get(k) || x);
    }
    const v = out.join(", ");
    if (v !== input.value.replace(/,\s*$/, "").trim()) input.value = v;
  };
  function render() {
    const q = key(current()), u = used();
    box.innerHTML = "";
    const list = tags.filter(t => !u.has(key(t)) && (!q || key(t).includes(q)) && key(t) !== q).sort((a, b) => (key(b).startsWith(q) - key(a).startsWith(q))).slice(0, 8);
    const same = q ? tags.find(t => key(t) === q && t !== current()) : null;
    if (same) box.append(el("span", { class: "muted small", text: "Ya existe como " }), el("button", { class: "tag tag-btn", type: "button", text: same, onmousedown: (e) => { e.preventDefault(); put(same); } }));
    else if (list.length) {
      box.append(el("span", { class: "muted small", text: q ? "¿Esta? " : "Tus etiquetas: " }));
      for (const t of list) box.append(el("button", { class: "tag tag-btn", type: "button", text: t, onmousedown: (e) => { e.preventDefault(); put(t); } }));
    }
    box.hidden = !box.childElementCount;
  }
  input.addEventListener("input", render);
  input.addEventListener("focus", render);
  input.addEventListener("blur", unify);
  // Enter guarda la ventana antes de que el campo pierda el foco: se unifica antes (va antes que la ventana)
  const onEnter = (e) => { if (!input.isConnected) { document.removeEventListener("keydown", onEnter, true); return; } if (e.key === "Enter" && e.target === input) unify(); };
  document.addEventListener("keydown", onEnter, true);
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !current()) return;
    const first = box.querySelector(".tag-btn"); if (!first || box.hidden) return;
    e.preventDefault(); put(first.textContent);
  });
  return box;
}
