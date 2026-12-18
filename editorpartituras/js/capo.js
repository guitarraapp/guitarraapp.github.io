// 11.3: calculadora de cejilla
import { el, dialog, toast } from "./util.js";
import { capoOptions, keyName, soundsIn } from "./transpose.js";

const ES_KEYS = (minor) => Array.from({ length: 12 }, (_, pc) => [pc, keyName(pc, minor, true)]);

// info = trInfo() del editor; setTr(k, capo); saveCapo(n) guarda la cejilla en la pieza
export async function capoDialog({ info, setTr, saveCapo, pieceCapo = 0, getInfo }) {
  const { key } = info;
  const minor = key.minor;
  const cur = (key.pc + info.k + info.capo + 120) % 12; // lo que suena ahora
  // 1) quiero que suene en…
  const target = el("select", {}, ...ES_KEYS(minor).map(([pc, n]) => el("option", { value: pc, text: n })));
  target.value = String(cur);
  const opts = el("div", { class: "cp-opts" });
  const drawOpts = () => {
    const t = Number(target.value);
    opts.innerHTML = "";
    const k0 = ((t - key.pc) % 12 + 12) % 12; // subir desde el original
    // con las posiciones de siempre (las de la pieza)
    const same = el("div", { class: "cp-opt main" },
      el("span", {}, el("b", { text: `Posiciones de siempre (${keyName(key.pc, minor, true)})` }), " — ",
        k0 === 0 ? "sin cejilla: es el tono original" : k0 <= 9 ? `cejilla en el traste ${k0}` : "habría que poner la cejilla muy arriba"),
      el("button", { class: "btn small", type: "button", text: "Usar", onclick: () => { setTr(0, k0 <= 11 ? k0 : 0); done(); } }));
    opts.append(same);
    opts.append(el("div", { class: "muted small", text: "O con posiciones fáciles:" }));
    for (const o of capoOptions(t, minor)) {
      if (o.shape === key.pc || o.capo === 0) continue; // sin cejilla ya sale abajo
      const k = ((o.shape - key.pc + 18) % 12) - 6;
      opts.append(el("div", { class: "cp-opt" },
        el("span", {}, el("b", { text: `Posiciones de ${keyName(o.shape, minor, true)}` }), " — ", o.capo ? `cejilla en el traste ${o.capo}` : "sin cejilla"),
        el("button", { class: "btn small", type: "button", text: "Usar", title: "Ver los acordes con esas posiciones; el acompañamiento suena en el tono elegido", onclick: () => { setTr(k, o.capo); done(); } })));
    }
    opts.append(el("div", { class: "cp-opt" },
      el("span", {}, el("b", { text: `Sin cejilla: acordes en ${keyName(t, minor, true)}` })),
      el("button", { class: "btn small", type: "button", text: "Usar", onclick: () => { setTr(((t - key.pc + 18) % 12) - 6, 0); done(); } })));
  };
  target.onchange = drawOpts;
  // 2) tengo la cejilla en… y toco posiciones de… → ¿en qué suena?
  const cFret = el("input", { type: "number", min: 0, max: 11, value: info.capo || 0, style: { width: "60px" } });
  const cShape = el("select", {}, ...ES_KEYS(minor).map(([pc, n]) => el("option", { value: pc, text: n })));
  cShape.value = String((key.pc + info.k + 120) % 12);
  const cOut = el("b");
  const calc = () => { cOut.textContent = keyName(soundsIn(Number(cShape.value), Math.max(0, Math.min(11, Number(cFret.value) || 0))), minor, true); };
  cFret.oninput = calc; cShape.onchange = calc; calc();
  // 3) guardar la cejilla con la pieza
  const keep = el("input", { type: "checkbox" }); keep.checked = Boolean(pieceCapo);
  let close = null;
  const done = () => { close?.(); };
  drawOpts();
  const body = el("div", { class: "f3-form cp" },
    el("p", { class: "muted small", text: `Tono de la pieza: ${keyName(key.pc, minor, true)} (según su último acorde). La cejilla sube el sonido: los acordes se ven con las posiciones que tocas y el acompañamiento suena en el tono real.` }),
    el("label", { class: "vr-inline" }, el("b", { text: "Quiero que suene en " }), target),
    opts,
    el("hr"),
    el("div", { class: "vr-inline" }, el("span", { text: "Tengo la cejilla en el traste" }), cFret, el("span", { text: "y toco posiciones de" }), cShape, el("span", { text: "→ suena en" }), cOut),
    el("label", { class: "check" }, keep, " Guardar con la pieza la cejilla que elija (para que la próxima vez ya esté puesta)"));
  await dialog({ title: "🎸 Cejilla", help: "practica", body, wide: true,
    onOpen: (content) => { close = () => content.parentElement.querySelector(".modal-footer .btn")?.click(); },
    buttons: [{ label: "Cerrar", primary: true, value: true }] });
  const capo = (getInfo ? getInfo() : info).capo || 0;
  if (keep.checked && capo !== pieceCapo) { await saveCapo(capo); toast(capo ? `Cejilla ${capo} guardada con la pieza.` : "La pieza queda sin cejilla."); }
  else if (!keep.checked && pieceCapo) { await saveCapo(0); toast("La pieza ya no guarda cejilla."); }
}
