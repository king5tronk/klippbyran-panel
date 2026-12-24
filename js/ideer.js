"use strict";
// Idéerna: listan, papperskorgen, egna idéer, snabbval, jämförelse och manussidan
const TEMA = {alltid: "Funkar alltid", jul: "Jul", "nyår": "Nyår", "alla hjärtans dag": "Alla hjärtans dag", "påsk": "Påsk", halloween: "Halloween"}, UNDERLAG = {starkt: "Starkt underlag", medel: "Medelstarkt underlag", svagt: "Svagt underlag"};
const BESLUT = {vald: "Vald", nej: "Nej tack"}, BYGGE = {bestalld: "Beställd", byggs: "Byggs nu", klar: "Filmen är klar", fel: "Bygget stannade"};
// Serierna: varje idé och film hör till en av dem, och visas alltid under sin egen rubrik
const SERIER = [["biologi", "Science biology"], ["if", "What if"]], serie = i => i.kanal === "if" ? "if" : "biologi";
const serielamp = i => el("span", "lamp serie " + serie(i), SERIER.find(s => s[0] === serie(i))[1]);
const perSerie = (l, fn) => SERIER.map(([id, namn]) => [l.filter(i => serie(i) === id), id, namn]).filter(x => x[0].length).map(([g, id, namn]) => el("div", "seriegrupp " + id, el("h3", "", `${namn} (${g.length})`), fn(g)));
const antalIde = n => `${n} ${n === 1 ? "idé" : "idéer"}`;
function ideerad() {
  const nya = nyaIdeer().length;
  return lank("#ideer", "rad-l", figur("nervsignal"), el("div", "", el("h3", "", nya ? `${nya} videoförslag att välja bland` : "Alla videoförslag"), el("p", "sub", "Fullt manus, underlag och källor")), el("span", "pil", "›"));
}
function lampor(i, bara) {
  const h = i.beslut !== "nej" && i.bygge?.status !== "klar" ? hogtid(i.tema) : null;
  return [serielamp(i), manusskrivs(i) ? el("span", "lamp jobbar", "Manuset skrivs") : utelankar(i.id).length ? el("span", "lamp jobbar", "Ute på " + utelankar(i.id).map(x => PLATT[x[0]]).join(", ")) : BYGGE[i.bygge?.status] ? el("span", "lamp " + (i.bygge.status === "fel" ? "fel" : "jobbar"), BYGGE[i.bygge.status]) : BESLUT[i.beslut] ? el("span", "lamp" + (i.beslut === "nej" ? " fel" : " jobbar"), BESLUT[i.beslut]) : "",
    h && h.kvar <= 45 && h.kvar >= 0 ? el("span", "lamp " + (h.kvar <= 3 ? "brattom" : "du"), `${stor1(h.namn)} ${omDagar(h.kvar)}`) : "", ...(bara ? [] : [
    i.tema && i.tema !== "alltid" && !(h && h.kvar <= 45) ? el("span", "lamp", TEMA[i.tema] || i.tema) : "", i.styrka ? el("span", "lamp", UNDERLAG[i.styrka] || i.styrka) : "", i.egen ? el("span", "lamp", "Din egen") : "", ...(i.etiketter || []).filter(t => i.kanal !== "if" || t !== "If").map(t => el("span", "etikett", "#" + t))])];
}

// Spara en ändring på en eller flera idéer. Syns direkt och tas tillbaka om det inte gick.
async function andraIde(ids, nytt) {
  ids = [ids].flat(); const fore = ids.map(id => ({...I.get(id)})); for (const id of ids) Object.assign(I.get(id), nytt); om();
  const {data, error} = await sb.from("clip_forslag").update(nytt).in("id", ids).select("id");
  if (error || data?.length !== ids.length) { for (const f of fore) I.set(f.id, f); om(); rost("Gick inte att spara: " + (error?.message || "du saknar behörighet")); return false; }
  await ladda(); return true;
}
async function kasta(ids) {
  ids = [ids].flat(); const namn = I.get(ids[0])?.titel; const pa = location.hash.startsWith("#ide/"); if (pa) location.hash = "ideer";
  if (await andraIde(ids, {kastad: new Date().toISOString()})) rost(ids.length > 1 ? `${ids.length} idéer ligger i papperskorgen` : `"${namn}" ligger i papperskorgen`, () => andraIde(ids, {kastad: null}));
}
async function raderaIde(ids, b) {
  b.disabled = true; const {data, error} = await sb.from("clip_forslag").delete().in("id", ids).select("id");
  if (error || !data?.length) { b.disabled = false; return visaFel(b, "Gick inte att ta bort: " + (error?.message || "försök igen")); }
  await ladda(); om(); rost(data.length > 1 ? `${data.length} idéer är borta för alltid` : "Idén är borta för alltid");
}
const flytta = async (i, lista, steg) => {             // byter plats med grannen i den ordning du ser
  const n = lista.findIndex(x => x.id === i.id), mal = n + steg; if (mal < 0 || mal >= lista.length) return; const ny = lista.filter(x => x.id !== i.id); ny.splice(mal, 0, i); await nyOrdning(ny, i); };
async function nyOrdning(ny, i) {
  const n = ny.indexOf(i), o = x => x.ordning ?? x.plats ?? 1e6 + x.id, fore = ny[n - 1], efter = ny[n + 1];
  if (fore && efter && o(fore) >= o(efter)) {          // två idéer delar plats: numrera om alla, så att ordningen håller
    const resten = forslag().filter(x => !ny.includes(x)), svar = await Promise.all([...ny, ...resten].map((x, k) => { x.ordning = k + 1; return sb.from("clip_forslag").update({ordning: k + 1}).eq("id", x.id).select("id"); }));
    if (svar.some(r => r.error)) rost("Ordningen gick inte att spara helt"); await ladda(); return om();
  }
  await andraIde(i.id, {ordning: fore && efter ? (o(fore) + o(efter)) / 2 : fore ? o(fore) + 1 : o(efter) - 1});
}

const SORT = {egen: "Min ordning", brattom: "Mest bråttom", underlag: "Starkast underlag", nyast: "Nyast", titel: "A till Ö", langd: "Kortast"};
const FASER = [["Att välja", i => i.beslut === "ny" && !i.bygge], ["Vald", i => i.beslut === "vald" && !i.bygge], ["Byggs", i => i.bygge?.status === "byggs"], ["Klar att lägga ut", i => i.bygge?.status === "klar" && !utelankar(i.id).length], ["Ute", i => utelankar(i.id).length > 0]];
const ideband = vilken => el("div", "band", FASER.map(([n, fn], nr) => { const l = forslag().filter(i => serie(i) === vilken && i.beslut !== "nej" && fn(i)), d = el("div", nr === 3 && l.length ? "du" : "", el("b", "", `${n} (${l.length})`), l.map(i => { const a = lank("#ide/" + i.id, "", i.titel); if (nr < 2) { a.draggable = true; a.addEventListener("dragstart", e => e.dataTransfer.setData("text/plain", String(i.id))); } return a; })); if (nr < 2) { d.addEventListener("dragover", e => e.preventDefault()); d.addEventListener("drop", e => { e.preventDefault(); const i = I.get(Number(e.dataTransfer.getData("text/plain"))); if (i && !i.bygge) besluta(i, nr ? "vald" : "ny"); }); } return d; }));
const VISA = [["att_valja", "Att välja"], ["valda", "Valda"], ["stjarna", "Stjärnmärkta"], ["alla", "Alla"], ["nej", "Bortvalda"], ["korg", "Papperskorg"]];
const valda = new Set(); let markera = false;
function urvalIdeer() {
  const v = vy.ideVisa || "att_valja", q = sokbar(U("ide:sok")).split(/\s+/).filter(Boolean), rang = {starkt: 0, medel: 1, svagt: 2};
  const l = (v === "korg" ? alla_forslag().filter(i => i.kastad) : forslag()).filter(i => v === "att_valja" ? i.beslut === "ny" : v === "valda" ? i.beslut === "vald" : v === "stjarna" ? i.stjarna : v === "nej" ? i.beslut === "nej" : true)
    .filter(i => !vy.ideEtikett || (i.etiketter || []).includes(vy.ideEtikett)).filter(i => !vy.ideTema || i.tema === vy.ideTema).filter(i => !vy.ideSerie || serie(i) === vy.ideSerie)
    .filter(i => { const t = sokbar([i.titel, i.sv, i.varfor, i.krok, ...(i.etiketter || []), ...(i.scener || []).map(s => s.text + " " + s.bild)].join(" ")); return q.every(o => t.includes(o)); });
  const kvar = i => hogtid(i.tema)?.kvar ?? 999, s = vy.ideSort || "egen";
  if (s === "brattom") l.sort((a, b) => kvar(a) - kvar(b)); if (s === "underlag") l.sort((a, b) => (rang[a.styrka] ?? 3) - (rang[b.styrka] ?? 3)); if (s === "nyast") l.sort((a, b) => Date.parse(b.skapad || 0) - Date.parse(a.skapad || 0) || b.id - a.id);
  if (s === "titel") l.sort((a, b) => a.titel.localeCompare(b.titel, "sv")); if (s === "langd") l.sort((a, b) => (a.sekunder || 1e3) - (b.sekunder || 1e3));
  return l;
}
function idekort(i, lista) {
  const korg = !!i.kastad, k = el("div", "ide" + (i.beslut === "vald" ? " vald" : "") + (korg ? " kast" : "")), dra = !korg && (vy.ideSort || "egen") === "egen" && !markera;
  const st = knapp("", "stj", () => andraIde(i.id, {stjarna: !i.stjarna})); st.append(ikon("stjarna")); st.setAttribute("aria-pressed", !!i.stjarna); st.setAttribute("aria-label", i.stjarna ? "Ta bort stjärnan" : "Stjärnmärk");
  let kryss = ""; if (markera) { kryss = el("input"); kryss.type = "checkbox"; kryss.checked = valda.has(i.id); kryss.setAttribute("aria-label", "Markera " + i.titel); kryss.addEventListener("change", () => { kryss.checked ? valda.add(i.id) : valda.delete(i.id); om(); }); }
  k.append(el("div", "idetopp" + (kryss ? " med" : ""), kryss, el("div", "", el("h3", "", i.titel), i.sv ? el("span", "sub", i.sv) : ""), korg ? "" : st), el("div", "lampor", lampor(i)));
  if (i.varfor) k.append(el("p", "txt varfor", i.varfor)); if (i.underlag?.[0]) k.append(el("p", "sub txt und", i.underlag[0].text));
  if (i.kommentar) k.append(el("p", "anm obs", "Din kommentar: " + i.kommentar));
  if (korg) k.append(el("p", "sub", `Kastades ${nar(i.kastad)}`), el("div", "knappar", knapp("Lägg tillbaka", "main", () => andraIde(i.id, {kastad: null}).then(ok => ok && rost("Idén är tillbaka"))), lank("#ide/" + i.id, "btn", "Läs"), saker("Ta bort för alltid", "fara", b => raderaIde([i.id], b))));
  else { const n = lista.indexOf(i), upp = knapp("↑", "", () => flytta(i, lista, -1)), ner = knapp("↓", "", () => flytta(i, lista, 1)); upp.disabled = n === 0; ner.disabled = n === lista.length - 1; upp.setAttribute("aria-label", "Flytta upp"); ner.setAttribute("aria-label", "Flytta ner");
    k.append(el("div", "knappar", lank("#ide/" + i.id, "btn main", i.scener?.length ? "Läs manus" : "Öppna"), i.beslut === "ny" ? knapp("Välj", "", b => besluta(i, "vald", b)) : knapp("Ångra valet", "", b => besluta(i, "ny", b)), knapp("Kasta", "fara", () => kasta(i.id)), ...(dra && lista.length > 1 ? [upp, ner] : []))); }
  if (dra && matchMedia("(pointer: fine)").matches) { k.draggable = true;
    k.addEventListener("dragstart", e => { if (e.target.closest?.("a,button")) return; e.dataTransfer.setData("text/plain", String(i.id)); k.classList.add("drar"); }); k.addEventListener("dragend", () => k.classList.remove("drar"));
    k.addEventListener("dragover", e => { e.preventDefault(); k.classList.add("over"); }); k.addEventListener("dragleave", () => k.classList.remove("over"));
    k.addEventListener("drop", e => { e.preventDefault(); k.classList.remove("over"); const d = I.get(Number(e.dataTransfer.getData("text/plain"))); if (!d || d.id === i.id || !lista.includes(d)) return; const ny = lista.filter(x => x !== d); ny.splice(ny.indexOf(i), 0, d); nyOrdning(ny, d); }); }
  return k;
}
function ideer(_, m) {
  const f = forslag(), ant = {att_valja: f.filter(i => i.beslut === "ny").length, valda: f.filter(i => i.beslut === "vald").length, stjarna: f.filter(i => i.stjarna).length, alla: f.length, nej: f.filter(i => i.beslut === "nej").length, korg: I.size - f.length};
  const lista = el("div"), info = el("p", "sub"), v = vy.ideVisa || "att_valja", etik = [...new Set(f.flatMap(i => i.etiketter || []))].sort(), teman = [...new Set(f.map(i => i.tema).filter(Boolean))];
  const [l, s] = falt("input", "Sök i titlar och manus", U("ide:sok"), x => { U("ide:sok", x); visa(); }); s.type = "search";
  const visa = () => { const r = urvalIdeer(); info.textContent = antalIde(r.length); lista.className = r.length ? "serier" : ""; lista.replaceChildren(...(r.length ? perSerie(r, g => el("div", "idelista", g.map(i => idekort(i, g)))) : [tomt(!hamtat ? "Hämtar." : U("ide:sok") || vy.ideEtikett || vy.ideTema ? "Inget passar sökningen." : v === "korg" ? "Papperskorgen är tom. Det du kastar hamnar här, och kan alltid läggas tillbaka." : v === "stjarna" ? "Tryck på stjärnan på en idé, så hamnar den här." : v === "att_valja" ? "Alla idéer är bestämda." : "Inget här än.")])); };
  visa();
  const satt = (k, x) => { sattVy(k, x); valda.clear(); om(); };
  const topp = el("section", "", el("div", "rad", el("h2", "", "Idéer"), info), el("div", "rad", knapp("Ny egen idé", "main", nyIde), ant.att_valja > 1 ? knapp("Snabbval", "", snabbval) : "", f.length > 1 ? knapp("Slumpa", "", () => { const k = f.filter(i => i.beslut !== "nej"); location.hash = "ide/" + k[Math.floor(Math.random() * k.length)].id; }) : "", kan("nya_ideer") ? knapp("Be om nya idéer", "", beOmIdeer) : ""),
    piller([["", "Båda serierna"], ...SERIER.map(([id, namn]) => [id, `${namn} ${f.filter(i => serie(i) === id).length}`])], vy.ideSerie || "", x => satt("ideSerie", x), "Serie"),
    piller([["kort", "Kort"], ["tavla", "Tavla"]], vy.ideVy || "kort", x => satt("ideVy", x), "Vy"), vy.ideVy === "tavla" ? "" : piller(VISA.map(([id, t]) => [id, `${t} ${ant[id]}`]), v, x => satt("ideVisa", x), "Visa"),
    el("div", "box", el("div", "falt2", l, valj("Ordning", Object.entries(SORT), vy.ideSort || "egen", x => satt("ideSort", x)), teman.length > 1 ? valj("Tema", [["", "Alla teman"], ...teman.map(t => [t, TEMA[t] || t])], vy.ideTema || "", x => satt("ideTema", x)) : "", etik.length ? valj("Etikett", [["", "Alla etiketter"], ...etik.map(t => [t, "#" + t])], vy.ideEtikett || "", x => satt("ideEtikett", x)) : ""),
      el("div", "rad", knapp(markera ? "Sluta markera" : "Markera flera", "text", () => { markera = !markera; valda.clear(); om(); }), knapp(vy.tat ? "Visa mer text" : "Visa mindre text", "text", () => { sattVy("tat", !vy.tat); tema(); om(); }), knapp("Ladda ner listan", "text", () => ladda_text(`ideer-${dagkey()}.csv`, csv([["Titel", "Svenska", "Tema", "Beslut", "Stjärna", "Etiketter", "Kommentar", "I papperskorgen"], ...alla_forslag().map(i => [i.titel, i.sv, i.tema, i.beslut, i.stjarna ? "ja" : "", (i.etiketter || []).join(", "), i.kommentar, i.kastad ? "ja" : ""])]), "text/csv")))));
  if (vy.ideVy === "tavla") { topp.append(...SERIER.filter(([id]) => !vy.ideSerie || vy.ideSerie === id).map(([id, namn]) => el("div", "seriegrupp " + id, el("h3", "", namn), ideband(id))), el("p", "sub", "På datorn kan du dra mellan Att välja och Vald. Resten flyttas av sig själv när filmen byggs och läggs ut.")); topp.querySelector(".box")?.remove(); return [topp]; }
  if (v === "korg" && ant.korg) topp.append(el("div", "rad", knapp("Lägg tillbaka alla", "", () => andraIde(alla_forslag().filter(i => i.kastad).map(i => i.id), {kastad: null})), saker("Töm papperskorgen", "fara", b => raderaIde(alla_forslag().filter(i => i.kastad).map(i => i.id), b))));
  const ma = agenter().find(a => a.id === "manusförfattare"); if (igang() && (ma?.nu || ma?.ko?.length)) topp.append(el("div", "not bra", el("b", "", "Manusförfattaren arbetar"), el("span", "txt", ma.nu ? ma.nu.text : `På tur: ${ma.ko[0].titel}`), kan("avbestall_ide") && ma.ko?.length ? el("div", "rad", knapp("Avbeställ det som inte börjat", "", b => skicka({vad: "avbestall_ide"}, b))) : ""));
  for (const a of vantar.filter(iKo("nya_ideer", "skriv_ide"))) topp.append(el("p", "sub", a.data.vad === "nya_ideer" ? `Din beställning av nya idéer till ${SERIER.find(s => s[0] === serie(a.data))[1]} väntar på datorn.` : "En beställning av manus väntar på datorn."));
  const ut = [topp, el("section", "", lista)];
  if (markera) { const ids = [...valda], kor = (t, cls, fn, min = 1) => { const b = knapp(t, cls, fn); b.disabled = ids.length < min; return b; };
    ut[1].append(el("div", "fast", el("p", "sub", ids.length ? `${antalIde(ids.length)} markerade` : "Markera de idéer du vill göra något med."), el("div", "rad", v === "korg" ? kor("Lägg tillbaka", "main", () => { valda.clear(); andraIde(ids, {kastad: null}); }) : [kor("Kasta", "fara", () => { valda.clear(); kasta(ids); }), kor("Stjärnmärk", "", () => { valda.clear(); andraIde(ids, {stjarna: true}); }), kor("Nej tack", "", () => { valda.clear(); andraIde(ids, {beslut: "nej"}); }), (() => { const b = kor("Jämför", "", () => { valda.clear(); markera = false; location.hash = "jamfor/" + ids.join("-"); }, 2); if (ids.length > 3) b.disabled = true; return b; })()]))); }
  return ut;
}
async function besluta(i, beslut, b) {
  const kommentar = (U(`ide${i.id}`) ?? i.kommentar ?? "").trim(), fore = i.beslut; if (b) b.disabled = true;
  if (await andraIde(i.id, {beslut, kommentar})) { U(`ide${i.id}`, null); om(); if (beslut !== fore) rost(beslut === "vald" ? `"${i.titel}" är vald` : beslut === "nej" ? `Nej tack till "${i.titel}"` : "Valet är ångrat", () => andraIde(i.id, {beslut: fore})); } else if (b?.isConnected) b.disabled = false;
}

// Finns något liknande redan? Jämför med egna idéer, videor och konkurrenternas titlar.
const SMAORD = new Set("a an the of to in on is are was if what why how when you your happens happen never do does and or i it her his with for at as en ett den det som och att av på vad varför hur när du din".split(" "));
const orden = t => new Set(sokbar(t).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(o => o.length > 2 && !SMAORD.has(o)).map(o => o.replace(/(ing|ed|es|s)$/, "")));
function likatitlar(titel, utom) {
  const a = orden(titel); if (!a.size) return [];
  const mot = [...alla_forslag().filter(i => i.id !== utom).map(i => [i.titel, i.kastad ? "i papperskorgen" : "bland idéerna", "#ide/" + i.id]), ...videor().map(v => [v.titel, "egen video", "#video/" + v.id]), ...[...S.values()].flatMap(s => (s.rapport?.videor || []).map(v => [v.titel || "", s.rapport.namn, v.id]))];
  return mot.map(([t, var_, h]) => { const b = orden(t), g = [...a].filter(o => b.has(o)).length; return [g / Math.max(1, Math.min(a.size, b.size)), t, var_, h, g]; }).filter(x => x[0] >= 0.6 && (x[4] > 1 || Math.min(a.size, orden(x[1]).size) === 1)).sort((x, y) => y[0] - x[0]).slice(0, 4);
}
function titelkoll(ut, titel, utom) {
  titel = titel.trim(); if (!titel) return ut.replaceChildren(); const l = likatitlar(titel, utom);
  ut.replaceChildren(el("p", "sub", `${titel.length} tecken. ${titel.length > 100 ? "YouTube tar högst 100." : titel.length > 45 ? "Lång titel, slutet kan klippas bort i mobilen." : "Bra längd."}`),
    l.length ? el("div", "not", el("b", "", "Det här liknar något som finns"), el("ul", "", l.map(x => { const a = lank(/^(#|https:)/.test(x[3] || "") ? x[3] : "#ideer", "", x[1]); if (/^https/.test(x[3])) { a.target = "_blank"; a.rel = "noopener"; } return el("li", "", a, " (" + x[2] + ")"); }))) : el("p", "sub", "Ingen liknande titel bland idéerna, dina videor eller de konton Spanaren läst."));
}
function nyIde(mall) {
  if (document.querySelector("dialog")) return; if (mall?.titel) { U("ny:titel", mall.titel); U("ny:sv", mall.sv || ""); }
  const f = el("form", "platta"), koll = el("div", "platta"), [l1, t] = falt("input", "Titel, helst på engelska som i videon", U("ny:titel"), x => { U("ny:titel", x); titelkoll(koll, x); }), [l2, s] = falt("textarea", "Vad ska hända? Skriv fritt", U("ny:sv"), x => U("ny:sv", x)), [l3, e] = falt("input", "Etiketter, med komma mellan (valfritt)", U("ny:etik"), x => U("ny:etik", x));
  t.required = true; t.maxLength = 120; s.maxLength = 4000; let te = "alltid", ser = vy.ideSerie || "biologi"; const b = el("button", "main", "Spara idén"); titelkoll(koll, t.value);
  f.append(l1, koll, l2, el("div", "falt2", valj("Serie", SERIER, ser, x => { ser = x; }), valj("Tema", Object.entries(TEMA), te, x => { te = x; }), l3), el("div", "rad", b)); const d = dialog("Ny egen idé", f); t.focus();
  f.addEventListener("submit", async ev => { ev.preventDefault(); if (!t.value.trim()) return; b.disabled = true;
    const {error} = await sb.from("clip_forslag").insert({data: {titel: t.value.trim(), sv: s.value.trim(), tema: te, ...(ser === "if" ? {kanal: "if", berattare: true} : {})}, etiketter: etiketter(e.value), stjarna: false, egen: true});
    if (error) { b.disabled = false; return visaFel(b, "Gick inte att spara: " + error.message); }
    for (const k of ["ny:titel", "ny:sv", "ny:etik"]) U(k, null); d.close(); await ladda(); sattVy("ideVisa", "att_valja"); om(); rost("Idén är sparad"); });
}
const etiketter = t => [...new Set(t.split(",").map(x => x.trim().replace(/^#/, "").toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 12);
const SERIETEXT = {biologi: "Vad som händer i kroppen på riktigt, med egen låt och korta skyltar.", if: "Rolig och sarkastisk berättare. En löjligt enkel sak växer till något enormt, och någon stackare råkar illa ut på vägen."};
function beOmIdeer() {
  let te = "alltid", n = "1", ser = kan("ideer_kanal") ? vy.ideSerie || "biologi" : "biologi"; const om_ = el("p", "sub txt"), val = el("div");
  const visa = () => { val.replaceChildren(piller(SERIER.map(([id, namn]) => [id, namn]), ser, x => { if (x === "if" && !kan("ideer_kanal")) return rost("Datorn behöver uppdateras först. Det går snart."); ser = x; visa(); }, "Serie till nya idéer")); om_.textContent = SERIETEXT[ser]; }; visa(); const b = knapp("Skicka till Manusförfattaren", "main", async b => { if (await skicka({vad: "nya_ideer", kanal: ser, tema: te, antal: Number(n)}, b)) { d.close(); rost(`Skickat. ${SERIER.find(s => s[0] === ser)[1]}-idéerna dyker upp här när de är klara.`); } });
  const d = dialog("Be om nya idéer", el("div", "platta", el("p", "txt", "Manusförfattaren på datorn skriver nya idéer med manus och jämför med allt som redan finns, även det du kastat. Varje idé tar ungefär 10 till 15 minuter, för källorna söks fram och fakta granskas. Det drar av din Claude-prenumeration."), el("b", "", "Vilken serie?"), val, om_, el("div", "falt2", valj("Tema", [["alltid", "Funkar alltid"], ["jul", "Jul"], ["nyår", "Nyår"], ["blandat", "Blandat"]], te, x => { te = x; }), valj("Antal", ["1", "2", "3", "5"].map(x => [x, x]), n, x => { n = x; })), el("div", "rad", b)));
}

// Snabbval: en idé i taget. Svep eller tryck.
function snabbval() {
  const ko = nyaIdeer(); if (!ko.length || document.querySelector("dialog")) return; let n = 0; const ruta_ = el("div", "platta"), gjort = {vald: 0, kast: 0}; let d = null;
  const nasta = () => { n++; visa(); };
  const visa = () => { const i = ko[n]; if (!i) return ruta_.replaceChildren(el("p", "txt", `Klart. ${gjort.vald} valda och ${gjort.kast} kastade. Allt går att ångra under Idéer.`), el("div", "rad", knapp("Stäng", "main", () => d.close())));
    const v = b => { gjort.vald++; andraIde(i.id, {beslut: "vald"}); nasta(); }, k = () => { gjort.kast++; andraIde(i.id, {kastad: new Date().toISOString()}); nasta(); };
    const kortet = el("div", "platta", el("p", "sub", `${n + 1} av ${ko.length}`), el("h2", "", i.titel), el("p", "sub", i.sv || ""), el("div", "lampor", lampor(i)), i.krok ? el("p", "txt", el("b", "", "Krok: "), i.krok) : "", i.varfor ? el("p", "txt", i.varfor) : ""); kortet.style.touchAction = "pan-y";
    let x0 = null; kortet.addEventListener("pointerdown", e => { x0 = e.clientX; }); kortet.addEventListener("pointermove", e => { if (x0 !== null) kortet.style.transform = `translateX(${e.clientX - x0}px)`; });
    const slapp = e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; kortet.style.transform = ""; if (dx > 110) v(); else if (dx < -110) k(); }; kortet.addEventListener("pointerup", slapp); kortet.addEventListener("pointercancel", () => { x0 = null; kortet.style.transform = ""; });
    ruta_.replaceChildren(kortet, el("div", "fast", el("div", "rad", knapp("Kasta", "fara", k), knapp("Hoppa över", "", nasta), knapp("Välj", "main", v)))); };
  visa(); d = dialog("Snabbval", el("p", "sub", "Svep åt höger för att välja och åt vänster för att kasta."), ruta_);
}

// Jämför två eller tre idéer sida vid sida
function jamfor(ids) {
  const l = (ids || "").split("-").map(x => I.get(Number(x))).filter(Boolean);
  if (l.length < 2) return el("section", "", lank("#ideer", "tillbaka", "‹ Idéer"), tomt("Markera två eller tre idéer och tryck Jämför."));
  return el("section", "", lank("#ideer", "tillbaka", "‹ Idéer"), el("h2", "", "Jämför"), el("div", "jamfor", l.map(i => el("div", "box", el("h3", "", i.titel), el("p", "sub", i.sv || ""), el("div", "lampor", lampor(i)), i.krok ? el("p", "txt", el("b", "", "Krok: "), i.krok) : "", i.varfor ? el("p", "txt", el("b", "", "För: "), i.varfor) : "", i.risk ? el("p", "txt", el("b", "", "Emot: "), i.risk) : "",
    i.underlag?.length ? el("ul", "", i.underlag.map(kalla)) : "", el("p", "sub", [i.sekunder ? `${i.sekunder} s` : "", i.scener?.length ? `${i.scener.length} scener` : "inget manus", i.kvar?.length ? `${i.kvar.length} saker att kolla` : ""].filter(Boolean).join(", ")), el("div", "knappar", lank("#ide/" + i.id, "btn", "Läs"), i.beslut === "vald" ? "" : knapp("Välj", "main", b => besluta(i, "vald", b)), i.kastad ? "" : knapp("Kasta", "fara", () => andraIde(i.id, {kastad: new Date().toISOString()})))))));
}

// --- en idé --------------------------------------------------------------------------------------------------
// Text med länk till källan
const kalla = x => el("li", "txt", x.text, x.lank ? [" ", (() => { const a = lank(/^https:/.test(x.lank) ? x.lank : "#", "", /instagram/.test(x.lank) ? "Se videon" : "Källa"); a.target = "_blank"; a.rel = "noopener"; return a; })()] : "");
const manustext = i => [i.titel, i.sv, "", i.krok ? "Krok: " + i.krok + "\n" : "", ...(i.scener || []).map(s => `${tid(s.fran)} till ${tid(s.till)}  [${s.hud}]\nBild: ${s.bild}\n${i.berattare ? "Rösten" : "Text i bild"}: ${s.text}\nLjud: ${s.ljud}\n`), i.fakta?.length ? "Fakta:\n" + i.fakta.map(f => `- ${f.text}${f.lank ? " " + f.lank : ""}`).join("\n") : ""].join("\n").trim();
function grannide(steg) { const id = Number(location.hash.split("/")[1]), l = forslag(), n = l.findIndex(i => i.id === id); if (n >= 0) location.hash = "ide/" + l[(n + steg + l.length) % l.length].id; }
// Kollen gör agenterna. Ägaren ser bara resultatet, som datorn skriver i bygge.koll.
const KLARLISTA = ["Alla fakta och källor är kollade", "Titeln är unik", "Kroken syns inom två sekunder", "Bild och ljud är lika långa", "Texten går att läsa i mobilen", "Första bilden är vald", "Text och hashtags är skrivna", "Våra namn sitter i filmen"];
const agentkoll = (i, rader) => { const g = new Map((i.bygge?.koll || []).map(x => [x.text, x])); return rader.map(r => ({text: r, ok: g.get(r)?.ok ?? null, hur: g.get(r)?.hur || ""})); };
function kollista(i, rader, rubrik) {
  const l = agentkoll(i, rader), n = l.filter(x => x.ok).length, start = l.some(x => x.ok !== null);
  return el("div", "box", el("div", "rad", el("h3", "", rubrik), start ? el("span", "lamp" + (n === l.length ? " jobbar" : ""), `${n} av ${l.length} klara`) : ""), start ? "" : el("p", "sub", "Du behöver inte göra något här."),
    el("ul", "koll", l.map(x => el("li", "txt " + (x.ok ? "ok" : x.ok === false ? "ej" : ""), el("span", "", x.text), x.hur ? el("span", "sub", x.hur) : "", el("span", "dold", x.ok ? "Klar" : x.ok === false ? "Rättas" : "Inte kollad än")))));
}
function sidIde(id) {
  const i = I.get(Number(id)), bak = lank("#ideer", "tillbaka", "‹ Idéer");
  if (!i) return el("section", "", bak, el("div", "box", el("p", "sub", hamtat ? "Idén finns inte." : "Hämtar.")));
  const st = knapp("", "stj", () => andraIde(i.id, {stjarna: !i.stjarna})); st.append(ikon("stjarna")); st.setAttribute("aria-pressed", !!i.stjarna); st.setAttribute("aria-label", "Stjärnmärk");
  const koll = el("div", "platta"); titelkoll(koll, i.titel, i.id);
  const [l, f] = falt("textarea", "Något du vill ändra? (valfritt)", U(`ide${i.id}`) ?? i.kommentar, t => U(`ide${i.id}`, t)); f.maxLength = 1000;
  const [le, fe] = falt("input", "Etiketter, med komma mellan", U(`etik${i.id}`) ?? (i.etiketter || []).join(", "), t => U(`etik${i.id}`, t));
  const plan = pan("kalender", []).find(x => x.ide === i.id), h = hogtid(i.tema), har = !!i.scener?.length;
  const val = el("div", "box", l, el("div", "rad", i.beslut === "vald" ? knapp("Spara kommentaren", "", b => besluta(i, "vald", b)) : knapp("Välj till senare", "", b => besluta(i, "vald", b)),
      i.beslut === "ny" ? knapp("Nej tack", "", b => besluta(i, "nej", b)) : knapp("Ångra valet", "", b => besluta(i, "ny", b)), i.kastad ? "" : knapp("Kasta idén", "fara", () => kasta(i.id))),
    i.beslut === "vald" ? el("p", "sub txt", "Vald. Din kommentar följer med när videon görs.") : "",
    el("div", "rad", el("div", "platta", le), knapp("Spara etiketterna", "", async () => { if (await andraIde(i.id, {etiketter: etiketter(fe.value)})) { U(`etik${i.id}`, null); om(); rost("Etiketterna är sparade"); } })));
  const ut = [el("section", "", el("div", "rad", bak, knapp("‹ Förra", "text", () => grannide(-1)), knapp("Nästa ›", "text", () => grannide(1))), i.kastad ? el("div", "not", el("b", "", "Ligger i papperskorgen"), el("div", "rad", knapp("Lägg tillbaka", "", () => andraIde(i.id, {kastad: null})))) : "",
    el("div", "idetopp", el("h2", "", i.titel), st), i.sv ? el("p", "sub txt anteckning", i.sv) : "", el("div", "lampor", lampor(i)),
    el("div", "knappar", har ? knapp("Provspela", "main", () => provspela(i)) : "", har ? knapp("Kopiera manuset", "", b => kopiera(manustext(i), b)) : "", har ? knapp("Ladda ner", "", () => ladda_text(i.titel.replace(/[^\w -]/g, "") + ".txt", manustext(i))) : "", byggbar(i) ? knapp("Gör video", "main", b => gorfilm(i, b)) : i.beslut === "vald" && !i.bygge && !ifvantar(i) ? knapp("Kopiera beställningen till Claude", "main", b => kopiera(bestallning(i), b)) : "", knapp("Skriv ut", "", () => print()), navigator.share && matchMedia("(pointer: coarse)").matches ? knapp("Dela", "", () => navigator.share({title: i.titel, text: `${i.titel}\n${i.krok || i.sv || ""}`}).catch(() => {})) : knapp("Kopiera länken", "", b => kopiera(location.href, b)), lank("#kalender/" + (plan?.datum || (h && h.kvar >= 0 && h.kvar < 60 ? h.dag : dagkey())) + "?" + i.id, "btn", plan ? `Planerad ${omDagar(dagarTill(plan.datum))}` : "Planera in"), i.egen ? knapp("Gör en kopia att ändra", "", () => nyIde(i)) : ""))];
  const ute_ = i.bygge?.status === "klar", overst = ute_ && (filmbeslut(i) === "godkand" || !!i.bygge.plan);      // godkänd: utläggningen först, så att man slipper leta
  if (overst) ut.push(utlaggning(i)); ut.push(filmsteg(i));
  if (!har) ut.push(el("section", "", el("h2", "", "Manus"), el("div", "box", el("p", "txt", manusskrivs(i) ? "Manuset skrivs just nu. Det dyker upp här av sig själv när det är färdigt." : jobbkoar(i) ? "Manuset är beställt och väntar på sin tur. Det dyker upp här när det är färdigt." : "Idén har inget manus än."), manusskrivs(i) || jobbkoar(i) ? el("div", "rad", lank("#agent/manusförfattare", "btn", "Se Manusförfattaren")) : kan("skriv_ide") ? el("div", "rad", knapp("Låt Manusförfattaren skriva", "main", b => skicka({vad: "skriv_ide", forslag: i.id}, b).then(ok => ok && rost("Skickat till Manusförfattaren")))) : el("p", "sub", "Skriv till Claude i chatten så får idén manus och källor.")), el("div", "box", koll)));
  if (i.varfor || i.underlag?.length) ut.push(el("section", "", el("h2", "", "Varför den kan funka"), el("div", "box", i.varfor ? el("p", "txt", i.varfor) : "", el("ul", "", (i.underlag || []).map(kalla)), i.risk ? el("div", "not", el("b", "", "Det som talar emot"), el("span", "txt", i.risk)) : "")));
  if (har) { const kick = s => /SMÄLL|REFRÄNGEN/.test(s.bild), rem = el("div", "remsa", i.scener.map(s => { const x = el("i", kick(s) ? "kick" : ""); x.style.flex = s.till - s.fran; return medTips(x, `${tid(s.fran)} ${s.hud}`); })); rem.setAttribute("aria-hidden", "true");
    ut.push(el("section", "", el("h2", "", "Manus"), i.krok ? el("p", "txt", el("b", "", "Krok: "), i.krok) : "", el("p", "sub txt", i.berattare ? `${i.sekunder} sekunder med berättarröst. Texten i pixelstil är vad rösten säger, och raden med pilar är ordet som visas stort i bild.` : `${i.sekunder} sekunder, byggt på vår egen låt. Gula scener är där låten slår till och bilden ska få en kick. Texten i pixelstil står i videon.`), rem,
      el("div", "lista", i.scener.map((s, nr) => el("div", "manus" + (kick(s) ? " kick" : ""), el("span", "nar", `${tid(s.fran)} till ${tid(s.till)}`), s.hud ? el("span", "hud", "▶▶ " + s.hud) : "", el("p", "txt", s.bild), el("p", "skylt", s.text), el("p", "sub", "Ljud: " + s.ljud), scenkommentar(i, nr))))), el("div", "box", koll)); }
  if (har) ut.at(-1).append(manuskoll(i), titelforslag(i)); if (i.fakta?.length || i.kvar?.length) ut.push(el("section", "", el("h2", "", "Fakta och källor"), el("div", "box", el("ul", "", (i.fakta || []).map(kalla))), i.kvar?.length ? kollista(i, i.kvar, "Agenterna kollar det här innan bygget") : ""));
  if (i.bygge?.status === "klar") ut.push(el("section", "", el("h2", "", "Innan den läggs ut"), kollista(i, KLARLISTA, "Agenternas koll")), overst ? "" : utlaggning(i));
  ut.push(el("section", "", el("h2", "", "Ditt val"), val)); if ((har || utan_manus()) && !ifvantar(i)) ut.push(gordel(i)); if (ifvantar(i)) ut.push(el("section", "", el("h2", "", "Gör video"), el("div", "box", el("p", "txt", "Knappen Gör video fungerar inte för What if än. Säg till Claude i chatten vilken du vill ha, så byggs den."), P?.kanaler?.if?.saknas ? el("p", "sub", P.kanaler.if.saknas) : ""))); return ut;
}

const jobbkoar = i => i.bygge?.status === "bestalld" || filmko(i, "skriv_ide") || (P?.agenter || []).find(a => a.id === "manusförfattare")?.ko?.some(k => jobbide(k)?.id === i.id);

// Gör video: ett tryck, sedan bygger datorn hela filmen själv. Datorn svarar i idéns fält bygge.
const filmko = (i, vad) => vantar.some(a => a.data?.vad === vad && a.data.forslag === i.id);
const utan_manus = () => !!P?.kan?.includes("film_utan_manus");                  // datorn skriver manuset själv innan den bygger
const ifvantar = i => i.kanal === "if" && !P?.kan?.includes("if_film");              // if-videor kräver en berättarröst och egna konton
const byggbar = i => !!P?.kan?.includes("gor_film") && !ifvantar(i) && (!!i.scener?.length || utan_manus()) && !i.kastad && !filmko(i, "gor_film") && !["bestalld", "byggs", "klar"].includes(i.bygge?.status);
async function gorfilm(i, b) {
  if (filmko(i, "gor_film")) return; const text = U(`ide${i.id}`);           // en kommentar som inte är sparad ska också med
  b.disabled = true; if (!await andraIde(i.id, {beslut: "vald", ...(text == null ? {} : {kommentar: text})})) { b.disabled = false; return; }
  U(`ide${i.id}`, null); if (await skicka({vad: "gor_film", forslag: i.id}, b)) { om(); rost(igang() ? "Beställd. Datorn börjar strax." : "Beställd. Den börjar när datorn är på."); }
}
// Från bara ett ämne till film: ämnet blir en vald idé, sedan skriver och bygger datorn allt själv
const sammaide = t => forslag().find(i => sokbar(i.titel) === sokbar(t.slice(0, 90)) || (i.amne && sokbar(i.amne) === sokbar(t)));
async function goravamne(amne, sv, fritext, b) {
  b.disabled = true; const finns = sammaide(amne); let id = finns?.id;
  if (finns && (["bestalld", "byggs", "klar"].includes(finns.bygge?.status) || filmko(finns, "gor_film"))) { location.hash = "ide/" + id; rost("Den är redan beställd"); return true; }
  if (finns && finns.beslut !== "vald" && !await andraIde(id, {beslut: "vald"})) { b.disabled = false; return false; }
  if (!id) { const {data, error} = await sb.from("clip_forslag").insert({data: {titel: amne.slice(0, 90), amne, sv, tema: "alltid", ...(fritext ? {fritext: true} : {})}, beslut: "vald", etiketter: [], stjarna: false, egen: true}).select("id");
    if (error || !data?.[0]) { b.disabled = false; visaFel(b, "Gick inte att spara: " + (error?.message || "inget svar")); return false; } id = data[0].id; }
  if (!await skicka({vad: utan_manus() ? "gor_film" : "skriv_ide", forslag: id}, b)) return false;
  om(); rost(igang() ? "Beställd. Datorn skriver manuset och gör filmen." : "Beställd. Datorn börjar när den är på."); return true;
}
function gordel(i) {
  const s = i.bygge?.status, ko = filmko(i, "gor_film"), stopp = filmko(i, "stoppa_film"), andel = Math.min(1, Math.max(0, Number(i.bygge?.andel) || 0)), kort = (rub, ...x) => el("section", "", el("div", "gordel", el("h2", "", rub), ...x));
  const st = P?.kan?.includes("gor_film") ? knapp(stopp ? "Stoppas" : "Stoppa bygget", "text", b => { if (b.dataset.saker) return skicka({vad: "stoppa_film", forslag: i.id}, b).then(ok => ok && om()); b.dataset.saker = 1; b.textContent = "Tryck igen för att stoppa"; }) : ""; if (st) st.disabled = stopp;
  if (s === "klar") return kort("Filmen är klar", el("p", "txt", "Titta på den högst upp på sidan."), el("div", "rad", knapp("Till filmen", "main", () => scrollTo({top: 0, behavior: "smooth"}))));
  if (ko || s === "bestalld" || s === "byggs") { const m = el("div", "gormatare", el("i")); m.firstChild.style.width = `${Math.round(andel * 100)}%`; m.setAttribute("role", "progressbar"); m.setAttribute("aria-label", "Så långt har bygget kommit"); m.setAttribute("aria-valuenow", Math.round(andel * 100));
    return kort(s === "byggs" ? "Videon görs nu" : "Videon är beställd", el("p", "txt", i.bygge?.text || (igang() ? "Datorn börjar strax." : "Datorn är av. Bygget börjar när den är på.")), s === "byggs" ? m : "", P?.pausad ? el("p", "sub", "Pausad medan du spelar.") : "", el("p", "sub", "Du kan stänga sidan. Filmen dyker upp här när den är klar."), el("div", "rad", st)); }
  if (i.kastad) return "";
  if (!P?.kan?.includes("gor_film")) return kort("Gör den här videon?", el("p", "txt", "Datorn kan inte ta emot beställningen än. Kopiera den och skicka den till Claude i chatten."), el("div", "rad", knapp("Kopiera beställningen till Claude", "main", b => kopiera(bestallning(i), b))));
  return kort(s === "fel" ? "Bygget stannade" : "Gör den här videon?", el("p", "txt", s === "fel" ? i.bygge.text || "Något gick fel." : (i.scener?.length ? "Ett tryck, sedan gör datorn hela filmen själv." : "Ett tryck, sedan skriver datorn manuset, kollar fakta och gör hela filmen själv.") + " Du får titta och godkänna innan något läggs ut."), el("div", "rad", knapp(s === "fel" ? "Försök igen" : "Gör video", "main stor", b => gorfilm(i, b))), el("p", "sub", "Det tar några timmar och drar av din Claude-prenumeration. Datorn behöver vara på." + (igang() ? "" : " Just nu är den av.")));
}

// Provspela: manuset i rätt tempo, med hud och skylt som i videon
function provspela(i) {
  const prov = el("div", "prov"), hud = el("span", "hud"), sk = el("p", "skylt"), bild_ = el("p", ""), stap = el("i"), klocka_ = el("b", "", "0:00"), langd = i.scener.at(-1).till; let t = 0, sist = null, gar = true, fart = 1, takt = 0, nr = -1, takten = false, rost_ = false;
  prov.append(hud, sk, bild_); const paus = knapp("Pausa", "main", () => { gar = !gar; if (gar && t >= langd) t = 0; paus.textContent = gar ? "Pausa" : "Spela"; }), far = knapp("Fart 1x", "", () => { fart = fart === 1 ? 1.5 : fart === 1.5 ? 2 : fart === 2 ? 0.5 : 1; far.textContent = `Fart ${tal(fart)}x`; }), ro = window.speechSynthesis ? knapp("Röst av", "", () => { rost_ = !rost_; ro.textContent = rost_ ? "Röst på" : "Röst av"; if (!rost_) speechSynthesis.cancel(); }) : "", ta = knapp("Takt av", "", () => { takten = !takten; ta.textContent = takten ? "Takt på" : "Takt av"; });
  const r = el("input"); r.type = "range"; r.min = 0; r.max = langd; r.step = 0.1; r.setAttribute("aria-label", "Tid"); r.addEventListener("input", () => { t = Number(r.value); rit(); });
  const rit = () => { const n = i.scener.findIndex(s => t >= s.fran && t < s.till), s = i.scener[n]; klocka_.textContent = `${tid(t)} av ${tid(langd)}`; r.value = t; if (s && n !== nr) { nr = n; hud.textContent = "▶▶ " + s.hud; sk.textContent = s.text; bild_.textContent = s.bild; prov.classList.toggle("kick", /SMÄLL|REFRÄNGEN/.test(s.bild)); if (takten && gar) pling([330, 660]); if (rost_ && gar) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s.text); u.lang = "en-US"; u.rate = Math.min(2, fart); speechSynthesis.speak(u); } } };
  let pa = true; const slag = nu => { if (!pa) return; if (sist && gar) { t += (nu - sist) / 1000 * fart; const b = Math.floor(t / 0.375); if (takten && b !== takt) { takt = b; pling([b % 4 ? 220 : 330]); } if (t >= langd) { t = langd; gar = false; paus.textContent = "Spela igen"; } rit(); } sist = nu; requestAnimationFrame(slag); };
  const d = dialog("Provspela", el("div", "platta", el("p", "sub", "Så här länge syns varje skylt. Hinner du läsa? Bilden är bara manusets text."), prov, el("div", "rad", klocka_), r, el("div", "rad", paus, far, ta, ro))); d.vidStang = () => { pa = false; window.speechSynthesis?.cancel(); }; rit(); requestAnimationFrame(slag);
}
