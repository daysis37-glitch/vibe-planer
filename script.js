const STORAGE_KEYS = {
  notes: "summerPlanner.notes",
  codeNotes: "summerPlanner.codeNotes",
  gallery: "summerPlanner.gallery",
  stats: "summerPlanner.stats",
  goal: "summerPlanner.goal"
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

let notes = loadData(STORAGE_KEYS.notes, []);
let codeNotes = loadData(STORAGE_KEYS.codeNotes, []);
let galleryItems = loadData(STORAGE_KEYS.gallery, []);
let stats = loadData(STORAGE_KEYS.stats, getEmptyStats());
let currentNoteId = null;
let currentCodeId = null;

let timerMode = "normal";
let timerSeconds = 25 * 60;
let remainingSeconds = timerSeconds;
let timerInterval = null;
let isRunning = false;
let pomodoroState = "focus";
let pomodoroRound = 1;

function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`${key} 데이터를 읽을 수 없습니다.`, error);
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getEmptyStats() {
  return {
    date: getDateKey(),
    totalStudySeconds: 0,
    pomodoroCount: 0
  };
}

function getDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function ensureTodayStats() {
  if (stats.date !== getDateKey()) {
    stats = getEmptyStats();
    saveData(STORAGE_KEYS.stats, stats);
  }
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function formatSeconds(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const restSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${restSeconds}`;
}

function formatStudyTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}시간 ${minutes}분`;
  return `${minutes}분`;
}

function setStatus(message) {
  $("#statusMessage").textContent = message;
}

function init() {
  ensureTodayStats();
  bindNavigation();
  bindGoal();
  bindTimer();
  bindNotes();
  bindCodeNotes();
  bindGallery();
  updateTodayText();
  resetTimerByMode();
  renderAll();
}

function updateTodayText() {
  $("#todayText").textContent = new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "full"
  }).format(new Date());
}

function bindNavigation() {
  $$(".nav-btn").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".nav-btn").forEach((btn) => btn.classList.remove("active"));
      $$(".section").forEach((section) => section.classList.remove("active"));

      button.classList.add("active");
      $(`#${button.dataset.section}`).classList.add("active");
    });
  });
}

function bindGoal() {
  $("#todayGoal").value = loadData(STORAGE_KEYS.goal, "");
  $("#saveGoalBtn").addEventListener("click", () => {
    saveData(STORAGE_KEYS.goal, $("#todayGoal").value.trim());
    setStatus("오늘의 목표를 저장했습니다.");
  });
}

function bindTimer() {
  $$(".mode-btn").forEach((button) => {
    button.addEventListener("click", () => {
      if (isRunning) return setStatus("타이머 실행 중에는 모드를 변경할 수 없습니다.");
      timerMode = button.dataset.mode;
      $$(".mode-btn").forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      $("#normalSettings").classList.toggle("hidden", timerMode !== "normal");
      $("#pomodoroSettings").classList.toggle("hidden", timerMode !== "pomodoro");
      resetTimerByMode();
    });
  });

  ["#normalMinutes", "#focusMinutes", "#shortBreakMinutes", "#longBreakMinutes", "#longBreakInterval"].forEach((selector) => {
    $(selector).addEventListener("change", () => {
      if (!isRunning) resetTimerByMode();
    });
  });

  $("#startTimerBtn").addEventListener("click", startTimer);
  $("#pauseTimerBtn").addEventListener("click", pauseTimer);
  $("#resetTimerBtn").addEventListener("click", resetTimerByMode);
}

function getNumber(selector, fallback) {
  const value = Number($(selector).value);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function resetTimerByMode() {
  pauseTimer(false);
  pomodoroState = "focus";
  pomodoroRound = 1;
  timerSeconds = timerMode === "normal" ? getNumber("#normalMinutes", 25) * 60 : getNumber("#focusMinutes", 25) * 60;
  remainingSeconds = timerSeconds;
  renderTimer();
  setTimerStatus();
}

function startTimer() {
  if (isRunning) return;
  if (remainingSeconds <= 0) resetTimerByMode();
  isRunning = true;
  setTimerStatus();
  timerInterval = setInterval(() => {
    remainingSeconds -= 1;
    renderTimer();

    if (remainingSeconds <= 0) {
      completeTimerStep();
    }
  }, 1000);
}

function pauseTimer(showMessage = true) {
  isRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  setTimerStatus();
  if (showMessage) setStatus("타이머를 일시정지했습니다.");
}

function completeTimerStep() {
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;

  if (timerMode === "normal") {
    stats.totalStudySeconds += timerSeconds;
    saveData(STORAGE_KEYS.stats, stats);
    setStatus("일반 타이머가 완료되었습니다.");
    alert("타이머가 완료되었습니다!");
    resetTimerByMode();
  } else {
    handlePomodoroComplete();
  }

  renderAll();
}

function handlePomodoroComplete() {
  const focusMinutes = getNumber("#focusMinutes", 25);
  const shortBreakMinutes = getNumber("#shortBreakMinutes", 5);
  const longBreakMinutes = getNumber("#longBreakMinutes", 15);
  const longBreakInterval = getNumber("#longBreakInterval", 4);

  if (pomodoroState === "focus") {
    stats.totalStudySeconds += focusMinutes * 60;
    stats.pomodoroCount += 1;
    saveData(STORAGE_KEYS.stats, stats);

    if (pomodoroRound % longBreakInterval === 0) {
      pomodoroState = "longBreak";
      remainingSeconds = longBreakMinutes * 60;
      timerSeconds = remainingSeconds;
    } else {
      pomodoroState = "shortBreak";
      remainingSeconds = shortBreakMinutes * 60;
      timerSeconds = remainingSeconds;
    }
    setStatus("집중 시간이 끝났습니다. 휴식 시간입니다.");
    alert("집중 시간이 끝났습니다. 잠깐 쉬어가세요!");
  } else {
    if (pomodoroState === "longBreak") pomodoroRound = 1;
    else pomodoroRound += 1;
    pomodoroState = "focus";
    remainingSeconds = focusMinutes * 60;
    timerSeconds = remainingSeconds;
    setStatus("휴식이 끝났습니다. 다시 집중해볼까요?");
    alert("휴식이 끝났습니다. 다시 시작해볼까요?");
  }

  renderTimer();
  setTimerStatus();
}

function renderTimer() {
  $("#timerDisplay").textContent = formatSeconds(Math.max(0, remainingSeconds));
}

function setTimerStatus() {
  if (timerMode === "normal") {
    $("#timerStatus").textContent = isRunning ? "일반 타이머 실행 중" : "일반 타이머 대기 중";
    return;
  }

  const stateText = {
    focus: "집중 중",
    shortBreak: "짧은 휴식",
    longBreak: "긴 휴식"
  }[pomodoroState];
  $("#timerStatus").textContent = `${stateText} · ${pomodoroRound}번째 세션 ${isRunning ? "실행 중" : "대기 중"}`;
}

function bindNotes() {
  $("#newNoteBtn").addEventListener("click", clearNoteEditor);
  $("#saveNoteBtn").addEventListener("click", saveNote);
  $("#deleteNoteBtn").addEventListener("click", deleteNote);
  $("#noteContent").addEventListener("input", renderMarkdownPreview);
  $("#noteTitle").addEventListener("input", renderMarkdownPreview);
}

function clearNoteEditor() {
  currentNoteId = null;
  $("#noteTitle").value = "";
  $("#noteContent").value = "";
  renderMarkdownPreview();
  renderNoteList();
}

function saveNote() {
  const title = $("#noteTitle").value.trim() || "제목 없는 노트";
  const content = $("#noteContent").value;
  const now = new Date().toISOString();

  if (currentNoteId) {
    notes = notes.map((note) => note.id === currentNoteId ? { ...note, title, content, updatedAt: now } : note);
  } else {
    currentNoteId = Date.now();
    notes.unshift({ id: currentNoteId, title, content, createdAt: now, updatedAt: now });
  }

  saveData(STORAGE_KEYS.notes, notes);
  renderAll();
  setStatus("마크다운 노트를 저장했습니다.");
}

function deleteNote() {
  if (!currentNoteId) return setStatus("삭제할 노트를 선택하세요.");
  if (!confirm("이 노트를 삭제할까요?")) return;
  notes = notes.filter((note) => note.id !== currentNoteId);
  saveData(STORAGE_KEYS.notes, notes);
  clearNoteEditor();
  renderAll();
  setStatus("마크다운 노트를 삭제했습니다.");
}

function selectNote(id) {
  const note = notes.find((item) => item.id === id);
  if (!note) return;
  currentNoteId = id;
  $("#noteTitle").value = note.title;
  $("#noteContent").value = note.content;
  renderMarkdownPreview();
  renderNoteList();
}

function renderNoteList() {
  const list = $("#noteList");
  list.innerHTML = "";
  if (notes.length === 0) {
    list.innerHTML = "<li>아직 노트가 없습니다.</li>";
    return;
  }

  notes.forEach((note) => {
    const li = document.createElement("li");
    li.className = note.id === currentNoteId ? "active" : "";
    li.textContent = note.title;
    li.addEventListener("click", () => selectNote(note.id));
    list.appendChild(li);
  });
}

function renderMarkdownPreview() {
  const raw = $("#noteContent").value;
  $("#markdownPreview").innerHTML = parseSimpleMarkdown(raw);
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function parseInlineMarkdown(text) {
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function parseSimpleMarkdown(markdown) {
  const lines = markdown.split("\n");
  let html = "";
  let inList = false;
  let inCode = false;
  let codeBuffer = [];

  lines.forEach((line) => {
    if (line.trim().startsWith("```")) {
      if (!inCode) {
        inCode = true;
        codeBuffer = [];
      } else {
        inCode = false;
        html += `<pre><code>${escapeHtml(codeBuffer.join("\n"))}</code></pre>`;
      }
      return;
    }

    if (inCode) {
      codeBuffer.push(line);
      return;
    }

    if (line.startsWith("- ")) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${parseInlineMarkdown(line.slice(2))}</li>`;
      return;
    }

    if (inList) {
      html += "</ul>";
      inList = false;
    }

    if (line.startsWith("### ")) html += `<h3>${parseInlineMarkdown(line.slice(4))}</h3>`;
    else if (line.startsWith("## ")) html += `<h2>${parseInlineMarkdown(line.slice(3))}</h2>`;
    else if (line.startsWith("# ")) html += `<h1>${parseInlineMarkdown(line.slice(2))}</h1>`;
    else if (line.trim() === "") html += "<br>";
    else html += `<p>${parseInlineMarkdown(line)}</p>`;
  });

  if (inList) html += "</ul>";
  if (inCode) html += `<pre><code>${escapeHtml(codeBuffer.join("\n"))}</code></pre>`;
  return html || "<p>미리보기가 여기에 표시됩니다.</p>";
}

function bindCodeNotes() {
  $("#newCodeBtn").addEventListener("click", clearCodeEditor);
  $("#saveCodeBtn").addEventListener("click", saveCodeNote);
  $("#deleteCodeBtn").addEventListener("click", deleteCodeNote);
  $("#copyCodeBtn").addEventListener("click", copyCode);
}

function clearCodeEditor() {
  currentCodeId = null;
  $("#codeTitle").value = "";
  $("#codeLanguage").value = "html";
  $("#codeContent").value = "";
  renderCodeList();
}

function saveCodeNote() {
  const title = $("#codeTitle").value.trim() || "제목 없는 코드";
  const language = $("#codeLanguage").value;
  const code = $("#codeContent").value;
  const now = new Date().toISOString();

  if (currentCodeId) {
    codeNotes = codeNotes.map((item) => item.id === currentCodeId ? { ...item, title, language, code, updatedAt: now } : item);
  } else {
    currentCodeId = Date.now();
    codeNotes.unshift({ id: currentCodeId, title, language, code, createdAt: now, updatedAt: now });
  }

  saveData(STORAGE_KEYS.codeNotes, codeNotes);
  renderAll();
  setStatus("코드 노트를 저장했습니다.");
}

function deleteCodeNote() {
  if (!currentCodeId) return setStatus("삭제할 코드 노트를 선택하세요.");
  if (!confirm("이 코드 노트를 삭제할까요?")) return;
  codeNotes = codeNotes.filter((item) => item.id !== currentCodeId);
  saveData(STORAGE_KEYS.codeNotes, codeNotes);
  clearCodeEditor();
  renderAll();
  setStatus("코드 노트를 삭제했습니다.");
}

function selectCodeNote(id) {
  const item = codeNotes.find((note) => note.id === id);
  if (!item) return;
  currentCodeId = id;
  $("#codeTitle").value = item.title;
  $("#codeLanguage").value = item.language;
  $("#codeContent").value = item.code;
  renderCodeList();
}

function renderCodeList() {
  const list = $("#codeList");
  list.innerHTML = "";
  if (codeNotes.length === 0) {
    list.innerHTML = "<li>아직 코드 노트가 없습니다.</li>";
    return;
  }

  codeNotes.forEach((item) => {
    const li = document.createElement("li");
    li.className = item.id === currentCodeId ? "active" : "";
    li.textContent = `${item.title} · ${item.language}`;
    li.addEventListener("click", () => selectCodeNote(item.id));
    list.appendChild(li);
  });
}

async function copyCode() {
  const code = $("#codeContent").value;
  if (!code) return setStatus("복사할 코드가 없습니다.");

  try {
    await navigator.clipboard.writeText(code);
    setStatus("코드를 클립보드에 복사했습니다.");
  } catch (error) {
    $("#codeContent").select();
    document.execCommand("copy");
    setStatus("코드를 복사했습니다.");
  }
}

function bindGallery() {
  $("#addImageBtn").addEventListener("click", addImage);
  $("#closeDialogBtn").addEventListener("click", () => $("#imageDialog").close());
}

function addImage() {
  const file = $("#imageInput").files[0];
  if (!file) return setStatus("추가할 이미지를 선택하세요.");
  if (!file.type.startsWith("image/")) return setStatus("이미지 파일만 추가할 수 있습니다.");

  const reader = new FileReader();
  reader.onload = () => {
    const now = new Date().toISOString();
    galleryItems.unshift({
      id: Date.now(),
      title: $("#imageTitle").value.trim() || "제목 없는 이미지",
      description: $("#imageDescription").value.trim(),
      imageData: reader.result,
      createdAt: now
    });

    saveData(STORAGE_KEYS.gallery, galleryItems);
    $("#imageInput").value = "";
    $("#imageTitle").value = "";
    $("#imageDescription").value = "";
    renderAll();
    setStatus("이미지를 갤러리에 추가했습니다.");
  };
  reader.onerror = () => setStatus("이미지를 읽는 중 오류가 발생했습니다.");
  reader.readAsDataURL(file);
}

function renderGallery() {
  const grid = $("#galleryGrid");
  grid.innerHTML = "";

  if (galleryItems.length === 0) {
    grid.innerHTML = '<article class="card"><p>아직 추가된 이미지가 없습니다.</p></article>';
    return;
  }

  galleryItems.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card image-card";
    card.innerHTML = `
      <img src="${item.imageData}" alt="${escapeHtml(item.title)}" />
      <div class="image-card-body">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.description || "설명이 없습니다.")}</p>
        <small>${formatDateTime(item.createdAt)}</small>
        <div class="image-card-actions">
          <button class="secondary-btn" data-view="${item.id}">크게 보기</button>
          <button class="danger-btn" data-delete="${item.id}">삭제</button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });

  $$("[data-view]").forEach((button) => {
    button.addEventListener("click", () => openImageDialog(Number(button.dataset.view)));
  });
  $$("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteImage(Number(button.dataset.delete)));
  });
}

function openImageDialog(id) {
  const item = galleryItems.find((image) => image.id === id);
  if (!item) return;
  $("#dialogImage").src = item.imageData;
  $("#dialogTitle").textContent = item.title;
  $("#dialogDescription").textContent = item.description || "설명이 없습니다.";
  $("#imageDialog").showModal();
}

function deleteImage(id) {
  if (!confirm("이 이미지를 삭제할까요?")) return;
  galleryItems = galleryItems.filter((item) => item.id !== id);
  saveData(STORAGE_KEYS.gallery, galleryItems);
  renderAll();
  setStatus("이미지를 삭제했습니다.");
}

function renderDashboard() {
  ensureTodayStats();
  $("#totalStudyTime").textContent = `${formatStudyTime(stats.totalStudySeconds)} 학습`;
  $("#dashboardStudyTime").textContent = formatStudyTime(stats.totalStudySeconds);
  $("#dashboardPomodoroCount").textContent = `${stats.pomodoroCount}회`;
  $("#dashboardNoteCount").textContent = `${notes.length}개`;
  $("#dashboardImageCount").textContent = `${galleryItems.length}개`;

  renderRecentList("#recentNotes", notes, "아직 작성한 노트가 없습니다.");
  renderRecentList("#recentCodeNotes", codeNotes, "아직 작성한 코드 노트가 없습니다.", true);
}

function renderRecentList(selector, items, emptyText, showLanguage = false) {
  const list = $(selector);
  list.innerHTML = "";
  if (items.length === 0) {
    list.innerHTML = `<li>${emptyText}</li>`;
    return;
  }

  items.slice(0, 5).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = showLanguage ? `${item.title} · ${item.language}` : item.title;
    list.appendChild(li);
  });
}

function renderAll() {
  renderDashboard();
  renderNoteList();
  renderCodeList();
  renderGallery();
  renderMarkdownPreview();
}

init();
