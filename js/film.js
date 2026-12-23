"use strict";
// 3D-filmen till en idé: titta, kommentera på en viss sekund och godkänn. Filmen ligger privat i lagringen (bygge.film).
const BILDTID = 1 / 15;                                   // filmerna har 15 rutor i sekunden
const filmnoter = i => (pan("filmnoter", {})[i.id] || []).filter(x => x.version === (i.bygge?.version || 1)).sort((a, b) => a.t - b.t);
const filmbeslut = i => { const b = pan("filmbeslut", {})[i.id]; return b?.version === (i.bygge?.version || 1) ? b.beslut : null; };
// Datorn läser varje kommentar själv och svarar i bygge.svar[kommentarens id]
const NOTSVAR = {last: "Läser", gors: "Ändras nu", svar: "Svar", klar: "Ändrat", fel: "Gick inte"};
function notsvar(i, n) {
  const s = i.bygge?.svar?.[n.id], st = s && NOTSVAR[s.status];
  if (!st) return el("p", "sub", igang() ? "Skickad. Datorn läser den strax." : "Skickad. Datorn läser den när den är på.");
  return el("div", "not" + (["klar", "svar"].includes(s.status) ? " bra" : s.status === "fel" ? " fel" : ""), el("b", "", st + (s.status === "klar" && s.version ? ` i version ${s.version}` : "")), s.text ? el("span", "txt", s.text) : "");
}
let filmspelare = null;                                    // behålls när sidan ritas om, så att filmen inte börjar om
function filmsteg(i) {
  if (!i.bygge?.film) return "";
  const ver = i.bygge.version || 1, noter = filmnoter(i), beslut = filmbeslut(i), k = `film${i.id}:${ver}`;
  if (!filmspelare || filmspelare.dataset.k !== i.bygge.film) { filmspelare = el("video"); filmspelare.dataset.k = i.bygge.film; filmspelare.controls = true; filmspelare.playsInline = true; filmspelare.preload = "metadata"; const x = filmspelare; signera(i.bygge.film).then(u => { x.src = u; }); }
  const f = filmspelare, hoppa = t => { f.currentTime = Math.max(0, t + 0.01); if (innerWidth < 900) f.scrollIntoView({behavior: "smooth", block: "center"}); }, nu = el("b", "", tid(f.currentTime)), fel = el("p", "anm");
  f.onerror = () => { delete lankar[i.bygge.film]; fel.textContent = "Filmen kunde inte laddas. Ladda om sidan och försök igen."; };
  const [l, tx] = falt("textarea", "Vad ska ändras just här?", U(k), x => U(k, x)); tx.maxLength = 600; tx.addEventListener("focus", () => f.pause());
  const scen = el("p", "sub"), rader = [];
  f.ontimeupdate = () => { nu.textContent = tid(f.currentTime); const s = (i.scener || []).find(s => f.currentTime >= s.fran && f.currentTime < s.till); scen.textContent = s ? `Just nu i manuset: ${s.text}` : ""; for (const [r, t] of rader) r.classList.toggle("nu-spelas", !f.paused && Math.abs(f.currentTime - t) < 1); };
  const andra = (fn, b) => andraPan("filmnoter", {}, d => { d[i.id] = fn(d[i.id] || []); return d; }, b).then(ok => { if (ok) om(); return ok; });
  const spara = knapp("Skicka kommentaren", "main", async b => { const text = tx.value.trim(); if (!text) return visaFel(b, "Skriv vad som ska ändras."); const n = {id: nyttId(), t: Math.round(f.currentTime * 100) / 100, text, version: ver}; if (await andra(q => [...q, n].slice(-200), b)) { U(k, null); if (P?.kan?.includes("kommentar")) await skicka({vad: "kommentar", forslag: i.id, not: n.id, version: ver}); om(); rost(igang() ? "Skickad. Datorn läser den strax." : "Skickad. Datorn läser den när den är på."); } });
  const satt = async (v, b) => { if (await andraPan("filmbeslut", {}, d => { v ? d[i.id] = {beslut: v, version: ver, tid: Date.now()} : delete d[i.id]; return d; }, b)) { om(); if (v === "godkand") konfetti(); } };
  const lista = el("div", "lista", noter.map(n => { const r = el("div", "scen", el("div", "topp", knapp(tid(n.t), "hopp", () => hoppa(n.t)), el("p", "txt", n.text)), notsvar(i, n), el("div", "rad", knapp("Ta bort", "text", b => andra(q => q.filter(x => x.id !== n.id), b).then(ok => ok && rost("Kommentaren är borta", () => andra(q => [...q, n])))))); rader.push([r, n.t]); return r; }));
  const forra = (pan("filmnoter", {})[i.id] || []).filter(n => n.version < ver && i.bygge.svar?.[n.id]).sort((a, b) => b.version - a.version || a.t - b.t);
  return el("section", "", el("h2", "", "Filmen"), el("div", "video med", el("div", "vid platta", f, fel, el("div", "knappar", knapp("‹ Ruta", "", () => { f.pause(); f.currentTime = Math.max(0, f.currentTime - BILDTID); }), knapp("Ruta ›", "", () => { f.pause(); f.currentTime += BILDTID; }), knapp(`Fart ${tal(f.playbackRate)}x`, "", b => { f.playbackRate = f.playbackRate === 1 ? 0.5 : f.playbackRate === 0.5 ? 0.25 : 1; b.textContent = `Fart ${tal(f.playbackRate)}x`; }), knapp(f.loop ? "Slinga på" : "Slinga av", "", b => { f.loop = !f.loop; b.textContent = f.loop ? "Slinga på" : "Slinga av"; })), scen, el("p", "sub", `Version ${ver}. Det här är en mindre kopia för panelen, originalet är skarpare.`)),
    el("div", "platta", beslut === "godkand" ? el("div", "not bra", el("b", "", "Du har godkänt filmen"), el("span", "", "Välj när den ska ut längre ner, under Utläggning."), el("div", "rad", knapp("Ångra", "", b => satt(null, b)))) : "",
      el("div", "box", el("p", "", "Kommentar vid ", nu), l, el("div", "rad", spara)), noter.length ? lista : el("p", "sub", "Pausa filmen där något ska ändras och skriv. Datorn ändrar eller svarar själv."),
      forra.length ? el("div", "", el("h3", "", "Tidigare kommentarer"), el("div", "lista", forra.map(n => el("div", "scen", el("div", "topp", el("b", "", tid(n.t)), el("p", "txt", n.text)), notsvar(i, n))))) : "",
      beslut === "godkand" ? "" : el("div", "rad", knapp("Godkänn filmen", noter.length ? "" : "main", b => satt("godkand", b))))));
}
