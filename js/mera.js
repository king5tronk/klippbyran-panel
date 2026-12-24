"use strict";
// Nästa steg, kommentarer per scen, beställning till Claude, sidan för en upplagd video, veckobilden och återställning av kopia

// Det viktigaste att göra just nu. Bara en sak i taget.
function nastaSteg() {
  const v = videor().filter(dinTur), fel = v.find(x => x.fel), klar = forslag().find(i => i.bygge?.status === "klar" && !utelankar(i.id).length), plan = pan("kalender", []), rad = (rub, text, href, knapptext) => ({rub, text, href, knapptext});
  if (fel) return rad(`"${fel.titel}" har stannat`, felsvar(fel.fel), "#video/" + fel.id, "Se felet");
  if (klar) { const h = hogtid(klar.tema); if (filmbeslut(klar) !== "godkand" && filmnoter(klar).some(n => !["svar", "klar"].includes(klar.bygge.svar?.[n.id]?.status))) return rad(`"${klar.titel}" ändras`, "Datorn tar hand om dina kommentarer. Du behöver inte göra något.", "#ide/" + klar.id, "Öppna"); if (filmbeslut(klar) === "godkand") return rad(`"${klar.titel}" är godkänd`, (klar.bygge.plan ? klar.bygge.plan.tid ? `Den läggs ut ${klockslag(klar.bygge.plan.tid)}.` : "Den ligger i Buffers kö." : kanLaggaUt(klar) ? "Välj när den ska läggas ut." : "Den kan läggas ut när Buffer är kopplat.") + (h && h.kvar >= 0 && h.kvar < 14 ? ` ${stor1(h.namn)} är ${omDagar(h.kvar)}.` : ""), "#ide/" + klar.id, "Öppna"); return rad(`Titta på "${klar.titel}"`, "Filmen är klar. Kommentera eller godkänn den." + (h && h.kvar >= 0 && h.kvar < 14 ? ` ${stor1(h.namn)} är ${omDagar(h.kvar)}.` : ""), "#ide/" + klar.id, "Öppna"); }
  if (v[0]) return rad(`${DU[v[0].status]}`, v[0].titel, "#video/" + v[0].id, "Öppna");
  const sen = plan.find(x => !x.klar && dagarTill(x.datum) < 0); if (sen) return rad(`Är "${sen.titel}" upplagd?`, `Den var planerad till ${dagtext(sen.datum)}.`, "#kalender/" + sen.datum, "Öppna dagen");
  const br = nyaIdeer().map(i => [i, hogtid(i.tema)]).filter(x => x[1] && x[1].kvar >= 1 && x[1].kvar <= 14).sort((a, b) => a[1].kvar - b[1].kvar)[0]; if (br) return rad(`Bestäm om "${br[0].titel}" ska göras`, `${stor1(br[1].namn)} är ${omDagar(br[1].kvar)}, sedan är den inte aktuell.`, "#ide/" + br[0].id, "Läs manus");
  const stannat = forslag().find(i => i.bygge?.status === "fel"); if (stannat) return rad(`"${stannat.titel}" stannade`, stannat.bygge.text || "Bygget gick inte klart.", "#ide/" + stannat.id, "Öppna");
  const vald = forslag().find(i => i.beslut === "vald" && !i.bygge && !filmko(i, "gor_film") && !ifvantar(i)); if (vald) return rad(`Gör "${vald.titel}"`, byggbar(vald) ? "Den är vald. Tryck Gör video längst ner på idén, så börjar datorn." : "Den är vald men inte påbörjad. Skicka beställningen till Claude i chatten.", "#ide/" + vald.id, "Öppna");
  if (nyaIdeer().length) return rad("Välj nästa video", `${antalIde(nyaIdeer().length)} väntar på ditt ja eller nej.`, "#ideer", "Se idéerna");
  return null;
}
const stegkort = () => { const s = hamtat && nastaSteg(); return s ? el("div", "nastasteg", el("div", "", el("span", "sub", "Nästa steg"), el("h3", "", s.rub), el("p", "txt", s.text)), lank(s.href, "btn main", s.knapptext)) : ""; };

// Kommentarer på en scen i manuset. Claude läser dem när videon byggs.
const scennoter = id => pan("scennoter", {})[id] || {};
function scenkommentar(i, n) {
  const spar = scennoter(i.id)[n] || "", k = `sn${i.id}:${n}`, w = el("div");
  const satt = (t, b) => andraPan("scennoter", {}, d => { d[i.id] = {...d[i.id]}; t ? d[i.id][n] = t : delete d[i.id][n]; return d; }, b).then(ok => { if (ok) { U(k, null); om(); } });
  const skriv = () => { const [l, f] = falt("textarea", "Vad ska ändras i scenen?", U(k) ?? spar, x => U(k, x)); f.maxLength = 600; w.replaceChildren(l, el("div", "rad", knapp("Spara", "main", b => satt(f.value.trim(), b)), knapp("Avbryt", "text", () => { U(k, null); visa(); }))); return f; };
  const visa = () => w.replaceChildren(spar ? el("p", "anm obs", "Ändras: " + spar) : "", el("div", "rad", knapp(spar ? "Ändra kommentaren" : "Kommentera", "text", () => skriv().focus()), spar ? knapp("Ta bort", "text", b => satt("", b)) : ""));
  U(k) ? skriv() : visa(); return w;
}
// En färdig text att klistra in i chatten, med alla dina val och kommentarer
function bestallning(i) {
  const n = scennoter(i.id), t = (pan("titlar", {})[i.id] || []).filter(x => x.p > 0).sort((a, b) => b.p - a.p), kvar = agentkoll(i, i.kvar || []).filter(x => !x.ok).map(x => x.text), plan = pan("kalender", []).find(x => x.ide === i.id);
  return [`Bygg videon "${i.titel}" (idé ${i.id} i panelen).`, i.kommentar ? "Min kommentar: " + i.kommentar : "", ...Object.entries(n).map(([k, x]) => `Scen ${Number(k) + 1} (${tid(i.scener?.[k]?.fran || 0)}): ${x}`), t.length ? `Titel jag gillar mest: ${t[0].t}` : "", kvar.length ? "Kolla först: " + kvar.join("; ") : "", plan ? `Den ska ut ${dagtext(plan.datum)}${plan.tid ? " klockan " + plan.tid : ""}.` : ""].filter(Boolean).join("\n");
}

// --- En upplagd video: kurvor från alla mätningar --------------------------------------------------------------------
function sidMatt(arg) {
  const url = arg || "", m = MATT.filter(x => x.video && videonyckel(x.video) === videonyckel(url)), s = m.at(-1), bak = lank("#statistik", "tillbaka", "‹ Statistik"); if (!s) return el("section", "", bak, tomt(hamtat ? "Videon har inga mätningar." : "Hämtar."));
  const titel = idetitel(url) || m.filter(x => x.data?.titel).at(-1)?.data.titel || url, upp = s.data?.upplagd ? Date.parse(s.data.upplagd.replace(/\+0000$/, "Z")) : null, rad = (e, n) => { const p = m.filter(x => x[e] != null).map(x => [x.t, x[e]]); return el("div", "box", el("h3", "", n), p.length ? linje([{namn: n, farg: FARG[s.plattform], punkter: p}], {namn: `${n} för ${titel}`, hojd: 180}) : el("p", "sub", `${PLATT[s.plattform]} lämnar inte ut den siffran.`)); };
  const andra = [...new Map(MATT.filter(x => x.video && x.visningar != null && mina(x)).map(x => [videonyckel(x.video), x])).values()].map(x => x.visningar), plats = s.visningar == null ? null : 1 + andra.filter(x => x > s.visningar).length, ut = lank(/^https:/.test(url) ? url : "#", "btn", `Öppna på ${PLATT[s.plattform]}`); ut.target = "_blank"; ut.rel = "noopener";
  return [el("section", "", bak, el("h2", "", titel), el("p", "sub", `${PLATT[s.plattform]}, ${s.konto}` + (upp ? `. Upplagd ${nar(upp)}` : "")), el("div", "rutor", ruta(null, s.visningar == null ? "–" : tal(s.visningar), "Visningar", plats ? `Plats ${plats} av ${andra.length}` : "Saknas"), ruta(null, s.gilla == null ? "–" : tal(s.gilla), "Gilla", s.visningar ? `${tal(Math.round(s.gilla / s.visningar * 1000) / 10)} per 100 visningar` : ""), ruta(null, s.kommentarer == null ? "–" : tal(s.kommentarer), "Kommentarer")), el("div", "rad", ut)), el("section", "", rad("visningar", "Visningar"), rad("gilla", "Gilla"))];
}

// --- Det som sticker ut hos en konkurrent just nu -------------------------------------------------------------------------
function stickerut(V_, m, mitt, ord_) {
  const nu = Math.max(...V_.map(v => Date.parse(v.datum || 0))), nya = V_.filter(v => v.datum && nu - Date.parse(v.datum) <= 30 * DYGN && m(v) > mitt * 1.5).sort((a, b) => m(b) - m(a)).slice(0, 6), disk = V_.filter(v => v.visningar > 0 && v.kommentarer != null && v.visningar >= mitt / 4).map(v => ({...v, k: v.kommentarer / v.visningar * 1000})).sort((a, b) => b.k - a.k).slice(0, 6), gil = V_.filter(v => v.visningar > 0 && v.gilla != null && v.visningar >= mitt / 4).map(v => ({...v, k: v.gilla / v.visningar * 100})).sort((a, b) => b.k - a.k).slice(0, 6), en = x => tal(Math.round(x * 10) / 10), st = l => staplar(l.map(v => ({namn: v.titel, v: v.k, href: v.id})), en);
  return el("section", "", el("h2", "", "Det som sticker ut"), el("div", "jamfor", nya.length ? el("div", "box", el("h3", "", "Nya som går bättre än vanligt"), el("p", "sub", `De senaste 30 dagarna i rapporten, minst en och en halv gång deras median på ${kort(mitt)} ${ord_}.`), staplar(nya.map(v => ({namn: `${v.titel} (${en(m(v) / mitt)} gånger)`, v: m(v), href: v.id})), kort)) : "", disk.length ? el("div", "box", el("h3", "", "Mest pratade om"), el("p", "sub", "Kommentarer per 1 000 visningar."), st(disk)) : "", gil.length ? el("div", "box", el("h3", "", "Mest gillade"), el("p", "sub", "Gilla per 100 visningar."), st(gil)) : ""));
}

// --- Veckan som bild i pixelstil ---------------------------------------------------------------------------------------------
async function veckobild() {
  const w = veckan(), st = kanalsiffror(), c = el("canvas"), x = c.getContext("2d"), n = trofeer().filter(t => t.v >= t.m).length; c.width = 1080; c.height = 1350; try { await document.fonts.load("90px 'Jersey 20'"); } catch { /* reservtypsnitt */ }
  const t = (s, y, px, f) => { x.font = `${px}px "Jersey 20", monospace`; x.fillStyle = f; while (x.measureText(s).width > 960 && px > 30) x.font = `${px -= 4}px "Jersey 20", monospace`; x.fillText(s, 60, y); };
  x.fillStyle = "#11161b"; x.fillRect(0, 0, 1080, 1350); x.fillStyle = "#1a2027"; for (let i = 0; i < 27; i++) for (let j = 0; j < 34; j++) if ((i + j) % 2) x.fillRect(i * 40, j * 40, 40, 40);
  x.fillStyle = "#b81f33"; x.fillRect(0, 0, 1080, 24); t(P?.namn || "Pixelstudion", 170, 110, "#e8eef0"); t(`Veckan till ${dagtext(dagkey())}`, 240, 48, "#9fadb6");
  [["Nya visningar", w.visningar], ["Nya följare", w.foljare], ["Visningar totalt", st.visningar], ["Följare totalt", st.foljare], ["Troféer", n]].forEach(([a, b], i) => { t(a, 370 + i * 190, 48, "#9fadb6"); t(b == null ? "Inte mätt än" : tal(b), 460 + i * 190, 100, i % 2 ? "#5cc9c2" : "#f3bd3e"); });
  const bl = await new Promise(r => c.toBlob(r, "image/png")), url = URL.createObjectURL(bl), im = el("img"); im.src = url; im.alt = "Veckan i siffror"; im.style.cssText = "width:min(320px,100%);margin:0 auto;display:block;border-radius:6px"; const a = lank(url, "btn main", "Ladda ner bilden"); a.download = `veckan-${dagkey()}.png`; const d = dialog("Veckan som bild", el("div", "platta", im, el("div", "rad", a))); d.vidStang = () => URL.revokeObjectURL(url);
}

// --- Lägg tillbaka en säkerhetskopia. Bara dina egna saker, och bara det som saknas läggs till. ------------------------------------
function aterstall() {
  const fil = el("input"), ut = el("div", "platta"); fil.type = "file"; fil.accept = "application/json,.json";
  fil.addEventListener("change", async () => { let k; try { k = JSON.parse((await fil.files[0].text()).replace(/^\ufeff/, "")); if (!k?.eget || typeof k.eget !== "object") throw 0; } catch { return ut.replaceChildren(el("p", "anm", "Filen är inte en säkerhetskopia från panelen.")); }
    const plan = Object.entries(k.eget).filter(([n]) => /^[a-z_]{2,30}$/.test(n)).map(([n, d]) => { const nu = pan(n, null); if (Array.isArray(d)) { const har = new Set((nu || []).map(x => x.id)); return [n, d.filter(x => x?.id && !har.has(x.id)).length]; } return [n, Object.keys(d || {}).filter(x => !(x in (nu || {}))).length]; }).filter(x => x[1]);
    ut.replaceChildren(el("p", "txt", plan.length ? `Kopian är från ${nar(k.sparad)}. Det här saknas i panelen och läggs till: ${plan.map(([n, x]) => `${x} i ${n.replace("_", " ")}`).join(", ")}. Inget som finns ändras.` : "Allt i kopian finns redan i panelen."), plan.length ? el("div", "rad", knapp("Lägg tillbaka", "main", async b => { b.disabled = true;
      for (const [n] of plan) { const d = k.eget[n]; if (!await andraPan(n, Array.isArray(d) ? [] : {}, nu => Array.isArray(d) ? [...nu, ...d.filter(x => x?.id && !nu.some(y => y.id === x.id))] : {...d, ...nu}, b)) return void (b.disabled = false); } dl.close(); om(); rost("Kopian är tillbakalagd"); })) : ""); });
  const dl = dialog("Lägg tillbaka en kopia", el("div", "platta", el("label", "", "Välj filen du laddade ner", fil), ut));
}
