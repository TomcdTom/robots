// =====================
// КВИЗ: рандомный порядок вопросов + рандомный порядок ответов
// ВАЖНО: рендерим только 1 текущий вопрос (ничего не перекрывается)
// =====================

const questionBank = [
  {
    q: "Что обычно используют для управления роботом на расстоянии через интернет?",
    sub: "Подсказка: речь про способ передачи команд.",
    options: ["Только провод USB", "Только инфракрасный порт", "Wi-Fi/мобильную сеть", "Только Bluetooth на 2 метра"],
    correct: 2
  },
  {
    q: "Зачем в телоуправлении роботом важна низкая задержка (latency)?",
    sub: "Что будет, если задержка большая?",
    options: ["Батарея станет вечной", "Робот будет реагировать поздно", "Робот станет тяжелее", "Датчики перестанут работать"],
    correct: 1
  },
  {
    q: "Какой канал обратной связи чаще всего помогает оператору видеть, что делает робот?",
    sub: "Самый популярный вариант в дронах и телероботах.",
    options: ["Только температура процессора", "Текстовый файл", "Случайные сигналы", "Видеопоток с камеры"],
    correct: 3
  },
  {
    q: "Что такое «fail-safe» в дистанционном управлении роботом?",
    sub: "Робот должен вести себя безопасно при проблемах связи.",
    options: ["Ускорение в 2 раза", "Безопасный режим при потере связи", "Смена цвета корпуса", "Режим экономии экрана"],
    correct: 1
  },
  {
    q: "Что чаще всего используют для точного управления движением робота по траектории?",
    sub: "Подумай про управление скоростью/положением.",
    options: ["Случайные команды", "Контроллер (например PID) + датчики", "Только магниты без датчиков", "Только громкость динамика"],
    correct: 1
  }
];

// shuffle
function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// session: shuffle options + recompute correct, then shuffle questions
function makeSessionQuiz(bank) {
  const session = bank.map(q => ({ ...q, options: [...q.options] }));

  session.forEach(q => {
    const correctText = q.options[q.correct];
    shuffleInPlace(q.options);
    q.correct = q.options.indexOf(correctText);
  });

  shuffleInPlace(session);
  return session;
}

// DOM
const els = {
  panelHost: document.getElementById("panelHost"),
  prevBtn: document.getElementById("prevBtn"),
  nextBtn: document.getElementById("nextBtn"),
  counterText: document.getElementById("counterText"),
  hintText: document.getElementById("hintText"),
  progressFill: document.getElementById("progressFill"),
  toast: document.getElementById("toast"),
  scoreMini: document.getElementById("scoreMini"),
};

// state
let quiz = makeSessionQuiz(questionBank);
let idx = 0;
let answers = Array(quiz.length).fill(null);
let finished = false;

function showToast(text, kind = "") {
  els.toast.textContent = text;
  els.toast.className = "toast show " + (kind || "");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    els.toast.className = "toast";
  }, 1000);
}

function calcScoreSoFar() {
  let s = 0;
  for (let i = 0; i < quiz.length; i++) {
    if (answers[i] === null) continue;
    if (answers[i] === quiz[i].correct) s++;
  }
  return s;
}

function highlightSelected(panel, optIndex) {
  const labels = panel.querySelectorAll(".answer");
  labels.forEach((lab, i) => {
    lab.classList.toggle("selected", i === optIndex);
    const input = lab.querySelector("input");
    if (input) input.checked = (i === optIndex);
  });
}

function makePanel(questionIndex) {
  const item = quiz[questionIndex];

  const panel = document.createElement("div");
  panel.className = "panel";          // active добавим после вставки (для анимации)

  const h = document.createElement("h2");
  h.className = "qTitle";
  h.textContent = item.q;

  const p = document.createElement("p");
  p.className = "qSub";
  p.textContent = item.sub;

  const list = document.createElement("div");
  list.className = "answers";

  item.options.forEach((text, optIndex) => {
    const label = document.createElement("label");
    label.className = "answer";

    const input = document.createElement("input");
    input.type = "radio";
    input.name = "q" + questionIndex;
    input.value = String(optIndex);

    const pill = document.createElement("div");
    pill.className = "pill";
    pill.textContent = String.fromCharCode(65 + optIndex);

    const span = document.createElement("div");
    span.className = "aText";
    span.textContent = text;

    label.appendChild(input);
    label.appendChild(pill);
    label.appendChild(span);

    label.addEventListener("click", () => {
      if (finished) return;

      answers[questionIndex] = optIndex;
      els.scoreMini.textContent = String(calcScoreSoFar());

      highlightSelected(panel, optIndex);
      showToast("Ответ выбран ✅", "good");

      updateUI(); // активирует кнопку "Продолжить"
    });

    list.appendChild(label);
  });

  panel.appendChild(h);
  panel.appendChild(p);
  panel.appendChild(list);

  return panel;
}

function updateUI() {
  const total = quiz.length;
  const step = Math.min(idx + 1, total);

  els.counterText.textContent = finished ? "Результат" : `Вопрос ${step} из ${total}`;
  els.hintText.textContent = finished ? "Готово" : "Выбери один вариант";

  els.progressFill.style.width = finished ? "100%" : `${((step - 1) / total) * 100}%`;

  els.prevBtn.disabled = (idx === 0 || finished);

  if (!finished) {
    const isLast = idx === total - 1;
    els.nextBtn.textContent = isLast ? "Завершить" : "Продолжить";
    els.nextBtn.disabled = (answers[idx] === null); // пока нет ответа — нельзя продолжить
  } else {
    els.nextBtn.textContent = "Начать заново";
    els.nextBtn.disabled = false;
  }
}

// РЕНДЕРИМ ТОЛЬКО ОДИН ТЕКУЩИЙ ВОПРОС (фикс перекрытия)
function renderCurrent() {
  els.panelHost.innerHTML = "";

  const panel = makePanel(idx);
  els.panelHost.appendChild(panel);

  // восстановим выбор (если уже отвечал и вернулся назад)
  if (answers[idx] !== null) {
    highlightSelected(panel, answers[idx]);
  }

  // анимация появления
  requestAnimationFrame(() => panel.classList.add("active"));

  updateUI();
}

function finishQuiz() {
  finished = true;
  const score = calcScoreSoFar();
  els.scoreMini.textContent = String(score);

  els.panelHost.innerHTML = "";

  const panel = document.createElement("div");
  panel.className = "panel active";

  const h = document.createElement("h2");
  h.className = "qTitle";
  h.textContent = "Готово!";

  const box = document.createElement("div");
  box.className = "resultBox";

  const scoreEl = document.createElement("div");
  scoreEl.className = "resultScore";
  scoreEl.textContent = `${score}/${quiz.length}`;

  const msg = document.createElement("p");
  msg.className = "resultMsg";
  msg.textContent =
    score === quiz.length ? "Идеально! Ты отлично понимаешь телоуправление."
    : score >= 3 ? "Хорошо! Ещё немного практики — и будет отлично."
    : "Надо повторить: задержка, обратная связь и fail-safe — базовые вещи.";

  const chips = document.createElement("div");
  chips.className = "smallRow";
  chips.innerHTML = `
    <span class="chip">Всего: ${quiz.length}</span>
    <span class="chip">Правильно: ${score}</span>
    <span class="chip">Ошибок: ${quiz.length - score}</span>
  `;

  box.appendChild(scoreEl);
  box.appendChild(msg);
  box.appendChild(chips);

  panel.appendChild(h);
  panel.appendChild(box);
  els.panelHost.appendChild(panel);

  els.progressFill.style.width = "100%";
  updateUI();
  showToast(`Результат: ${score}/${quiz.length}`, score >= 3 ? "good" : "bad");
}

function restart() {
  quiz = makeSessionQuiz(questionBank);
  idx = 0;
  answers = Array(quiz.length).fill(null);
  finished = false;
  els.scoreMini.textContent = "0";
  renderCurrent();
  showToast("Новая попытка (всё перемешано)", "good");
}

// events
els.prevBtn.addEventListener("click", () => {
  if (finished) return;
  if (idx > 0) {
    idx--;
    renderCurrent();
  }
});

els.nextBtn.addEventListener("click", () => {
  if (finished) {
    restart();
    return;
  }

  if (answers[idx] === null) {
    showToast("Сначала выбери ответ", "bad");
    return;
  }

  const isLast = idx === quiz.length - 1;
  if (isLast) finishQuiz();
  else {
    idx++;
    renderCurrent();
  }
});

// start
renderCurrent();
