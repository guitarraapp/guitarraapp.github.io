// Fase 11.2: «Mis estilos». Ver los estilos, copiar uno y cambiarlo, o crear uno nuevo.
// Se guardan en los ajustes (van en las copias de seguridad) y se comprueban antes de guardarlos.
import { el, dialog, confirmDialog, toast } from "./util.js";
import { getSettings, saveSettings } from "./db.js";
import { BUILTIN_STYLES, INSTRUMENTS, checkStyle, styleToText, textToParts, DRUM_KEYS } from "./styles.js";
import { sanitizeUserStyles } from "./model.js";

const LEGEND = `Cada línea es un instrumento y cada carácter una casilla del compás (los espacios solo ayudan a leer).
Batería: X fuerte · x normal · o suave · g muy suave · . nada.   Instrumentos: ${Object.keys(DRUM_KEYS).join(", ")}.
bajo: R fundamental · r suave · 5 quinta · L quinta grave · 8 octava · 3 tercera · 7 séptima · 6 sexta · 2 novena · a/b nota de paso al acorde siguiente · - o . sigue sonando · _ silencio
acordes: D/U rasgueo abajo/arriba · d/u suaves · X apagado · K corto · C a la vez · c suave · P mantenido · B nota grave · 1-6 una nota (1 = la más grave) · - o . sigue sonando · _ apagar
[A] es la base, [B] la variación más llena y [Redoble] el último compás de cada frase (solo hace falta poner lo que cambia).`;

async function loadMine() { return sanitizeUserStyles((await getSettings()).userStyles || []); }
async function saveMine(list) { const s = await getSettings(); s.userStyles = sanitizeUserStyles(list); await saveSettings(s); }

export async function openMyStyles({ current = "", ts = "4/4", onUse } = {}) {
  let mine = await loadMine();
  const listBox = el("div", { class: "ms-list" });
  const draw = () => {
    listBox.innerHTML = "";
    const groups = new Map();
    for (const st of [...BUILTIN_STYLES, ...mine]) { const g = st.group || "Mis estilos"; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(st); }
    for (const [g, list] of groups) {
      listBox.append(el("h4", { text: g }));
      for (const st of list) {
        const isMine = st.id.startsWith("u_");
        listBox.append(el("div", { class: "ms-row" + (st.id === current ? " cur" : "") },
          el("span", { class: "ms-name" }, el("b", { text: st.name }), el("small", { class: "muted", text: `  ${st.ts || st.beats + " pulsos"}` })),
          el("span", { class: "ms-btns" },
            el("button", { class: "btn small", type: "button", text: "Usar", title: "Usar este estilo en esta pieza", onclick: () => { onUse?.(st.id); current = st.id; toast(`Estilo: ${st.name}`); draw(); } }),
            isMine ? el("button", { class: "btn small", type: "button", text: "✎ Editar", onclick: () => edit(st) })
              : el("button", { class: "btn small", type: "button", text: "Copiar y cambiar", onclick: () => edit({ ...st, id: "", name: st.name + " (mío)", group: "Mis estilos" }) }),
            isMine ? el("button", { class: "btn small danger", type: "button", text: "✕", title: "Borrar", onclick: async () => {
              if (!(await confirmDialog("Borrar estilo", `¿Borrar «${st.name}»? Las piezas que lo usen pasarán a «Automático».`, "Borrar", true))) return;
              mine = mine.filter(x => x.id !== st.id); await saveMine(mine); draw();
            } }) : "")));
      }
    }
  };
  const edit = async (st0) => {
    const st = checkStyle(st0).style;
    const name = el("input", { type: "text", value: st.name, maxlength: 50 });
    const beats = el("input", { type: "number", min: 1, max: 16, value: st.beats, style: { width: "60px" } });
    const steps = el("input", { type: "number", min: 1, max: 48, value: st.steps, style: { width: "60px" } });
    const tsIn = el("input", { type: "text", value: st.ts, placeholder: "4/4", style: { width: "60px" } });
    const swing = el("input", { type: "range", min: 0, max: 1, step: 0.05, value: st.swing, style: { width: "120px" } });
    const crash = el("input", { type: "checkbox" }); crash.checked = st.crash;
    const sel = (list, v, empty) => { const s = el("select", {}, ...(empty ? [el("option", { value: "", text: empty })] : []), ...list.map(([id, n]) => el("option", { value: id, text: n }))); s.value = v; return s; };
    const chords = sel(INSTRUMENTS.chords, st.chords), bass = sel(INSTRUMENTS.bass, st.bass, "Sin bajo"), kit = sel(INSTRUMENTS.drums, st.kit);
    const ta = el("textarea", { class: "ms-grid", rows: 16, spellcheck: "false" }); ta.value = styleToText(st);
    const errBox = el("div", { class: "ms-err" });
    const body = el("div", { class: "f3-form ms-edit" },
      el("div", { class: "vr-inline" }, el("label", {}, "Nombre ", name)),
      el("div", { class: "vr-inline" }, el("label", { title: "Pulsos que dura la cuadrícula (en 6/8 y 12/8, en corcheas)" }, "Pulsos ", beats),
        el("label", { title: "Casillas de la cuadrícula: 16 = semicorcheas en 4/4, 8 = corcheas" }, "Casillas ", steps),
        el("label", { title: "Solo informativo: para qué compás está pensado" }, "Compás ", tsIn),
        el("label", { title: "Swing: retrasa las corcheas a contratiempo (0 = recto, 1 = tresillo)" }, "Swing ", swing),
        el("label", { class: "check" }, crash, " Platillo tras los redobles")),
      el("div", { class: "vr-inline" }, el("label", {}, "Acordes ", chords), el("label", {}, "Bajo ", bass), el("label", {}, "Batería ", kit)),
      ta, errBox, el("pre", { class: "ms-legend", text: LEGEND }));
    let result = null;
    const v = await dialog({
      title: st0.id ? `Editar «${st.name}»` : "Nuevo estilo", help: "estilos", body, wide: true,
      buttons: [{ label: "Cancelar", value: null }, { label: "Guardar", primary: true,
        validate: () => {
          const { parts, errors: e1 } = textToParts(ta.value);
          const cand = { id: st0.id && st0.id.startsWith("u_") ? st0.id : "u_" + Math.random().toString(36).slice(2, 10), name: name.value, group: "Mis estilos",
            beats: Number(beats.value), steps: Number(steps.value), ts: tsIn.value.trim(), swing: Number(swing.value), crash: crash.checked,
            chords: chords.value, bass: bass.value, kit: kit.value, A: parts.A, B: parts.B, R: parts.R };
          const r = checkStyle(cand);
          const errs = [...e1, ...r.errors];
          errBox.textContent = errs.length ? "⚠ " + errs.slice(0, 8).join("\n⚠ ") : "";
          if (errs.length) return false;
          result = r.style; return true;
        }, value: () => result }],
    });
    if (!v) return;
    const i = mine.findIndex(x => x.id === v.id);
    if (i >= 0) mine[i] = v; else mine.push(v);
    await saveMine(mine);
    toast(`Guardado «${v.name}» en Mis estilos.`);
    draw();
  };
  draw();
  const newBtn = el("button", { class: "btn small", type: "button", text: "＋ Estilo nuevo en blanco", onclick: () => edit({ id: "", name: "Mi estilo", beats: 4, steps: 16, ts: ts || "4/4",
    A: { bombo: "X.......X.......", caja: "....X.......X...", charles: "x.x.x.x.x.x.x.x.", bajo: "R.......5.......", acordes: "D...D.U...U.D.U." } }) });
  await dialog({ title: "🎸 Estilos de acompañamiento", help: "estilos", body: el("div", {}, el("p", { class: "muted small", text: "«Usar» lo pone en esta pieza. Los de la app no se pueden cambiar, pero puedes copiarlos y cambiar la copia." }), newBtn, listBox), wide: true });
}
