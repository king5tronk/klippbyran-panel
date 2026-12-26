"use strict";
// Agenterna: labbet i realtid, flödet, loggen och varje agents egen sida
const NAMN = id => STDNAMN[id] || id;
const STEGAGENT = {manus: "manusförfattare", bildprompter: "bildmakare", animeras: "animatör", granskas: "videogranskare", texter: "publicerare"};
const FLODE = [["Manus", ["manus"]], ["Bilder", ["bildprompter", "väntar på bilder", "godkänn bilder"]], ["Animering", ["animeras"]], ["Granskning", ["granskas", "godkänn video"]], ["Texter", ["texter"]], ["Upp", ["lägg upp"]], ["Ute", ["publicerad"]]];
// Idén som ett jobb handlar om: datorn skickar id i forslag, annars letar vi efter titeln i texten
const jobbide = j => j && (I.get(Number(j.forslag)) || (j.text || j.titel ? alla_forslag().find(i => [i.titel, i.amne].some(t => t && t.length > 5 && sokbar(j.text || j.titel).includes(sokbar(t)))) : null)) || null;
const jobbnu = id => { const a = agenter().find(x => x.id === id); return igang() && a ? [a.nu, ...(a.fler || [])].filter(Boolean) : []; };
const manusskrivs = i => jobbnu("manusförfattare").some(j => jobbide(j)?.id === i.id);
const jobblank = i => i ? lank("#ide/" + i.id, "btn", i.bygge?.film ? "Öppna filmen" : i.scener?.length ? "Läs manuset" : "Öppna idén") : "";
function agentlage(a) {
  if (!P || !igang()) return ["", "Vilar, datorn är inte igång"];
  if (a.nu) return ["jobbar", a.nu.text + (a.fler?.length ? ` och ${a.fler.length} till samtidigt` : "")];
  if (a.ko?.length) return ["vantar", `På tur: ${a.ko[0].titel}` + (a.ko.length > 1 ? ` och ${a.ko.length - 1} till` : "")];
  const sist = LOGG.find(e => e.agent === a.id); if (a.fel && !(sist && Date.now() - Date.parse(sist.at) > 12 * 3600e3)) return ["fel", felsvar(a.senast.slice(6))];
  return ["", a.senast ? "Senast: " + a.senast.slice(6) : "Har inte haft något jobb än"];
}
// Gör tekniska fel läsbara. Hela texten finns kvar i loggen.
function felsvar(t) {
  t = String(t || ""); if (/\(#10\)/.test(t)) return "Instagram säger nej: nyckeln saknar behörighet.";
  const m = /"message"\s*:\s*"([^"]+)"/.exec(t); if (m) t = t.slice(0, t.indexOf("{")).replace(/[\s(:]+$/, "") + ": " + m[1];
  return t.length > 160 ? t.slice(0, 157) + "..." : t;
}
// Feltexten i klartext, med hela svaret gömt under en rad för den som vill se det
const feltext = t => { const k = felsvar(t); return k === t ? el("p", "", t) : el("div", "", el("p", "", k), veck("f" + t.slice(0, 40), "Visa hela felet", el("p", "sub", t))); };
const agenter = () => P?.agenter || Object.keys(AGENTER).map(id => ({id, namn: STDNAMN[id], ko: []}));
// Agentens gubbe. Den som arbetar rör sig, om enheten inte bett om mindre rörelse.
const gubbe = (id, cls, px) => figur((AGENTER[id]?.[0] || "gubbar/orkestrator") + (cls === "jobbar" && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "-jobbar" : ""), px);
function agentrad(a) {
  const [cls, text] = agentlage(a), f = gubbe(a.id, cls, 48);
  const mitt = el("div", "", el("b", "", a.namn), el("span", "nu", text));
  if (cls === "jobbar" && a.nu.andel != null) { const i = el("i"); i.style.width = Math.round(a.nu.andel * 100) + "%"; mitt.append(el("div", "mat", i)); }
  return lank("#agent/" + a.id, "rad-l agent " + cls, f, mitt, cls === "jobbar" ? el("span", "lamp jobbar", tickar(statusTid - (a.nu.sedan || 0) * 1000)) : cls === "fel" ? el("span", "lamp fel", "Fel") : cls === "vantar" ? el("span", "lamp", `${a.ko.length} i kö`) : el("span", "pil", "›"));
}
// Händelser per timme det senaste dygnet, äldst först. Från datorn om den skickar det, annars räknat på loggen.
function aktivitet(id) {
  const d = P?.aktivitet?.[id]; if (Array.isArray(d) && d.length === 24) return d;
  const ut = Array(24).fill(0), nu = Date.now(); for (const e of LOGG) if (!id || e.agent === id) { const h = Math.floor((nu - Date.parse(e.at)) / 36e5); if (h >= 0 && h < 24) ut[23 - h]++; } return ut;
}
const timtext = i => { const d = new Date(Date.now() - (23 - i) * 36e5); return `kl. ${String(d.getHours()).padStart(2, "0")}`; };
let sedd = 0;
function sidAgenter() {
  const alla = agenter(), jobbar = igang() ? alla.filter(a => a.nu) : [], d = P?.dator, summa = Array(24).fill(0);
  for (const a of alla) aktivitet(a.id).forEach((v, i) => { summa[i] += v; });
  const labb = el("div", "labb", alla.map(a => { const [cls, text] = agentlage(a), f = gubbe(a.id, cls, 0); f.removeAttribute("style");
    return lank("#agent/" + a.id, "plats " + cls, cls ? el("span", "b", text) : "", f, el("b", "", a.namn.replace(/(spanare|författare|granskare|analytiker)$/, "\u00AD$1")), el("span", "s", cls === "jobbar" ? ["Arbetar, ", tickar(statusTid - (a.nu.sedan || 0) * 1000)] : cls === "vantar" ? `${a.ko.length} i kö` : cls === "fel" ? "Behöver hjälp" : "Vilar")); }));
  const steg = [["Väntar på manus", i => !i.scener?.length && !manusskrivs(i)], ["Manus skrivs", i => manusskrivs(i)], ["Manus klart", i => i.scener?.length && (!i.bygge || i.bygge.status === "bestalld")], ["Filmen byggs", i => i.bygge?.status === "byggs" || i.bygge?.status === "fel"], ["Titta och godkänn", i => i.bygge?.status === "klar" && filmbeslut(i) !== "godkand"], ["Välj tid", i => i.bygge?.status === "klar" && !i.bygge.plan], ["Planerad", i => i.bygge?.plan]];
  const grupp = steg.map(() => []), ute3 = []; for (const i of forslag().filter(i => i.beslut === "vald" || i.bygge)) { if (utelankar(i.id).length) { ute3.push(i); continue; } const n = steg.findIndex(x => x[1](i)); if (n >= 0) grupp[n].push(i); }
  const flode = SERIER.map(([id, rubrik]) => el("div", "seriegrupp " + id, el("h3", "", rubrik), el("div", "band", [...steg.map(([namn], n) => [namn, grupp[n], n === 4 || n === 5]), ["Ute", ute3, false]].map(([namn, l, du]) => [namn, l.filter(i => serie(i) === id), du]).map(([namn, h, du]) => el("div", du && h.length ? "du" : "", el("b", "", `${namn}${h.length ? ` (${h.length})` : ""}`), h.slice(0, 5).map(i => lank("#ide/" + i.id, "", i.titel)), h.length ? "" : el("span", "sub", "Tomt"))))));
  const ut = [el("section", "hel", el("div", "rad", el("h2", "", "Agenterna"), el("span", "lamp " + (direkt && hort ? "jobbar" : ""), direkt && hort ? "Direktkontakt" : "Uppdateras var femte sekund"), jobbar.length ? el("span", "lamp jobbar", `${jobbar.length} arbetar`) : "", spelknapp(), knapp("Helskärm", "", tv)), labb,
    el("h2", "", "Var filmerna är"), flode)];
  const dj = dagsjobb(); if (dj) ut.push(dj);
  const flod = LOGG.slice(0, 30), gammal = sedd; sedd = LOGG[0]?.id || sedd;
  const l = loggrader(flod, true); if (gammal) [...l.children].forEach((r, i) => { if (flod[i]?.id > gammal) r.classList.add("ny-rad"); });
  if (P?.samtal) ut.push(el("section", "", el("h2", "", "Agenterna pratar med varandra"), P.samtal.length ? el("div", "lista samtal", P.samtal.slice(0, 6).map(s => el("div", "logg", el("time", "", nar(s.tid)), el("b", "", `${NAMN(s.fran)} till ${NAMN(s.till)}`), el("p", "", s.text)))) : tomt("Här syns det när en agent lämnar något vidare till en annan.")));
  if (P?.smak) ut.push(smaken());
  ut.push(el("section", "", el("h2", "", "Direkt från agenterna"), l, el("div", "rad", lank("#logg", "btn", "Hela loggen"))));
  const b = el("section", "", el("h2", "", "Senaste dygnet"), el("div", "box", el("p", "sub", P?.aktivitet ? "Händelser per timme, alla agenter." : "Händelser per timme, räknade på de senaste 400 raderna i loggen."), kolumner(summa, summa.map((v, i) => `${timtext(i)}: ${v}`), {under: [timtext(0), timtext(12), "nu"]}), veck("varme", "Per agent", varme(alla))));
  if (d) b.append(el("h2", "", "Datorn"), el("div", "box", [["Processor", d.cpu], ["Minne", d.minne], ["Grafikkort", d.gpu]].filter(x => x[1] != null).map(([n, v]) => { const i = el("i"); i.style.width = Math.min(100, v) + "%"; return el("div", "matare", el("div", "r", el("span", "", n), el("b", "", Math.round(v) + " %")), el("div", "mat", i)); }),
    el("p", "sub", [d.disk_fri_gb != null ? `${tal(Math.round(d.disk_fri_gb))} GB ledigt` : "", d.spelar ? "Ett spel är igång, så agenterna tar det lugnt" : "", d.startad ? `Igång i ${hur(Date.now() / 1000 - d.startad)}` : "", d.version ? `Version ${d.version}` : ""].filter(Boolean).join(". "))));
  b.append(el("h2", "", "I dag"), el("div", "box", staplar(alla.map(a => ({namn: a.namn, v: a.idag || 0, href: "#agent/" + a.id})).sort((x, y) => y.v - x.v)), el("p", "sub", "Klara jobb per agent.")));
  const tidslinje = P?.jobb ? alla.flatMap(a => (P.jobb[a.id]?.jobb || []).map(x => ({...x, namn: a.namn}))).sort((x, y) => y.at - x.at).slice(0, 8) : []; if (tidslinje.length) b.append(el("h2", "", "Senaste jobben"), el("div", "lista", tidslinje.map(x => el("div", "logg" + (x.ok ? "" : " fel"), el("time", "", nar(x.at * 1000)), el("b", "", x.namn), el("p", "", `${x.text}. ${x.ok ? "Klart på" : "Misslyckades efter"} ${hur(x.sek)}.`)))));
  ut.push(b); $("sida").className = "tre"; return ut;
}
// Det agenterna har lärt sig av dina kommentarer. Du kan ta bort en regel eller skriva en egen.
function smaken() {
  const vem = {alla: "Båda serierna", ...Object.fromEntries(SERIER)}, bort = new Set(vantar.filter(a => a.data?.vad === "smak" && a.data.bort != null).map(a => a.data.bort)), l = P.smak.filter(r => !bort.has(r.id));
  const nya = vantar.filter(a => a.data?.vad === "smak" && a.data.text), rad = r => { const b = knapp("Ta bort", "", b => skicka({vad: "smak", bort: r.id}, b).then(ok => { if (ok) { rost("Agenterna glömmer det"); om(); } })); b.setAttribute("aria-label", `Ta bort: ${r.text}`);
    return el("div", "smakrad", el("div", "", el("p", "txt", r.text), el("p", "sub", [r.citat ? `Du skrev: ”${r.citat}”` : "Din egen regel", r.ganger > 1 ? `sagt ${r.ganger} gånger` : ""].filter(Boolean).join(", "))), kan("smak") ? b : ""); };
  const [lf, f] = falt("textarea", "Lär dem något själv", U("smak"), x => U("smak", x)); f.maxLength = 300; f.placeholder = "Till exempel: fler scener där Dave har fel";
  const spara = knapp("Kom ihåg", "main", async b => { const text = f.value.trim(); if (text && await skicka({vad: "smak", text, serie: vy.smakserie || "alla"}, b)) { U("smak", null); rost("Agenterna kommer ihåg det"); om(); } });
  return el("section", "smak", el("h2", "", "Det här har agenterna lärt sig av dig"), el("p", "sub txt", "Dina kommentarer på filmerna blir regler här. De följs i varje ny film. Ta bort en som blivit fel."),
    ...Object.entries(vem).map(([id, n]) => { const x = l.filter(r => r.serie === id); return x.length ? el("div", "box", el("h3", "", n), ...x.map(rad)) : ""; }), l.length ? "" : tomt("Inget än. Skriv en kommentar på en film, så börjar de lära sig."),
    ...nya.map(a => el("p", "sub", `På väg till datorn: ${a.data.text}`)), kan("smak") ? el("div", "box", lf, valj("Gäller", Object.entries(vem), vy.smakserie || "alla", x => sattVy("smakserie", x)), el("div", "rad", spara)) : "");
}
const varme = alla => { const m = Math.max(1, ...alla.flatMap(a => aktivitet(a.id))); return el("div", "varme", alla.flatMap(a => [el("span", "", a.namn), ...aktivitet(a.id).map((v, i) => { const x = el("i", v ? "" : "noll"); if (v) x.style.opacity = 0.3 + 0.7 * v / m; return medTips(x, `${a.namn} ${timtext(i)}: ${v}`); })])); };
// Släpper grafikkortet medan du spelar. Manus och kommentarer fortsätter. Datorn säger själv till (kan) när den förstår knappen.
const spelknapp = () => kan("pausa") ? knapp(P.pausad ? "Jag har spelat klart" : "Jag spelar nu", P.pausad ? "main" : "", b => skicka({vad: "pausa", pa: !P.pausad}, b).then(ok => ok && rost(P.pausad ? "Grafikkortet används igen" : "Grafikkortet är ditt. Resten fortsätter."))) : "";
let vaken = null;
async function tv() { document.body.classList.add("tv"); try { await document.documentElement.requestFullscreen?.(); vaken = await navigator.wakeLock?.request("screen"); } catch { /* går ändå */ } rost("Tryck Esc eller bakåt för att lämna helskärm", null); if (!$("tvUt")) { const b = knapp("Lämna helskärm", "", tvAv); b.id = "tvUt"; b.style.marginTop = "20px"; document.querySelector(".wrap").append(b); } }
function tvAv() { if (!document.body.classList.contains("tv")) return; document.body.classList.remove("tv"); $("tvUt")?.remove(); vaken?.release?.(); vaken = null; if (document.fullscreenElement) document.exitFullscreen(); }
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) tvAv(); });

function sidAgent(id) {
  if (!AGENTER[id]) return sidAgenter();
  const a = agenter().find(x => x.id === id) || {id, namn: STDNAMN[id], ko: []}, [cls, text] = agentlage(a), b = el("div", "box");
  const matt = v => { const i = el("i"); i.style.width = Math.round(v * 100) + "%"; return el("div", "mat", i); };
  if (cls === "jobbar") { const alla = jobbnu(id); b.append(el("h3", "", alla.length > 1 ? `Just nu, ${alla.length} samtidigt` : "Just nu"), ...alla.map(j => { const i = jobbide(j);
    return el("div", "platta", el("p", "txt", j.text), el("p", "sub", "Har hållit på i ", tickar(statusTid - (j.sedan || 0) * 1000), j.tyst > 300 ? `. Senaste steget var för ${hur(j.tyst)} sedan. Det är normalt när den väntar på ett långt svar.` : ""), j.andel != null ? matt(j.andel) : "",
      i ? el("div", "rad", jobblank(i), id === "manusförfattare" && !i.scener?.length ? el("span", "sub", "Manuset går att läsa på idén när det är färdigt.") : "") : ""); })); }
  else b.append(el("h3", "", "Just nu"), el("p", "txt", text));
  if (a.ko?.length) b.append(el("div", "", el("h3", "", "I kön"), el("ul", "", a.ko.map(k => { const i = jobbide(k); return el("li", "", k.video ? lank("#video/" + k.video, "", k.titel) : i ? lank("#ide/" + i.id, "", i.titel) : k.titel); }))));
  const egna = LOGG.filter(e => e.agent === id), akt = aktivitet(id), ids = Object.keys(AGENTER), n = ids.indexOf(id);
  const ut = [el("section", "", el("div", "rad", lank("#agenter", "tillbaka", "‹ Agenter"), lank("#agent/" + ids[(n + 1) % ids.length], "tillbaka", `${NAMN(ids[(n + 1) % ids.length])} ›`)), el("div", "rad", gubbe(id, cls, 96), el("div", "", el("h2", "", a.namn))), el("p", "txt", AGENTER[id][1]), b,
    el("div", "rutor", ruta(null, a.idag ?? "–", "klara jobb i dag"), ruta(null, egna.filter(e => e.kind === "fel").length, "fel i loggen"), ruta(null, egna[0] ? nar(egna[0].at) : "–", "senast aktiv")),
    akt.some(Boolean) ? el("div", "box", el("h3", "", "Senaste dygnet"), kolumner(akt, akt.map((v, i) => `${timtext(i)}: ${v}`), {under: [timtext(0), timtext(12), "nu"]})) : "")];
  const j = P?.jobb?.[id]; if (j?.jobb?.length) { const tot = j.klara + j.fel, js = [...j.jobb].reverse();
    ut.push(el("section", "", el("h2", "", "Senaste jobben"), el("div", "box", el("p", "sub", `${j.klara} klara och ${j.fel} misslyckade det senaste dygnet` + (tot ? `, ${Math.round(j.klara / tot * 100)} % lyckades. ` : ". ") + `Ett vanligt jobb tar ${hur(median(js.map(x => x.sek)))}.`), staplar(js.map(x => ({namn: `${x.ok ? "✓" : "✕"} ${x.text}`, v: x.sek, vi: !x.ok, text: `${nar(x.at * 1000)}, ${x.ok ? "klart" : "misslyckades"}`})), hur)))); }
  if (P?.smak && ["manusförfattare", "animatör"].includes(id)) ut.push(smaken());
  if (id === "tittaranalytiker") ut.push(tittare());
  if (id === "konkurrentspanare") ut[0].append(el("div", "rad", lank("#spanare", "btn main", "Ge Spanaren ett uppdrag")));
  if (id === "manusförfattare") { if (nyaIdeer().length) ut[0].append(el("div", "lista tur", ideerad())); ut.push(nyVideo("ny")); }
  ut.push(el("section", "", el("h2", "", "Vad agenten har gjort"), loggrader(egna)));
  return ut;
}

// --- Loggen ------------------------------------------------------------------------------------------------
function loggrader(rader, medNamn) {
  if (!rader.length) return el("div", "lista", el("p", "tom", "Inget i loggen än."));
  return el("div", "lista", rader.map(e => { const t = el("time", "", nar(e.at)); return el("div", "logg" + (e.kind === "fel" ? " fel" : ""), t, medNamn ? el("b", "", NAMN(e.agent)) : "", e.kind === "fel" ? feltext(e.text) : el("p", "", e.text)); }));
}
function logg() {
  const lista = el("div"), antal = el("p", "sub"), [l, f] = falt("input", "Sök i loggen", U("logg:sok"), x => { U("logg:sok", x); visa(); }); f.type = "search";
  const urval = () => { const q = sokbar(U("logg:sok")); return LOGG.filter(e => (vy.loggAgent || "alla") === "alla" || e.agent === vy.loggAgent).filter(e => (vy.loggTyp || "allt") === "allt" || (vy.loggTyp === "fel" ? e.kind === "fel" : e.kind === "klar")).filter(e => !q || sokbar(e.text).includes(q)); };
  const visa = () => { const r = urval(); antal.textContent = `${r.length} av de ${LOGG.length} senaste händelserna`; const grupper = new Map(); for (const e of r) { const k = dagkey(e.at); grupper.has(k) || grupper.set(k, []); grupper.get(k).push(e); }
    lista.replaceChildren(...(r.length ? [...grupper].map(([k, x]) => el("section", "", el("h3", "", k === dagkey() ? "I dag" : stor1(dagtext(k))), loggrader(x, true))) : [loggrader([])])); lista.style.cssText = "display:grid;gap:20px"; };
  visa();
  const fg = new Map(); for (const e of LOGG) if (e.kind === "fel") { const k = NAMN(e.agent) + ": " + felsvar(e.text).replace(/\d+/g, "#").slice(0, 110), x = fg.get(k) || {n: 0, t: e.text, at: e.at, a: e.agent}; x.n++; fg.set(k, x); } const vf = [...fg.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  return el("section", "", el("h2", "", "Logg"), vf.length ? veck("vf", "Vanligaste felen", el("div", "lista", vf.map(x => el("div", "logg fel", el("time", "", `${x.n} gånger`), el("b", "", NAMN(x.a)), el("p", "", felsvar(x.t) + `. Senast ${nar(x.at)}`))))) : "", el("div", "box", piller([["allt", "Allt"], ["fel", "Bara fel"], ["klar", "Klara jobb"]], vy.loggTyp || "allt", x => { sattVy("loggTyp", x); om(); }, "Typ"), el("div", "falt2", l, valj("Agent", [["alla", "Alla agenter"], ...Object.keys(AGENTER).map(a => [a, NAMN(a)])], vy.loggAgent || "alla", x => { sattVy("loggAgent", x); om(); })),
    el("div", "rad", antal, knapp("Ladda ner som tabell", "", () => ladda_text(`logg-${dagkey()}.csv`, csv([["Tid", "Agent", "Typ", "Text"], ...urval().map(e => [e.at, NAMN(e.agent), e.kind, e.text])]), "text/csv")))), lista);
}
