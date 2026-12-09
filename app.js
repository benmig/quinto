const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const api = () => window.QuintoAPI;

let cards = {};          // cartes utilisées par la partie en cours
let effects = [];
let S = null;            // état de la partie
let sel = null;          // index de la carte sélectionnée dans la main
let nPlayers = 2;

/* ---------- Carte (HTML) ---------- */
function cardHTML(c) {
  if (!c) return '<div class="card"></div>';
  const long = (c.rule || "").length > 105 ? " long" : "";
  return `<div class="card ${c.category}"><div class="face">
    <div class="c-head"><span class="c-name">${esc(c.name)}</span><span class="c-tag">${c.category}</span></div>
    <div class="c-art">${esc(c.icon)}</div>
    <div class="c-rule${long}">${esc(c.rule)}</div>
    <div class="c-foot"><span>n° ${c.id}</span><span>×${c.qty}</span></div></div></div>`;
}

/* ---------- Onglets ---------- */
document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x === t));
  $("view-play").hidden = t.dataset.v !== "play";
  $("view-create").hidden = t.dataset.v !== "create";
}));

/* ---------- Jeu ---------- */
async function loadCards() {
  const list = await api().get_cards();
  cards = {};
  list.forEach((c) => (cards[c.id] = c));
  return list;
}

document.querySelectorAll(".choice").forEach((b) => b.addEventListener("click", () => {
  nPlayers = Number(b.dataset.n);
  document.querySelectorAll(".choice").forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
}));

async function startGame() {
  await loadCards();
  S = await api().new_game(nPlayers);
  sel = null;
  $("menu").hidden = true;
  $("table").hidden = false;
  render();
}
$("start").onclick = startGame;
$("b-new").onclick = startGame;
$("b-log").onclick = () => $("log").classList.toggle("open");
$("log").onclick = () => $("log").classList.remove("open");
$("b-quit").onclick = () => { $("table").hidden = true; $("menu").hidden = false; };

async function call(fn, ...args) {
  S = await api()[fn](...args);
  sel = null;
  render();
}
$("b-play").onclick = () => call("play", sel);
$("b-end").onclick = () => call("end_turn");
$("hand").onclick = (e) => {
  const h = e.target.closest(".hc");
  if (!h || !S || !S.my_turn) return;
  const i = Number(h.dataset.i);
  sel = sel === i ? null : i;
  render();
};
$("m-opts").onclick = (e) => {
  const b = e.target.closest(".mo");
  if (!b || b.disabled || (S.prompt && S.prompt.ok)) return;
  call("answer", JSON.parse(b.dataset.v));
};
$("m-ok").onclick = () => call("answer", null);

function render() {
  if (!S) return;
  const over = S.winner !== null;
  // adversaires
  $("opps").innerHTML = S.players.slice(1).map((p, k) => `
    <div class="opp ${S.cur === k + 1 && !over ? "active" : ""}">
      <div>${esc(p.name)}${p.fort ? " 🏰" : ""}</div>
      <div class="backs">${'<span class="cb"></span>'.repeat(Math.min(p.count, 9))}</div>
      <div class="oc">${p.count} carte${p.count > 1 ? "s" : ""}</div></div>`).join("");
  // centre
  $("center").innerHTML = `
    <div class="pile"><div class="cback"><span>${S.deck}</span></div><div class="plabel">Pioche</div></div>
    <div class="pile">${S.top != null ? cardHTML(cards[S.top]) : '<div class="slot">vide</div>'}
      <div class="plabel">Défausse (${S.discard})</div></div>
    ${S.magnets.length ? `<div id="mags">${S.magnets.map((m) =>
      `<span>🧲 ${esc(m.owner)} vise ${esc(cards[m.target].name)}</span>`).join("")}</div>` : ""}`;
  // main (les cartes se chevauchent davantage quand la main grossit)
  const mobile = matchMedia("(max-width: 820px)").matches;
  const n = S.hand.length, avail = $("me").clientWidth - 40, cw = mobile ? 92 : 158;
  const step = mobile ? 54 : (n > 1 ? Math.max(22, Math.min(124, (avail - cw) / (n - 1))) : 124);
  const sl = $("hand").scrollLeft;
  $("hand").style.setProperty("--ov", `${step - cw}px`);
  $("hand").innerHTML = S.hand.map((id, i) =>
    `<div class="hc ${sel === i ? "sel" : ""} ${S.playable[i] ? "can" : ""}" data-i="${i}">${cardHTML(cards[id])}</div>`).join("");
  $("hand").scrollLeft = sl;
  const zoom = $("zoom");  // aperçu agrandi de la carte sélectionnée (téléphone)
  zoom.hidden = !(S.my_turn && !S.prompt && sel !== null);
  if (!zoom.hidden) zoom.innerHTML = cardHTML(cards[S.hand[sel]]);
  // statut + boutons
  const mine = S.my_turn && !S.prompt;
  let msg = "";
  if (over) msg = `🏆 ${S.players[S.winner].name} gagne la partie !`;
  else if (S.prompt) msg = "Une décision est attendue…";
  else msg = `À vous : jouez autant de cartes ACTION que vous voulez, puis terminez votre tour. (${S.hand.length} cartes en main)`;
  if (!over && !S.prompt && S.players[0].fort) msg += " 🏰 Vous êtes intouchable jusqu'à votre prochain tour.";
  $("status").textContent = msg;
  $("b-play").disabled = !(mine && sel !== null && S.playable[sel]);
  $("b-end").disabled = !mine;
  $("buttons").querySelectorAll("button:not(#b-new):not(#b-log)").forEach((b) => (b.hidden = over));
  $("b-new").hidden = !over;
  const log = $("log");
  log.innerHTML = S.log.map((l) => `<div>${esc(l)}</div>`).join("");
  log.scrollTop = log.scrollHeight;
  renderModal();
}

function renderModal() {
  const pr = S.prompt;
  $("modal").hidden = !pr;
  if (!pr) return;
  $("m-title").textContent = pr.title;
  $("m-opts").innerHTML = pr.options.map((o) => {
    const v = esc(JSON.stringify(o.value));
    return o.card != null
      ? `<button class="mo cardopt" data-v="${v}" ${pr.ok ? "disabled" : ""}>${cardHTML(cards[o.card])}</button>`
      : `<button class="mo txt" data-v="${v}">${esc(o.label)}</button>`;
  }).join("");
  $("m-ok").hidden = !pr.ok;
}

/* ---------- Création ---------- */
let draft = [];
let cur = null;
let armDel = false, armReset = false;

function fillEffects() {
  $("f-eff").innerHTML = effects.map((e) => `<option value="${e.key}">${esc(e.label)}</option>`).join("");
}
function renderList() {
  const total = draft.reduce((s, c) => s + Number(c.qty || 0), 0);
  $("cr-total").textContent = `${draft.length} cartes · ${total} dans le paquet`;
  $("cr-rows").innerHTML = draft.map((c, i) => `
    <div class="cr-row ${i === cur ? "on" : ""}" data-i="${i}">
      <span>${esc(c.icon)}</span><span>${esc(c.name)}<br><small>${c.category}</small></span>
      <small>×${c.qty}</small><small>n°${c.id}</small></div>`).join("");
}
function loadForm() {
  const c = draft[cur];
  const has = !!c;
  ["f-name", "f-cat", "f-qty", "f-eff", "f-icon", "f-rule", "cr-del"].forEach((id) => ($(id).disabled = !has));
  if (!has) { $("preview").innerHTML = ""; return; }
  $("f-name").value = c.name; $("f-cat").value = c.category; $("f-qty").value = c.qty;
  $("f-eff").value = c.effect; $("f-icon").value = c.icon; $("f-rule").value = c.rule;
  renderPreview();
}
function renderPreview() { if (draft[cur]) $("preview").innerHTML = cardHTML(draft[cur]); }
function edit() {
  const c = draft[cur];
  if (!c) return;
  c.name = $("f-name").value; c.qty = Math.max(0, Number($("f-qty").value) || 0);
  c.icon = $("f-icon").value || "🂠"; c.rule = $("f-rule").value;
  c.category = $("f-cat").value; c.effect = $("f-eff").value;
  renderPreview(); renderList();
}
["f-name", "f-qty", "f-icon", "f-rule", "f-eff"].forEach((id) => $(id).addEventListener("input", edit));
$("f-cat").addEventListener("change", () => {
  const c = draft[cur];
  c.category = $("f-cat").value;
  if (c.category === "COLLECTION") c.effect = "collection";
  else if (c.effect === "collection") c.effect = "none";
  $("f-eff").value = c.effect;
  renderPreview(); renderList();
});
$("cr-rows").onclick = (e) => {
  const r = e.target.closest(".cr-row");
  if (!r) return;
  cur = Number(r.dataset.i); disarm(); loadForm(); renderList();
};
$("cr-add").onclick = () => {
  const id = draft.reduce((m, c) => Math.max(m, c.id), 0) + 1;
  draft.push({ id, name: "Nouvelle carte", qty: 1, category: "ACTION", effect: "none", icon: "✨", rule: "" });
  cur = draft.length - 1; disarm(); loadForm(); renderList();
  $("cr-rows").scrollTop = $("cr-rows").scrollHeight;
};
function disarm() {
  armDel = armReset = false;
  $("cr-del").textContent = "Supprimer";
  $("cr-reset").textContent = "Rétablir les cartes d'origine";
}
$("cr-del").onclick = () => {
  if (!armDel) { armDel = true; $("cr-del").textContent = "Confirmer la suppression"; return; }
  draft.splice(cur, 1);
  cur = draft.length ? Math.min(cur, draft.length - 1) : null;
  disarm(); loadForm(); renderList();
};
$("cr-reset").onclick = async () => {
  if (!armReset) { armReset = true; $("cr-reset").textContent = "Confirmer le rétablissement"; return; }
  draft = await api().reset_cards();
  cur = 0; disarm(); loadForm(); renderList();
  $("cr-msg").textContent = "Cartes d'origine rétablies.";
};
$("cr-save").onclick = async () => {
  draft = await api().save_cards(draft);
  cur = Math.min(cur ?? 0, draft.length - 1);
  loadForm(); renderList();
  $("cr-msg").textContent = "Enregistré ✓ — ces changements s'appliquent à la prochaine partie.";
};

(async () => {
  effects = await api().get_effects();
  fillEffects();
  draft = await loadCards();
  cur = draft.length ? 0 : null;
  loadForm(); renderList();
})();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
