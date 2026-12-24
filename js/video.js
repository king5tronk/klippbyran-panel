"use strict";
// Videorna: listan, granskningen och uppladdningen
function stegrad(v) {
  const i = STEG.indexOf(v.status), s = el("div", "steg"); s.setAttribute("role", "img"); s.setAttribute("aria-label", `Steg ${i + 1} av ${STEG.length}`);
  STEG.forEach((_, n) => s.append(el("i", n < i || v.status === "publicerad" ? "klar" : n > i ? "" : v.fel ? "fel" : DU[v.status] ? "du" : "klar"))); return s;
}
function lampa(v) {
  if (videoKo(v.id).length) return el("span", "lamp", "Skickat till datorn");
  return v.fel ? el("span", "lamp fel", "Stannat på ett fel") : DU[v.status] ? el("span", "lamp du", DU[v.status]) : el("span", "lamp jobbar", GOR[v.status] || v.status);
}
function videorad(v) {
  const forsta = Object.keys(v.filer || {}).find(k => k.startsWith("bild:"));
  return lank("#video/" + v.id, "rad-l", forsta ? bild(v.filer[forsta], "mini") : el("div", "mini"), el("div", "", el("h3", "", v.titel), el("div", "", lampa(v)), stegrad(v)), el("span", "pil", "›"));
}
function nyVideo(id) {
  const f = el("form", "box"); const [l, inp] = falt("textarea", "Vad ska nästa video handla om?", U(id), v => U(id, v));
  inp.placeholder = "Till exempel: vad händer när ett bi sticker dig"; inp.maxLength = 300; inp.required = true;
  const b = el("button", "main", "Gör video"); f.append(l, el("p", "sub", "Datorn skriver manuset, kollar fakta och bygger filmen. Du godkänner den på slutet."), el("div", "rad", b));
  const ko = vantar.filter(iKo("ny")); for (const a of ko) f.append(el("p", "sub", `Sparat: "${a.data.amne}"`));
  f.addEventListener("submit", async e => { e.preventDefault(); const amne = inp.value.trim(); if (!amne) return;
    U(id, null); if (!await goravamne(amne, amne, true, b)) U(id, amne); });
  return f;
}

const filmlista = filmer => el("section", "", el("h2", "", "3D-filmer"), el("p", "sub txt", "Filmerna som byggs i Blender av en idé. Öppna en för att titta, kommentera och godkänna. När de är ute flyttas de till Utlagda."), perSerie(filmer, g => el("div", "lista", g.map(i => lank("#ide/" + i.id, "rad-l", figur("rod_blodkropp"), el("div", "", el("h3", "", i.titel), el("div", "lampor", lampor(i, true)), el("p", "sub", i.bygge.text || "")), el("span", "pil", "›"))))));
function sidVideor(_, m) {
  const alla = videor(), q = sokbar(U("vid:sok")), i_ = v => !q || sokbar(v.titel + " " + v.amne).includes(q), pagar = alla.filter(v => !["publicerad", "arkiverad"].includes(v.status)), klara = alla.filter(v => v.status === "publicerad"), ark = alla.filter(v => v.status === "arkiverad");
  const filmer = forslag().filter(i => i.bygge), ut = [], plats = el("div");
  const [l, f] = falt("input", "Sök bland videorna", U("vid:sok"), x => { U("vid:sok", x); om(); }); f.type = "search";
  const tavla = vy.vidVy === "tavla";
  plats.append(!pagar.filter(i_).length ? el("div", "box", el("p", "sub", "Inga videor på gång hos agenterna.")) : tavla ? el("div", "band", FLODE.slice(0, 6).map(([n, steg]) => el("div", pagar.some(v => steg.includes(v.status) && dinTur(v)) ? "du" : "", el("b", "", n), pagar.filter(v => steg.includes(v.status)).filter(i_).map(v => lank("#video/" + v.id, "", v.titel, el("div", "sub", v.fel ? "Stannat på ett fel" : DU[v.status] || GOR[v.status])))))) : el("div", "lista", pagar.filter(i_).map(videorad)));
  const kvar = filmer.filter(i => !utelankar(i.id).length); if (kvar.length) ut.push(filmlista(kvar)); ut.push(galleri());
  ut.push(!pagar.length ? el("section", "", el("h2", "", "Ny film"), nyVideo("ny")) : el("section", "", el("div", "rad", el("h2", "", "Gamla 2D-videor"), piller([["lista", "Lista"], ["tavla", "Tavla"]], tavla ? "tavla" : "lista", x => { sattVy("vidVy", x); om(); }, "Vy")), alla.length > 5 ? l : "", plats, nyVideo("ny")));
  if (klara.length) ut.push(el("section", "", el("h2", "", "Publicerade"), el("div", "box", tabell(klara.filter(i_), [{namn: "Video", v: v => v.titel, visa: v => lank("#video/" + v.id, "", v.titel)}, {namn: "Ute på", v: v => Object.keys(v.lankar || {}).map(p => PLATT[p]).join(", ")}, {namn: "Visningar (YouTube)", t: 1, v: v => v.visningar?.tid ? v.visningar.youtube : null}, {namn: "Gilla", t: 1, v: v => v.visningar?.tid ? v.visningar.gilla : null}], {nyckel: "ute"}))));
  if (ark.length) ut.push(veck("ark", `Arkiverade (${ark.length})`, el("div", "lista", ark.map(videorad))));
  return ut;
}

// --- en video --------------------------------------------------------------------------------------------
function sidVideo(id) {
  const v = V.get(Number(id));
  if (!v) return el("section", "", lank("#videor", "tillbaka", "‹ Videor"), el("div", "box", el("p", "sub", hamtat ? "Videon finns inte." : "Hämtar.")));
  const topp = el("section", "", lank("#videor", "tillbaka", "‹ Videor"), el("h2", "", v.titel), el("div", "rad", lampa(v), v.sekunder ? el("span", "sub", `${v.scener.length} scener, ${Math.round(v.sekunder)} s`) : ""), stegrad(v));
  const ut = [topp];
  if (v.fel) { const b = knapp("Försök igen", "main", b => skicka({vad: "forsok_igen", video: v.id}, b)); b.disabled = videoKo(v.id).length > 0;
    topp.append(el("div", "not fel", el("b", "", `${NAMN(v.agent)} stannade`), el("span", "txt", v.fel), el("div", "rad", b))); }
  if (v.status === "väntar på bilder" || v.status === "godkänn bilder") ut.push(...bildsteg(v));
  else if (v.filer?.video) ut.push(v.status === "lägg upp" || v.status === "publicerad" ? uppladdning(v) : "", videosteg(v));
  else if (!v.fel) topp.append(el("div", "box", el("p", "", `${GOR[v.status] || v.status}. Sidan uppdateras av sig själv.`)));
  if (v.scener.length && !v.filer?.video) ut.push(manus(v));
  else if (v.fakta?.length) ut.push(fakta(v));
  const ark = knapp("Arkivera videon", "text", b => { if (b.dataset.saker) skicka({vad: "arkivera", video: v.id}, b); else { b.dataset.saker = 1; b.textContent = "Tryck igen för att arkivera"; } });
  if (v.status !== "arkiverad") ut.push(el("div", "rad", ark));
  return ut;
}
const fakta = v => el("section", "", el("h2", "", "Kolla fakta"), el("div", "box", el("p", "sub", "AI:n har skrivit det här och kan ha fel. Kolla påståendena innan du publicerar."), el("ul", "", v.fakta.map(f => el("li", "", f)))));
function manus(v) {
  const s = el("section", "", el("h2", "", "Manus"), v.krok ? el("p", "txt", v.krok) : "",
    el("div", "lista", v.scener.map(x => el("div", "scen", el("div", "topp", el("b", "", `Scen ${x.id}`), el("div", "", el("p", "txt", x.handling), el("span", "sub", `${x.sekunder} s, bilden ${x.platta || "–"}`)))))));
  if (["väntar på bilder", "godkänn bilder"].includes(v.status)) { const k = `v${v.id}:manus`; const [l, f] = falt("textarea", "Vad ska ändras i manuset?", U(k), t => U(k, t)); f.maxLength = 2000;
    s.append(el("div", "box", l, el("div", "rad", knapp("Skriv om manuset", "", async b => { if (!f.value.trim()) return visaFel(b, "Skriv först vad som ska ändras."); if (await skicka({vad: "andra_manus", video: v.id, text: f.value}, b)) U(k, null); })))); }
  if (v.fakta?.length) s.append(el("div", "box", el("h3", "", "Kolla fakta"), el("p", "sub", "AI:n har skrivit det här och kan ha fel."), el("ul", "", v.fakta.map(f => el("li", "", f)))));
  return s;
}
function bildsteg(v) {
  const namn = Object.keys(v.bilder), klara = namn.filter(n => v.bilder[n].nyckel), lagen = {};
  const s = el("section", "", el("h2", "", "Bilder"), el("p", "sub txt", "Kopiera prompten, gör bilden i Gemini och lägg in den här. Dra i reglaget tills det viktiga hamnar mitt i den stående rutan."));
  namn.forEach((n, i) => {
    const b = v.bilder[n], hoger = el("div", "platta"), laddas = videoKo(v.id).some(a => a.data.vad === "bild" && a.data.platta === n);
    const kort = el("div", "box", el("h3", "", `Bild ${i + 1}: ${n}`)), rutor = el("div", "platta" + (b.nyckel ? " har" : ""));
    if (b.nyckel) {
      const img = bild(b.nyckel, "utsnitt", b.motiv), k = `v${v.id}:lage:${n}`; let l = U(k) ?? b.lage ?? 0.5;
      const satt = x => { l = Number(x); lagen[n] = l; img.style.objectPosition = `${l * 100}% ${l * 100}%`; }; satt(l);
      const r = el("input"); r.type = "range"; r.min = 0; r.max = 1; r.step = 0.01; r.value = l; r.addEventListener("input", () => { satt(r.value); U(k, l); });
      rutor.append(img); hoger.append(el("label", "", "Flytta utsnittet", r));
    }
    const fil = el("input"); fil.type = "file"; fil.accept = "image/png,image/jpeg,image/webp"; fil.hidden = true;
    const ladd = knapp(laddas ? "Skickad till datorn" : b.nyckel ? "Byt bild" : "Lägg in bilden", b.nyckel ? "" : "main", () => fil.click()); ladd.disabled = laddas;
    fil.addEventListener("change", async () => { const f = fil.files[0]; if (!f) return;
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return visaFel(ladd, "Bilden måste vara png, jpg eller webp.");
      if (f.size > 25e6) return visaFel(ladd, "Bilden är större än 25 MB.");
      ladd.disabled = true; ladd.textContent = "Laddar upp";
      const nyckel = `bilder/${v.id}/${Date.now()}-${i}.${f.type.split("/")[1]}`;
      const {error} = await sb.storage.from(HINK).upload(nyckel, f, {contentType: f.type});
      if (error || !await skicka({vad: "bild", video: v.id, platta: n, nyckel}, null)) { ladd.disabled = false; ladd.textContent = "Lägg in bilden"; visaFel(ladd, "Uppladdningen gick inte: " + (error?.message || "försök igen")); } });
    const pr = el("div", "prompt", b.prompt || ""), k2 = `v${v.id}:prompt:${n}`, [l2, f2] = falt("input", "Vad blev fel med bilden?", U(k2), t => U(k2, t)); f2.maxLength = 600;
    const d = el("details", "", el("summary", "", "Ändra prompten"), el("div", "platta", l2, el("div", "rad", knapp("Skriv ny prompt", "", async x => { if (!f2.value.trim()) return visaFel(x, "Skriv vad som ska bli annorlunda, på engelska eller svenska."); if (await skicka({vad: "ny_prompt", video: v.id, platta: n, text: f2.value}, x)) U(k2, null); })))); d.dataset.id = "p" + n;
    hoger.append(pr, el("div", "rad", knapp("Kopiera prompten", "", x => kopiera(b.prompt, x)), ladd, fil), d);
    rutor.append(hoger); kort.append(rutor); s.append(kort);
  });
  const ok = knapp("Godkänn bilderna", "main", async b => { if (await skicka({vad: "godkann_bilder", video: v.id, lagen}, b)) rensa(`v${v.id}:lage`); });
  const skickat = videoKo(v.id).some(iKo("godkann_bilder")); ok.disabled = v.status !== "godkänn bilder" || skickat;
  s.append(el("div", "fast", el("p", "sub", skickat ? "Skickat till datorn. Animatören börjar strax." : klara.length < namn.length ? `${klara.length} av ${namn.length} bilder är inlagda.` : "Alla bilder är inlagda. När du godkänner börjar Animatören."), el("div", "rad", ok)));
  return [s];
}
function videosteg(v) {
  const minTur = v.status === "godkänn video" && !v.fel, k = `v${v.id}:${v.version}:`;   // utkast hör till versionen du tittade på
  if (!spelare || spelare.dataset.k !== v.filer.video) { spelare = el("video"); spelare.dataset.k = v.filer.video; spelare.controls = true; spelare.playsInline = true; spelare.preload = "metadata"; const x = spelare; signera(v.filer.video).then(u => { x.src = u; }); }
  const vid = el("div", "vid platta", spelare, el("p", "sub", `Version ${v.version}` + (["animeras", "granskas"].includes(v.status) ? ". En ny version görs just nu." : "")));
  const h = el("section"); const g = v.granskning || {}, anm = g.anmarkningar || [];
  if (g.ai) h.append(el("div", "not" + (g.ai === "godkänd" && !anm.length ? " bra" : ""), el("b", "", "Granskaren"),
    el("span", "", ({"godkänd": "Claude har tittat igenom videon och godkänt den.", "underkänd": "Claude har tittat igenom videon och hittat fel.", "av": "Bara rörelsen är mätt. AI-granskningen är avstängd under System.", "hoppades över": "Bara rörelsen är mätt. AI-granskningen hoppades över för den här versionen, för att spara Claude-användning."}[g.ai] || "AI-granskningen kunde inte köras, så bara rörelsen är mätt. Titta extra noga.")
      + (anm.length ? ` ${anm.length} anmärkningar, se scenerna.` : "")),
    minTur && g.ai === "kunde inte köras" ? el("div", "rad", knapp("Granska igen", "", b => skicka({vad: "granska_igen", video: v.id}, b))) : ""));
  const losa = anm.filter(a => !v.scener.some(s => s.id === a.scen)); for (const a of losa) h.append(el("p", "anm", a.text));
  const komm = {}, rader = [];
  const lista = el("div", "lista", v.scener.map(s => {
    const hopp = knapp(tid(s.start), "hopp", () => { spelare.currentTime = s.start + 0.02; spelare.play().catch(() => {}); if (innerWidth < 900) spelare.scrollIntoView({behavior: "smooth", block: "center"}); }); hopp.setAttribute("aria-label", `Spela scen ${s.id}`);
    const r = el("div", "scen", el("div", "topp", hopp, el("div", "", el("b", "", `Scen ${s.id}`), el("p", "txt", s.handling)))); r.dataset.fran = s.start; r.dataset.till = s.start + s.sekunder; rader.push(r);
    for (const a of anm.filter(a => a.scen === s.id)) r.append(el("p", "anm" + (a.allvar === "obs" ? " obs" : ""), a.text + (a.forslag ? ` Förslag: ${a.forslag}` : "")));
    if (v.noter?.[s.id]) r.append(el("p", "anm", v.noter[s.id]));
    if (v.onskemal?.scener?.[s.id]) r.append(el("p", "anm obs", "Ändras: " + v.onskemal.scener[s.id]));
    if (minTur) { const n = k + "s" + s.id; komm[s.id] = () => (U(n) || "").trim();
      const oppna = () => { const [l, f] = falt("textarea", `Vad ska ändras i scen ${s.id}?`, U(n), t => { U(n, t); fot(); }); f.maxLength = 600; return [l, f]; };
      if (U(n)) r.append(oppna()[0]); else r.append(el("div", "rad", knapp("Kommentera", "text", b => { const [l, f] = oppna(); b.parentElement.replaceWith(l); f.focus(); }))); }
    return r; }));
  spelare.ontimeupdate = () => { for (const r of rader) r.classList.toggle("nu-spelas", !spelare.paused && spelare.currentTime >= r.dataset.fran && spelare.currentTime < r.dataset.till); };
  h.append(el("h2", "", "Scener"), lista);
  let fot = () => {};
  if (minTur) {
    const nu = v.ljud || {musik: 1, effekter: 1}, ljud = el("div", "box", el("h3", "", "Ljud"));
    for (const [id, namn] of [["musik", "Musik"], ["effekter", "Ljudeffekter"]]) {
      const n = k + "l" + id, r = el("input"); r.type = "range"; r.min = 0; r.max = 1.5; r.step = 0.05; r.value = U(n) ?? nu[id] ?? 1; r.id = "r" + id;
      const o = el("output", "", Math.round(r.value * 100) + " %"), l = el("label", "", namn); l.htmlFor = r.id;
      r.addEventListener("input", () => { o.textContent = Math.round(r.value * 100) + " %"; U(n, Number(r.value) === (nu[id] ?? 1) ? null : Number(r.value)); fot(); });
      ljud.append(el("div", "reglage", l, r, o));
    }
    ljud.append(el("p", "sub", "Ändringen hörs i nästa version. Bara ljudet blandas om, så det går fort."));
    const [la, fa] = falt("textarea", "Något som gäller hela videon?", U(k + "allt"), t => { U(k + "allt", t); fot(); }); fa.maxLength = 600;
    h.append(ljud, el("div", "box", la, el("p", "sub", "En kommentar här gör om alla scener. Skriv helst på den scen det gäller.")));
    const samla = () => { const scener = {}; for (const [id, f] of Object.entries(komm)) if (f()) scener[id] = f(); const l = {}; for (const id of ["musik", "effekter"]) if (U(k + "l" + id) !== undefined) l[id] = U(k + "l" + id); return {scener, ljud: l, allmant: (U(k + "allt") || "").trim()}; };
    const skickat = videoKo(v.id).length > 0, info = el("p", "sub"), rad = el("div", "rad"), f = el("div", "fast", info, rad);
    const andra = knapp("", "main", async b => { if (await skicka({vad: "andra_video", video: v.id, version: v.version, ...samla()}, b)) rensa(k); });
    const ok = knapp("Godkänn videon", "main", async b => { if (await skicka({vad: "godkann_video", video: v.id, version: v.version}, b)) rensa(k); });
    const bakat = knapp("Tillbaka till förra versionen", "", b => skicka({vad: "angra", video: v.id, version: v.version}, b));
    fot = () => { const d = samla(), n = Object.keys(d.scener).length + Object.keys(d.ljud).length + (d.allmant ? 1 : 0);
      info.textContent = skickat ? "Skickat till datorn." : n ? "Bara det du kommenterat görs om. Töm rutorna om du vill godkänna i stället." : "Kommentera en scen, eller godkänn hela videon.";
      andra.textContent = `Skicka ${n} ${n === 1 ? "ändring" : "ändringar"}`; rad.replaceChildren(...(n ? [andra] : [ok, ...(v.version > 1 ? [bakat] : [])]));
      for (const b of [andra, ok, bakat]) b.disabled = skickat; };
    fot(); h.append(f);
  }
  return el("div", "video med", vid, h);
}
function uppladdning(v) {
  const s = el("section", "", el("h2", "", v.status === "publicerad" ? "Publicerad" : "Lägg upp"));
  if (v.visningar?.tid) s.append(el("p", "", `${tal(v.visningar.youtube)} visningar, ${tal(v.visningar.gilla)} gilla och ${tal(v.visningar.kommentarer)} kommentarer på YouTube. Hämtat ${nar(v.visningar.tid * 1000)}.`));
  if (v.filer?.video) { const b = knapp("Ladda ner videon", "main", ladda_ner(v)); s.append(el("div", "rad", b)); }
  for (const [p, namn] of Object.entries(PLATT)) {
    const t = v.texter?.[p] || {}, hel = [t.text, t.hashtags].filter(Boolean).join("\n\n"), url = v.lankar?.[p], box = el("div", "box", el("h3", "", namn));
    if (t.titel) box.append(el("p", "txt", el("b", "", t.titel)));
    const text = el("p", "txt", hel); text.style.whiteSpace = "pre-wrap"; box.append(text);
    if (url) box.append(el("div", "not bra", lank(url, "", "Ute: " + url)));
    else { const k = `v${v.id}:url:${p}`, [l, f] = falt("input", `Länken när den ligger ute på ${namn}`, U(k), x => U(k, x)); f.type = "url"; f.placeholder = "https://";
      const upp = lank(LADDA_UPP[p], "btn", `Öppna ${namn}`); upp.target = "_blank"; upp.rel = "noopener";
      box.append(el("div", "rad", t.titel ? knapp("Kopiera rubriken", "", b => kopiera(t.titel, b)) : "", knapp("Kopiera texten", "", b => kopiera(hel, b)), upp), l,
        el("div", "rad", knapp("Spara länken", "", async b => { if (!/^https:\/\/\S+\.\S+/.test(f.value.trim())) return visaFel(b, "Klistra in hela länken, den börjar med https://"); if (await skicka({vad: "publicerad", video: v.id, plattform: p, url: f.value.trim()}, b)) U(k, null); }))); }
    s.append(box);
  }
  if (v.status === "publicerad") s.append(el("p", "sub", "Visningar hämtas från YouTube. Instagram och TikTok hämtas inte än."));
  return s;
}
const FILER = {};
const ladda_ner = v => async b => {
  if (FILER[v.filer.video]) { try { await navigator.share({files: [FILER[v.filer.video]]}); } catch { /* du stängde delningen */ } return; }
  b.disabled = true; b.textContent = "Hämtar";
  const {data, error} = await sb.storage.from(HINK).download(v.filer.video); b.disabled = false; b.textContent = "Ladda ner videon";
  if (error) return visaFel(b, "Kunde inte hämta videon: " + error.message);
  const fil = new File([data], v.titel.replace(/[^\wåäöÅÄÖ -]/g, "").slice(0, 60) + ".mp4", {type: "video/mp4"});
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({files: [fil]})) { FILER[v.filer.video] = fil; b.textContent = "Spara eller dela videon"; return; }
  const a = lank(URL.createObjectURL(fil)); a.download = fil.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};

