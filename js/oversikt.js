"use strict";
// Översikten: allt viktigt på en sida
const DATUM = {jul: [12, 24, "julafton"], "nyår": [12, 31, "nyårsafton"], "alla hjärtans dag": [2, 14, "alla hjärtans dag"], "påsk": null, halloween: [10, 31, "halloween"]};
function pask(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1); }
// Nästa gång högtiden infaller: {dag: "2026-12-24", kvar: 1, namn}
function hogtid(t) {
  if (!(t in DATUM)) return null; const nu = new Date(), y = nu.getFullYear(), d = ar => DATUM[t] ? new Date(ar, DATUM[t][0] - 1, DATUM[t][1]) : pask(ar);
  let k = dagkey(d(y)); if (dagarTill(k) < -2) k = dagkey(d(y + 1)); return {dag: k, kvar: dagarTill(k), namn: DATUM[t]?.[2] || "påskdagen"};
}
let forraBesok = null;
function oversikt(_, m) {
  m.className = "tre";
  if (forraBesok === null) { forraBesok = vy.besok || 0; sattVy("besok", Date.now()); addEventListener("pagehide", () => sattVy("besok", Date.now())); }
  const st = kanalsiffror(), tur = videor().filter(dinTur), ute = {length: uteantal()}, dolj = new Set(vy.dolj || []), jobbar = igang() ? (P?.agenter || []).filter(a => a.nu).length : 0;
  const h = new Date().getHours(), hej = h < 5 ? "God natt" : h < 10 ? "God morgon" : h < 18 ? "Hej" : "God kväll";
  const topp = el("section", "hel", el("div", "", el("h2", "", hej), el("p", "sub", stor1(new Date().toLocaleDateString("sv-SE", {weekday: "long", day: "numeric", month: "long"})))),
    el("div", "rutor",
      ruta("#statistik", st.visningar == null ? "–" : kort(st.visningar), "Visningar totalt", st.visningar == null ? "Inga siffror hämtade än" : st.nya24 != null ? `+${kort(st.nya24)} senaste dygnet` : "", ""),
      ruta("#statistik", st.foljare == null ? "–" : kort(st.foljare), "Följare totalt", st.foljare == null ? "Inga siffror hämtade än" : st.foljare7 != null ? `${st.foljare7 >= 0 ? "+" : ""}${tal(st.foljare7)} på 7 dagar` : ""),
      ruta("#videor", ute.length, "Videor ute", `${videor().filter(v => !["publicerad", "arkiverad"].includes(v.status)).length} på gång`),
      ruta(tur.length === 1 ? "#video/" + tur[0].id : "#videor", tur.length, "Väntar på dig", tur.length ? "Öppna och bestäm" : "Allt är klart", tur.length ? "varm" : ""),
      ruta("#ideer", nyaIdeer().length, "Idéer att välja", `${forslag().filter(i => i.beslut === "vald").length} valda`),
      ruta("#agenter", hamtat && !igang() ? "Av" : jobbar, "Agenter som arbetar", (P?.agenter ? `${P.agenter.reduce((s, a) => s + (a.idag || 0), 0)} jobb klara i dag` : ""))));
  topp.insertBefore(dagens() || el("div"), topp.children[1]); topp.append(stegkort());
  const a = el("section", "", el("h2", "", "Din tur"), tur.length ? el("div", "lista tur", tur.map(videorad)) : el("div", "box", el("p", "sub", hamtat ? "Ingen video väntar på dig." : "Hämtar.")));
  const bygge = forslag().filter(i => i.bygge && !utelankar(i.id).length);
  if (bygge.length) a.append(el("div", "lista", bygge.map(i => lank("#ide/" + i.id, "rad-l", figur("rod_blodkropp"), el("div", "", el("h3", "", i.titel), el("div", "lampor", lampor(i, true)), el("p", "sub", i.bygge.text || "")), el("span", "pil", "›")))));
  if (nyaIdeer().length) a.append(el("div", "lista tur", ideerad()));
  const klocka_ = Object.keys(DATUM).map(t => ({t, h: hogtid(t), i: forslag().filter(i => i.tema === t && i.beslut !== "nej" && i.bygge?.status !== "klar")})).filter(x => x.h && x.h.kvar >= 0 && x.h.kvar <= 60).sort((a, b) => a.h.kvar - b.h.kvar);
  if (klocka_.length && !dolj.has("Snart är det")) a.append(el("h2", "", "Snart är det"), el("div", "rutor", klocka_.map(x => ruta(x.i.length ? "#ideer" : null, x.h.kvar === 0 ? "I dag" : x.h.kvar === 1 ? "1 dag" : `${x.h.kvar} dagar`, "till " + x.h.namn, x.i.length ? `${x.i.length} ${x.i.length === 1 ? "idé" : "idéer"} med temat, inte byggda` : "Ingen idé med temat", x.h.kvar < 4 ? "varm" : ""))));
  if (!dolj.has("Ny video")) a.append(nyVideo("ny"));
  const b = el("section", "", el("div", "rad", el("h2", "", "Agenterna just nu"), spelknapp()), el("div", "lista", (P?.agenter || Object.keys(AGENTER).map(id => ({id, namn: STDNAMN[id], ko: []}))).filter(x => !igang() || x.nu || x.ko?.length || x.fel).slice(0, igang() ? 8 : 0).map(agentrad)));
  if (!b.lastChild.children.length) b.lastChild.replaceWith(el("div", "box", el("p", "sub", !hamtat ? "Hämtar." : igang() ? "Alla vilar och väntar på ett jobb." : "Agenterna vilar. De vaknar när datorn är igång."), el("div", "rad", lank("#agenter", "btn", "Öppna agenterna"))));
  const nytt_ = LOGG.filter(e => Date.parse(e.at) > forraBesok);
  if (forraBesok && nytt_.length && !dolj.has("Sedan sist")) b.append(el("h2", "", "Sedan du var här sist"), el("div", "rutor", ruta("#logg", nytt_.length, "händelser"), ruta("#logg", nytt_.filter(e => e.kind === "klar").length, "klara jobb"), ruta("#logg", nytt_.filter(e => e.kind === "fel").length, "fel")));
  const kommande = kalenderposter().filter(x => dagarTill(x.datum) >= 0 && x.typ !== "hogtid").slice(0, 4);
  if (!dolj.has("Kommande")) b.append(el("h2", "", "Kommande"), kommande.length ? el("div", "lista", kommande.map(x => lank("#kalender/" + x.datum, "rad-l", el("span", "lamp", stor1(omDagar(dagarTill(x.datum)))), el("div", "", el("h3", "", x.titel), el("p", "sub", dagtext(x.datum) + (x.tid ? `, ${x.tid}` : ""))), el("span", "pil", "›")))) : el("div", "box", el("p", "sub", "Inget är inplanerat."), el("div", "rad", lank("#kalender", "btn", "Planera en video"))));
  if (pan("mal", []).length && !dolj.has("Mål")) b.append(el("h2", "", "Mål"), el("div", "box", pan("mal", []).slice(0, 3).map(malrad)));
  const gor = pan("att_gora", []).filter(x => !x.klar); if (gor.length && !dolj.has("Att göra")) b.append(el("h2", "", "Att göra"), el("div", "box", gor.slice(0, 5).map(gorarad), gor.length > 5 ? lank("#planering", "", `${gor.length - 5} till`) : ""));
  if (LOGG.length && !dolj.has("Loggen")) b.append(el("h2", "", "Senast i loggen"), loggrader(LOGG.slice(0, 5), true), el("div", "rad", lank("#logg", "btn", "Hela loggen")));
  const nara = trofeer().filter(x => x.v < x.m && !x.saknas).sort((x, y) => y.v / y.m - x.v / x.m)[0]; if (nara && !dolj.has("Nästa trofé")) b.append(el("h2", "", "Nästa trofé"), lank("#framsteg", "ruta", el("span", "", nara.namn), el("b", "", `${tal(nara.v)} av ${tal(nara.m)}`)));
  const val = ["Ny video", "Snart är det", "Sedan sist", "Kommande", "Mål", "Att göra", "Nästa trofé", "Loggen"];
  topp.firstChild.append(knapp("Anpassa sidan", "text", () => dialog("Vad ska synas?", el("div", "", val.map(x => brytare(x, "", !dolj.has(x), pa => { pa ? dolj.delete(x) : dolj.add(x); sattVy("dolj", [...dolj]); senast = ""; rita(); }))))));
  return [topp, a, b];
}
const figur = (n, px = 42) => { const f = el("img", "fig"); f.src = `figurer/${n}.png`; f.alt = ""; f.style.cssText = `width:${px}px;height:${px}px`; return f; };
