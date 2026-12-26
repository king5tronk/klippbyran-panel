"use strict";
// Granskarens topplista på sidan Idéer, och dagens jobb per agent. Formaten står i PANELEN.md
const DOM = {topp: "", bra: "", skrivs_om: "Manusförfattaren ska skriva om den", kasta: "Kanske kasta"};
const attBestamma = i => i.beslut === "ny" && !i.bygge && !i.kastad;
const topplista = id => forslag().filter(i => serie(i) === id && attBestamma(i) && i.granskning?.plats && i.granskning.dom !== "kasta").sort((a, b) => a.granskning.plats - b.granskning.plats).slice(0, 10);
const betyg = i => i.granskning?.betyg != null ? el("span", "lamp betyg " + (i.granskning.betyg >= 80 ? "bra" : i.granskning.betyg >= 60 ? "mellan" : "svag"), `${i.granskning.betyg} av 100`) : "";
// Granskarens ord om en idé, till kortet och idésidan
function omdome(i) {
  const g = i.granskning; if (!g?.varfor || i.bygge) return "";
  return el("div", "not omdome" + (g.dom === "kasta" ? "" : " bra"), el("div", "rad", el("b", "", "Granskaren"), betyg(i), DOM[g.dom] ? el("span", "lamp " + (g.dom === "kasta" ? "fel" : "du"), DOM[g.dom]) : "", g.omskriven ? el("span", "lamp jobbar", "Omskriven") : ""),
    el("p", "txt", g.varfor), g.forbattra ? el("p", "sub txt", (g.omskriven ? "Det som blev bättre: " : "Kan bli bättre: ") + g.forbattra) : "",
    i.fore_omskrivning ? el("div", "rad", vantar.some(a => a.data?.vad === "angra_omskrivning" && a.data.forslag === i.id) ? el("p", "sub", "Förra manuset är på väg tillbaka.") : knapp("Ta tillbaka förra manuset", "text", b => skicka({vad: "angra_omskrivning", forslag: i.id}, b).then(ok => { if (ok) { rost("Skickat. Förra manuset kommer tillbaka om en stund."); om(); } }))) : "");
}
function forarbete(i) {                          // det Bildmakaren och Animatören har planerat innan filmen byggs
  const b = i.startbild, p = i.scenplan?.scener; if (!b && !p?.length || i.bygge) return "";
  return el("div", "not bra forarbete", el("b", "", "Redan planerat inför filmen"), b ? el("p", "txt", el("b", "", "Första bilden: "), b.bild) : "", b ? el("p", "sub txt", `${b.rorelse} ${b.varfor}`) : "",
    p?.length ? el("details", "", el("summary", "", `Kamera och rörelse i ${p.length} scener`), el("ol", "", p.map(x => el("li", "txt", `${x.kamera} ${x.rorelse}${x.obs ? " Svårast: " + x.obs : ""}`)))) : "");
}
function topprad(i) {
  const g = i.granskning;
  return el("li", "topprad", el("span", "nr", String(g.plats)), el("div", "", lank("#ide/" + i.id, "toppnamn", i.titel), i.sv ? el("p", "sub txt", i.sv) : "", el("p", "txt", g.varfor), el("div", "rad", betyg(i), g.omskriven ? el("span", "lamp jobbar", "Omskriven") : "", g.dom === "skrivs_om" ? el("span", "lamp du", DOM.skrivs_om) : "",
    byggbar(i) ? knapp("Gör video", "", b => gorfilm(i, b)) : lank("#ide/" + i.id, "btn", "Öppna"))));
}
function toppen() {
  const l = SERIER.filter(([id]) => !vy.ideSerie || vy.ideSerie === id).map(([id, namn]) => [id, namn, topplista(id)]).filter(x => x[2].length); if (!l.length) return "";
  const tid_ = Math.max(...l.flatMap(x => x[2].map(i => i.granskning.tid || 0))), ko = vantar.some(iKo("granska_ideer"));
  return el("section", "toppen", el("div", "rad", el("h2", "", "Granskarens favoriter"), kan("topplista") ? (() => { const b = knapp(ko ? "Väntar på datorn" : "Läs om alla idéer", "", b => skicka({vad: "granska_ideer"}, b).then(ok => ok && rost("Skickat. Granskaren läser alla idéer igen."))); b.disabled = ko; return b; })() : ""),
    el("p", "sub txt", `Granskaren har läst alla idéer och valt de bästa${tid_ ? `, senast ${nar(tid_)}` : ""}. Den bästa står överst.`),
    el("div", "serierutor", l.map(([id, namn, x]) => el("div", "seriegrupp " + id, el("h3", "", x.length === 10 ? `Topp 10 ${namn}` : `Topplista ${namn} (${x.length})`), el("ol", "topplista", x.map(topprad)), x.length < 10 ? el("p", "sub", `Det finns bara ${antalIde(x.length)} att välja bland just nu. Listan fylls på när fler är skrivna.`) : ""))));
}
// Resten av idéerna. Det granskaren vill kasta ligger sist, under en egen rubrik.
function restlista(r, rita) {
  const i_topp = new Set(SERIER.flatMap(([id]) => topplista(id).map(i => i.id))), kvar = r.filter(i => !i_topp.has(i.id)), svaga = kvar.filter(i => i.granskning?.dom === "kasta"), ovriga = kvar.filter(i => i.granskning?.dom !== "kasta");
  return [ovriga.length ? el("h2", "", "Fler idéer") : "", ...(ovriga.length ? rita(ovriga) : []), svaga.length ? el("h2", "", "Kanske kasta") : "", svaga.length ? el("p", "sub txt", "Granskaren tycker inte att de här räcker till. Inget kastas utan dig.") : "", ...(svaga.length ? rita(svaga) : [])];
}
// Dagens jobb: varje agent har ett eget jobb minst en gång om dagen
const DAGLAGE = {klar: ["klar", "Klart"], jobbar: ["jobbar", "Pågår"], fel: ["fel", "Försöker igen"], vantar: ["", "Senare i dag"]};
function dagsjobb() {
  const d = P?.dagsverke; if (!d?.rader?.length) return ""; const n = d.rader.filter(r => r.status === "klar").length;
  return el("section", "", el("div", "rad", el("h2", "", "Dagens jobb"), el("span", "lamp" + (n === d.rader.length ? " jobbar" : ""), `${n} av ${d.rader.length} klara`)), el("p", "sub txt", igang() ? "Alla agenter har minst ett eget jobb varje dag, också när du spelar." : "Datorn är inte igång. Jobben görs när den startar."),
    el("div", "lista dagsjobb", d.rader.map(r => { const [cls, t] = DAGLAGE[r.status] || DAGLAGE.vantar; return lank("#agent/" + r.agent, "rad-l", gubbe(r.agent, igang() ? cls : "", 40), el("div", "", el("b", "", NAMN(r.agent)), el("span", "nu", r.status === "klar" || r.status === "fel" ? r.text || r.uppgift : r.uppgift)), el("span", "lamp " + cls, r.tid && r.status === "klar" ? nar(r.tid) : t)); })));
}
