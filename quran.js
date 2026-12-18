const API = "https://api.quran.com/api/v4";

const tracksContainer = document.getElementById("tracksContainer");
const searchInput = document.getElementById("searchInput");
const reciterSelect = document.getElementById("reciterSelect");
const sortBtn = document.getElementById("sortBtn");
const randomBtn = document.getElementById("randomBtn");
const statusMessage = document.getElementById("statusMessage");
const trackCount = document.getElementById("trackCount");
const highlight = document.getElementById("highlight");
const emptyState = document.getElementById("emptyState");

let chapters = [];
let reciters = [];
let displayedChapters = [];
let sortedDescending = false;

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Erreur HTTP : ${response.status}`);
  return response.json();
}

async function loadChapters() {
  const data = await fetchJSON(`${API}/chapters?language=fr`);
  return data.chapters || [];
}

async function loadReciters() {
  const data = await fetchJSON(`${API}/resources/recitations?language=fr`);
  return data.recitations || data.reciters || [];
}

function getReciterName(reciter) {
  return reciter.reciter_name || reciter.name || reciter.translated_name?.name || `Récitant ${reciter.id}`;
}

function populateReciters(items) {
  reciterSelect.innerHTML = "";
  items.forEach(reciter => {
    const option = document.createElement("option");
    option.value = reciter.id;
    option.textContent = getReciterName(reciter);
    reciterSelect.appendChild(option);
  });
}

function renderTracks(items) {
  tracksContainer.innerHTML = "";
  displayedChapters = items;

  items.forEach(chapter => {
    const card = document.createElement("article");
    card.className = "track-card";

    const top = document.createElement("div");
    top.className = "track-top";

    const number = document.createElement("span");
    number.className = "track-number";
    number.textContent = String(chapter.id).padStart(3, "0");

    const names = document.createElement("div");
    names.className = "track-names";
    const title = document.createElement("h3");
    title.textContent = chapter.name_simple || chapter.name_arabic || `Sourate ${chapter.id}`;
    const subtitle = document.createElement("p");
    subtitle.textContent = chapter.revelation_place
      ? `${chapter.revelation_place === "makkah" ? "Mecquoise" : "Médinoise"} · Sourate ${chapter.id}`
      : `Sourate ${chapter.id}`;
    names.append(title, subtitle);

    const arabic = document.createElement("span");
    arabic.className = "arabic-name";
    arabic.textContent = chapter.name_arabic || "";

    top.append(number, names, arabic);

    const bottom = document.createElement("div");
    bottom.className = "track-bottom";
    const verses = document.createElement("span");
    verses.className = "verse-label";
    verses.textContent = `${chapter.verses_count} versets`;
    const listen = document.createElement("button");
    listen.className = "listen-btn";
    listen.type = "button";
    listen.textContent = "♫ Écouter";
    listen.addEventListener("click", () => loadAudioForCard(chapter, card, listen));
    bottom.append(verses, listen);

    card.append(top, bottom);
    tracksContainer.appendChild(card);
  });

  trackCount.textContent = `${items.length} résultat${items.length > 1 ? "s" : ""}`;
  emptyState.classList.toggle("hidden", items.length !== 0);
}

async function loadAudioForCard(chapter, card, button) {
  const reciterId = reciterSelect.value;
  if (!reciterId) {
    showAudioMessage(card, "Veuillez d’abord choisir un récitant.");
    return;
  }

  let area = card.querySelector(".audio-area");
  if (!area) {
    area = document.createElement("div");
    area.className = "audio-area";
    card.appendChild(area);
  }
  area.innerHTML = '<p class="audio-message">Chargement de la récitation...</p>';
  button.disabled = true;
  button.textContent = "Chargement...";

  try {
    const data = await fetchJSON(`${API}/chapter_recitations/${reciterId}/${chapter.id}`);
    const audioFile = data.audio_file || data;
    const audioUrl = audioFile.audio_url || audioFile.url;
    if (!audioUrl) throw new Error("Aucun fichier audio disponible pour cette sourate.");

    area.innerHTML = "";
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = audioUrl;
    audio.setAttribute("aria-label", `Récitation de ${chapter.name_simple}`);
    area.appendChild(audio);
    audio.play().catch(() => {});
    button.textContent = "♫ Réécouter";
  } catch (error) {
    area.innerHTML = "";
    const message = document.createElement("p");
    message.className = "audio-message";
    message.textContent = error.message || "Impossible de charger l'audio.";
    area.appendChild(message);
    button.textContent = "Réessayer";
  } finally {
    button.disabled = false;
  }
}

function showAudioMessage(card, messageText) {
  let area = card.querySelector(".audio-area");
  if (!area) {
    area = document.createElement("div");
    area.className = "audio-area";
    card.appendChild(area);
  }
  area.textContent = messageText;
  area.className = "audio-area audio-message";
}

function updateResults() {
  const keyword = searchInput.value.trim().toLocaleLowerCase("fr");
  let result = chapters.filter(chapter =>
    (chapter.name_simple || "").toLocaleLowerCase("fr").includes(keyword) ||
    (chapter.name_arabic || "").includes(keyword) ||
    String(chapter.id) === keyword
  );

  if (sortedDescending) {
    result = [...result].sort((a, b) => b.verses_count - a.verses_count);
  }
  renderTracks(result);
}

searchInput.addEventListener("input", updateResults);

sortBtn.addEventListener("click", () => {
  sortedDescending = !sortedDescending;
  sortBtn.innerHTML = sortedDescending ? "↕ Moins de versets" : "↕ Plus de versets";
  updateResults();
});

randomBtn.addEventListener("click", () => {
  if (!chapters.length) return;
  const randomChapter = chapters[Math.floor(Math.random() * chapters.length)];
  highlight.classList.remove("hidden");
  highlight.innerHTML = "";
  const info = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = `✧ ${randomChapter.name_simple}`;
  const detail = document.createElement("p");
  detail.textContent = `${randomChapter.verses_count} versets · Sourate n° ${randomChapter.id}`;
  info.append(title, detail);
  const arabic = document.createElement("span");
  arabic.className = "arabic-name";
  arabic.textContent = randomChapter.name_arabic || "";
  highlight.append(info, arabic);
  highlight.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

reciterSelect.addEventListener("change", () => {
  // Les lecteurs déjà affichés restent disponibles ; le nouveau choix sera utilisé au prochain clic.
});

async function init() {
  try {
    statusMessage.textContent = "Connexion à Quran.com...";
    const [loadedChapters, loadedReciters] = await Promise.all([
      loadChapters(),
      loadReciters()
    ]);

    chapters = loadedChapters;
    reciters = loadedReciters;
    if (!chapters.length) throw new Error("Aucune sourate n'a été reçue.");

    populateReciters(reciters);
    document.getElementById("totalCount").textContent = chapters.length;
    document.getElementById("reciterCount").textContent = reciters.length;
    document.getElementById("verseCount").textContent =
      chapters.reduce((total, chapter) => total + (Number(chapter.verses_count) || 0), 0).toLocaleString("fr-FR");

    statusMessage.textContent = "Les sourates sont chargées. Choisissez un récitant pour écouter.";
    renderTracks(chapters);
  } catch (error) {
    statusMessage.textContent = `Erreur de chargement : ${error.message}. Vérifiez votre connexion puis actualisez la page.`;
    tracksContainer.innerHTML = "";
    emptyState.classList.add("hidden");
    reciterSelect.innerHTML = '<option value="">Récitants indisponibles</option>';
  }
}

init();
