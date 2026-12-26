"use strict";
// Spanaren: uppdrag och länkar in, rapporter ut
// --- Spanaren ----------------------------------------------------------------------------------------------
// En ruta för allt: skriver du en länk läser Spanaren kontot, annars gör den research på det du skrivit.
const arlank = t => { const x = t.trim(); return !/\s/.test(x) && /(instagram\.com|youtube\.com|youtu\.be)/i.test(x); };
const FORSLAG = [["Sjuka saker som hänt", "Gör research om sjuka saker som hänt på riktigt och som vi kan göra till en 8-bitsvideo, till exempel någon som råkat ut för en olycka och överlevt. Helst sånt som ingen har gjort."],
  ["Läkare som testat på sig själva", "Hitta läkare och forskare som gjort farliga försök på sin egen kropp och överlevt. Helst fall som få känner till."],
  ["Föremål som fastnat", "Hitta verkliga fall där ett föremål fastnat i kroppen, där personen överlevde och läkarna löste det på ett oväntat sätt."],
  ["Överlevt det omöjliga", "Hitta människor som överlevt något som borde ha dödat dem, som fall, kyla, blixtar eller strålning, och där läkarna kan förklara varför."]];
function spanare() {
  const f = el("form", "box"), [l, inp] = falt("textarea", "Vad ska Spanaren ta reda på?", U("sp:lank"), x => { U("sp:lank", x); visa(); }); inp.maxLength = 1000; inp.rows = 4; inp.required = true;
  inp.placeholder = "Skriv med egna ord, eller klistra in en länk till ett konto på YouTube eller Instagram";
  const [l2, t2] = falt("textarea", "Kommentarer (valfritt). Klistra in hela sidan, så rensar Spanaren", U("sp:text"), x => U("sp:text", x)); t2.maxLength = 300000;
  const info = el("p", "sub txt"), b = el("button", "main", ""), kan = () => !!P?.kan?.includes("research");
  const ex = el("div", "rad", el("span", "sub", "Prova:"), FORSLAG.map(([n, t]) => { const k = knapp(n, "", () => { inp.value = t; U("sp:lank", t); visa(); inp.focus(); }); k.type = "button"; return k; }));
  const visa = () => { const lk = arlank(inp.value), ig = /instagram/i.test(inp.value), sp = P?.spanare; l2.hidden = !lk; ex.hidden = !!inp.value.trim(); b.textContent = lk ? "Läs kontot" : "Sök";
    info.textContent = !lk ? (kan() ? "Spanaren söker på nätet, öppnar källorna, låter en granskare försöka motbevisa allt och kollar om någon redan gjort det i 8-bitsstil. Det tar ungefär en halvtimme och drar av din Claude-prenumeration." : "Datorn kan inte ta emot egna uppdrag än. Den behöver uppdateras.")
      : ig && sp?.apify ? "Titlar och kommentarer hämtas automatiskt genom Apify, och kostnaden står i rapporten. Klistrar du in kommentarer själv hämtas inga fler."
      : ig ? "Instagram ger ut titlar, visningar, gillningar och antalet kommentarer, men aldrig vad som står i dem. Öppna inlägget på datorn, bläddra fram kommentarerna, tryck Ctrl+A och Ctrl+C och klistra in allt här. Spanaren plockar ut kommentarerna och slänger resten, även namnen." + (sp && !sp.instagram ? " Just nu saknas dessutom en nyckel från Facebook-inloggning, så bara det du klistrar in blir läst." : "")
      : "Från YouTube läser Spanaren titlar, visningar och kommentarer." + (sp && !sp.youtube ? " Just nu saknas en YouTube-nyckel på datorn." : ""); };
  visa(); f.append(l, ex, info, l2, el("div", "rad", b));
  f.addEventListener("submit", async e => { e.preventDefault(); const v = inp.value.trim(), lk = arlank(v);
    if (lk && !/(instagram\.com|youtube\.com)\/\S+/i.test(v)) return visaFel(b, "Länken ska gå till ett konto på instagram.com eller youtube.com.");
    if (!lk && v.length < 8) return visaFel(b, "Skriv lite mer om vad Spanaren ska leta efter.");
    if (!lk && !kan()) return visaFel(b, "Datorn kan inte ta emot egna uppdrag än. Den behöver uppdateras.");
    if (await skicka(lk ? {vad: "spana", lank: v, text: t2.value} : {vad: "research", fraga: v}, b)) { inp.value = t2.value = ""; U("sp:lank", null); U("sp:text", null); om(); rost(igang() ? "Skickat. Spanaren börjar strax." : "Skickat. Spanaren börjar när datorn är på."); } });
  for (const a of vantar.filter(iKo("spana", "research"))) f.append(el("p", "sub txt", `Väntar på datorn: ${a.data.lank || a.data.fraga}`));
  const alla = [...S.values()].sort((a, b) => b.id - a.id), del = (rub, x, tom) => el("section", "", el("h2", "", rub), x.length ? x : el("div", "box", el("p", "sub", tom)));
  return [el("section", "", el("h2", "", "Spanaren"), f), del("Research", alla.filter(s => s.fraga).map(research), "Inget än. Skriv vad du vill veta, så kommer svaret hit."), del("Konton", alla.filter(s => !s.fraga).map(rapport), "Inga konton lästa än. Klistra in en länk i rutan.")];
}
// Svaret på ett uppdrag: händelser med källor. Det som ingen verkar ha gjort står först.
function research(s) {
  const r = s.rapport || {}, k = el("div", "box research", el("h3", "", s.lank)), nu = (P?.agenter || []).find(a => a.id === "konkurrentspanare")?.nu, ny = () => vantar.some(a => a.data?.vad === "research" && a.data.fraga === s.lank);
  if (s.status === "väntar") k.append(el("p", "sub", igang() ? "Väntar på sin tur." : "Börjar när datorn är på."));
  if (s.status === "spanar") k.append(el("p", "", el("span", "lamp jobbar", nu?.text || "Söker på nätet")));
  if (s.status === "fel") k.append(el("div", "not fel", feltext(s.fel || "Okänt fel")));
  if (s.status === "klar") { const t = r.traffar || [], nya = t.filter(x => x.gjort === "").length;
    k.append(el("p", "sub", [`${t.length} händelser`, t.length ? `${nya} inte gjorda i 8-bitsstil` : "", r.datum].filter(Boolean).join(" · ")), el("p", "txt", r.svar || ""));
    if (t.length) k.append(el("div", "lista", t.map(x => traff(x))), el("p", "sub txt", "Kollen gäller YouTube. Instagram och TikTok är inte sökta."));
    if (r.bort?.length) { const d = el("details", "", el("summary", "", `Bortsorterat (${r.bort.length})`), el("ul", "", r.bort.map(x => el("li", "", el("b", "", x.titel), " ", x.varfor || "")))); d.dataset.id = s.id + "x"; k.append(d); } }
  if (["klar", "fel"].includes(s.status)) k.append(el("div", "rad", s.status === "fel" ? knapp("Försök igen", "", b => skicka({vad: "spana_igen", spaning: s.id}, b)) : ny() ? el("span", "sub", "Fler är beställda.") : knapp("Hitta fler", "", async b => { if (await skicka({vad: "research", fraga: s.lank}, b)) { om(); rost("Beställt. De som redan visats kommer inte igen."); } }), knapp("Ta bort", "text", b => skicka({vad: "spaning_bort", spaning: s.id}, b))));
  return k;
}
function traff(x) {
  const finns = sammaide(x.titel), kallor = (x.kallor || []).filter(q => /^https:\/\//.test(q.lank)), sv = [x.sv, x.nar, x.var].filter(Boolean).join(" ").slice(0, 500);
  const mer = {handelse: [x.sv, `När: ${x.nar || "okänt"}. Var: ${x.var || "okänt"}.`, `Krok: ${x.krok}`, `I kroppen: ${x.kroppen}`, "Källor: " + kallor.map(q => `${q.namn} ${q.lank}`).join(" ; ")].join("\n").slice(0, 2500)};
  const spara = async b => { b.disabled = true; const {error} = await sb.from("clip_forslag").insert({data: {titel: x.titel.slice(0, 90), amne: x.titel, sv, krok: x.krok, varfor: x.varfor, tema: "alltid", ...mer}, etiketter: ["sann händelse"], stjarna: false, egen: true});
    if (error) { b.disabled = false; return visaFel(b, "Gick inte att spara: " + error.message); } await ladda(); om(); rost("Sparad bland dina idéer"); };
  return el("div", "scen fynd", el("div", "rad", el("span", "lamp" + (x.gjort === "" ? " klar" : ""), x.gjort === "" ? "Inte gjord i 8-bitsstil" : x.gjort ? "Finns redan" : "Inte kollad mot YouTube"), el("span", "sub", [x.nar, x.var].filter(Boolean).join(", "))),
    el("b", "", x.titel), el("p", "txt", x.sv), el("p", "txt", el("b", "", "Krok: "), x.krok), el("p", "txt", el("b", "", "I kroppen: "), x.kroppen), el("p", "sub txt", x.varfor),
    x.gjort ? el("p", "sub txt", "Liknar: " + x.gjort) : "", x.rattat ? el("p", "sub txt", "Rättat av granskaren: " + x.rattat) : "",
    kallor.length ? el("p", "sub txt", "Källor: ", kallor.flatMap((q, i) => [i ? ", " : "", lank(q.lank, "", q.namn), q.oppen === false ? " (öppna själv, gick inte att kolla)" : ""])) : "",
    el("div", "rad", finns ? lank("#ide/" + finns.id, "btn", "Öppna idén") : [knapp("Gör video", "main", b => goravamne(x.titel, sv, false, b, {krok: x.krok, varfor: x.varfor, ...mer})), knapp("Spara som idé", "", spara)]));
}
function rapport(s) {
  const r = s.rapport || {}, a = r.analys || {}, k = el("div", "box", el("h3", "", r.namn ? `${r.namn} på ${r.plattform === "youtube" ? "YouTube" : "Instagram"}` : s.lank));
  if (s.status === "väntar") k.append(el("p", "sub", "Väntar på sin tur."));
  if (s.status === "spanar") k.append(el("p", "", el("span", "lamp jobbar", "Läser kontot")));
  if (s.status === "fel") k.append(el("div", "not fel", feltext(s.fel || "Okänt fel")));
  if (s.status === "klar") {
    k.append(el("p", "sub", [r.foljare ? `${tal(r.foljare)} följare` : "", r.antal ? `${r.antal} videor lästa` : "", `${r.last_kommentarer} kommentarer hittade`, r.till_ai < r.last_kommentarer ? `${r.till_ai} lästa av AI` : "", r.datum].filter(Boolean).join(" · ")));
    if (r.obs) k.append(el("p", "anm obs", r.obs));
    if (a.ideer?.length) k.append(el("h3", "", "Idéer till egna videor"), el("div", "lista", a.ideer.map(i => { const finns = sammaide(i.titel);
      const b = finns ? lank("#ide/" + finns.id, "btn", "Redan vald, öppna den") : knapp("Gör videon", "", b => goravamne(i.titel, `${i.varfor || ""} (spaning på ${r.namn})`, false, b));
      return el("div", "scen", el("b", "", i.titel), el("p", "sub txt", i.varfor), el("div", "rad", b)); })));
    const del = (id, rubrik, inneh) => { const d = el("details", "", el("summary", "", rubrik), inneh); d.dataset.id = s.id + id; k.append(d); };
    if (a.onskemal?.length) del("o", `Tittarna ber om (${a.onskemal.length})`, el("ul", "", a.onskemal.map(o => el("li", "", el("b", "", o.amne), o.antal ? ` ${o.antal} st. ` : " ", o.exempel ? `"${o.exempel}"` : ""))));
    if (r.kommentarslista?.length) del("k", `Alla kommentarer (${r.kommentarslista.length})`, kommentarer(s.id, r.kommentarslista));
    if (a.bast?.length) del("b", "Det som gått bäst", el("ul", "", a.bast.map(o => el("li", "", el("b", "", o.titel), " ", o.varfor || ""))));
    if (r.videor?.length) del("v", `Titlar (${r.videor.length})`, el("div", "tabell", el("table", "", el("tr", "", el("th", "", "Titel"), el("th", "t", r.videor.some(v => v.visningar != null) ? "Visningar" : "Gilla"), el("th", "t", "Komm.")), r.videor.map(v => el("tr", "", el("td", "", v.titel || "(utan text)"), el("td", "t", r.videor.some(x => x.visningar != null) ? (v.visningar == null ? "" : tal(v.visningar)) : tal(v.gilla)), el("td", "t", tal(v.kommentarer)))))));
  }
  if (["klar", "fel"].includes(s.status)) k.append(el("div", "rad", knapp("Spana igen", "", b => skicka({vad: "spana_igen", spaning: s.id}, b)), knapp("Ta bort", "text", b => skicka({vad: "spaning_bort", spaning: s.id}, b))));
  return k;
}

// Sökbar lista: [text, gillningar, önskemål eller fråga]
function kommentarer(id, alla) {
  const ks = `sp:sok${id}`, ko = `sp:ons${id}`, lista = el("ul", "komm"), antal = el("p", "sub");
  const [l, f] = falt("input", "Sök i kommentarerna", U(ks), x => { U(ks, x); visa(); }); f.type = "search";
  const b = knapp("", "", async () => { U(ko, U(ko) ? null : "1"); visa(); });
  const visa = () => { const q = (U(ks) || "").toLowerCase(), o = !!U(ko), t = alla.filter(k => (!o || k[2]) && k[0].toLowerCase().includes(q));
    b.textContent = o ? "Visa alla" : "Bara frågor och önskemål"; antal.textContent = `${t.length} av ${alla.length}`;
    lista.replaceChildren(...t.map(k => el("li", "", k[0], k[1] ? el("span", "sub", ` ${tal(k[1])} gilla`) : ""))); };
  visa();
  return el("div", "", l, el("div", "rad", b), antal, lista);
}

