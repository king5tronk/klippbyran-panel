"use strict";
// Dagens video: en film per serie och kväll. Visar om kvällens film är skickad till Buffer, hur lång tid som är kvar och hur många dagar i rad det har gått.
const pubzon = () => P?.utlaggningstid?.zon || "America/New_York", pubklocka = () => P?.utlaggningstid?.klockan || "19:00";
// Dagen räknas i publikens tidszon, precis som datorn gör när den letar en ledig kväll
const pubdag = ms => new Intl.DateTimeFormat("sv-SE", {timeZone: pubzon(), year: "numeric", month: "2-digit", day: "2-digit"}).format(ms);
const plusdag = (dag, n) => new Date(Date.parse(dag + "T12:00:00Z") + n * DYGN).toISOString().slice(0, 10);
function pubtid(dag) {
  const mal = Date.parse(`${dag}T${pubklocka().padStart(5, "0")}:00Z`); let t = mal;
  for (let n = 0; n < 2; n++) t += mal - Date.parse(new Intl.DateTimeFormat("sv-SE", {timeZone: pubzon(), dateStyle: "short", timeStyle: "medium"}).format(t).replace(" ", "T") + "Z");
  return t;
}
const kvallen = () => { const d = pubdag(Date.now()); return pubtid(d) > Date.now() ? d : plusdag(d, 1); };
// Alla inlägg som är ute eller ligger i Buffer: {i, p, tid, ute}
function sandningar(ser) {
  const ut = [];
  for (const i of alla_forslag()) if (serie(i) === ser) {
    const ute = utelankar(i.id), plan = i.bygge?.plan;
    for (const [p, , t] of ute) if (t) ut.push({i, p, tid: t, ute: true});
    for (const [p, x] of Object.entries(plan?.plattformar || {})) if (PLATT[p] && x.tid && ["planerad", "laggs_ut", "klar"].includes(x.status) && !ute.some(u => u[0] === p && u[2])) ut.push({i, p, tid: x.tid, ute: x.status === "klar"});
  }
  return ut.sort((a, b) => a.tid - b.tid);
}
// En film räknas bara den dag den först kommer ut. Går den ut senare på en plattform blir det ingen ny video den dagen.
function filmdagar(s) {
  const ut = new Map(); for (const x of s) if (!ut.has(x.i)) ut.set(x.i, pubdag(x.tid));
  return ut;
}
// Det som behövs för att kvällen ska få en film: [text, länk, knapptext]
function dagshjalp(ser) {
  const l = forslag().filter(i => serie(i) === ser), oppna = i => "#ide/" + i.id, fri = i => !utelankar(i.id).length, skickad = l.find(i => filmko(i, "lagg_ut"));
  if (skickad) return [`"${skickad.titel}" är på väg till Buffer.`, oppna(skickad), "Öppna"];
  const klar = l.filter(i => i.bygge?.status === "klar" && fri(i) && !["planerad", "laggs_ut", "klar"].includes(i.bygge.plan?.status)).sort((a, b) => (filmbeslut(b) === "godkand") - (filmbeslut(a) === "godkand"))[0];
  if (klar) return [`"${klar.titel}" är klar. Den skickas när du godkänner den.`, oppna(klar), "Titta och godkänn"];
  const bygge = l.filter(i => arbygge(i) && fri(i)).sort((a, b) => vilar(a) - vilar(b))[0];
  if (bygge) return [`"${bygge.titel}" ${vilar(bygge) ? "är pausad. Ingen annan film är klar." : bygge.bygge.andel == null ? "byggs." : `byggs, ${Math.round((bygge.bygge.andel || 0) * 100)} % klar.`}`, oppna(bygge), "Öppna"];
  const vald = l.find(byggbar);
  return vald ? ["Ingen film är klar. Bygg en, så hinner den kanske med.", oppna(vald), "Öppna en idé"] : ["Ingen film är klar. Välj en idé.", "#ideer", "Se idéerna"];
}
const nedrakning = ms => { const s = Math.max(0, Math.floor((ms - Date.now()) / 1000)), t = n => String(n).padStart(2, "0"); return `${t(Math.floor(s / 3600))}:${t(Math.floor(s / 60) % 60)}:${t(s % 60)}`; };
const kortdag = dag => new Date(dag + "T12:00:00Z").toLocaleDateString("sv-SE", {weekday: "short", timeZone: "UTC"});
function dagenskort(ser, namn) {
  const s = sandningar(ser), filmdag = filmdagar(s), dagar = new Set(filmdag.values()), dag = kvallen(), mal = pubtid(dag), har = s.filter(x => filmdag.get(x.i) === dag), klart = har.length > 0, forsta = s.length ? pubdag(s[0].tid) : null;
  let rad = 0; for (let d = klart ? dag : plusdag(dag, -1); dagar.has(d); d = plusdag(d, -1)) rad++;
  const nyckel = "dagens-" + ser, ned = el("b", "nedrakning", nedrakning(mal)); ned.dataset.nedTill = mal; ned.setAttribute("role", "timer"); ned.setAttribute("aria-label", "Tid kvar till kvällens utläggning");
  const rutor = el("div", "dagrad", [-4, -3, -2, -1, 0, 1, 2].map(n => { const d = plusdag(dag, n), ja = dagar.has(d), miss = n < 0 && !ja && forsta && d > forsta, r = el("span", (ja ? "ja" : miss ? "miss" : "") + (n === 0 ? " nu" : ""), el("i", "", ja ? "✓" : miss ? "×" : ""), el("small", "", n === 0 ? "nästa" : kortdag(d))); r.setAttribute("role", "img"); r.setAttribute("aria-label", `${dagtext(d)}: ${ja ? "video skickad" : miss ? "ingen video" : n < 0 ? "före starten" : "ingen video än"}`); return r; }));
  const filmer = [...new Set(har.map(x => x.i))], hjalp_ = klart ? null : dagshjalp(ser), sen = plusdag(dag, 1), nasta = klart && !dagar.has(sen) ? dagshjalp(ser) : null, nekad = alla_forslag().find(i => serie(i) === ser && i.bygge?.plan?.status === "fel" && i.bygge.plan.tid > Date.now() - 3 * DYGN);
  const k = el("div", `box dagens ${ser}` + (klart ? " klart" : ""), el("div", "dagtopp", el("h3", "", namn), el("span", "emblem", klart ? "✓ 1 av 1" : "0 av 1")),
    el("div", "dagtid", ned, el("span", "sub", `kvar till ${new Date(mal).toLocaleString("sv-SE", {weekday: "long", hour: "2-digit", minute: "2-digit"})}`)),
    klart ? el("p", "txt", ...filmer.flatMap((i, n) => { const h = har.filter(x => x.i === i), v = h.filter(x => !x.ute); return [n ? " " : "", el("b", "", v.length === h.length ? "Skickad till Buffer: " : "Ute: "), lank("#ide/" + i.id, "", i.titel), `${/[.!?]$/.test(i.titel) ? "" : "."} ${v.length ? v.map(x => `${PLATT[x.p]} ${new Date(x.tid).toLocaleString("sv-SE", {weekday: "short", hour: "2-digit", minute: "2-digit"})}`).join(", ") + "." : ""}`]; })) : el("p", "txt", el("b", "", "Inget skickat än. "), hjalp_[0]),
    nasta ? el("p", "sub", `${dagtext(sen).replace(/^./, x => x.toUpperCase())}: ingen video än. `, lank(nasta[1], "", nasta[0])) : "",
    rutor, el("div", "rad", hjalp_ ? lank(hjalp_[1], "btn main", hjalp_[2]) : "", el("span", "sub", rad > 1 ? `${rad} dagar i rad` : rad === 1 ? "1 dag, fortsätt i kväll" : "Börja en ny rad i kväll")),
    nekad ? el("p", "anm", lank("#ide/" + nekad.id, "", `"${nekad.titel}" gick inte ut överallt. Se varför.`)) : "");
  k.id = nyckel; return k;
}
const dagens = () => hamtat ? el("section", "hel", el("h2", "", "Dagens video"), el("div", "dagensrutor", SERIER.map(([id, namn]) => dagenskort(id, namn)))) : "";
setInterval(() => { if (document.hidden) return; for (const e of document.querySelectorAll("[data-ned-till]")) { const t = Number(e.dataset.nedTill); if (t <= Date.now()) { om(); return; } e.textContent = nedrakning(t); } }, 1000);
