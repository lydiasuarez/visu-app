// Interfaz de revisión VISU (JS sin dependencias).
"use strict";

const STATUS_LABEL = { exam: "examen", problem: "problema", discarded: "descartada" };
const DECISION_LABEL = { auto: "auto (regla)", exam: "examen (forzar)", problem: "problema", discard: "descartar" };

let fichas = [];
let problemTypes = [];
let selectedId = null;
let draft = null; // copia editable del review de la ficha seleccionada
let dirty = false;

const $ = (sel) => document.querySelector(sel);

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function api(method, url, body) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const r = await fetch(url, opts);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail ?? data));
  return data;
}

async function load() {
  problemTypes = (await api("GET", "/api/meta")).problem_types;
  fichas = await api("GET", "/api/fichas");
  renderCounters();
  renderList();
  if (!selectedId && fichas.length) select(visible()[0]?.ficha.id ?? fichas[0].ficha.id);
}

function renderCounters() {
  const c = { exam: 0, problem: 0, discarded: 0 };
  let reviewed = 0;
  for (const f of fichas) { c[f.status]++; if (f.reviewed) reviewed++; }
  $("#counters").textContent =
    `examen ${c.exam} · problema ${c.problem} · descartadas ${c.discarded} · revisadas ${reviewed} de ${fichas.length}`;
}

function visible() {
  const filter = $("#filter").value;
  const q = $("#search").value.trim().toLowerCase();
  return fichas.filter((f) => {
    if (filter === "exam" && f.status !== "exam") return false;
    if (filter === "problem" && f.status !== "problem") return false;
    if (filter === "discarded" && f.status !== "discarded") return false;
    if (filter === "warnings" && !(f.ficha.warnings || []).length) return false;
    if (filter === "unreviewed" && f.reviewed) return false;
    if (q) {
      const hay = [f.ficha.species_raw, f.ficha.common_name, f.gbif?.proposed_name, f.review.answer_name]
        .filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderList() {
  const groups = new Map();
  for (const f of visible()) {
    if (!groups.has(f.doc_slug)) groups.set(f.doc_slug, []);
    groups.get(f.doc_slug).push(f);
  }
  let html = "";
  for (const [slug, items] of groups) {
    html += `<h4>${esc(items[0].ficha.source_file || slug)} (${items.length})</h4>`;
    for (const f of items) {
      html += `<div class="row ${f.ficha.id === selectedId ? "sel" : ""}" data-id="${esc(f.ficha.id)}">
        <span class="mark" title="revisada">${f.reviewed ? "✔" : ""}</span>
        <span class="name">${esc(f.ficha.species_raw)}</span>
        ${(f.ficha.warnings || []).length ? '<span class="warn" title="avisos del extractor">⚠</span>' : ""}
        <span class="badge ${f.status}">${STATUS_LABEL[f.status]}</span></div>`;
    }
  }
  $("#list").innerHTML = html || "<p style='padding:.5em'>Ninguna ficha con este filtro.</p>";
  $("#list").querySelectorAll(".row").forEach((el) => el.addEventListener("click", () => select(el.dataset.id)));
}

function current() { return fichas.find((f) => f.ficha.id === selectedId); }

function select(id) {
  if (dirty && id !== selectedId && !confirm("Hay cambios sin guardar. ¿Descartarlos?")) return;
  selectedId = id;
  const f = current();
  draft = JSON.parse(JSON.stringify(f.review));
  // Asegura una entrada por foto.
  const byFile = new Map(draft.images.map((d) => [d.file, d]));
  draft.images = f.ficha.images.map((img) => byFile.get(img.file) || { file: img.file, discard: false });
  dirty = false;
  renderList();
  renderDetail(f.status, f.problems);
  $("#list .row.sel")?.scrollIntoView({ block: "nearest" });
}

function kv(rows) {
  return `<table class="kv">${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v ?? "—")}</td></tr>`).join("")}</table>`;
}

function problemsHtml(problems) {
  if (!problems.length) return "<p>Sin problemas.</p>";
  return `<ul class="problems">${problems.map((p) =>
    `<li><b>${esc(p.type)}</b>: ${esc(p.detail)}${p.proposed_name ? ` → <i>${esc(p.proposed_name)}</i>` : ""}</li>`).join("")}</ul>`;
}

function renderDetail(status, problems) {
  const f = current();
  const fi = f.ficha, g = f.gbif;
  const photos = fi.images.map((img, i) => {
    const d = draft.images[i];
    return `<div class="photo ${d.discard ? "discard" : ""}">
      <img src="${esc(f.image_urls[i])}" alt="foto ${i + 1}">
      <label><input type="checkbox" data-img="${i}" ${d.discard ? "checked" : ""}> descartar foto</label>
      <small>${esc(img.file)} · ${img.width_px}×${img.height_px}</small></div>`;
  }).join("");
  const tax = g?.taxonomy || {};
  const gbifBlock = g ? `
    ${kv([["estado GBIF", g.status], ["nombre de entrada", g.input_name], ["nombre limpio", g.cleaned_name],
          ["propuesta", g.proposed_name], ["rango", g.rank], ["clave GBIF", g.gbif_key], ["confianza", g.confidence],
          ["tipo de coincidencia", g.match_type]])}
    <h4>Taxonomía (latín)</h4>
    ${kv([["reino", tax.kingdom], ["filo", tax.phylum], ["clase", tax.class], ["orden", tax.order],
          ["familia", tax.family], ["género", tax.genus]])}
    <h4>Notas</h4>${(g.notes || []).length ? `<ul>${g.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : "<p>—</p>"}
    <h4>Alternativas</h4>${(g.alternatives || []).length ? `<ul>${g.alternatives.map((a) => `<li>${esc(typeof a === "string" ? a : JSON.stringify(a))}</li>`).join("")}</ul>` : "<p>—</p>"}`
    : "<p class='warn'>Sin validación GBIF.</p>";

  const extra = draft.extra_problems.map((p, i) =>
    `<li><b>${esc(p.type)}</b>: ${esc(p.detail)}${p.proposed_name ? ` → <i>${esc(p.proposed_name)}</i>` : ""}
     <button data-rm="${i}">quitar</button></li>`).join("");

  $("#detail").innerHTML = `
    <h2><i>${esc(fi.species_raw)}</i> <span class="badge ${status}" id="live-badge">${STATUS_LABEL[status]}</span></h2>
    <div>${esc(fi.source_file)} · página ${esc(fi.page)} · <code>${esc(fi.id)}</code></div>
    <div class="photos">${photos}</div>
    <div class="cols">
      <div><h3>Datos extraídos</h3>
        ${kv([["grupo", fi.group_header], ["filo", fi.phylum_es], ["clase", fi.class_es], ["orden", fi.order_es],
              ["familia", fi.family_es], ["nombre común", fi.common_name], ["nombre en el temario", fi.species_raw]])}
        <h4>Avisos del extractor</h4>
        ${(fi.warnings || []).length ? `<ul class="warn">${fi.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : "<p>—</p>"}
      </div>
      <div><h3>GBIF</h3>${gbifBlock}</div>
      <div><h3>Estado calculado: <span class="badge ${status}" id="live-badge2">${STATUS_LABEL[status]}</span></h3>
        <div id="live-problems">${problemsHtml(problems)}</div>
        <p class="warn"><small>Los problemas (salvo taxonomy_error) dejan la ficha fuera del examen salvo que fuerces «examen».
        Las propuestas no se aplican solas: usa «nombre corregido».</small></p>
      </div>
    </div>
    <fieldset><legend>Revisión</legend>
      <label>Decisión: <select id="decision">${Object.entries(DECISION_LABEL).map(([k, v]) =>
        `<option value="${k}" ${draft.decision === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label>Nombre corregido (respuesta del examen; vacío = nombre del temario):
        <input type="text" id="answer_name" value="${esc(draft.answer_name)}"></label>
      <button id="use-gbif" ${g?.proposed_name ? "" : "disabled"}>Usar propuesta GBIF${g?.proposed_name ? `: ${esc(g.proposed_name)}` : ""}</button>
      <h4>Problemas manuales</h4>
      <ul>${extra || "<li>—</li>"}</ul>
      <div>
        <select id="np-type">${problemTypes.map((t) => `<option>${esc(t)}</option>`).join("")}</select>
        <input type="text" id="np-detail" placeholder="detalle (obligatorio)" style="width:280px">
        <input type="text" id="np-name" placeholder="nombre propuesto (opcional)" style="width:200px">
        <button id="np-add">Añadir problema</button>
      </div>
      <label>Comentario: <textarea id="comment">${esc(draft.comment)}</textarea></label>
      <button id="save">Guardar (s)</button><span id="save-msg">${f.review.reviewed_at ? "revisada: " + esc(f.review.reviewed_at) : "sin revisar"}</span>
    </fieldset>`;

  const changed = () => { dirty = true; $("#save-msg").textContent = "cambios sin guardar"; preview(); };
  $("#detail").querySelectorAll("input[data-img]").forEach((el) => el.addEventListener("change", () => {
    draft.images[+el.dataset.img].discard = el.checked;
    el.closest(".photo").classList.toggle("discard", el.checked);
    changed();
  }));
  $("#decision").addEventListener("change", (e) => { draft.decision = e.target.value; changed(); });
  $("#answer_name").addEventListener("input", (e) => { draft.answer_name = e.target.value || null; changed(); });
  $("#comment").addEventListener("input", (e) => { draft.comment = e.target.value; changed(); });
  $("#use-gbif").addEventListener("click", () => {
    draft.answer_name = g.proposed_name; $("#answer_name").value = g.proposed_name; changed();
  });
  $("#np-add").addEventListener("click", () => {
    const detail = $("#np-detail").value.trim();
    if (!detail) { alert("El detalle es obligatorio."); return; }
    draft.extra_problems.push({ type: $("#np-type").value, detail, proposed_name: $("#np-name").value.trim() || null });
    rerender();
  });
  $("#detail").querySelectorAll("button[data-rm]").forEach((el) => el.addEventListener("click", () => {
    draft.extra_problems.splice(+el.dataset.rm, 1); rerender();
  }));
  $("#save").addEventListener("click", save);
}

async function rerender() {
  dirty = true;
  const r = await api("POST", `/api/preview/${encodeURIComponent(selectedId)}`, draft);
  renderDetail(r.status, r.problems);
  $("#save-msg").textContent = "cambios sin guardar";
}

let previewTimer = null;
function preview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(async () => {
    try {
      const r = await api("POST", `/api/preview/${encodeURIComponent(selectedId)}`, draft);
      for (const id of ["#live-badge", "#live-badge2"]) {
        const b = $(id); b.className = "badge " + r.status; b.textContent = STATUS_LABEL[r.status];
      }
      $("#live-problems").innerHTML = problemsHtml(r.problems);
    } catch (e) { $("#save-msg").textContent = "Error: " + e.message; }
  }, 200);
}

async function save() {
  try {
    const r = await api("PUT", `/api/review/${encodeURIComponent(selectedId)}`, draft);
    const f = current();
    Object.assign(f, { review: r.review, status: r.status, problems: r.problems, reviewed: true, has_review_entry: true });
    dirty = false;
    renderCounters();
    renderList();
    select(selectedId);
    $("#save-msg").textContent = "guardado " + r.review.reviewed_at;
  } catch (e) {
    alert("No se pudo guardar: " + e.message);
  }
}

function move(delta) {
  const list = visible();
  if (!list.length) return;
  let i = list.findIndex((f) => f.ficha.id === selectedId);
  i = i < 0 ? 0 : Math.min(list.length - 1, Math.max(0, i + delta));
  select(list[i].ficha.id);
}

document.addEventListener("keydown", (e) => {
  const tag = e.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "j") move(1);
  else if (e.key === "k") move(-1);
  else if (e.key === "s") { e.preventDefault(); save(); }
});

$("#filter").addEventListener("change", renderList);
$("#search").addEventListener("input", renderList);
$("#publish-btn").addEventListener("click", async () => {
  if (dirty && !confirm("Hay cambios sin guardar en la ficha actual. ¿Publicar igualmente?")) return;
  $("#publish-output").textContent = "Publicando…";
  $("#publish-dialog").showModal();
  try {
    const r = await api("POST", "/api/publish");
    $("#publish-output").textContent =
      `${r.command ? "$ " + r.command + "\n" : ""}código de salida: ${r.exit_code ?? "—"}\n\n--- stdout ---\n${r.stdout}\n--- stderr ---\n${r.stderr}`;
  } catch (e) { $("#publish-output").textContent = "Error: " + e.message; }
});
window.addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });

load().catch((e) => { $("#detail").textContent = "Error cargando datos: " + e.message; });
