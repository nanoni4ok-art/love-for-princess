(() => {
  const screens = [...document.querySelectorAll(".screen")];
  const backButton = document.getElementById("backButton");
  const nextButton = document.getElementById("nextButton");
  const progressFill = document.getElementById("progressFill");
  const stepLabel = document.getElementById("stepLabel");
  const dots = document.getElementById("dots");
  let current = 0;

  screens.forEach((_, index) => {
    const dot = document.createElement("span");
    dot.className = "dot" + (index === 0 ? " active" : "");
    dots.appendChild(dot);
  });

  function showScreen(index) {
    current = Math.max(0, Math.min(index, screens.length - 1));
    screens.forEach((screen, i) => screen.classList.toggle("active", i === current));
    [...dots.children].forEach((dot, i) => dot.classList.toggle("active", i === current));
    backButton.disabled = current === 0;
    nextButton.disabled = current === screens.length - 1;
    nextButton.textContent = current === screens.length - 1 ? "Готово ♡" : "Далі →";
    progressFill.style.width = `${((current + 1) / screens.length) * 100}%`;
    stepLabel.textContent = `${String(current + 1).padStart(2, "0")} / ${screens.length}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  backButton.addEventListener("click", () => showScreen(current - 1));
  nextButton.addEventListener("click", () => showScreen(current + 1));
  document.querySelectorAll(".next-button").forEach(button => {
    button.addEventListener("click", () => showScreen(current + 1));
  });
  document.getElementById("startButton").addEventListener("click", () => showScreen(1));
  document.getElementById("restartButton").addEventListener("click", () => showScreen(0));

  // Scratch-to-reveal canvas: supports mouse, touch and trackpad.
  const canvas = document.getElementById("scratchCanvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const scratchTip = document.getElementById("scratchTip");
  let drawing = false;
  let scratched = false;

  function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    gradient.addColorStop(0, "#edc1d5");
    gradient.addColorStop(.5, "#e6b1cc");
    gradient.addColorStop(1, "#d9b5df");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = "rgba(255,255,255,.23)";
    for (let x = 12; x < rect.width; x += 22) {
      for (let y = 12; y < rect.height; y += 22) {
        ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = "rgba(255,255,255,.88)";
    ctx.font = "600 12px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("СЕКРЕТНЕ ПОСЛАННЯ", rect.width / 2, rect.height / 2 - 4);
    ctx.font = "10px 'DM Sans', sans-serif";
    ctx.fillText("обережно сотри цей шар ♡", rect.width / 2, rect.height / 2 + 17);
  }

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function eraseAt(event) {
    const p = pointFromEvent(event);
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.fill();
    if (!scratched) {
      scratched = true;
      scratchTip.textContent = "Ще трішки — відкрий усе послання 💗";
    }
    checkScratch();
  }
  function checkScratch() {
    if (!canvas.width || !canvas.height) return;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0;
    const total = pixels.length / 4;
    for (let i = 3; i < pixels.length; i += 4 * 24) if (pixels[i] < 40) clear++;
    if (clear / (total / 24) > .43) {
      canvas.style.transition = "opacity .7s ease";
      canvas.style.opacity = "0";
      scratchTip.textContent = "Тепер ти знаєш мій маленький секрет ♡";
      setTimeout(() => { canvas.style.pointerEvents = "none"; }, 750);
    }
  }
  canvas.addEventListener("pointerdown", event => {
    drawing = true;
    canvas.setPointerCapture(event.pointerId);
    eraseAt(event);
  });
  canvas.addEventListener("pointermove", event => { if (drawing) eraseAt(event); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(name => {
    canvas.addEventListener(name, () => { drawing = false; });
  });
  window.addEventListener("load", setupCanvas);
  window.addEventListener("resize", () => {
    if (canvas.style.opacity !== "0") setupCanvas();
  });

  document.getElementById("giftButton").addEventListener("click", () => {
    const message = document.getElementById("giftMessage");
    message.classList.add("revealed");
    message.textContent = "Мій подарунок — це моє бажання бачити твою усмішку частіше. 💗";
  });

  document.querySelectorAll(".choice").forEach(choice => {
    choice.addEventListener("click", () => choice.classList.toggle("selected"));
  });

  const dateInput = document.getElementById("dateInput");
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateInput.min = localToday;

  const TELEGRAM_WORKER_URL = "https://proud-wood-c382princess-messages.nanoni4ok.workers.dev/";

  document.getElementById("dateForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const checked = name => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map(el => el.value);
    const wishes = [...document.querySelectorAll(".choice.selected")].map(el => el.dataset.value);
    const lines = [
      "💗 ПРИНЦЕСА ЗАПОВНИЛА АНКЕТУ",
      "",
      `Що хоче робити: ${checked("activity").join(", ") || "Не обрала"}`,
      `Що хоче їсти: ${checked("food").join(", ") || "Не обрала"}`,
      `Настрій: ${data.get("mood") || "Не вказано"}`,
      `Дата: ${data.get("date") || "Не вказана"}`,
      `Час: ${data.get("time") || "Не вказаний"}`,
      `Ще її побажання: ${data.get("notes") || "Немає"}`,
      `Ще хоче: ${wishes.join(", ") || "Не обрала"}`
    ];
    const status = document.getElementById("formStatus");
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.textContent = "Надсилаю…";
    status.textContent = "";
    try {
      const response = await fetch(TELEGRAM_WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: lines.join("\n") })
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Не вдалося надіслати повідомлення");
      status.textContent = "Готово! Твої побажання вже відправлені 💌";
      submit.textContent = "Надіслано 💗";
    } catch (error) {
      status.textContent = "Не вдалося відправити. Перевір інтернет і налаштування Telegram Worker.";
      submit.disabled = false;
      submit.textContent = "Спробувати ще раз 💌";
    }
  });

  showScreen(0);
})();
