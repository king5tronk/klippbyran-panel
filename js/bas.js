"use strict";
// Grunden: hjälpfunktioner, inloggning och allt som hämtas från molnet
// Publika uppgifter. Allt skyddas av radskydd (RLS) i databasen: bara ditt konto (tabellen clip_owners) kan läsa och trycka.
const SUPABASE_URL = "https://vbcpdhmytmauhxkebxbp.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZiY3BkaG15dG1hdWh4a2VieGJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAyNDgxOTcsImV4cCI6MjA3NTgyNDE5N30.6FSsN-uyL0j-IpRSY-fzcgOVJ6GLDF1YkDL09qh320I";
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON, {auth: {storageKey: "klippbyran-panel"}});
const HINK = "clip-klipp";
const VERSION = document.currentScript?.src.split("?v=")[1] || "";   // höjs vid varje publicering

const $ = id => document.getElementById(id);
// el("p", "klass", "text", barn...)  Text läggs alltid in som text, aldrig som HTML.
const el = (tag, cls, ...barn) => { const e = document.createElement(tag); if (cls) e.className = cls;
  e.append(...barn.flat().filter(b => b !== null && b !== undefined && b !== false && b !== "")); return e; };
const knapp = (text, cls, fn) => { const b = el("button", cls, text); b.type = "button"; b.addEventListener("click", () => fn(b)); return b; };
const lank = (href, cls, ...barn) => { const a = el("a", cls, ...barn); a.href = href; return a; };
const falt = (tag, etikett, varde, vid) => { const f = el(tag); f.value = varde || ""; f.addEventListener("input", () => vid(f.value)); return [el("label", "", etikett, f), f]; };

const AGENTER = {
  orkestrator: ["gubbar/orkestrator", "Håller ordning på vems tur det är och hämtar dina knapptryck."],
  konkurrentspanare: ["gubbar/spanare", "Letar upp sanna händelser åt dig, och läser konton du länkar till."],
  manusförfattare: ["gubbar/manusforfattare", "Söker källor, skriver manuset scen för scen och låter en granskare leta fel i det. Tar ofta 10 till 20 minuter."],
  bildmakare: ["gubbar/bildmakare", "Planerar den första bilden till den bästa idén varje dag, så att kroken syns direkt."],
  animatör: ["gubbar/animator", "Bygger filmen i 3D, scen för scen, och lägger på texter, ljud och låten."],
  videogranskare: ["gubbar/granskare", "Läser alla idéer varje dag, väljer topp 10 och skickar tillbaka svaga manus. Tittar också igenom filmerna."],
  publicerare: ["gubbar/publicerare", "Skickar filmen och texterna till Buffer när du har tryckt Godkänn och lägg ut."],
  videoanalytiker: ["gubbar/analytiker", "Hämtar visningar och följare från dina konton en gång i timmen."],
  tittaranalytiker: ["gubbar/tittaranalytiker", "Räknar ut hur länge folk tittar på varje film, var de slutar och vad nästa film kan göra bättre."]};
const STDNAMN = {orkestrator: "Orkestrator", konkurrentspanare: "Spanare", manusförfattare: "Manusförfattare", bildmakare: "Bildmakare", animatör: "Animatör",
  videogranskare: "Granskare", publicerare: "Publicerare", videoanalytiker: "Analytiker", tittaranalytiker: "Tittaranalytiker"};
const STEG = ["manus", "bildprompter", "väntar på bilder", "godkänn bilder", "animeras", "granskas", "godkänn video", "texter", "lägg upp", "publicerad"];
const DU = {"väntar på bilder": "Gör bilderna i Gemini", "godkänn bilder": "Godkänn bilderna", "godkänn video": "Titta och godkänn videon", "lägg upp": "Lägg upp videon"};
const GOR = {manus: "Manuset skrivs", bildprompter: "Bildprompterna skrivs", animeras: "Animeras", granskas: "Granskas", texter: "Texterna skrivs", publicerad: "Publicerad", arkiverad: "Arkiverad"};
const PLATT = {youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok"};
const LADDA_UPP = {youtube: "https://www.youtube.com/upload", instagram: "https://www.instagram.com/", tiktok: "https://www.tiktok.com/upload"};

let jag = null, klocka = null, P = null, statusTid = null, kvoter = [], hamtat = false, lasfel = "";
let vantar = [];                       // knapptryck som datorn inte hämtat än
const V = new Map(), S = new Map(), I = new Map(), PAN = new Map();    // videor, spaningar, videoförslag och dina egna saker (clip_panel)
let LOGG = [], MATT = [], mattHamtat = 0, senasteSynk = 0, svarstid = 0, direkt = false, synkar = 0, matfel = {};

// --- utkast: det du skriver ligger kvar även om du byter sida eller stänger fliken ---
const utkast = (() => { try { return JSON.parse(localStorage.getItem("pixel-utkast") || "{}"); } catch { return {}; } })();
const sparaUtkast = () => { try { localStorage.setItem("pixel-utkast", JSON.stringify(utkast)); } catch { /* fullt eller avstängt */ } };
const U = (n, v) => { if (v === undefined) return utkast[n]; if (v === null || v === "") delete utkast[n]; else utkast[n] = v; sparaUtkast(); };
const rensa = prefix => { for (const k of Object.keys(utkast)) if (k.startsWith(prefix)) delete utkast[k]; sparaUtkast(); };

const tid = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const hur = s => s < 60 ? `${Math.max(0, Math.round(s))} s` : s < 3600 ? `${Math.round(s / 60)} min` : s < 86400 ? `${Math.round(s / 3600)} tim` : `${Math.round(s / 86400)} dagar`;
const nar = t => { const d = new Date(t), idag = d.toDateString() === new Date().toDateString();
  return d.toLocaleString("sv-SE", idag ? {hour: "2-digit", minute: "2-digit"} : {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}); };
const tal = n => Number(n || 0).toLocaleString("sv-SE");
const kort = n => n == null ? "–" : Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString("sv-SE", {maximumFractionDigits: 1}) + " milj" : Math.abs(n) >= 1e5 ? Math.round(n / 1e3) + " tusen" : tal(Math.round(n));
const dagkey = (d = new Date()) => { d = new Date(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const dagtext = k => new Date(k + "T12:00").toLocaleDateString("sv-SE", {weekday: "long", day: "numeric", month: "long"});
const dagarTill = k => Math.round((new Date(k + "T12:00") - new Date(dagkey() + "T12:00")) / 864e5);
const omDagar = n => n === 0 ? "i dag" : n === 1 ? "i morgon" : n === -1 ? "i går" : n > 0 ? `om ${n} dagar` : `för ${-n} dagar sedan`;
const nyttId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const stor1 = t => t ? t[0].toUpperCase() + t.slice(1) : "";
// Inställningar som gäller just den här mobilen eller datorn
const vy = (() => { try { return JSON.parse(localStorage.getItem("pixel-vy") || "{}"); } catch { return {}; } })();
const sattVy = (k, v) => { vy[k] = v; try { localStorage.setItem("pixel-vy", JSON.stringify(vy)); } catch { /* avstängt */ } };
function tema() { const r = document.documentElement, m = vy.tema === "mork" || ((vy.tema || "auto") === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  r.dataset.tema = m ? "mork" : "ljus"; r.dataset.text = vy.stor ? "stor" : ""; r.dataset.tat = vy.tat ? "ja" : ""; r.dataset.lugn = vy.lugn ? "ja" : "";
  document.querySelector("meta[name=theme-color]").content = m ? "#11161b" : "#e6ecee"; }
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", tema); tema();

async function start() {
  const {data} = await sb.auth.getSession();
  jag = data.session?.user || null;
  $("login").hidden = !!jag; $("app").hidden = !jag; clearInterval(klocka);
  if (jag) { minns(jag.id); rita(); await ladda(); lyssna(); klocka = setInterval(() => { if (!document.hidden && Date.now() - senasteSynk > (direkt && hort ? 20000 : 4500)) ladda(); }, 5000); }
}
$("login").addEventListener("submit", async e => {
  e.preventDefault(); $("loginFel").textContent = ""; $("loginBtn").disabled = true;
  const {error} = await sb.auth.signInWithPassword({email: $("email").value.trim(), password: $("pw").value});
  $("loginBtn").disabled = false;
  if (error) { $("loginFel").textContent = /invalid/i.test(error.message) ? "Fel e-post eller lösenord." : "Kunde inte logga in: " + error.message; return; }
  $("pw").value = ""; start();
});

async function synka(tabell, karta) {     // hämtar bara rader som ändrats
  const {data, error} = await sb.from(tabell).select("id,updated_at"); if (error) throw error;
  const finns = new Set(data.map(r => r.id));
  for (const id of karta.keys()) if (!finns.has(id)) karta.delete(id);
  const nya = data.filter(r => karta.get(r.id)?._tid !== r.updated_at).map(r => r.id);
  if (!nya.length) return;
  const svar = await sb.from(tabell).select("*").in("id", nya); if (svar.error) throw svar.error;
  for (const r of svar.data) karta.set(r.id, {...r.data, id: r.id, beslut: r.beslut, kommentar: r.kommentar,
    ...(tabell === "clip_forslag" ? {kastad: r.kastad, stjarna: r.stjarna, ordning: r.ordning, etiketter: r.etiketter || [], egen: r.egen, skapad: r.skapad} : {}), _tid: r.updated_at});
}
// Det senaste sparas på enheten, så att sidan syns direkt nästa gång. Töms när du loggar ut.
function minns(id) {
  if (hamtat) return; try { const m = JSON.parse(localStorage.getItem("pixel-minne") || "null"); if (m?.id !== id || m.version !== VERSION) return;
    for (const [k, l] of [[V, m.V], [S, m.S], [I, m.I]]) for (const r of l) k.set(r.id, r); for (const r of m.PAN) PAN.set(r.nyckel, r); LOGG = m.LOGG; MATT = m.MATT; P = m.P; statusTid = m.statusTid; hamtat = true; } catch { /* trasigt eller avstängt */ }
}
let minnesTid = 0;
function sparaMinne() { if (Date.now() - minnesTid < 30000) return; minnesTid = Date.now(); try { localStorage.setItem("pixel-minne", JSON.stringify({id: jag.id, version: VERSION, V: [...V.values()], S: [...S.values()], I: [...I.values()], PAN: [...PAN.values()], LOGG: LOGG.slice(0, 80), MATT: MATT.slice(-600), P, statusTid})); } catch { try { localStorage.removeItem("pixel-minne"); } catch { /* fullt */ } } }
let laddar = false;
async function ladda() {
  if (laddar) return void (synkar = 1); laddar = true; const t0 = performance.now();
  try {
    const [st, akt, ev] = await Promise.all([
      sb.from("clip_status").select("updated_at,pixel:data->pixel,kvoter:data->kvoter,matfel:data->matfel").eq("id", 1).maybeSingle(),
      sb.from("clip_actions").select("id,data,created_at").eq("action", "pixel").order("id"),
      sb.from("clip_events").select("*").in("agent", Object.keys(AGENTER)).order("id", {ascending: false}).limit(400),
      synka("clip_videor", V), synka("clip_spaningar", S), synka("clip_forslag", I), synkaPanel(), synkaMatt()]);
    for (const r of [st, akt, ev]) if (r.error) throw r.error;
    P = st.data?.pixel || null; if (P?.agenter) P.agenter = P.agenter.map(a => { const l = [a.nu, ...(a.fler || [])].filter(j => j && !/(^|: )Pausad/.test(j.text || "")); return {...a, nu: l[0] || null, fler: l.slice(1)}; });   // en pausad film är inget arbete
    statusTid = st.data ? Date.parse(st.data.updated_at) : null; kvoter = st.data?.kvoter || []; matfel = st.data?.matfel || {};
    vantar = akt.data; LOGG = ev.data; hamtat = true; lasfel = ""; senasteSynk = Date.now(); svarstid = Math.round(performance.now() - t0);
  } catch (e) { lasfel = e.message || String(e); }
  laddar = false; if (!jag) return; if (!lasfel) sparaMinne(); rita(); vakta(); if (!lasfel) kollaTrofeer();
  if (synkar) { synkar = 0; setTimeout(ladda, 300); }
}
async function synkaPanel() {
  const {data, error} = await sb.from("clip_panel").select("nyckel,data,updated_at"); if (error) throw error;
  PAN.clear(); for (const r of data) PAN.set(r.nyckel, r);
}
async function synkaMatt(nu) {            // historiken hämtas var femte minut, eller direkt när datorn skrivit något nytt
  if (!nu && Date.now() - mattHamtat < 300e3) return;
  const {data, error} = await sb.rpc("clip_matt_serie"); if (error) return;
  MATT = (data || []).map(m => ({...m, t: Date.parse(m.matt)})); mattHamtat = Date.now();
}
// Direktkontakt: molnet säger till när något ändras, så att sidan inte behöver fråga hela tiden
let kanal = null, studs = null, hort = false;      // hort: molnet har verkligen sagt till minst en gång
sb.auth.onAuthStateChange?.((h, s) => { if (s?.access_token) sb.realtime?.setAuth(s.access_token); });
async function lyssna() {
  if (kanal || !sb.channel) return;
  const {data} = await sb.auth.getSession(); if (kanal || !data.session) return; if (data.session.access_token) sb.realtime?.setAuth(data.session.access_token);   // annars lyssnar vi utan att vara inloggade
  kanal = sb.channel("pixelstudion");
  for (const table of ["clip_status", "clip_events", "clip_videor", "clip_spaningar", "clip_forslag", "clip_panel", "clip_matningar"])
    kanal.on("postgres_changes", {event: "*", schema: "public", table}, () => { hort = true; if (table === "clip_matningar") mattHamtat = 0; clearTimeout(studs); studs = setTimeout(() => { if (!document.hidden || vy.notis) ladda(); }, 250); });
  kanal.subscribe(s => { direkt = s === "SUBSCRIBED"; ritaLive(); });
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && jag) ladda(); });

// Dina egna saker: mål, kalender, att göra och anteckningar. Läser alltid den senaste versionen först, så att mobil och dator inte skriver över varandra.
const pan = (nyckel, std) => PAN.get(nyckel)?.data ?? std;
async function andraPan(nyckel, std, fn, btn) {
  const {data, error} = await sb.from("clip_panel").select("data").eq("nyckel", nyckel).maybeSingle();
  const nytt = error ? null : fn(structuredClone(data?.data ?? std));
  const svar = error ? {error} : await sb.from("clip_panel").upsert({nyckel, data: nytt});
  if (svar.error) { btn ? visaFel(btn, "Gick inte att spara: " + svar.error.message) : rost("Gick inte att spara: " + svar.error.message); return false; }
  document.activeElement?.blur?.(); await ladda(); return true;
}

// Ett knapptryck: sparas i molnet och görs av datorn vid nästa synk.
async function skicka(data, btn) {
  if (btn) btn.disabled = true;
  const {error} = await sb.from("clip_actions").insert({action: "pixel", data});
  if (error) { if (btn) { btn.disabled = false; visaFel(btn, "Gick inte att spara: " + error.message); } return false; }
  document.activeElement?.blur?.(); await ladda(); return true;
}
function visaFel(btn, text) { const gammal = btn.parentElement?.parentElement?.querySelector(".skickafel"); gammal?.remove();
  const f = el("p", "anm skickafel", text); f.setAttribute("role", "alert"); btn.parentElement.after(f); }
const iKo = (...vad) => f => vad.includes(f.data?.vad);
const videoKo = id => vantar.filter(a => a.data?.video === id);

const lankar = {};
function signera(nyckel) {
  const s = lankar[nyckel]; if (s && Date.now() - s.t < 5 * 3600e3) return s.p;
  const p = sb.storage.from(HINK).createSignedUrl(nyckel, 6 * 3600).then(({data}) => { if (!data) delete lankar[nyckel]; return data?.signedUrl || ""; });
  lankar[nyckel] = {t: Date.now(), p}; return p;
}
const bild = (nyckel, cls, alt) => { const i = el("img", cls); i.alt = alt || ""; if (nyckel) signera(nyckel).then(u => { if (u) i.src = u; }); return i; };
async function kopiera(text, btn) { const var_ = btn.textContent;
  try { await navigator.clipboard.writeText(text); btn.textContent = "Kopierat"; setTimeout(() => { btn.textContent = var_; }, 1800); }
  catch { visaFel(btn, "Webbläsaren tillät inte kopiering. Markera texten och kopiera för hand."); } }


// --- små byggklossar ---------------------------------------------------------------------------------
const IKON = {sok: "M10 3a7 7 0 1 0 4.4 12.4l5 5 1.4-1.4-5-5A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z", mane: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z",
  sol: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5.4 5.4 4l2.8 2.8-1.4 1.4zM15.8 17.2l1.4-1.4L20 18.6 18.6 20zM4 18.6l2.8-2.8 1.4 1.4L5.4 20zM15.8 6.8 18.6 4 20 5.4l-2.8 2.8z",
  stjarna: "M12 2l3 7 7.5.6-5.7 4.9 1.8 7.3L12 17.8 5.4 21.8l1.8-7.3L1.500 9.600 9 9z"};
const ikon = n => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", IKON[n]); p.setAttribute("fill", "currentColor"); s.append(p); return s; };
const om = () => { senast = ""; if ($("sida").contains(document.activeElement)) document.activeElement.blur(); rita(); };
const saker = (text, cls, fn) => knapp(text, cls, b => { if (b.dataset.saker) return fn(b); b.dataset.saker = 1; b.textContent = "Tryck igen för att " + text[0].toLowerCase() + text.slice(1); setTimeout(() => { if (b.isConnected) { delete b.dataset.saker; b.textContent = text; } }, 5000); });
const piller = (val, nu, fn, namn) => { const d = el("div", "piller", val.map(([id, text]) => { const b = knapp(text, "", () => fn(id)); b.setAttribute("aria-pressed", id === nu); return b; })); d.setAttribute("role", "group"); d.setAttribute("aria-label", namn); return d; };
const valj = (etikett, val, nu, fn) => { const s = el("select", "", val.map(([id, text]) => { const o = el("option", "", text); o.value = id; return o; })); s.value = nu; s.addEventListener("change", () => fn(s.value)); return el("label", "", etikett, s); };
const ruta = (href, tal_, text, extra, cls) => (href ? lank(href, "ruta " + (cls || ""), el("span", "", text), el("b", "", tal_), extra ? el("span", "", extra) : "") : el("div", "ruta " + (cls || ""), el("span", "", text), el("b", "", tal_), extra ? el("span", "", extra) : ""));
const veck = (id, rubrik, ...inneh) => { const d = el("details", "", el("summary", "", rubrik), ...inneh); d.dataset.id = id; return d; };
const tomt = t => el("div", "box", el("p", "sub txt", t));
function rost(text, angra) {
  const d = el("div", "", el("span", "", text)); d.setAttribute("role", "status"); const bort = () => d.remove();
  if (angra) d.append(knapp("Ångra", "", () => { bort(); angra(); }));
  d.append(knapp("✕", "stang", bort)); d.lastChild.setAttribute("aria-label", "Stäng"); $("rost").replaceChildren(d); setTimeout(bort, angra ? 9000 : 4500);
}
function dialog(rubrik, ...inneh) {
  const d = el("dialog"), x = knapp("Stäng", "", () => d.close()); d.setAttribute("aria-label", rubrik); d.append(el("div", "dtopp", el("h2", "", rubrik), x), ...inneh);
  d.addEventListener("close", () => { d.remove(); d.vidStang?.(); }); d.addEventListener("click", e => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); return d;
}
function ladda_text(namn, text, typ = "text/plain") { const a = lank(URL.createObjectURL(new Blob(["\ufeff" + text], {type: typ + ";charset=utf-8"}))); a.download = namn; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
const csv = rader => rader.map(r => r.map(c => { let t = String(c ?? ""); if (/^[=+\-@]/.test(t) && isNaN(Number(t))) t = "'" + t; return /[";\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; }).join(";")).join("\r\n");
const sokbar = t => (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// --- diagram ---------------------------------------------------------------------------------------------
const FARG = {youtube: "var(--s1)", instagram: "var(--s2)", tiktok: "var(--s3)"};
function tips(e, text) { const t = $("tips"); if (!text) return void (t.hidden = true); t.textContent = text; t.hidden = false;
  const r = t.getBoundingClientRect(); t.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, e.clientX - r.width / 2)) + "px"; t.style.top = Math.max(8, e.clientY - r.height - 16) + "px"; }
const medTips = (e, text) => { e.addEventListener("pointermove", x => tips(x, text)); e.addEventListener("pointerdown", x => tips(x, text)); e.addEventListener("pointerleave", () => tips()); return e; };
const S_ = (tag, a, text) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; return e; };
// serier: [{namn, farg, punkter: [[tid, värde], ...]}]
function linje(serier, {hojd = 220, format = kort, namn = "Diagram", franNoll = false} = {}) {
  const w = el("div"), alla = serier.flatMap(s => s.punkter); if (new Set(alla.map(p => p[0])).size < 2) return el("p", "sub", "Det behövs minst två mätningar för att rita en kurva.");
  const rit = () => { const B = Math.max(260, w.clientWidth), H = hojd, vm = 8, hm = serier.length > 1 ? 76 : 54, t0 = Math.min(...alla.map(p => p[0])), t1 = Math.max(...alla.map(p => p[0]));
    let v0 = franNoll ? 0 : Math.min(...alla.map(p => p[1])), v1 = Math.max(...alla.map(p => p[1])); if (v1 === v0) { v1 += 1; v0 = Math.max(0, v0 - 1); }
    const steg = [1, 2, 5, 10].map(x => x * 10 ** Math.floor(Math.log10((v1 - v0) / 3))).find(x => (v1 - v0) / x <= 4), x = t => vm + (t - t0) / (t1 - t0 || 1) * (B - vm - hm), y = v => H - 24 - (v - v0) / (v1 - v0) * (H - 40);
    const s = S_("svg", {class: "dia", viewBox: `0 0 ${B} ${H}`, height: H, role: "img", "aria-label": namn});
    for (let v = Math.ceil(v0 / steg) * steg; v <= v1; v += steg) if (Number.isInteger(v) || steg < 1) s.append(S_("line", {class: "rut", x1: vm, x2: B - hm, y1: y(v), y2: y(v)}), S_("text", {x: vm, y: y(v) - 4}, format(v)));
    const kortTid = t1 - t0 < 2 * 864e5, tt = t => new Date(t).toLocaleString("sv-SE", kortTid ? {hour: "2-digit", minute: "2-digit"} : {day: "numeric", month: "short"});
    s.append(S_("text", {x: vm, y: H - 6}, tt(t0)), S_("text", {x: B - hm, y: H - 6, "text-anchor": "end"}, tt(t1)));
    const slut = [];
    for (const r of serier) { if (!r.punkter.length) continue; const sist = r.punkter.at(-1);
      s.append(S_("path", {d: r.punkter.map((p, i) => (i ? "L" : "M") + x(p[0]).toFixed(1) + " " + y(p[1]).toFixed(1)).join(""), fill: "none", stroke: r.farg, "stroke-width": 2, "stroke-linejoin": "round"}), S_("circle", {cx: x(sist[0]), cy: y(sist[1]), r: 4, fill: r.farg, stroke: "var(--card)", "stroke-width": 2}));
      slut.push([y(sist[1]), x(sist[0]), serier.length > 1 ? r.namn : format(sist[1])]); }
    slut.sort((a, b) => a[0] - b[0]).forEach((e, i) => { if (i && e[0] - slut[i - 1][0] < 14) e[0] = slut[i - 1][0] + 14; s.append(S_("text", {class: "etk", x: e[1] + 8, y: e[0] + 4}, e[2])); });
    const har = S_("line", {class: "rut", y1: 8, y2: H - 24, x1: 0, x2: 0, visibility: "hidden"}); s.append(har);
    const visa = e => { const q = s.getBoundingClientRect(), t = t0 + ((e.clientX - q.left) * B / q.width - vm) / (B - vm - hm) * (t1 - t0); let b = alla[0][0]; for (const p of alla) if (Math.abs(p[0] - t) < Math.abs(b - t)) b = p[0];
      har.setAttribute("visibility", "visible"); har.setAttribute("x1", x(b)); har.setAttribute("x2", x(b)); tips(e, nar(b) + "\n" + serier.map(r => { const p = r.punkter.filter(p => p[0] <= b).at(-1); return p ? `${r.namn}: ${tal(p[1])}` : ""; }).filter(Boolean).join("\n")); };
    s.addEventListener("pointermove", visa); s.addEventListener("pointerdown", visa); s.addEventListener("pointerleave", () => { tips(); har.setAttribute("visibility", "hidden"); });
    w.replaceChildren(s); };
  let b0 = 0; new ResizeObserver(() => { if (w.clientWidth && w.clientWidth !== b0) { b0 = w.clientWidth; rit(); } }).observe(w);
  w.style.minHeight = hojd + "px";
  return el("div", "", serier.length > 1 ? el("div", "forkl", serier.map(r => { const i = el("i"); i.style.background = r.farg; return el("span", "", i, r.namn); })) : "", w);
}
// rader: [{namn, v, text, href, vi}]
const staplar = (rader, format = tal) => { const m = Math.max(1, ...rader.map(r => r.v)); return el("div", "stapel", rader.map(r => { const i = el("i", r.vi ? "vi" : ""); i.style.width = r.v / m * 100 + "%";
  const barn = [el("span", "r", el("span", "", r.namn), el("b", "", format(r.v))), el("span", "b", i)]; const n = r.href ? lank(r.href, "", barn) : el("div", "", barn); if (/^https/.test(r.href || "")) { n.target = "_blank"; n.rel = "noopener"; } return r.text ? medTips(n, r.text) : n; })); };
const kolumner = (varden, texter, {liten, under, alla} = {}) => { const m = Math.max(1, ...varden.map(v => v || 0)), k = el("div", "kol" + (liten ? " liten" : ""), varden.map((v, i) => { const x = el("i", v ? "" : "noll"); x.style.height = (v || 0) / m * 100 + "%"; return medTips(x, texter[i]); }));
  k.setAttribute("role", "img"); k.setAttribute("aria-label", texter.join(", ")); return under ? el("div", "", k, el("div", "kolt" + (alla ? " alla" : ""), under.map(u => el("span", "", u)))) : k; };
// Tabell där man trycker på rubriken för att sortera. kol: [{namn, v: rad => värde, visa: rad => nod, t: högerställd}]
function tabell(rader, kol, {nyckel, max = 30} = {}) {
  const w = el("div"); let alla = false; const [sk, sr] = vy["t:" + nyckel] || [kol.findIndex(k => k.t), -1];
  let k = sk, r = sr; const rit = () => { const f = kol[k]?.v, s = f ? [...rader].sort((a, b) => { const x = f(a), y = f(b); return x == null ? 1 : y == null ? -1 : (typeof x === "string" ? x.localeCompare(y, "sv") : x - y) * r; }) : rader;
    w.replaceChildren(el("div", "tabell", el("table", "", el("tr", "", kol.map((c, i) => { const h = el("th", c.t ? "t" : "", knapp(c.namn + (i === k ? (r > 0 ? " ▲" : " ▼") : ""), "", () => { r = i === k ? -r : c.t ? -1 : 1; k = i; sattVy("t:" + nyckel, [k, r]); rit(); })); h.setAttribute("aria-sort", i === k ? (r > 0 ? "ascending" : "descending") : "none"); return h; })),
      s.slice(0, alla ? undefined : max).map(x => el("tr", "", kol.map(c => el("td", c.t ? "t" : "", c.visa ? c.visa(x) : c.v(x) == null ? "–" : typeof c.v(x) === "number" ? tal(c.v(x)) : c.v(x))))))),
      s.length > max && !alla ? knapp(`Visa alla ${s.length}`, "", () => { alla = true; rit(); }) : ""); };
  rit(); return w;
}
