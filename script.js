const $ = (id) => document.getElementById(id);
let baseUrl = "";
let accessToken = "";
let refreshTimer = null;

function setMessage(text, good=false) {
  $("message").textContent = text;
  $("message").style.color = good ? "#16865d" : "#9aa5b4";
}
function setConnected(connected) {
  $("connectionText").textContent = connected ? "Connecté" : "Non connecté";
  $("connectionPill").style.color = connected ? "#16865d" : "#69788e";
  $("connectionPill").querySelector(".dot").style.background = connected ? "#20ad75" : "#aab4c2";
}
async function api(path, options={}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "Authorization": `Bearer ${accessToken}`, "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || `Erreur HTTP ${response.status}`);
  return data;
}
async function refreshStatus() {
  const data = await api("/api/status");
  $("cpu").textContent = `${data.cpu_percent}%`;
  $("cpuBar").style.width = `${data.cpu_percent}%`;
  $("ram").textContent = `${data.ram_percent}%`;
  $("ramBar").style.width = `${data.ram_percent}%`;
  $("hostname").textContent = data.hostname;
  $("platform").textContent = `${data.platform} · ${data.architecture}`;
}
$("connectBtn").addEventListener("click", async () => {
  const url = $("serverUrl").value.trim().replace(/\/+$/, "");
  const token = $("token").value.trim();
  if (!url || !token) return setMessage("Saisissez l'adresse HTTPS et la clé d'accès.");
  if (!url.startsWith("https://")) return setMessage("Utilisez une adresse HTTPS sécurisée.");
  baseUrl = url; accessToken = token;
  try {
    await refreshStatus();
    setConnected(true); setMessage("Connexion sécurisée établie.", true);
    clearInterval(refreshTimer);
    refreshTimer = setInterval(() => refreshStatus().catch(() => { setConnected(false); setMessage("Connexion interrompue."); clearInterval(refreshTimer); }), 5000);
  } catch (error) {
    setConnected(false); setMessage(`Connexion impossible : ${error.message}`);
  }
});
$("disconnectBtn").addEventListener("click", () => {
  clearInterval(refreshTimer); baseUrl = ""; accessToken = "";
  $("cpu").textContent = $("ram").textContent = $("hostname").textContent = "—";
  $("cpuBar").style.width = $("ramBar").style.width = "0%";
  $("platform").textContent = "En attente de connexion";
  setConnected(false); setMessage("Déconnecté. La clé reste uniquement dans cette page jusqu'à sa fermeture.");
});
document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", async () => {
  const action = button.dataset.action;
  if (!baseUrl) return setMessage("Connectez d'abord votre ordinateur.");
  const labels = {lock:"verrouiller la session",restart:"redémarrer le PC",shutdown:"éteindre le PC"};
  if (!window.confirm(`Voulez-vous vraiment ${labels[action]} ?`)) return;
  try {
    await api("/api/power", { method:"POST", body:JSON.stringify({action}) });
    setMessage("Commande envoyée.", true);
  } catch (error) { setMessage(`Action refusée : ${error.message}`); }
}));
setConnected(false);
