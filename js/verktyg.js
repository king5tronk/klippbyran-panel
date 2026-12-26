"use strict";
// Verktyg och framsteg: utläggning, manuskoll, titelbyggare, namn, kostnader, genvägar, veckorapport och troféer

// --- Utläggningen: datorn skriver texterna och Buffer lägger ut. Ägaren godkänner bara filmen. -----------------------
const utelankar = id => Object.entries(I.get(Number(id))?.bygge?.ute || {}).filter(([p, x]) => PLATT[p] && /^https:/.test(x?.url || "")).map(([p, x]) => [p, x.url, x.tid]);
// Nästa klockan 18, minst en halvtimme bort. Då är det mitt på dagen i USA.
function nastatid() { const d = new Date(); d.setHours(18, 0, 0, 0); if (d - Date.now() < 18e5) d.setDate(d.getDate() + 1); return d; }
const falttid = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const klockslag = ms => new Date(ms).toLocaleString("sv-SE", {weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"});
// Biologi och if har var sin kanal med egna konton och eget Buffer. Saknas uppgiften är det biologi.
const ideKanal = i => P?.kanaler?.[i.kanal || "biologi"] || (i.kanal && i.kanal !== "biologi" ? {namn: "If-videorna", konton: [], buffer: false, saknas: "Kanalens konton är inte kopplade än.", bufferschema: null} : {namn: P?.namn, konton: P?.konton || [], buffer: true, saknas: null, bufferschema: P?.bufferschema});
// Medan en ny version görs går den gamla att titta på men inte att lägga ut
const gorsom = i => i.bygge?.status === "byggs" && !!i.bygge.film;
const kanLaggaUt = i => !!P?.kan?.includes("lagg_ut") && !!ideKanal(i).buffer && !gorsom(i);
const varforInteUt = i => gorsom(i) ? "En ny version görs, så den här gamla går inte att lägga ut." : ideKanal(i).saknas;
const LAGE = {planerad: "Planerad", laggs_ut: "Läggs ut nu", klar: "Ute", fel: "Fel"};
function utlaggning(i) {
  const ute = utelankar(i.id), plan = i.bygge?.plan, kan_ = kanLaggaUt(i), ko = filmko(i, "lagg_ut"), stopp = filmko(i, "stoppa_ut"), ver = i.bygge?.version || 1, ut = el("div", "box");
  if (ute.length) ut.append(el("p", "txt", "Den här ligger ute."), el("div", "rad", ute.map(([p, url]) => { const a = lank(url, "btn", `Se på ${PLATT[p]}`); a.target = "_blank"; a.rel = "noopener"; return a; })));
  if (plan && !ko) ut.append(el("p", "txt", plan.status === "planerad" ? plan.tid ? `Läggs ut ${klockslag(plan.tid)}.` : "Ligger i Buffers kö." : plan.text || LAGE[plan.status] || ""), el("ul", "", Object.entries(plan.plattformar || {}).filter(([p]) => PLATT[p]).map(([p, x]) => el("li", x.status === "fel" ? "anm" : "txt", `${PLATT[p]}: ${LAGE[x.status] || x.status}${x.tid && x.status === "planerad" ? " " + klockslag(x.tid) : ""}${x.text ? ". " + x.text : ""}`))));
  if (ko) ut.append(el("p", "txt", igang() ? "Skickat. Datorn lägger in den i Buffer nu." : "Skickat. Datorn lägger in den i Buffer när den är på."));
  if (kan_ && (ko || plan?.status === "planerad")) { const s = knapp(stopp ? "Stoppas" : "Stoppa utläggningen", "", b => skicka({vad: "stoppa_ut", forslag: i.id}, b).then(ok => ok && om())); s.disabled = stopp; ut.append(el("div", "rad", s)); }
  else if (!ute.length && (!plan || plan.status === "fel")) {
    ut.append(el("p", "txt", kan_ ? "Se hur den blir på YouTube, Instagram och TikTok och välj när den ska ut." : `${varforInteUt(i) || "Utläggningen genom Buffer är inte igång än."} Du kan se hur den blir redan nu.`));
    ut.append(el("div", "rad", knapp("Förhandsvisa och lägg ut", "main", () => forhandsvisa(i))));
  }
  return el("section", "", el("h2", "", "Utläggning"), ut, inlagg(i));
}

// --- Utkastet: så här kommer inlägget att se ut på varje plattform. Texterna skriver datorn i bygge.texter. ----------
// Mobilen med filmen och texten så som plattformen visar dem
function mobilbild(i, p) {
  const x = i.bygge.texter[p], yt = p === "youtube", titel = yt ? utantaggar(x.titel) : "", text = utantaggar(x.text), tg = taggar(`${yt ? x.titel + " " : ""}${x.text}`), namn = ideKanal(i).konton.find(k => k.plattform === p)?.konto || ideKanal(i).namn || "Kanalens namn";
  const v = el("video"); v.playsInline = true; v.loop = true; v.preload = i.bygge.omslag ? "none" : "metadata"; if (i.bygge.film) signera(i.bygge.film).then(u => { v.src = u; }); if (i.bygge.omslag) signera(i.bygge.omslag).then(u => { v.poster = u; });
  const spela = knapp("Spela", "spela", () => { v.paused ? v.play().catch(() => rost("Filmen kunde inte spelas")) : v.pause(); }); v.onplay = () => { spela.textContent = "Pausa"; }; v.onpause = () => { spela.textContent = "Spela"; };
  const mer = el("p", "bildtext", yt ? titel : `${text} ${tg.join(" ")}`), kort_ = !yt && mer.textContent.length > 70, visa = knapp("mer", "vismer", () => { const o = mer.classList.toggle("oppen"); visa.textContent = o ? "mindre" : "mer"; visa.setAttribute("aria-expanded", o); }); visa.setAttribute("aria-expanded", "false");
  const sida = el("div", "sidknappar", el("i"), el("i"), el("i")); sida.setAttribute("aria-hidden", "true");
  const mobil = el("div", "mobil", v, spela, sida, el("div", "underrad", el("b", "", namn), mer, kort_ ? visa : "", yt && tg.length ? el("p", "tre", tg.slice(0, 3).join(" ")) : ""));
  return mobil;
}
// Vilken bild som blir omslag på varje plattform. Datorn skickar tiden för rutan i filmen, YouTube väljer själv.
const omslagsrad = (i, p) => { const ms = i.bygge.omslagsruta?.[p]; return p === "youtube" ? "YouTube väljer omslaget själv, så det kan bli en annan bild." : ms != null ? `Bilden ovan blir omslaget, från ${tal(Math.round(ms / 100) / 10)} s in i filmen.` : "Omslaget är inte valt än."; };
// Allt innan den läggs ut, på ett ställe: så blir inläggen, när ska de ut, och ett tryck som godkänner. Bara det trycket lägger ut något.
function forhandsvisa(i) {
  const ver = i.bygge?.version || 1, texter = i.bygge?.texter || {}, finns = Object.keys(PLATT).filter(p => texter[p]), kan_ = kanLaggaUt(i), oklara = filmnoter(i).filter(n => !["svar", "klar"].includes(i.bygge.svar?.[n.id]?.status)).length;
  // Med lagg_ut_samtidigt räknar datorn ut nästa lediga kväll, klockan 19 i New York, och alla plattformar får samma tid.
  const samma = !!P?.kan?.includes("lagg_ut_samtidigt"), gemensam = ideKanal(i).nasta_tid;
  // Med lagg_ut_snarast går den ut direkt. Bara YouTube kan behöva vänta, för Buffer släpper ut en Short per dygn.
  const snar = !!P?.kan?.includes("lagg_ut_snarast"), ytfri = ideKanal(i).youtube_fri, vantaYt = ytfri > Date.now() + 12e4;
  const iko = !!P?.kan?.includes("lagg_ut_ko"), nasta = Object.entries(ideKanal(i).bufferschema || {}).filter(([p, x]) => PLATT[p] && x?.nasta);
  const hinder = () => { const nu = I.get(i.id); return (nu?.bygge?.version || 1) !== ver ? "Det har kommit en ny version. Stäng och titta på den först." : gorsom(nu) ? varforInteUt(nu) : filmko(nu, "lagg_ut") || nu.bygge.plan && nu.bygge.plan.status !== "fel" ? "Den är redan skickad." : ""; };
  const godkann = b => andraPan("filmbeslut", {}, d => { d[i.id] = {beslut: "godkand", version: ver, tid: Date.now()}; return d; }, b);
  const [l, f] = falt("input", "När ska den ut?", falttid(nastatid()), () => {}); f.type = "datetime-local";
  const skick = async (b, tid) => { const h = hinder(); if (h) return visaFel(b, h); if (tid !== null && tid !== "snarast" && !(tid > Date.now() - 6e4)) return visaFel(b, "Välj en tid som inte har varit."); b.disabled = true;
    if (await godkann(b) && await skicka({vad: "lagg_ut", forslag: i.id, version: ver, ...(tid === "snarast" ? {snarast: true} : tid === null ? {ko: true} : {tid})}, b)) { d.close(); om(); scrollTo({top: 0}); konfetti(); rost("Skickat till datorn"); } else b.disabled = false; };
  const nu = knapp("Lägg ut nu", "", b => { if (b.dataset.saker) return skick(b, Date.now()); b.dataset.saker = 1; b.textContent = "Tryck igen för att lägga ut nu"; });
  const bara = knapp("Bara godkänn, lägg ut senare", kan_ ? "text" : "main", async b => { if (await godkann(b)) { d.close(); om(); scrollTo({top: 0}); rost("Filmen är godkänd"); } });
  const d = dialog("Så här blir inläggen", el("div", "platta",
    finns.length ? el("div", "trekort", finns.map(p => el("div", "platta", el("h3", "", PLATT[p]), mobilbild(i, p), el("p", "sub", omslagsrad(i, p)), el("details", "", el("summary", "", "Hela texten"), p === "youtube" ? el("p", "txt", el("b", "", texter[p].titel)) : "", el("p", "txt anteckning", texter[p].text))))) : el("p", "anm", "Texterna är inte skrivna än, så den kan inte läggas ut."),
    oklara ? el("p", "anm obs", `${oklara} ${oklara === 1 ? "kommentar är inte åtgärdad" : "kommentarer är inte åtgärdade"} än. Lägger du ut nu kommer ändringen inte med.`) : "",
    kan_ && finns.length && !iko ? l : "", kan_ ? "" : el("p", "txt", `${varforInteUt(i) || "Utläggningen genom Buffer är inte igång än."} Godkänner du nu sparas det, och du väljer tid här när den är igång.`),
    el("div", "rad", kan_ && finns.length ? knapp("Godkänn och lägg ut", "main", b => skick(b, snar ? "snarast" : iko ? null : new Date(f.value).getTime())) : "", kan_ && finns.length && !iko ? nu : "", bara),
    kan_ && finns.length && snar ? el("p", "txt", vantaYt ? `Den läggs ut direkt på Instagram och TikTok. YouTube får den ${klockslag(ytfri)}, för Buffer släpper bara ut en YouTube-video per dygn.` : "Den läggs ut direkt på alla plattformar.") : kan_ && finns.length && iko && samma ? el("p", "txt", gemensam ? `Den läggs ut ${klockslag(gemensam)}, på alla plattformar samtidigt.` : "Den läggs ut nästa lediga kväll, på alla plattformar samtidigt.", ` Då är klockan ${P.utlaggningstid?.klockan || "19:00"} i New York.`) : kan_ && finns.length && iko ? el("p", "txt", nasta.length ? `Buffer lägger ut den på nästa lediga tid: ${nasta.map(([p, x]) => `${PLATT[p]} ${klockslag(x.nasta)}`).join(", ")}.` : "Buffer lägger ut den på nästa lediga tid i ditt schema.", nasta.length > 1 ? " Dagarna kan skilja sig mellan apparna." : "") : "",
    kan_ && finns.length && iko ? el("details", "", el("summary", "", "Välj en egen tid i stället"), el("div", "platta", l, el("div", "rad", knapp("Lägg ut den tiden", "", b => skick(b, new Date(f.value).getTime())), snar ? knapp(gemensam ? `Bästa tiden i USA, ${klockslag(gemensam)}` : "Bästa tiden i USA, 19:00 i New York", "", b => skick(b, null)) : nu))) : "",
    kan_ && finns.length ? el("p", "sub", `Version ${ver} läggs ut på ${finns.map(p => PLATT[p]).join(", ")}. Du kan stoppa den fram till tiden du valt.`) : ""));
  d.classList.add("bred");
}
const MAXTAGGAR = 5;                                       // Instagram och TikTok tar högst fem, och vi håller samma gräns på YouTube
const taggar = t => [...new Set((t || "").match(/#[\p{L}\p{N}_]+/gu) || [])];
const utantaggar = t => (t || "").replace(/#[\p{L}\p{N}_]+/gu, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
function inlagg(i) {
  const texter = i.bygge?.texter || {}, finns = Object.keys(PLATT).filter(p => texter[p]);
  if (!finns.length) return el("div", "box", el("h3", "", "Så här blir inlägget"), el("p", "sub", "Titel, beskrivning och hashtags är inte skrivna än. De dyker upp här när datorn har skrivit dem."));
  const p = finns.includes(vy.utkast) ? vy.utkast : finns[0], x = texter[p], yt = p === "youtube", titel = yt ? utantaggar(x.titel) : "", text = utantaggar(x.text), tg = taggar(`${yt ? x.titel + " " : ""}${x.text}`);
  const mobil = mobilbild(i, p);
  const rad = (rub, varde, under, fel) => el("div", "utrad", el("h4", "", rub), varde, under ? el("p", fel ? "anm" : "sub", under) : "");
  const forManga = tg.length > MAXTAGGAR, langd = (yt ? x.titel : x.text).length, tak = yt ? 100 : p === "instagram" ? 2200 : 4000;
  return el("div", "box", el("h3", "", "Så här blir inlägget"), piller(finns.map(q => [q, PLATT[q]]), p, q => { sattVy("utkast", q); om(); }, "Plattform"), el("div", "utkast", mobil, el("div", "platta",
    yt ? rad("Titel", el("p", "txt", el("b", "", x.titel)), `${langd} av högst ${tak} tecken`, langd > tak) : "",
    rad(yt ? "Beskrivning" : "Bildtext", el("p", "txt anteckning", text || "Tom"), yt ? "" : `${langd} av högst ${tal(tak)} tecken`, !yt && langd > tak),
    rad("Hashtags", el("div", "lampor", tg.map(t => el("span", "lamp", t))), tg.length ? `${tg.length} av högst ${MAXTAGGAR}` + (forManga ? ". För många, datorn måste korta ner dem." : yt ? ". YouTube visar högst tre vid titeln och väljer själv vilka." : "") : "Inga hashtags", forManga),
    el("p", "sub", "Ungefär så här. Apparna flyttar runt knapparna ibland. Vill du ändra texten, skriv en kommentar på filmen."))));
}

// --- Manuskollen: räknar på manuset och säger vad som ser konstigt ut ---------------------------------------------------
function manuskoll(i) {
  const s = i.scener || []; if (!s.length) return "";
  const bra = [], obs = [], ord_ = t => (t || "").split(/\s+/).filter(o => /[a-z0-9]/i.test(o)).length;
  const snabba = s.filter(x => ord_(x.text) / Math.max(0.1, x.till - x.fran) > (i.berattare ? 4.6 : 3)); snabba.length ? obs.push(...snabba.map(x => `Skylten vid ${tid(x.fran)} har ${ord_(x.text)} ord på ${tal(Math.round((x.till - x.fran) * 10) / 10)} s. Den kan bli svår att hinna läsa.`)) : bra.push(i.berattare ? "Rösten hinner med, högst fyra till fem ord i sekunden." : "Alla skyltar hinner läsas, högst tre ord i sekunden.");
  const glapp = s.slice(1).filter((x, n) => Math.abs(x.fran - s[n].till) > 0.3); glapp.length ? obs.push(...glapp.map(x => `Det är ett hopp i tiden före ${tid(x.fran)}.`)) : bra.push("Scenerna hänger ihop utan glapp.");
  ord_(s[0].text) ? bra.push("Det finns text redan i första scenen.") : obs.push("Första scenen har ingen text.");
  const slut = s.at(-1).till; Math.abs(slut - i.sekunder) > 1 ? obs.push(`Scenerna slutar vid ${tid(slut)}, men videon ska vara ${i.sekunder} s.`) : bra.push(`Scenerna fyller hela videon, ${i.sekunder} s.`);
  const langa = s.filter(x => x.till - x.fran > 8); if (langa.length) obs.push(`${langa.length} ${langa.length === 1 ? "scen är" : "scener är"} längre än 8 s. Kolla att det händer nytt hela tiden.`);
  const utan = (i.fakta || []).filter(f => !f.lank).length; if (i.fakta?.length) utan ? obs.push(`${utan} av ${i.fakta.length} fakta har ingen länk till en källa.`) : bra.push(`Alla ${i.fakta.length} fakta har en källa.`);
  if (i.kvar?.length) { const kl = agentkoll(i, i.kvar).filter(x => x.ok).length; kl < i.kvar.length ? obs.push(`${i.kvar.length - kl} av ${i.kvar.length} saker kollar agenterna innan bygget.`) : bra.push("Agenterna har kollat allt som skulle kollas."); }
  return el("div", "box", el("h3", "", "Manuskoll"), obs.length ? el("ul", "", obs.map(x => el("li", "anm obs", x))) : "", el("ul", "", bra.map(x => el("li", "sub", x))), el("p", "sub", "Räknat på siffrorna i manuset. Den kan inte säga om fakta stämmer."));
}

// --- Titelförslag för en idé -----------------------------------------------------------------------------------------------
function titelforslag(i) {
  const l = pan("titlar", {})[i.id] || [], k = `tf${i.id}`, koll = el("div", "platta"), [lb, f] = falt("input", "En annan titel", U(k), x => { U(k, x); titelkoll(koll, x, i.id); }); f.maxLength = 120; if (f.value) titelkoll(koll, f.value, i.id);
  const andra = (fn, b) => andraPan("titlar", {}, d => { d[i.id] = fn(d[i.id] || []); return d; }, b).then(om);
  return veck("titlar", `Andra titlar (${l.length})`, el("div", "box", [...l].sort((a, b) => b.p - a.p).map(x => el("div", "rad", el("b", "txt", x.t), el("span", "lamp", `${x.p} poäng`), knapp("+1", "text", b => andra(q => q.map(y => y.t === x.t ? {...y, p: y.p + 1} : y), b)), knapp("Kopiera", "text", b => kopiera(x.t, b)), knapp("Ta bort", "text", b => andra(q => q.filter(y => y.t !== x.t), b)))), lb, koll, el("div", "rad", knapp("Spara titeln", "", b => { const t = f.value.trim(); if (!t) return visaFel(b, "Skriv en titel först."); U(k, null); andra(q => q.some(y => y.t === t) ? q : [...q, {t, p: 0}].slice(-20), b); }))));
}

// --- Verktygssidan ---------------------------------------------------------------------------------------------------------------
const MONSTER = [["What if", x => `What If ${x}?`], ["What happens", x => `What Happens When ${x}`], ["Why", x => `Why ${x}`], ["How", x => `How ${x} Works`], ["Never", x => `Never ${x}`]];
const stora = t => t.trim().replace(/(^|\s)([a-zåäö])/g, (_, a, b) => a + b.toUpperCase());
function titelbyggare() {
  const ut = el("div", "lista"), [l, f] = falt("input", "Ämnet, till exempel: you swallowed a magnet", U("tb"), x => { U("tb", x); visa(); }), r = [...S.values()].flatMap(s => s.rapport?.videor || []).filter(v => v.titel && v.visningar != null);
  const med = m => median(r.filter(v => v.titel.toLowerCase().startsWith(m.toLowerCase())).map(v => v.visningar)), ordn = MONSTER.map(([n, fn]) => [n, fn, med(n)]).sort((a, b) => (b[2] || 0) - (a[2] || 0));
  const visa = () => { ut.hidden = !f.value.trim(); ut.replaceChildren(...(f.value.trim() ? ordn.map(([n, fn, m]) => { const t = fn(stora(f.value.replace(/[?.!]+$/, ""))), lik = likatitlar(t); return el("div", "scen", el("b", "", t), el("p", "sub", `${t.length} tecken` + (m ? `. Titlar som börjar så har ${kort(m)} visningar i median hos konkurrenterna` : "") + (lik.length ? `. Liknar "${lik[0][1]}"` : "")), el("div", "knappar", knapp("Kopiera", "text", b => kopiera(t, b)), knapp("Spara som idé", "text", () => nyIde({titel: t})))); }) : [])); }; visa();
  return el("section", "", el("h2", "", "Titelbyggare"), el("div", "box", el("p", "sub txt", "Skriv ämnet på engelska, så får du det i fem mönster. Rätta grammatiken själv om det behövs."), l), ut);
}
// Kanalnamn: samla förslag och kolla själv om de är lediga
function namnlista() {
  const l = pan("namn", []), lage = {"": "Inte kollat", ledigt: "Ledigt", upptaget: "Upptaget"}, satt = (id, d, b) => andraPan("namn", [], q => q.map(x => x.id === id ? {...x, ...d} : x), b).then(om), [ln, f] = falt("input", "Nytt namnförslag", U("nn"), x => U("nn", x)); f.maxLength = 40;
  const sidor = {youtube: h => "https://www.youtube.com/@" + h, instagram: h => `https://www.instagram.com/${h}/`, tiktok: h => "https://www.tiktok.com/@" + h};
  return el("section", "", el("h2", "", "Kanalens namn"), el("div", "box", el("p", "sub txt", "Öppna länken för varje plattform. Finns ingen sida där är namnet troligen ledigt. Välj sedan i listan vad du såg."), ln, el("div", "rad", knapp("Lägg till", "main", async b => { const t = f.value.trim(); if (!t) return visaFel(b, "Skriv ett namn."); if (await andraPan("namn", [], q => [...q, {id: nyttId(), namn: t}].slice(-60), b)) { U("nn", null); om(); } }))),
    ...[...l].sort((a, b) => !!b.stj - !!a.stj).map(x => { const h = x.namn.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""), st = knapp("", "stj", b => satt(x.id, {stj: !x.stj}, b)); st.append(ikon("stjarna")); st.setAttribute("aria-pressed", !!x.stj); st.setAttribute("aria-label", "Favorit");
      return el("div", "box", el("div", "idetopp", el("div", "", el("h3", "", x.namn), el("span", "sub", "@" + h)), st), el("div", "falt2", Object.entries(sidor).map(([p, fn]) => { const a = lank(fn(h), "tillbaka", `Kolla ${PLATT[p]}`); a.target = "_blank"; a.rel = "noopener"; return el("div", "", a, valj("", Object.entries(lage), x[p] || "", v => satt(x.id, {[p]: v}))); })), el("div", "rad", ["youtube", "instagram", "tiktok"].every(p => x[p] === "ledigt") ? el("span", "lamp jobbar", "Ledigt överallt") : ["youtube", "instagram", "tiktok"].some(p => x[p] === "upptaget") ? el("span", "lamp fel", "Upptaget någonstans") : "", knapp("Ta bort", "text", b => andraPan("namn", [], q => q.filter(y => y.id !== x.id), b).then(() => { om(); rost("Namnet är borta", () => andraPan("namn", [], q => [...q, x]).then(om)); })))); }));
}
function kostnader() {
  const l = pan("kostnader", []), [l1, a] = falt("input", "Vad", "", () => {}), [l2, b_] = falt("input", "Kronor i månaden", "", () => {}); b_.type = "number"; b_.min = 0; a.maxLength = 60; const sum = l.reduce((s, x) => s + x.kr, 0), v30 = okning("visningar", Date.now() - 30 * DYGN);
  return el("section", "", el("h2", "", "Kostnader"), el("div", "box", l.length ? el("div", "", l.map(x => el("div", "rad", el("span", "", `${x.namn}: ${tal(x.kr)} kr`), knapp("Ta bort", "text", b => andraPan("kostnader", [], q => q.filter(y => y.id !== x.id), b).then(om)))), el("p", "", el("b", "", `Totalt ${tal(sum)} kr i månaden`)), v30 > 0 ? el("p", "sub", `Det blir ${tal(Math.round(sum / v30 * 100000) / 100)} kr per 1 000 nya visningar de senaste 30 dagarna.`) : "") : el("p", "sub", "Skriv in vad du betalar för, så räknas det ihop."),
    el("div", "falt2", l1, l2), el("div", "rad", knapp("Lägg till", "", async b => { if (!a.value.trim() || b_.value === "") return visaFel(b, "Fyll i både vad och hur mycket."); if (await andraPan("kostnader", [], q => [...q, {id: nyttId(), namn: a.value.trim(), kr: Number(b_.value)}].slice(-60), b)) om(); }))));
}
function genvagar() {
  const egna = pan("lankar", []), konto = {youtube: k => "https://www.youtube.com/@" + k, instagram: k => `https://www.instagram.com/${k}/`, tiktok: k => "https://www.tiktok.com/@" + k}, ny = (h, t) => { const a = lank(h, "btn", t); a.target = "_blank"; a.rel = "noopener"; return a; }, [l1, a] = falt("input", "Namn", "", () => {}), [l2, u] = falt("input", "Länk", "", () => {}); u.type = "url"; u.placeholder = "https://"; a.maxLength = 40;
  return el("section", "", el("h2", "", "Genvägar"), el("div", "box", el("div", "knappar", ny("https://studio.youtube.com", "YouTube Studio"), ny("https://www.tiktok.com/tiktokstudio", "TikTok Studio"), ny("https://business.facebook.com/latest/home", "Meta Business"), ny("https://gemini.google.com", "Gemini"), (P?.konton || []).filter(k => konto[k.plattform]).map(k => ny(konto[k.plattform](encodeURIComponent(k.konto)), `${PLATT[k.plattform]} @${k.konto}`)), egna.map(x => ny(x.url, x.namn))),
    veck("nylank", "Lägg till eller ta bort egna", el("div", "platta", egna.map(x => el("div", "rad", x.namn, knapp("Ta bort", "text", b => andraPan("lankar", [], q => q.filter(y => y.id !== x.id), b).then(om)))), el("div", "falt2", l1, l2), el("div", "rad", knapp("Lägg till", "", async b => { if (!a.value.trim() || !/^https:\/\/\S+\.\S+/.test(u.value.trim())) return visaFel(b, "Fyll i ett namn och en länk som börjar med https://"); if (await andraPan("lankar", [], q => [...q, {id: nyttId(), namn: a.value.trim(), url: u.value.trim()}].slice(-40), b)) om(); }))))));
}
function verktyg() { $("sida").className = "tva"; return [el("section", "", namnlista()), el("section", "", titelbyggare(), genvagar(), kostnader())]; }

// --- Framsteg: veckan och troféerna. Allt räknas på riktiga siffror. -----------------------------------------------------
// Allt som ligger ute, samma titel på flera plattformar räknas en gång
// Samma video kan ha flera länkar (shorts/ eller watch?v=, med eller utan utm). Videons id avgör, aldrig länken eller titeln.
const videonyckel = url => { const m = /(?:shorts\/|[?&]v=|youtu\.be\/)([\w-]{11})/.exec(url) || /\/video\/(\d+)/.exec(url) || /\/(?:reels?|p)\/([\w-]+)/.exec(url); return m ? m[1] : String(url).replace(/[?#].*$/, "").replace(/\/$/, ""); };
const idetitel = url => { const k = videonyckel(url); return forslag().find(i => utelankar(i.id).some(x => videonyckel(x[1]) === k))?.titel; };
function utevideor() {
  const g = new Map(), titelnyckel = t => sokbar(t).replace(/[^a-z0-9]+/g, " ").replace(/\b(19|20)\d\d\b/g, "").trim(), sista = new Map(), agare = new Map();
  for (const m of MATT) if (m.video && mina(m)) sista.set(videonyckel(m.video), m);
  const till = (titel, p, url, m, href) => { const vk = videonyckel(url), k = agare.get(vk) || titelnyckel(titel || url); agare.set(vk, k); const o = g.get(k) || {titel: titel || url, ute: null, l: []}; if (!o.l.some(x => videonyckel(x.url) === vk)) o.l.push({p, url, m}); const u = m?.data?.upplagd?.replace(/\+0000$/, "Z"); if (u && (!o.ute || Date.parse(u) < o.ute)) o.ute = Date.parse(u); o.href ||= href; g.set(k, o); };
  for (const i of forslag()) for (const [p, url, t] of utelankar(i.id)) { till(i.titel, p, url, sista.get(videonyckel(url)), "#ide/" + i.id); const o = g.get(titelnyckel(i.titel)); o.ute ||= t; }
  for (const v of videor()) if (v.status === "publicerad") for (const [p, url] of Object.entries(v.lankar || {})) till(v.titel, p, url, sista.get(videonyckel(url)), "#video/" + v.id);
  for (const m of sista.values()) till(m.data?.titel, m.plattform, m.video, m);        // sist, så att mätningen hamnar hos sin idé
  return [...g.values()].sort((a, b) => (b.ute || 0) - (a.ute || 0));
}
const uteantal = () => utevideor().length;
const ytbild = url => { const id = /(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/.exec(url || "")?.[1]; return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null; };
// Plattformar där filmen fortfarande väntar i Buffer
const planrader = o => Object.entries(I.get(Number(o.href?.match(/^#ide\/(\d+)/)?.[1]))?.bygge?.plan?.plattformar || {}).filter(([p, x]) => PLATT[p] && x.status === "planerad" && x.tid && !o.l.some(y => y.p === p)).sort((a, b) => a[1].tid - b[1].tid).map(([p, x]) => el("p", "sub", `${PLATT[p]} ${klockslag(x.tid)}`));
function galleri() {                                    // ett kort per film, med alla plattformar på samma kort
  const l = utevideor(); if (!l.length) return "";
  return el("section", "", el("h2", "", `Utlagda (${l.length})`), perSerie(l.slice(0, 24).map(o => ({...o, kanal: I.get(Number(o.href?.match(/^#ide\/(\d+)/)?.[1]))?.kanal})), gr => el("div", "galleri", gr.map(o => { const b = o.l.map(x => ytbild(x.url)).find(Boolean), im = el("img"); im.loading = "lazy"; im.alt = ""; if (b) im.src = b; const vis = o.l.filter(x => x.m?.visningar != null), sum = vis.reduce((s, x) => s + x.m.visningar, 0), dagar = o.ute ? Math.max(1, (Date.now() - o.ute) / DYGN) : null;
    return el("div", "box", b ? im : el("div", "ingen", figur("rod_blodkropp", 56)), el("b", "txt", o.titel), el("p", "sub", [o.ute ? nar(o.ute) : "", vis.length ? `${tal(sum)} visningar` : "Visningar saknas", vis.length && dagar > 1 ? `${tal(Math.round(sum / dagar * 10) / 10)} om dagen` : ""].filter(Boolean).join(". ")), el("div", "lampor", o.l.map(x => { const t = PLATT[x.p] + (x.m?.visningar != null ? ` ${kort(x.m.visningar)}` : ""); if (x.m) return lank("#matt/" + encodeURIComponent(x.m.video), "lamp", t); const a = lank(/^https:/.test(x.url) ? x.url : "#", "lamp", t); a.target = "_blank"; a.rel = "noopener"; return a; })), ...planrader(o), o.href ? lank(o.href, "", "Öppna") : ""); }))));
}
// Ett år i rutor: en ruta per dag, mörkare ju fler som lades ut
function arskarta() {
  const n = new Map(); for (const o of utevideor()) if (o.ute) { const k = dagkey(o.ute); n.set(k, (n.get(k) || 0) + 1); } if (!n.size) return "";
  const d = el("div", "ar"), i0 = new Date(); i0.setDate(i0.getDate() - 7 * 25 - (i0.getDay() + 6) % 7); for (let i = 0; ; i++) { const x = new Date(i0.getFullYear(), i0.getMonth(), i0.getDate() + i), k = dagkey(x); if (k > dagkey()) break; const v = n.get(k) || 0, r = el("i", v ? "v" + Math.min(3, v) : ""); d.append(medTips(r, `${dagtext(k)}: ${v ? `${v} upplagda` : "inget upplagt"}`)); }
  let vecka = 0; for (let w = 0; ; w++) { const a = new Date(); a.setDate(a.getDate() - (a.getDay() + 6) % 7 - 7 * w); let har = false; for (let q = 0; q < 7; q++) if (n.has(dagkey(new Date(a.getFullYear(), a.getMonth(), a.getDate() + q)))) har = true; if (har) vecka++; else if (w) break; if (w > 200) break; }
  return el("section", "", el("h2", "", "Upplagt det senaste halvåret"), el("div", "box", d, el("p", "sub", vecka ? `${vecka} ${vecka === 1 ? "vecka" : "veckor"} i rad med minst en ny video.` : "Ingen ny video den här eller förra veckan.")));
}
function veckan() {
  const nu = Date.now(), v = okning("visningar", nu - 7 * DYGN), v2 = okning("visningar", nu - 14 * DYGN), f = okning("foljare", nu - 7 * DYGN), handelser = LOGG.filter(e => Date.parse(e.at) > nu - 7 * DYGN);
  return {visningar: v, forra: v2 != null && v != null ? v2 - v : null, foljare: f, klara: handelser.filter(e => e.kind === "klar").length, fel: handelser.filter(e => e.kind === "fel").length, ute: forslag().filter(i => utelankar(i.id).some(x => x[2] > nu - 7 * DYGN)).length, valda: forslag().filter(i => i.beslut === "vald").length, helaLoggen: LOGG.length < 400 || Date.parse(LOGG.at(-1).at) < nu - 7 * DYGN};
}
function trofeer() {
  const st = kanalsiffror(), basta = Math.max(0, ...MATT.filter(m => m.video && mina(m)).map(m => m.visningar || 0)), klara = pan("att_gora", []).filter(x => x.klar).length, n = uteantal(), byggda = forslag().filter(i => i.bygge?.status === "klar").length;
  const steg = (namn, v, l, enh) => l.map(m => ({namn: `${tal(m)} ${namn}`, v: v || 0, m, saknas: v == null, enh}));
  return [...steg("visningar totalt", st.visningar, [100, 1000, 10000, 100000, 1000000]), ...steg("följare", st.foljare, [10, 100, 1000, 10000]), ...steg("visningar på en video", basta, [100, 1000, 10000, 100000, 1000000]), {namn: "Första filmen byggd", v: byggda, m: 1}, {namn: "Första videon ute", v: n, m: 1}, ...steg("videor ute", n, [5, 10, 25, 50]), {namn: "Första egna idén", v: alla_forslag().filter(i => i.egen).length, m: 1}, {namn: "10 idéer bestämda", v: alla_forslag().filter(i => i.beslut !== "ny" || i.kastad).length, m: 10}, {namn: "10 saker avklarade", v: klara, m: 10}];
}
function framsteg() {
  const w = veckan(), t = trofeer(), klara = t.filter(x => x.v >= x.m), nasta = t.filter(x => x.v < x.m && !x.saknas).sort((a, b) => b.v / b.m - a.v / a.m).slice(0, 3), pil = w.forra != null ? (w.visningar >= w.forra ? "mer" : "mindre") + ` än veckan innan (${tal(w.forra)})` : "Veckan innan går inte att räkna än";
  const text = () => [`Veckan till ${dagtext(dagkey())}`, `Nya visningar: ${w.visningar == null ? "ingen mätning" : tal(w.visningar)}`, `Nya följare: ${w.foljare == null ? "ingen mätning" : tal(w.foljare)}`, `Videor upplagda: ${w.ute}`, `Klara jobb: ${w.klara}, fel: ${w.fel}`].join("\n");
  return [el("section", "", el("h2", "", "Senaste sju dagarna"), el("div", "rutor", ruta("#statistik", w.visningar == null ? "–" : tal(w.visningar), "Nya visningar", w.visningar == null ? "Behöver mätas i en vecka först" : pil), ruta("#statistik", w.foljare == null ? "–" : tal(w.foljare), "Nya följare", w.foljare == null ? "Behöver mätas i en vecka först" : ""), ruta("#kalender", w.ute, "Videor upplagda"), ruta("#logg", (w.helaLoggen ? "" : "minst ") + w.klara, "Klara jobb", w.fel ? `${w.fel} fel` : "inga fel")), el("div", "rad", knapp("Kopiera veckan som text", "", b => kopiera(text(), b)), knapp("Gör en bild av veckan", "", veckobild))),
    arskarta(), nasta.length ? el("section", "", el("h2", "", "Närmast"), el("div", "box", nasta.map(x => { const i = el("i"); i.style.width = x.v / x.m * 100 + "%"; return el("div", "matare", el("div", "r", el("b", "", x.namn), el("span", "sub", `${tal(x.v)} av ${tal(x.m)}`)), el("div", "mat", i)); }))) : "",
    el("section", "", el("h2", "", "Troféer"), el("p", "sub", `${klara.length} av ${t.length} tagna`), el("div", "trofeer", t.map(x => { const har = x.v >= x.m, d = el("div", "trofe" + (har ? " har" : ""), pokal(har), el("b", "", x.namn), el("span", "sub", har ? "Tagen" : x.saknas ? "Ingen mätning än" : `${tal(x.v)} av ${tal(x.m)}`)); return d; })))];
}
// Säg till när en ny trofé är tagen
function kollaTrofeer() { const n = trofeer().filter(x => x.v >= x.m).map(x => x.namn), f = vy.trofeer; if (!MATT.length) return; sattVy("trofeer", n); if (!f) return; const nya = n.filter(x => !f.includes(x)); if (nya.length) { konfetti(); rost(`Ny trofé: ${nya.join(", ")}`); } }
// En pokal ritad i pixlar
const POKAL = ["..1111111111..", ".111222222211.", "1.1122222211.1", "1.1122222211.1", ".111222222211.", "...11222211...", "....112211....", ".....1111.....", "......11......", "......11......", "....111111....", "...11111111..."];
function pokal(har) { const s = S_("svg", {viewBox: "0 0 14 12", width: 56, height: 48, "shape-rendering": "crispEdges", "aria-hidden": "true"}); POKAL.forEach((r, y) => [...r].forEach((c, x) => c !== "." && s.append(S_("rect", {x, y, width: 1, height: 1, fill: har ? (c === "1" ? "#b77a00" : "#f3bd3e") : (c === "1" ? "var(--line)" : "var(--soft)")})))); return s; }
function konfetti() {
  if (vy.lugn || matchMedia("(prefers-reduced-motion: reduce)").matches) return; if (vy.ljud) pling([523, 659, 784, 1047, 1319]);
  const d = el("div", "konfetti"), f = ["#b81f33", "#f3bd3e", "#0b716d", "#e6ecee"]; for (let i = 0; i < 60; i++) { const p = el("i"); p.style.cssText = `left:${Math.random() * 100}%;background:${f[i % 4]};animation-delay:${Math.random() * 0.6}s;animation-duration:${1.6 + Math.random()}s`; d.append(p); } document.body.append(d); setTimeout(() => d.remove(), 3600);
}

// --- Vad tittarna ber om, samlat från alla rapporter ------------------------------------------------------------------------------
function onskemal() {
  const alla = [...S.values()].flatMap(s => (s.rapport?.analys?.onskemal || []).map(o => ({...o, namn: s.rapport.namn}))).sort((a, b) => (b.antal || 0) - (a.antal || 0)); if (!alla.length) return "";
  return el("section", "", el("h2", "", "Det tittarna ber om"), el("p", "sub", "Ur kommentarerna som Spanaren har läst."), el("div", "lista", alla.slice(0, 15).map(o => { const finns = likatitlar(o.amne)[0]; return el("div", "scen", el("div", "lampor", el("b", "", o.amne), o.antal ? el("span", "lamp", `${tal(o.antal)} st`) : "", finns ? el("span", "lamp", "Liknande finns") : ""), o.exempel ? el("p", "sub txt", `"${o.exempel}", hos ${o.namn}`) : "", el("div", "knappar", knapp("Gör till idé", "", () => nyIde({titel: o.amne, sv: o.exempel ? `En tittare skrev: "${o.exempel}"` : ""})))); })));
}

// --- Plusknappen: skriv ner något snabbt, var du än är ----------------------------------------------------------------------------------
function snabbny() {
  if (document.querySelector("dialog")) return; let typ = "ide"; const [l, f] = falt("textarea", "Skriv", U("snabb"), x => U("snabb", x)); f.maxLength = 3000;
  const val = el("div"), rit = () => val.replaceChildren(piller([["ide", "Idé"], ["gora", "Att göra"], ["ant", "Anteckning"]], typ, x => { typ = x; rit(); f.focus(); }, "Typ")); rit();
  const d = dialog("Skriv ner något", el("div", "platta", val, l, el("div", "rad", knapp("Spara", "main", async b => { const t = f.value.trim(); if (!t) return visaFel(b, "Skriv något först."); let ok;
    if (typ === "ide") { const [rub, ...rest] = t.split("\n"); const {error} = await sb.from("clip_forslag").insert({data: {titel: rub.slice(0, 120), sv: rest.join("\n").trim(), tema: "alltid"}, etiketter: [], stjarna: false, egen: true}); ok = !error; if (error) visaFel(b, "Gick inte att spara: " + error.message); else await ladda(); }
    else ok = await andraPan(typ === "gora" ? "att_gora" : "anteckningar", [], q => [...q, typ === "gora" ? {id: nyttId(), text: t.slice(0, 300), datum: "", viktig: false, klar: null} : {id: nyttId(), text: t, t: Date.now()}], b);
    if (ok) { U("snabb", null); d.close(); om(); rost({ide: "Sparad bland idéerna", gora: "Sparad i Att göra", ant: "Sparad som anteckning"}[typ]); } })))); f.focus();
}
