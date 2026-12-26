"use strict";
// Skalet: menyn, sidbytet, snabbsöket och vakten som säger till när något händer
const dator = () => statusTid ? (Date.now() - statusTid) / 1000 : Infinity;
const igang = () => dator() < 120;
const kan = vad => igang() && !!P?.kan?.includes(vad);
const dinTur = v => v.status !== "arkiverad" && (v.fel || DU[v.status]);
const videor = () => [...V.values()].sort((a, b) => b.id - a.id);
const alla_forslag = () => [...I.values()].sort((a, b) => (a.ordning ?? a.plats ?? 1e6 + a.id) - (b.ordning ?? b.plats ?? 1e6 + b.id) || a.id - b.id);
const forslag = () => alla_forslag().filter(i => !i.kastad);
const nyaIdeer = () => forslag().filter(i => i.beslut === "ny");

// Alla sidor. [namn, beskrivning, funktion som bygger sidan]
const SIDOR = () => ({
  oversikt: ["Översikt", "Siffrorna, det som väntar på dig och vad som hänt", oversikt],
  ideer: ["Idéer", "Välj, kasta, sortera och skriv egna", ideer],
  videor: ["Videor", "Allt som byggs, granskas och ligger ute", sidVideor],
  agenter: ["Agenter", "Se dem arbeta just nu", sidAgenter],
  statistik: ["Statistik", "Visningar och följare över tid", statistik],
  kalender: ["Kalender", "När varje video ska ut", kalender],
  planering: ["Planering", "Mål, att göra, anteckningar och texter", planering],
  konkurrenter: ["Konkurrenter", "Vad som gått bäst för andra kanaler", konkurrenter],
  framsteg: ["Framsteg", "Veckan som gått och dina troféer", framsteg],
  verktyg: ["Verktyg", "Kanalens namn, titelbyggare, genvägar och kostnader", verktyg],
  spanare: ["Spanare", "Ge Spanaren ett uppdrag eller en länk", spanare],
  logg: ["Logg", "Allt agenterna har gjort", logg],
  system: ["System", "Utseende, notiser, säkerhetskopia och kontakt", system],
  nytt: ["Nytt", "Allt som lagts till i panelen", nytt]});
const DOLDA = {ide: ["ideer", id => sidIde(id)], video: ["videor", id => sidVideo(id)], agent: ["agenter", id => sidAgent(id)], matt: ["statistik", u => sidMatt(u)], mer: ["mer", () => mer()], jamfor: ["ideer", ids => jamfor(ids)]};
const GENVAG = {o: "oversikt", i: "ideer", v: "videor", a: "agenter", s: "statistik", k: "kalender", p: "planering", l: "logg"};

let senast = "", sidnyckel = "", spelare = null;
function rita() {
  markeraAndringar();
  const hel = decodeURIComponent(location.hash.slice(1)) || vy.start || "oversikt", snitt = hel.indexOf("/"); let sida = snitt < 0 ? hel : hel.slice(0, snitt), arg = snitt < 0 ? undefined : hel.slice(snitt + 1);
  if (sida === "studio") sida = "oversikt";
  const sidor = SIDOR(), flik = DOLDA[sida]?.[0] || (sidor[sida] ? sida : "oversikt");
  for (const a of $("nav").children) { const h = a.getAttribute("href").slice(1), har = h === flik || (h === "mer" && !["oversikt", "ideer", "videor", "agenter"].includes(flik)); har ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); }
  const n = videor().filter(dinTur).length, ni = nyaIdeer().length;
  $("namn").textContent = P?.namn || "Pixelstudion";
  document.title = (n ? `(${n}) ` : "") + (sidor[flik]?.[0] || "Mer") + " · " + (P?.namn || "Pixelstudion");
  $("nStudio").hidden = !n; $("nStudio").textContent = n; $("nIdeer").hidden = !ni; $("nIdeer").textContent = ni;
  ritaLive(); ritaLage(); ritaByggen(sida === "ide" ? Number(arg) : 0);
  const bygg = DOLDA[sida]?.[1] || (sidor[sida] || sidor.oversikt)[2];
  // Bygg bara om sidan när något ändrats, och aldrig medan du skriver
  const nyckel = JSON.stringify([sida, arg, P && {...P, dator: null, agenter: P.agenter.map(a => ({...a, nu: a.nu && {...a.nu, sedan: 0, tyst: 0}}))},
    [...V.values()].map(v => [v.id, v._tid]), [...S.values()].map(v => [v.id, v._tid]), [...I.values()].map(v => [v.id, v._tid]), [...PAN.values()].map(v => [v.nyckel, v.updated_at]), vantar.map(a => a.id), LOGG[0]?.id, MATT.length, MATT.at(-1)?.matt, kvoter, hamtat, igang(), dagkey()]);
  const bytt = sidnyckel !== sida + "/" + arg;
  if (!bytt && nyckel === senast) return;
  const f = document.activeElement;
  if (!bytt && f && $("sida").contains(f) && (/TEXTAREA|SELECT/.test(f.tagName) || f.tagName === "INPUT" && f.type !== "checkbox")) return;
  const oppna = new Set(bytt ? [] : [...$("sida").querySelectorAll("details[open]")].map(d => d.dataset.id));
  senast = nyckel; sidnyckel = sida + "/" + arg; tips();
  const m = $("sida"); m.className = ""; m.replaceChildren(...[bygg(arg, m)].flat().filter(Boolean));
  for (const d of m.querySelectorAll("details")) if (oppna.has(d.dataset.id)) d.open = true;
  if (bytt) { scrollTo(0, 0); if (sida !== "agenter") tvAv(); }
}
addEventListener("hashchange", rita);
document.addEventListener("focusout", () => setTimeout(() => jag && rita(), 50));

function ritaLive() {
  $("live").className = "live" + (igang() ? "" : " av");
  const s = !hamtat ? "Hämtar" : igang() ? innerWidth < 600 ? `Igång, ${hur(dator())} sedan` : `Datorn är igång, ${hur(dator())} sedan` : "Datorn är inte igång";
  if ($("live").textContent !== s) $("live").replaceChildren(el("b", "", s));
}
// Klockan som tickar varje sekund. Element med data-fran visar hur länge sedan det var.
setInterval(() => { if (!jag || document.hidden) return; ritaLive(); for (const e of document.querySelectorAll("[data-fran-tid]")) e.textContent = hur((Date.now() - Number(e.dataset.franTid)) / 1000); }, 1000);
// En öppen flik hämtar själv en ny version av panelen, men aldrig mitt i en film, en ruta eller när du skriver. Utkast sparas ändå.
let nyversion = false;
async function kollaVersion() {
  if (!nyversion) try { const r = await fetch("index.html?" + Date.now(), {cache: "no-store"}), v = r.ok && (await r.text()).match(/bas\.js\?v=(\d+)/)?.[1]; nyversion = !!v && !!VERSION && Number(v) > Number(VERSION); } catch { return; }
  if (nyversion && !document.querySelector("dialog[open]") && !document.activeElement?.matches("input,textarea,select") && ![...document.querySelectorAll("video,audio")].some(x => !x.paused)) location.reload();
}
setInterval(kollaVersion, 120000); document.addEventListener("visibilitychange", () => { if (!document.hidden) kollaVersion(); });
const tickar = t => { const e = el("span", "", hur((Date.now() - t) / 1000)); e.dataset.franTid = t; return e; };

function ritaLage() {
  const ut = [];
  if (lasfel) ut.push(el("div", "not fel", "Kunde inte hämta: " + lasfel + ". Försöker igen om några sekunder."));
  if (hamtat && !igang()) {
    const b = el("div", "not", el("b", "", statusTid ? "Datorn har inte hört av sig på ett tag" : "Datorn har aldrig hört av sig"),
      el("span", "", statusTid ? `Senast ${nar(statusTid)}. Idéer, kalender, mål och anteckningar fungerar ändå.` : "Idéer, kalender, mål och anteckningar fungerar ändå."),
      veck("starta", "Så startar du agenterna", el("p", "txt", "Kör det här på datorn, i mappen clip-agency:"), el("code", "", "python -m agency panel")));
    if (vantar.length) b.append(el("span", "", `${vantar.length} knapptryck är sparade och görs när datorn startar.`));
    ut.push(b);
  } else if (hamtat && !P) ut.push(el("div", "not", el("b", "", "Datorn kör en äldre version"), el("span", "", "Hämta den nya koden och starta om:"), el("code", "", "git pull, pip install -r requirements.txt, python -m agency panel")));
  if (P?.pausad && igang()) ut.push(el("div", "not", el("b", "", "Du spelar"), el("span", "", "Grafikkortet är ditt. Manus och kommentarer fortsätter, och 8 bit-filmerna renderas i molnet. What if-filmerna renderas när du har spelat klart."), el("div", "rad", spelknapp())));
  if (P?.saknas?.length) ut.push(el("div", "not fel", el("b", "", "Videor kan inte byggas än"), el("span", "", "Det här saknas på datorn: " + P.saknas.join(", "))));
  const nyckel = JSON.stringify(ut.map(x => x.textContent)); const l = $("lage");
  if (l.dataset.k !== nyckel) { l.dataset.k = nyckel; l.replaceChildren(...ut); l.style.cssText = ut.length ? "display:grid;gap:12px;margin-bottom:24px" : ""; }
}

// Filmerna som görs just nu, överst på varje sida. Idéns egen sida har sin egen rad.
function ritaByggen(egen) {
  const l = forslag().filter(i => i.bygge?.status === "byggs" && !vilar(i) && i.id !== egen), k = JSON.stringify([l.map(i => [i.id, i.titel, i.bygge.text, i.bygge.andel]), P?.pausad]), b = $("byggen");
  if (b.dataset.k !== k) { b.dataset.k = k; b.hidden = !l.length; b.replaceChildren(...l.map(i => byggrad(i))); }
}

function mer() {
  const s = SIDOR();
  return el("section", "", el("h2", "", "Alla sidor"), el("div", "mer", Object.entries(s).filter(([id]) => !["oversikt", "ideer", "videor", "agenter"].includes(id)).map(([id, [namn, text]]) => lank("#" + id, "ruta", el("b", "", namn), el("span", "", text)))),
    el("div", "rad", knapp("Sök i allt", "", snabbsok), lank("klipp.html", "btn", "Gamla klippbyrån")));
}

// --- Snabbsök: Ctrl+K, snedstreck eller förstoringsglaset ----------------------------------------------------
function snabbsok() {
  if (document.querySelector("dialog")) return;
  const [l, f] = falt("input", "Sök efter en sida, idé, video, agent eller händelse", "", () => visa()), ut = el("div", "traff"); f.type = "search"; f.autocomplete = "off";
  const d = dialog("Sök", l, ut); let vald = 0, rader = [];
  const allt = [...Object.entries(SIDOR()).map(([id, [n, t]]) => [n, "Sida", "#" + id, t]),
    ["Ny egen idé", "Gör", () => { location.hash = "ideer"; setTimeout(nyIde, 60); }], ["Snabbval bland idéer", "Gör", () => { location.hash = "ideer"; setTimeout(snabbval, 60); }], ["Skriv ner något", "Gör", () => setTimeout(snabbny, 60)], ["Byt mellan ljust och mörkt", "Gör", bytTema], ["Uppdatera nu", "Gör", () => ladda()], ...utevideor().flatMap(o => o.l.filter(x => x.m).map(x => [o.titel, "Ute på " + PLATT[x.p], "#matt/" + encodeURIComponent(x.url)])),
    ...alla_forslag().map(i => [i.titel, i.kastad ? "I papperskorgen" : "Idé", "#ide/" + i.id, `${i.sv || ""} ${(i.etiketter || []).join(" ")} ${(i.scener || []).map(s => s.text).join(" ")}`]),
    ...videor().map(v => [v.titel, "Video", "#video/" + v.id, v.amne]), ...Object.keys(AGENTER).map(id => [NAMN(id), "Agent", "#agent/" + id, AGENTER[id][1]]),
    ...pan("namn", []).map(a => [a.namn, "Namnförslag", "#verktyg"]), ...pan("texter", []).map(a => [a.namn, "Text att kopiera", "#planering", a.text]), ...pan("anteckningar", []).map(a => [a.text.slice(0, 80), "Anteckning", "#planering", a.text]), ...pan("att_gora", []).map(a => [a.text, "Att göra", "#planering"]),
    ...LOGG.slice(0, 150).map(e => [e.text.slice(0, 90), "Logg, " + NAMN(e.agent), "#logg"])];
  const ga = r => { d.close(); typeof r[2] === "function" ? r[2]() : location.hash = r[2]; };
  const visa = () => { const q = sokbar(f.value).split(/\s+/).filter(Boolean); vald = 0;
    rader = allt.filter(r => q.every(o => sokbar(r[0] + " " + r[1] + " " + (r[3] || "")).includes(o))).sort((a, b) => q.length ? sokbar(b[0]).startsWith(q[0]) - sokbar(a[0]).startsWith(q[0]) : 0).slice(0, 12);
    ut.replaceChildren(...rader.map((r, i) => { const b = knapp("", i ? "" : "vald", () => ga(r)); b.append(el("span", "", r[0]), el("span", "sub", r[1])); return b; }), rader.length ? "" : el("p", "tom", "Inget hittades.")); };
  f.addEventListener("keydown", e => { if (e.key === "Enter" && rader[vald]) { e.preventDefault(); ga(rader[vald]); }
    if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); vald = (vald + (e.key === "ArrowDown" ? 1 : -1) + rader.length) % (rader.length || 1); [...ut.children].forEach((b, i) => b.classList.toggle("vald", i === vald)); ut.children[vald]?.scrollIntoView({block: "nearest"}); } });
  visa(); f.focus();
}
function hjalp() {
  dialog("Tangenter", el("table", "", [["Ctrl K eller /", "Sök i allt"], ["G och sedan O, I, V, A, S, K, P, L", "Översikt, Idéer, Videor, Agenter, Statistik, Kalender, Planering, Logg"], ["N", "Ny egen idé"], ["+", "Skriv ner något snabbt"], ["D", "Ljust eller mörkt"], ["J och K på en idé", "Nästa och förra idén"], ["?", "Den här listan"], ["Esc", "Stäng"]].map(([a, b]) => el("tr", "", el("td", "", el("kbd", "", a)), el("td", "", b)))));
}
const bytTema = () => { sattVy("tema", document.documentElement.dataset.tema === "mork" ? "ljus" : "mork"); tema(); temaKnapp(); senast = ""; rita(); };
const temaKnapp = () => { const m = document.documentElement.dataset.tema === "mork"; $("tema").replaceChildren(ikon(m ? "sol" : "mane")); $("tema").setAttribute("aria-label", m ? "Byt till ljust" : "Byt till mörkt"); };
let gTid = 0;
addEventListener("keydown", e => {
  if (!jag) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return snabbsok(); }
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT|VIDEO/.test(e.target.tagName) || document.querySelector("dialog")) return;
  const k = e.key.toLowerCase();
  if (Date.now() - gTid < 1200 && GENVAG[k]) { gTid = 0; location.hash = GENVAG[k]; }
  else if (k === "g") gTid = Date.now();
  else if (k === "/") { e.preventDefault(); snabbsok(); }
  else if (k === "?") hjalp();
  else if (k === "d") bytTema();
  else if (k === "+") { e.preventDefault(); snabbny(); }
  else if (k === "n") { e.preventDefault(); location.hash = "ideer"; setTimeout(nyIde, 60); }
  else if ((k === "j" || k === "k") && location.hash.startsWith("#ide/")) grannide(k === "j" ? 1 : -1);
  else if (k === "escape") tvAv();
});

// --- Vakten: notiser och ljud när agenterna blir klara eller behöver dig --------------------------------------
let vaktat = null;
function vakta() {
  if (!hamtat) return;
  const tur = videor().filter(dinTur).map(v => v.id + ":" + v.status + (v.fel ? ":fel" : "")), nu = {tur: new Set(tur), id: LOGG[0]?.id || 0};
  navigator.setAppBadge?.(tur.length).catch(() => {});
  if (vaktat) {
    for (const t of tur) if (!vaktat.tur.has(t)) { const v = V.get(parseInt(t)); sag(v.fel ? "Något stannade" : "Din tur", `${v.titel}: ${v.fel ? "stannade på ett fel" : DU[v.status]}`, "#video/" + v.id); }
    const klara = LOGG.filter(e => e.id > vaktat.id && e.kind === "klar"); if (klara.length && vy.ljud) pling([660, 880, 1320]);
  }
  vaktat = nu;
}
function sag(rubrik, text, href) {
  if (vy.ljud) pling([523, 659, 784, 1047]);
  if (!document.hidden) return rost(`${rubrik}. ${text}`);
  if (vy.notis && window.Notification?.permission === "granted") try { const n = new Notification(rubrik, {body: text, icon: "figurer/app-192.png", tag: href}); n.onclick = () => { focus(); location.hash = href; n.close(); }; } catch { /* mobilens webbläsare tillåter det inte */ }
}
let ljudkort = null;
function pling(toner) { try { ljudkort ||= new AudioContext(); const t = ljudkort.currentTime; toner.forEach((hz, i) => { const o = ljudkort.createOscillator(), g = ljudkort.createGain(); o.type = "square"; o.frequency.value = hz; g.gain.setValueAtTime(0.04, t + i * 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.12); o.connect(g).connect(ljudkort.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.13); }); } catch { /* inget ljud */ } }
