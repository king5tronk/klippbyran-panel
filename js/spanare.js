"use strict";
// Spanaren: länkar in, rapporter ut
// --- Spanaren ----------------------------------------------------------------------------------------------
function spanare() {
  const f = el("form", "box"), [l, inp] = falt("input", "Länk till ett YouTube- eller Instagram-konto, eller ett Instagram-inlägg", U("sp:lank"), x => { U("sp:lank", x); visa(); }); inp.placeholder = "instagram.com/konto eller youtube.com/@kanal"; inp.required = true; inp.autocapitalize = "none";
  const [l2, t2] = falt("textarea", "Kommentarer (valfritt). Klistra in hela sidan, så rensar Spanaren", U("sp:text"), x => U("sp:text", x)); t2.maxLength = 300000;
  const info = el("p", "sub txt"), b = el("button", "main", "Spana");
  const visa = () => { const ig = /instagram/i.test(inp.value), yt = /youtu/i.test(inp.value), sp = P?.spanare;
    info.textContent = ig && sp?.apify ? "Länka till ett konto eller ett enda inlägg. Titlar och kommentarer hämtas automatiskt genom Apify, och kostnaden står i rapporten. Klistrar du in kommentarer själv hämtas inga fler."
      : ig ? "Instagram ger ut titlar, visningar, gillningar och antalet kommentarer, men aldrig vad som står i dem. Öppna inlägget på datorn, bläddra fram kommentarerna, tryck Ctrl+A och Ctrl+C och klistra in allt här. Spanaren plockar ut kommentarerna och slänger resten, även namnen." + (sp && !sp.instagram ? " Just nu saknas dessutom en nyckel från Facebook-inloggning, så bara det du klistrar in blir läst." : "")
      : yt ? "Från YouTube läser Spanaren titlar, visningar och kommentarer." + (sp && !sp.youtube ? " Just nu saknas en YouTube-nyckel på datorn." : "") : "YouTube ger titlar, visningar och kommentarer. Instagram ger allt utom kommentarernas text."; };
  visa(); f.append(l, info, l2, el("div", "rad", b));
  f.addEventListener("submit", async e => { e.preventDefault(); const v = inp.value.trim();
    if (!/(instagram\.com|youtube\.com)\/\S+/i.test(v)) return visaFel(b, "Länken ska gå till ett konto på instagram.com eller youtube.com.");
    if (await skicka({vad: "spana", lank: v, text: t2.value}, b)) { inp.value = t2.value = ""; U("sp:lank", null); U("sp:text", null); } });
  for (const a of vantar.filter(iKo("spana"))) f.append(el("p", "sub", `Sparat: ${a.data.lank}`));
  const alla = [...S.values()].sort((a, b) => b.id - a.id);
  return [el("section", "", el("h2", "", "Spanaren"), f), el("section", "", el("h2", "", "Rapporter"), alla.length ? alla.map(rapport) : el("div", "box", el("p", "sub", "Inga rapporter än. Klistra in en länk, så kommer idéerna hit.")))];
}
function rapport(s) {
  const r = s.rapport || {}, a = r.analys || {}, k = el("div", "box", el("h3", "", r.namn ? `${r.namn} på ${r.plattform === "youtube" ? "YouTube" : "Instagram"}` : s.lank));
  if (s.status === "väntar") k.append(el("p", "sub", "Väntar på sin tur."));
  if (s.status === "spanar") k.append(el("p", "", el("span", "lamp jobbar", "Läser kontot")));
  if (s.status === "fel") k.append(el("div", "not fel", feltext(s.fel || "Okänt fel")));
  if (s.status === "klar") {
    k.append(el("p", "sub", [r.foljare ? `${tal(r.foljare)} följare` : "", r.antal ? `${r.antal} videor lästa` : "", `${r.last_kommentarer} kommentarer hittade`, r.till_ai < r.last_kommentarer ? `${r.till_ai} lästa av AI` : "", r.datum].filter(Boolean).join(" · ")));
    if (r.obs) k.append(el("p", "anm obs", r.obs));
    if (a.ideer?.length) k.append(el("h3", "", "Idéer till egna videor"), el("div", "lista", a.ideer.map(i => { const redan = videor().some(v => v.amne === i.titel) || vantar.some(x => x.data?.amne === i.titel);
      const b = knapp(redan ? "Redan vald" : "Gör videon", "", b => skicka({vad: "ny", amne: i.titel, kalla: `${i.varfor || ""} (spaning på ${r.namn})`}, b)); b.disabled = redan;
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

