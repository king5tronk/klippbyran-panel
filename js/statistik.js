"use strict";
// Statistiken: dina egna siffror över tid, och vad som gått bäst för konkurrenterna.
// Bara riktiga siffror visas. Saknas de står det, och inget räknas som noll.
const DYGN = 864e5;
const handskrivna = () => pan("siffror", []).map(s => ({...s, t: Date.parse(s.datum + "T" + (s.tid || "12:00")), video: "", hand: true}));
// Alla kanalers konton som finns på riktigt. If-kanalens kommer med när de är kopplade.
const allakonton = () => { const l = P?.kanaler ? Object.values(P.kanaler).flatMap(k => k.konton || []) : P?.konton || []; return l.filter(k => k.konto); };
// Bara de konton som är anslutna i Buffer räknas. Andra konton i byrån mäts, men visas inte här.
const pixelkonton = () => allakonton().length ? new Set(allakonton().map(k => k.plattform + "|" + k.konto)) : null;
// Under Statistik kan man titta på bara den ena serien. Då är statSerie satt medan sidan ritas.
let statSerie = "";
const serieAv = m => Object.entries(P?.kanaler || {}).find(([, k]) => (k.konton || []).some(x => x.plattform === m.plattform && x.konto === m.konto))?.[0];
const mina = m => { if (statSerie) return serieAv(m) === statSerie; const k = pixelkonton(); return !k || m.hand || k.has(m.plattform + "|" + m.konto); };
const forSerie = (id, fn) => { const fore = statSerie; statSerie = id; try { return fn(); } finally { statSerie = fore; } };
const SERIENAMN = () => SERIER.filter(([id]) => P?.kanaler?.[id]);
// Seriernas siffror bredvid varandra, så att det syns vilken som går bäst
const serierutor = () => SERIENAMN().map(([id, namn]) => { const s = forSerie(id, kanalsiffror), knapp_ = ruta(null, s.visningar == null ? "–" : tal(s.visningar), namn, s.visningar == null ? "Inga visningar mätta än" : `visningar${s.foljare != null ? `, ${tal(s.foljare)} följare` : ""}`); return el("div", "seriegrupp " + id, knapp_); });
const matningar = () => [...MATT, ...handskrivna()].filter(mina).sort((a, b) => a.t - b.t);
// Ett kontos eller en videos mätningar i tidsordning
function grupper(egenskap, video) { const g = new Map(); for (const m of matningar()) if (!!m.video === video && m[egenskap] != null) { const k = m.plattform + "|" + m.konto + (video ? "|" + m.video : ""); g.has(k) || g.set(k, []); g.get(k).push(m); } return g; }
// Summan av alla konton (på en plattform) vid varje mättid. Saknas ett kontos mätning gäller den förra.
function summa(egenskap, plattform) {
  let g = [...grupper(egenskap, false).values()].filter(l => !plattform || l[0].plattform === plattform);
  const medKonto = new Set(g.map(l => l[0].plattform + "|" + l[0].konto)); if (egenskap !== "foljare") g = g.concat([...grupper(egenskap, true).values()].filter(l => (!plattform || l[0].plattform === plattform) && !medKonto.has(l[0].plattform + "|" + l[0].konto)));
  const tider = [...new Set(g.flat().map(m => m.t))].sort((a, b) => a - b), pek = g.map(() => 0), sist = g.map(() => null);
  return tider.map(t => { g.forEach((l, n) => { while (pek[n] < l.length && l[pek[n]].t <= t) sist[n] = l[pek[n]++][egenskap]; }); return [t, sist.reduce((s, v) => s + (v || 0), 0), sist.filter(v => v != null).length]; });
}
// Ökningen sedan en tid. Räknas per konto, och bara om det finns en mätning från före den tiden.
function okning(egenskap, sedan) {
  let s = 0, nagon = false; const g = [...grupper(egenskap, false).values()], med = new Set(g.map(l => l[0].plattform + "|" + l[0].konto)); if (egenskap !== "foljare") g.push(...[...grupper(egenskap, true).values()].filter(l => !med.has(l[0].plattform + "|" + l[0].konto)));
  for (const l of g) { const f = l.filter(m => m.t <= sedan).at(-1); if (f) { s += l.at(-1)[egenskap] - f[egenskap]; nagon = true; } } return nagon ? s : null;
}
function kanalsiffror() {
  const nu = Date.now(), v = summa("visningar").at(-1), f = summa("foljare").at(-1); let vis = v ? v[1] : null;
  if (vis === null && !statSerie) { const yt = videor().filter(x => x.visningar?.tid); if (yt.length) vis = yt.reduce((s, x) => s + (x.visningar.youtube || 0), 0); }
  return {visningar: vis, foljare: f ? f[1] : null, nya24: okning("visningar", nu - DYGN), nya7: okning("visningar", nu - 7 * DYGN), foljare7: okning("foljare", nu - 7 * DYGN), gilla: summa("gilla").at(-1)?.[1] ?? null, kommentarer: summa("kommentarer").at(-1)?.[1] ?? null};
}
const perDag = (egenskap, dagar) => { const s = summa(egenskap), ut = []; for (let i = dagar - 1; i >= 0; i--) { const slut = new Date(); slut.setHours(24, 0, 0, 0); const b = slut - i * DYGN, a = b - DYGN, f = s.filter(p => p[0] < a).at(-1), e = s.filter(p => p[0] < b).at(-1); ut.push([a, f && e && e[0] >= a && f[2] === e[2] ? e[1] - f[1] : null]); } return ut; };

function statistik() { const v = SERIENAMN().length > 1 && SERIENAMN().some(([id]) => id === vy.statSerie) ? vy.statSerie : ""; return forSerie(v, statistiksida); }
function statistiksida() {
  const st = kanalsiffror(), per = vy.statTid || "30", start_ = per === "allt" ? 0 : Date.now() - Number(per) * DYGN, plattar = Object.keys(PLATT).filter(p => matningar().some(m => m.plattform === p));
  const ut = [el("section", "", el("h2", "", "Statistik"), el("div", "rutor", ruta(null, st.visningar == null ? "–" : tal(st.visningar), "Visningar totalt", st.nya7 != null ? `+${kort(st.nya7)} på 7 dagar` : ""), ruta(null, st.foljare == null ? "–" : tal(st.foljare), "Följare", st.foljare7 != null ? `${st.foljare7 >= 0 ? "+" : ""}${tal(st.foljare7)} på 7 dagar` : ""),
    ruta(null, st.gilla == null ? "–" : tal(st.gilla), "Gilla", st.gilla != null && st.visningar ? `${tal(Math.round(st.gilla / st.visningar * 1000) / 10)} per 100 visningar` : ""), ruta(null, st.kommentarer == null ? "–" : tal(st.kommentarer), "Kommentarer", st.kommentarer != null && st.visningar ? `${tal(Math.round(st.kommentarer / st.visningar * 10000) / 10)} per 1 000 visningar` : "")))];
  if (SERIENAMN().length > 1) { ut[0].children[0].after(piller([["", "Båda serierna"], ...SERIENAMN()], statSerie, x => { sattVy("statSerie", x); om(); }, "Serie")); if (!statSerie) ut[0].append(el("div", "rutor serierutor", serierutor())); }
  const utan = Object.keys(PLATT).filter(p => MATT.some(m => m.plattform === p && mina(m)) && !matningar().some(m => m.plattform === p && m.visningar != null)); if (utan.length) ut[0].append(el("p", "sub txt", `${utan.map(p => PLATT[p]).join(" och ")} lämnar inte ut visningar till panelen än, så de är inte med i summan. Du kan skriva in dem själv längst ner.`));
  for (const [k, f] of Object.entries(matfel).filter(([k]) => !allakonton().length || allakonton().some(x => k.includes(x.konto)))) ut[0].append(el("p", "anm", `${k} gick inte att mäta senast: ${felsvar(String(f))}`));
  ut.push(tittare());
  if (!matningar().length) ut[0].append(el("div", "not", el("b", "", "Inga siffror än"), el("span", "txt", "Datorn mäter visningar och följare varje timme när kontona är kopplade och videor ligger ute. Siffror som plattformen inte lämnar ut kan du skriva in själv längst ner. Tills dess visas ett streck, aldrig en påhittad siffra.")));
  else {
    ut[0].append(piller([["1", "Dygn"], ["7", "7 dagar"], ["30", "30 dagar"], ["90", "90 dagar"], ["allt", "Allt"]], per, x => { sattVy("statTid", x); om(); }, "Tid"));
    const serier = e => plattar.map(p => ({namn: PLATT[p], farg: FARG[p], punkter: summa(e, p).filter(x => x[0] >= start_).map(x => [x[0], x[1]])})).filter(s => s.punkter.length);
    for (const [e, namn] of [["visningar", "Visningar"], ["foljare", "Följare"]]) { const s = serier(e); if (s.length) ut.push(el("section", "", el("h2", "", namn), el("div", "box", linje(s, {namn: `${namn} över tid`}), veck("tab" + e, "Visa som tabell", tabell(s.flatMap(x => x.punkter.map(p => ({n: x.namn, t: p[0], v: p[1]}))), [{namn: "Tid", v: r => r.t, visa: r => nar(r.t)}, {namn: "Plattform", v: r => r.n}, {namn, t: 1, v: r => r.v}], {nyckel: "s" + e}))))); }
    const d = perDag("visningar", 14); if (d.filter(x => x[1] != null).length > 1) { const tx = d.map(([t, v]) => `${new Date(t).toLocaleDateString("sv-SE", {weekday: "short", day: "numeric", month: "short"})}: ${v == null ? "ingen mätning" : tal(v) + " nya visningar"}`); ut.push(el("section", "", el("h2", "", "Nya visningar per dag"), el("div", "box", kolumner(d.map(x => x[1]), tx, {under: [omDagar(-13), "i dag"]})))); }
    if (st.nya7 > 0 && st.visningar) { const mal = [1e3, 1e4, 1e5, 1e6, 1e7, 1e8].find(x => x > st.visningar), dgr = Math.ceil((mal - st.visningar) / (st.nya7 / 7)); ut.push(el("section", "", el("h2", "", "Om det fortsätter så här"), el("div", "box", el("p", "txt", `Med samma takt som de senaste 7 dagarna når du ${tal(mal)} visningar om cirka ${tal(dgr)} dagar.`), el("p", "sub", "Det här är bara en uträkning. En enda video kan ändra allt.")))); }
  }
  // Per video
  const vid = new Map(); for (const m of MATT) if (m.video && mina(m)) { const vk = videonyckel(m.video), egen = idetitel(m.video), o = vid.get(vk) || {url: m.video, plattform: m.plattform, konto: m.konto, titel: egen || m.data?.titel, forsta: m, sista: m, alla: []}; o.sista = m; o.titel = egen || m.data?.titel || o.titel; o.alla.push(m); vid.set(vk, o); }
  const rader = [...vid.values()].map(o => { const f = o.alla.filter(m => m.t <= Date.now() - DYGN).at(-1); return {...o, vis: o.sista.visningar, gil: o.sista.gilla, kom: o.sista.kommentarer, dygn: f && o.sista.visningar != null && f.visningar != null ? o.sista.visningar - f.visningar : null}; });
  if (rader.length) { const basta = [...rader].filter(r => r.vis != null).sort((a, b) => b.vis - a.vis).slice(0, 5);
    ut.push(el("section", "", el("h2", "", "Per video"), basta.length > 1 ? el("div", "box", el("h3", "", "Mest sedda"), staplar(basta.map(r => ({namn: r.titel || r.url, v: r.vis, href: "#matt/" + encodeURIComponent(r.url), text: `${PLATT[r.plattform]}: ${tal(r.vis)}`})))) : "", el("div", "box", tabell(rader, [{namn: "Video", v: r => r.titel || r.url, visa: r => lank("#matt/" + encodeURIComponent(r.url), "", r.titel || r.url)}, {namn: "Plattform", v: r => PLATT[r.plattform] || r.plattform}, {namn: "Visningar", t: 1, v: r => r.vis}, {namn: "Senaste dygnet", t: 1, v: r => r.dygn}, {namn: "Gilla", t: 1, v: r => r.gil}, {namn: "Komm.", t: 1, v: r => r.kom}, {namn: "Upplagd", v: r => r.sista.data?.upplagd || "", visa: r => r.sista.data?.upplagd ? nar(r.sista.data.upplagd.replace(/\+0000$/, "Z")) : "–"}], {nyckel: "vid"}),
      el("div", "rad", knapp("Ladda ner som tabell", "", () => ladda_text(`videor-${dagkey()}.csv`, csv([["Video", "Plattform", "Konto", "Visningar", "Senaste dygnet", "Gilla", "Kommentarer", "Länk"], ...rader.map(r => [r.titel, r.plattform, r.konto, r.vis, r.dygn, r.gil, r.kom, r.url])]), "text/csv"))))));
  // Jämför hur snabbt videor växer, räknat från första mätningen
    const vax = rader.filter(r => r.alla.filter(m => m.visningar != null).length > 2).sort((a, b) => b.sista.t - a.sista.t).slice(0, 3); if (vax.length > 1) ut.push(el("section", "", el("h2", "", "Starten för de tre senaste"), el("p", "sub", "Visningar under de första 48 timmarna efter första mätningen."), el("div", "box", staplar(vax.map(r => { const t0 = r.alla[0].t, s = r.alla.filter(m => m.t <= t0 + 2 * DYGN && m.visningar != null).at(-1); return {namn: `${r.titel || r.url} (${hur((s.t - t0) / 1000)})`, v: s.visningar}; }))))); }
  // Konton
  const kon = new Map(); for (const m of matningar()) if (!m.video) kon.set(m.plattform + "|" + m.konto, {...kon.get(m.plattform + "|" + m.konto), ...Object.fromEntries(Object.entries(m).filter(([, v]) => v != null))}); for (const k of allakonton()) if ((!statSerie || serieAv(k) === statSerie) && !kon.get(k.plattform + "|" + k.konto)) kon.set(k.plattform + "|" + k.konto, k);
  const lage = k => k.visningar != null ? `${kort(k.visningar)} visningar` : P?.kanaler?.[serieAv(k)]?.buffer && !k.t ? "Siffrorna kommer när första filmen är ute" : k.kopplad === false ? "Inte kopplat än" : "Visningar saknas";
  const rutor_ = l => el("div", "rutor", l.map(k => ruta(null, k.foljare == null ? "–" : kort(k.foljare), `${PLATT[k.plattform] || k.plattform}, ${k.konto}`, [k.foljare == null ? "Följare saknas" : "följare", lage(k), k.t ? `${k.hand ? "Skrivet för hand" : "Mätt"} ${nar(k.t)}` : ""].filter(Boolean).join(". "))));
  const alla_ = [...kon.values()], grupper_ = [...SERIENAMN(), ["", "Övriga"]].map(([id, namn]) => [alla_.filter(k => (serieAv(k) || "") === id), id, namn]).filter(x => x[0].length);
  ut.push(el("section", "", el("h2", "", "Konton"), !kon.size ? tomt("Inga konton är kopplade till panelen än.") : grupper_.length > 1 || statSerie ? el("div", "serier", grupper_.map(([l, id, namn]) => el("div", "seriegrupp " + id, el("h3", "", namn), rutor_(l)))) : rutor_(alla_), handsiffror()));
  return ut;
}
function handsiffror() {
  const f = el("form", "platta"), v = {p: "instagram"}, [lk, k] = falt("input", "Konto", U("si:konto"), x => U("si:konto", x)), [ld, d] = falt("input", "Datum", dagkey(), () => {}), [lf, fo] = falt("input", "Följare", "", () => {}), [lv, vi] = falt("input", "Visningar totalt", "", () => {}); d.type = "date"; d.max = dagkey(); for (const x of [fo, vi]) { x.type = "number"; x.min = 0; x.inputMode = "numeric"; } k.required = d.required = true; k.placeholder = "@namn"; k.autocapitalize = "none";
  const b = el("button", "main", "Spara siffrorna"); f.append(el("div", "falt2", valj("Plattform", Object.entries(PLATT), v.p, x => { v.p = x; }), lk, ld, lf, lv), el("div", "rad", b));
  f.addEventListener("submit", async e => { e.preventDefault(); if (fo.value === "" && vi.value === "") return visaFel(b, "Fyll i följare eller visningar."); const n = {id: nyttId(), plattform: v.p, konto: k.value.trim().replace(/^@/, ""), datum: d.value, tid: d.value === dagkey() ? new Date().toTimeString().slice(0, 5) : "12:00", foljare: fo.value === "" ? null : Number(fo.value), visningar: vi.value === "" ? null : Number(vi.value)};
    if (await andraPan("siffror", [], l => [...l, n].slice(-600), b)) { om(); rost("Siffrorna är sparade"); } });
  const l = pan("siffror", []).slice().reverse();
  return veck("hand", "Skriv in siffror själv", el("div", "box", el("p", "sub txt", "För plattformar som inte lämnar ut siffrorna automatiskt. Läs av dem i appen och skriv in dem här, så kommer de med i kurvorna."), f, l.length ? el("div", "", l.slice(0, 20).map(s => el("div", "rad", el("span", "", `${s.datum}: ${PLATT[s.plattform]} ${s.konto}${s.foljare != null ? `, ${tal(s.foljare)} följare` : ""}${s.visningar != null ? `, ${tal(s.visningar)} visningar` : ""}`), knapp("Ta bort", "text", b => andraPan("siffror", [], x => x.filter(y => y.id !== s.id), b).then(() => om()))))) : ""));
}

// --- Konkurrenterna -------------------------------------------------------------------------------------------
const median = l => { const s = l.filter(x => x != null).sort((a, b) => a - b); return s.length ? s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 : null; };
function konkurrenter() {
  const alla = [...S.values()].filter(s => s.rapport?.videor?.length > 4).sort((a, b) => b.id - a.id);
  if (!alla.length) return el("section", "", el("h2", "", "Konkurrenter"), tomt("Spanaren har inte läst något konto än."), el("div", "rad", lank("#spanare", "btn main", "Ge Spanaren en länk")));
  const s = alla.find(x => String(x.id) === String(vy.konk)) || alla[0], r = s.rapport, vis = r.videor.some(v => v.visningar != null), m = v => vis ? v.visningar : v.gilla, ord_ = vis ? "visningar" : "gilla", V_ = r.videor.filter(v => v.titel && m(v) != null), mitt = median(V_.map(m));
  const dat = V_.filter(v => v.datum).map(v => v.datum).sort(), veckor = dat.length > 1 ? Math.max(1, (Date.parse(dat.at(-1)) - Date.parse(dat[0])) / 7 / DYGN) : null, topp = [...V_].sort((a, b) => m(b) - m(a));
  const ut = [el("section", "", el("h2", "", "Konkurrenter"), alla.length > 1 ? valj("Konto", alla.map(x => [String(x.id), x.rapport.namn]), String(s.id), x => { sattVy("konk", x); om(); }) : el("p", "sub", `${r.namn}, läst ${r.datum || ""}`),
    el("div", "rutor", ruta(null, r.foljare ? kort(r.foljare) : "–", "Följare"), ruta(null, V_.length, "Videor lästa"), ruta(null, kort(mitt), `${stor1(ord_)} för en vanlig video`, "Medianen, hälften har fler"), ruta(null, veckor ? tal(Math.round(V_.length / veckor * 10) / 10) : "–", "Videor i veckan"))),
    el("section", "", el("h2", "", "Mest sedda"), el("div", "box", staplar(topp.slice(0, 10).map(v => ({namn: v.titel, v: m(v), href: v.id, text: `${tal(m(v))} ${ord_}\n${tal(v.gilla)} gilla\n${v.datum || ""}`})), kort)))];
  if (vis) ut.push(stickerut(V_, m, mitt, ord_));
  const grupp = (fn, minst = 3) => { const g = new Map(); for (const v of V_) for (const k of [fn(v)].flat()) if (k) { g.has(k) || g.set(k, []); g.get(k).push(m(v)); } return [...g].filter(([, l]) => l.length >= minst).map(([k, l]) => ({namn: `${k} (${l.length})`, v: median(l), k})); };
  const bor = v => { const t = v.titel.toLowerCase(); return /^what if/.test(t) ? "What if" : /^what happens|^what happen/.test(t) ? "What happens" : /^why/.test(t) ? "Why" : /^how/.test(t) ? "How" : /^(never|don't|do not)/.test(t) ? "Never" : "Annan början"; };
  const ordg = grupp(v => [...new Set(v.titel.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(o => o.length > 2 && !SMAORD.has(o)))]).sort((a, b) => b.v - a.v).slice(0, 10), dagar = ["mån", "tis", "ons", "tor", "fre", "lör", "sön"];
  const vd = dagar.map((_, i) => { const l = V_.filter(v => v.datum && (new Date(v.datum + "T12:00").getDay() + 6) % 7 === i).map(m); return [median(l), l.length]; }), lg = grupp(v => v.titel.length <= 20 ? "Högst 20 tecken" : v.titel.length <= 30 ? "21 till 30 tecken" : v.titel.length <= 40 ? "31 till 40 tecken" : "Över 40 tecken", 2).sort((a, b) => (parseInt(a.k.replace(/\D*/, "")) + (a.k[0] === "Ö" ? 1 : 0)) - (parseInt(b.k.replace(/\D*/, "")) + (b.k[0] === "Ö" ? 1 : 0)));
  ut.push(el("section", "", el("h2", "", "Mönster i titlarna"), el("p", "sub txt", `Siffran är medianen av ${ord_}, och antalet videor står i parentes. Det visar vad som gått bra för dem, inte varför, och lovar inget för oss.`), el("div", "jamfor", el("div", "box", el("h3", "", "Så börjar titeln"), staplar(grupp(bor, 2).sort((a, b) => b.v - a.v), kort)), el("div", "box", el("h3", "", "Titelns längd"), staplar(lg, kort)), ordg.length ? el("div", "box", el("h3", "", "Ord som finns i minst tre titlar"), staplar(ordg, kort)) : "",
    vd.some(x => x[1]) ? el("div", "box", el("h3", "", "Veckodag"), kolumner(vd.map(x => x[0]), vd.map((x, i) => `${dagar[i]}: ${x[1] ? kort(x[0]) + ` i median, ${x[1]} videor` : "inga videor"}`), {under: dagar, alla: true})) : "")));
  ut.push(onskemal());
  const koll = el("div", "platta"), [l, f] = falt("input", "Skriv en titel du funderar på", U("tk"), x => { U("tk", x); prova(); }); const prova = () => { titelkoll(koll, f.value); const o = orden(f.value), lik = V_.filter(v => [...orden(v.titel)].some(x => o.has(x))).sort((a, b) => m(b) - m(a)).slice(0, 5); if (f.value.trim() && lik.length) koll.append(el("div", "", el("h3", "", `Deras videor med något av orden, ${kort(median(lik.map(m)))} i median`), staplar(lik.map(v => ({namn: v.titel, v: m(v), href: v.id})), kort))); }; prova();
  ut.push(el("section", "", el("h2", "", "Testa en titel"), el("div", "box", l, koll, el("div", "rad", knapp("Spara som idé", "", () => nyIde({titel: f.value}))))));
  const man = new Map(); for (const d of dat) man.set(d.slice(0, 7), (man.get(d.slice(0, 7)) || 0) + 1); const mk = [...man].slice(-12); if (mk.length > 2) ut.push(el("section", "", el("h2", "", "Hur ofta de lägger ut"), el("div", "box", kolumner(mk.map(x => x[1]), mk.map(x => `${x[0]}: ${x[1]} videor`), {under: [mk[0][0], mk.at(-1)[0]]}))));
  const [ls, fs] = falt("input", "Sök bland titlarna", U("konk:sok"), x => { U("konk:sok", x); rit(); }), tb = el("div"); fs.type = "search"; const rit = () => { const q = sokbar(U("konk:sok")); tb.replaceChildren(tabell(V_.filter(v => !q || sokbar(v.titel).includes(q)), [{namn: "Titel", v: v => v.titel, visa: v => { const a = lank(/^https:/.test(v.id) ? v.id : "#", "", v.titel); a.target = "_blank"; a.rel = "noopener"; return a; }}, ...(vis ? [{namn: "Visningar", t: 1, v: v => v.visningar}] : []), {namn: "Gilla", t: 1, v: v => v.gilla}, {namn: "Komm.", t: 1, v: v => v.kommentarer}, {namn: "Datum", v: v => v.datum || ""}], {nyckel: "konk", max: 15})); }; rit();
  ut.push(el("section", "", el("h2", "", "Alla titlar"), el("div", "box", ls, tb, el("div", "rad", knapp("Ladda ner som tabell", "", () => ladda_text(`${r.namn}.csv`, csv([["Titel", "Visningar", "Gilla", "Kommentarer", "Datum", "Länk"], ...V_.map(v => [v.titel, v.visningar, v.gilla, v.kommentarer, v.datum, v.id])]), "text/csv")), lank("#spanare", "btn", "Hela rapporten")))));
  return ut;
}
