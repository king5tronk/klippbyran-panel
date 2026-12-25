"use strict";
// Hur länge folk tittar. Tittaranalytikern på datorn räknar och skriver till pixel.analys, panelen visar bara.
// Krok, mitt och slut är tomma tills plattformen lämnar ut en kurva: ett snitt säger inte var folk slutar titta.
const sekund = s => `${(Math.round(s * 10) / 10).toLocaleString("sv-SE")} s`, andelpct = a => `${Math.round(a * 100)} %`;
const BETYG = {bra: "bra", okej: "mellan", svag: "svag"}, SAKERHET = {svag: "Osäkert", medel: "Troligt", stark: "Säkert"};
function tittarkurva(f) {
  const B = 320, H = 120, v0 = 34, max = Math.max(1, ...f.kurva.map(p => p[1])), lang = f.langd || f.kurva.at(-1)[0], x = t => v0 + t / lang * (B - v0 - 6), y = a => 8 + (1 - a / max) * (H - 30);
  const s = S_("svg", {class: "dia", viewBox: `0 0 ${B} ${H}`, role: "img", "aria-label": `Andel som är kvar genom ${f.titel}`});
  for (const a of [0, 0.5, 1]) s.append(S_("line", {class: "rut", x1: v0, x2: B - 6, y1: y(a), y2: y(a)}), S_("text", {x: 0, y: y(a) + 4}, andelpct(a)));
  for (const t of f.tapp || []) s.append(S_("rect", {class: "tapp", x: x(t.fran), y: 8, width: Math.max(2, x(t.till) - x(t.fran)), height: H - 30}));
  s.append(S_("polyline", {class: "kurva", points: f.kurva.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ")}), S_("text", {x: v0, y: H - 4}, "0:00"), S_("text", {x: B - 6, y: H - 4, "text-anchor": "end"}, tid(lang)));
  return s;
}
function tittarfilm(f) {
  const siffror = [["visningar", "visningar"], ["rackvidd", "personer nådda"], ["delningar", "delningar"], ["sparade", "sparade"]].filter(([k]) => f[k] != null).map(([k, n]) => `${tal(f[k])} ${n}`), m = el("div", "gormatare", el("i")); m.firstChild.style.width = `${Math.min(100, Math.round((f.andel || 0) * 100))}%`; m.setAttribute("aria-hidden", "true");
  const betyg = [["krok", "Början"], ["mitt", "Mitten"], ["slut", "Slutet"]].filter(([k]) => f[k]).map(([k, n]) => el("span", "lamp betyg " + BETYG[f[k]], `${n}: ${f[k]}`));
  return el("div", "box tittar", el("div", "tittarrad", el("div", "", f.ide ? lank("#ide/" + f.ide, "", f.titel) : el("b", "", f.titel), el("p", "sub", [PLATT[f.plattform] || f.plattform, f.tidigt ? "tidiga siffror" : ""].filter(Boolean).join(", "))), f.snitt == null ? "" : el("div", "tittarsnitt", el("b", "byggpct", sekund(f.snitt)), el("span", "sub", f.langd ? `av ${sekund(f.langd)}, ${andelpct(f.snitt / f.langd)}` : "i snitt"))),
    f.andel == null ? "" : m, siffror.length || f.skip != null ? el("p", "sub", [...siffror, f.skip != null ? `${andelpct(f.skip)} svepte bort de första 3 sekunderna` : ""].filter(Boolean).join(". ")) : "", betyg.length ? el("div", "lampor", betyg) : "",
    f.kurva?.length > 1 ? tittarkurva(f) : "", f.tapp?.length ? el("ul", "", f.tapp.map(t => el("li", "", `${tid(t.fran)} till ${tid(t.till)}: ${andelpct(t.andel)} slutar titta. ${t.scen || ""}`))) : "", f.rad ? el("p", "txt", f.rad) : "");
}
function tittare() {
  const a = P?.analys, ko = vantar.some(x => x.data?.vad === "analysera"), kn = kan("analysera") ? knapp(ko ? "Analyserar" : "Analysera nu", "", b => skicka({vad: "analysera"}, b).then(ok => ok && om())) : ""; if (kn) kn.disabled = ko;
  const topp = el("div", "rad", el("h2", "", "Hur länge folk tittar"), kn);
  if (!a?.filmer) return el("section", "", topp, tomt("Tittaranalytikern har inte gjort någon analys än."));
  const ser = f => !statSerie || !f.serie || f.serie === statSerie, lar = (a.lardomar || []).filter(ser), l = a.filmer.filter(ser).sort((x, y) => (y.andel ?? -1) - (x.andel ?? -1)), med = l.filter(f => f.snitt != null || f.kurva), utan = l.length - med.length;
  return el("section", "", topp, el("p", "sub txt", `Snittet är hur länge varje visning varar. Omspelningar räknas med. Uppdaterad ${nar(a.tid)}.`),
    lar.length ? el("div", "box", el("h3", "", "Det här har vi lärt oss"), el("ul", "", lar.map(x => el("li", "", x.text, el("div", "sub", [SAKERHET[x.sakerhet], x.underlag].filter(Boolean).join(". ")))))) : "",
    med.length ? el("div", "tittarlista", med.map(f => tittarfilm(f))) : tomt("Ingen film har någon tittartid än."),
    utan ? el("p", "sub", `${utan} ${utan === 1 ? "uppladdning" : "uppladdningar"} saknar tittartid.`) : "", a.saknas?.length ? veck("tittarsaknas", "Siffror som saknas", el("ul", "", a.saknas.map(x => el("li", "", x)))) : "");
}
// På idéns egen sida: samma film på alla plattformar
function idetittare(i) {
  const l = (P?.analys?.filmer || []).filter(f => f.ide === i.id && f.snitt != null); return l.length ? el("section", "", el("h2", "", "Hur länge folk tittar"), el("div", "tittarlista", l.map(f => tittarfilm(f)))) : "";
}
