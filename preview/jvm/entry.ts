import { mountJvmApp } from "@/lib/jvm/jvmApp";
import { JVM_FLAG_URLS } from "@/lib/jvm/flags";
import { JVM_EDITIONS } from "@/lib/jvm/routes";
declare const __MARKUP__: string; declare const __CSS__: string;
const KEY = (window as any).__ehKey || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnZWd1YnJvaGNhcmFvY2Znam9nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMwMDQxMTYsImV4cCI6MjA4ODU4MDExNn0.VIZj80_DktkuIjCcS9uiygU1JNumavgLaIS2Q0Vtaao", FN = "https://vgegubrohcaraocfgjog.supabase.co/functions/v1/jvm-dev";
const post = (body: unknown) => fetch(FN, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + ((window as any).__ehToken || KEY), "content-type": "application/json" }, body: JSON.stringify(body) });
const readFile = async (name: string) => { const r = await post({ file: name }); if (!r.ok) throw new Error(name); return r.json(); };
const session = () => { try { return JSON.parse(localStorage.getItem("sb-vgegubrohcaraocfgjog-auth-token") || "null")?.access_token || null; } catch { return null; } };
(window as any).__ehJvmPreview = async () => {
  if (!document.querySelector(".jvm-app")) { alert("Öppna expectedhockey.se/jvm först och klicka sedan på bokmärket igen."); return; }
  document.getElementById("eh-jvm-preview")?.remove();
  (window as any).__ehToken = session();
  document.querySelectorAll(".jvm-app").forEach(el => ((el as HTMLElement).style.display = "none"));
  const old = document.querySelector(".jvm-app")!;
  const root = document.createElement("div"); root.className = "jvm-app"; root.id = "eh-jvm-preview"; old.parentNode!.insertBefore(root, old);
  const style = document.createElement("style"); style.textContent = __CSS__; document.head.appendChild(style);
  const [core, records, draftPicksByName] = await Promise.all([readFile("core"), readFile("records"), readFile("draft-picks")]);
  const data: any = { ...core, records, draftPicksByName, editions: {} };
  root.innerHTML = __MARKUP__;
  history.replaceState(null, "", "/jvm/2027/infor" + ((window as any).__ehTeam ? "?team=" + (window as any).__ehTeam : ""));
  mountJvmApp({ root, data, liveFetch: (path: string) => post({ live: path }), flagUrl: JVM_FLAG_URLS, lang: "sv",
    loadEdition: (year: string) => (JVM_EDITIONS as readonly string[]).includes(year) ? readFile("edition-" + year).then(e => { data.editions[year] = e; }) : Promise.resolve(),
    loadCards2027: () => readFile("cards-2027").catch(() => null), member: Boolean((window as any).__ehToken), admin: false });
  const tag = document.createElement("div"); tag.textContent = "FÖRHANDSVISNING – inte publicerad"; tag.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99999;background:#e0364b;color:#fff;font:700 13px system-ui;padding:8px 12px;border-radius:8px"; document.body.appendChild(tag);
  return "mounted";
};
