const chatWindow = document.getElementById("chat-window");
const emptyState = document.getElementById("empty-state");
const loadingIndicator = document.getElementById("loading-indicator");
const errorBanner = document.getElementById("error-banner");
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const sendButton = document.getElementById("send-button");
const stopButton = document.getElementById("stop-button");
const newChatButton = document.getElementById("new-chat-button");
const creditsButton = document.getElementById("credits-button");
const creditsDialog = document.getElementById("credits-dialog");
const modelSelect = document.getElementById("model-select");
const roleSelect = document.getElementById("role-select");
const roleBar = document.getElementById("role-bar");
const appSubtitle = document.getElementById("app-subtitle");
const peerName = document.getElementById("peer-name");
const peerAvatar = document.getElementById("peer-avatar");
const emptyAvatar = document.getElementById("empty-avatar");
const emptyStateKicker = document.getElementById("empty-state-kicker");
const emptyStateTitle = document.getElementById("empty-state-title");
const emptyStateSpecialty = document.getElementById("empty-state-specialty");
const emptyStateGreeting = document.getElementById("empty-state-greeting");

const MODEL_STORAGE_KEY = "chat-model";
const ROLE_STORAGE_KEY = "chat-role";
const FALLBACK_ROLES = [
  {
    id: "teacher",
    name: "ครูอร",
    title: "อาจารย์",
    avatar: "/static/img/roles/teacher.jpg",
    greeting: "สวัสดีค่ะ เรียกครูอรได้เลย ถามมาได้ จะเริ่มจากภาพรวม แล้วค่อยอธิบายทีละขั้น",
    placeholder: "อยากให้ครูอรช่วยอธิบายเรื่องอะไร...",
  },
  {
    id: "math",
    name: "ครูเมธี",
    title: "คณิตศาสตร์",
    avatar: "/static/img/roles/math.jpg",
    greeting: "สวัสดีครับ ผมครูเมธี ส่งโจทย์หรือจุดที่ติดมาได้ จะไล่วิธีทำให้ทีละขั้น",
    placeholder: "พิมพ์โจทย์ให้ครูเมธี...",
  },
  {
    id: "social",
    name: "ครูศศิ",
    title: "สังคมศาสตร์",
    avatar: "/static/img/roles/social.jpg",
    greeting: "สวัสดีค่ะ ครูศศิเอง ถามประวัติศาสตร์ สังคม หรือประเด็นสาธารณะได้ จะไม่อธิบายด้านเดียว",
    placeholder: "พิมพ์หัวข้อให้ครูศศิ...",
  },
  {
    id: "intern",
    name: "หมอฝน",
    title: "แพทยศาสตร์",
    avatar: "/static/img/roles/intern.jpg",
    greeting: "สวัสดีค่ะ หมอฝนเอง เป็นหมอฝึกหัด ถามความรู้สุขภาพได้ ข้อมูลนี้เพื่อการศึกษา ไม่ใช่การวินิจฉัย",
    placeholder: "พิมพ์คำถามให้หมอฝน...",
  },
];
const FALLBACK_MODELS = [
  { id: "openai/gpt-4o-mini", label: "GPT-4o mini" },
  { id: "google/gemini-2.0-flash-001", label: "Gemini Flash" },
  { id: "deepseek/deepseek-chat", label: "DeepSeek" },
];
const MODEL_META = {
  "openai/gpt-4o-mini": {
    label: "GPT-4o mini",
    logo: "/static/img/models/openai.svg",
  },
  "gpt-4o-mini": {
    label: "GPT-4o mini",
    logo: "/static/img/models/openai.svg",
  },
  "google/gemini-2.0-flash-001": {
    label: "Gemini Flash",
    logo: "/static/img/models/google.svg",
  },
  "deepseek/deepseek-chat": {
    label: "DeepSeek",
    logo: "/static/img/models/deepseek.svg",
  },
};

const modelButton = document.getElementById("model-button");
const modelButtonLogo = document.getElementById("model-button-logo");
const modelButtonLabel = document.getElementById("model-button-label");
const modelMenu = document.getElementById("model-menu");

// เก็บ AbortController ของ request ที่กำลังทำงานอยู่ ไว้ให้ปุ่ม "หยุด" เรียกยกเลิกได้
// (นี่คือส่วนที่เติมให้ตรงกับ Usability Heuristic "User Control & Freedom" ที่สอนในสไลด์)
let activeAbortController = null;

function renderMarkdown(rawText) {
  const html = marked.parse(rawText, {
    breaks: true,
    gfm: true,
    headerIds: false,
    mangle: false,
  });
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
  });
}

function hideEmptyState() {
  emptyState.classList.add("hidden");
}

function showEmptyState() {
  emptyState.classList.remove("hidden");
}

function appendUserMessage(text) {
  hideEmptyState();
  const wrapper = document.createElement("div");
  wrapper.className = "message user";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  wrapper.appendChild(bubble);
  chatWindow.insertBefore(wrapper, loadingIndicator);
  scrollToBottom();
}

function createAiBubble() {
  const wrapper = document.createElement("div");
  wrapper.className = "message ai";
  const role = currentRoles().find((item) => item.id === roleSelect.value);
  if (role?.avatar) {
    const avatar = document.createElement("img");
    avatar.className = "message-avatar";
    avatar.src = role.avatar;
    avatar.alt = role.name || "";
    avatar.width = 28;
    avatar.height = 28;
    wrapper.appendChild(avatar);
  }
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  wrapper.appendChild(bubble);
  chatWindow.insertBefore(wrapper, loadingIndicator);
  scrollToBottom();
  return bubble;
}

function scrollToBottom() {
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function showError(message) {
  errorBanner.classList.remove("notice");
  errorBanner.textContent = message;
  errorBanner.classList.remove("hidden");
  console.error("[chat] error:", message);
}

function showNotice(message) {
  errorBanner.classList.add("notice");
  errorBanner.textContent = message;
  errorBanner.classList.remove("hidden");
}

function clearError() {
  errorBanner.classList.add("hidden");
  errorBanner.classList.remove("notice");
  errorBanner.textContent = "";
}

function setBusy(isBusy) {
  messageInput.disabled = isBusy;
  modelSelect.disabled = isBusy;
  if (modelButton) modelButton.disabled = isBusy;
  roleSelect.disabled = isBusy;
  roleBar.querySelectorAll(".role-chip").forEach((chip) => {
    chip.disabled = isBusy;
  });
  // ตอนกำลังตอบ: สลับปุ่ม "ส่ง" เป็นปุ่ม "หยุด" แทนที่จะปิดการใช้งานเฉยๆ
  // ผู้ใช้จึงมีทางเลือกที่จะยกเลิกการรอได้เสมอ ไม่ใช่แค่ถูกบล็อกอย่างเดียว
  sendButton.classList.toggle("hidden", isBusy);
  stopButton.classList.toggle("hidden", !isBusy);
  loadingIndicator.classList.toggle("hidden", !isBusy);
}

async function sendMessage(message) {
  clearError();
  appendUserMessage(message);
  setBusy(true);

  activeAbortController = new AbortController();
  const aiBubble = createAiBubble();
  let accumulatedText = "";
  let receivedDone = false;
  let wasAborted = false;

  try {
    const response = await fetch("/api/v1/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        model: modelSelect.value || undefined,
        role: roleSelect.value || undefined,
      }),
      signal: activeAbortController.signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`เซิร์ฟเวอร์ตอบกลับด้วยสถานะ ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop();

      for (const rawEvent of events) {
        const dataLine = rawEvent
          .split("\n")
          .find((line) => line.startsWith("data:"));
        if (!dataLine) continue;

        let payload;
        try {
          payload = JSON.parse(dataLine.slice("data:".length).trim());
        } catch (err) {
          console.warn("[chat] ข้าม event ที่ parse ไม่ได้:", rawEvent);
          continue;
        }

        if (payload.delta) {
          accumulatedText += payload.delta;
          aiBubble.innerHTML = renderMarkdown(accumulatedText);
          scrollToBottom();
        } else if (payload.error) {
          showError(payload.message || "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ");
        } else if (payload.done) {
          receivedDone = true;
          console.log("[chat] stream done");
        }
      }
    }

    if (!receivedDone) {
      showError("การเชื่อมต่อถูกตัดกลางทาง กรุณาลองใหม่อีกครั้ง");
    }

    if (!accumulatedText) {
      aiBubble.remove();
    }
  } catch (err) {
    if (err.name === "AbortError") {
      // ผู้ใช้กด "หยุด" เอง ไม่ถือเป็น error ของระบบ — เก็บข้อความบางส่วนที่ได้มาแล้วไว้
      // (ไม่ลบทิ้ง) แล้วแจ้งเป็น notice เฉยๆ แทน error banner สีแดง
      wasAborted = true;
      console.log("[chat] ผู้ใช้กดหยุดการตอบกลับ");
      showNotice("หยุดการตอบกลับแล้ว");
      if (!accumulatedText) {
        aiBubble.remove();
      }
    } else {
      console.error("[chat] sendMessage failed:", err);
      showError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบว่า backend และผู้ให้บริการ AI เปิดอยู่");
      if (!accumulatedText) {
        aiBubble.remove();
      }
    }
  } finally {
    activeAbortController = null;
    setBusy(false);
    messageInput.focus();
  }
}

async function resetConversation() {
  newChatButton.disabled = true;
  try {
    const response = await fetch("/api/v1/chat/reset", { method: "POST" });
    if (!response.ok) {
      throw new Error(`เซิร์ฟเวอร์ตอบกลับด้วยสถานะ ${response.status}`);
    }
    // ล้างเฉพาะบับเบิลข้อความ ไม่แตะ empty-state / loading-indicator ที่เป็นโครงถาวร
    chatWindow.querySelectorAll(".message").forEach((el) => el.remove());
    clearError();
    showIntro();
    messageInput.value = "";
    messageInput.focus();
  } catch (err) {
    console.error("[chat] resetConversation failed:", err);
    showError("เริ่มบทสนทนาใหม่ไม่สำเร็จ กรุณาลองอีกครั้ง");
  } finally {
    newChatButton.disabled = false;
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = messageInput.value.trim();
  if (!message) return;
  messageInput.value = "";
  sendMessage(message);
});

stopButton.addEventListener("click", () => {
  activeAbortController?.abort();
});

newChatButton.addEventListener("click", () => {
  resetConversation();
});

function modelMeta(id) {
  return (
    MODEL_META[id] || {
      label: (id || "").split("/").pop() || "โมเดล",
      logo: "",
    }
  );
}

function updateModelButton() {
  const meta = modelMeta(modelSelect.value);
  modelButtonLabel.textContent = meta.label;
  if (meta.logo) {
    modelButtonLogo.src = meta.logo;
    modelButtonLogo.hidden = false;
  } else {
    modelButtonLogo.removeAttribute("src");
    modelButtonLogo.hidden = true;
  }
}

function closeModelMenu() {
  modelMenu.classList.add("hidden");
  modelButton.setAttribute("aria-expanded", "false");
}

function fillModelSelect(models, defaultId) {
  const unique = [];
  const seenIds = new Set();
  const seenLabels = new Set();
  for (const item of models) {
    if (!item?.id || seenIds.has(item.id)) continue;
    const meta = modelMeta(item.id);
    const label = meta.label;
    if (seenLabels.has(label)) continue;
    seenIds.add(item.id);
    seenLabels.add(label);
    unique.push({ id: item.id, label, logo: meta.logo });
  }
  if (!unique.length) {
    unique.push(
      ...FALLBACK_MODELS.map((item) => ({
        ...item,
        logo: modelMeta(item.id).logo,
      }))
    );
  }

  modelSelect.innerHTML = "";
  modelMenu.innerHTML = "";
  for (const item of unique) {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.label;
    modelSelect.appendChild(option);

    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "model-option";
    choice.setAttribute("role", "option");
    choice.dataset.modelId = item.id;
    if (item.logo) {
      const logo = document.createElement("img");
      logo.className = "model-logo";
      logo.src = item.logo;
      logo.alt = "";
      logo.width = 18;
      logo.height = 18;
      choice.appendChild(logo);
    }
    const name = document.createElement("span");
    name.textContent = item.label;
    choice.appendChild(name);
    choice.addEventListener("click", () => {
      modelSelect.value = item.id;
      localStorage.setItem(MODEL_STORAGE_KEY, item.id);
      updateModelButton();
      closeModelMenu();
    });
    modelMenu.appendChild(choice);
  }

  const saved = localStorage.getItem(MODEL_STORAGE_KEY);
  if (saved && unique.some((item) => item.id === saved)) {
    modelSelect.value = saved;
  } else if (defaultId && unique.some((item) => item.id === defaultId)) {
    modelSelect.value = defaultId;
  } else if (
    unique.some((item) => item.id === "openai/gpt-4o-mini") &&
    (modelSelect.value === "gpt-4o-mini" || !modelSelect.value)
  ) {
    modelSelect.value = "openai/gpt-4o-mini";
  }
  updateModelButton();
}

function showIntro() {
  hideEmptyState();
  const role = currentRoles().find((item) => item.id === roleSelect.value);
  const bubble = createAiBubble();
  bubble.textContent = role?.greeting || "สวัสดีครับ ถามมาได้เลย";
}

async function loadModels() {
  try {
    const response = await fetch("/api/v1/models");
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const data = await response.json();
    if (data.error || !Array.isArray(data.models)) {
      throw new Error(data.message || "โหลดรายชื่อโมเดลไม่สำเร็จ");
    }
    fillModelSelect(data.models, data.default);
  } catch (err) {
    console.warn("[chat] ใช้รายชื่อโมเดลสำรอง:", err);
    fillModelSelect(FALLBACK_MODELS, FALLBACK_MODELS[0].id);
  }
}

function currentRoles() {
  return Array.from(roleSelect.options).map((option) => ({
    id: option.value,
    name: option.dataset.name || option.textContent,
    title: option.dataset.title || "",
    avatar: option.dataset.avatar || "",
    greeting: option.dataset.greeting || "",
    placeholder: option.dataset.placeholder || "",
  }));
}

function applyRolePresentation(role) {
  if (!role) return;
  document.documentElement.dataset.role = role.id;
  if (peerName) peerName.textContent = role.name;
  if (appSubtitle && role.title) appSubtitle.textContent = role.title;
  if (peerAvatar && role.avatar) {
    peerAvatar.src = role.avatar;
    peerAvatar.alt = role.name;
  }
  if (emptyAvatar && role.avatar) {
    emptyAvatar.src = role.avatar;
    emptyAvatar.alt = role.name;
  }
  if (emptyStateKicker) emptyStateKicker.textContent = "กำลังคุยกับ";
  if (emptyStateTitle) emptyStateTitle.textContent = role.name;
  if (emptyStateSpecialty && role.title) emptyStateSpecialty.textContent = role.title;
  if (emptyStateGreeting && role.greeting) emptyStateGreeting.textContent = role.greeting;
  if (role.placeholder) messageInput.placeholder = role.placeholder;
  roleBar.querySelectorAll(".role-chip").forEach((chip) => {
    const selected = chip.dataset.roleId === role.id;
    chip.setAttribute("aria-checked", selected ? "true" : "false");
  });
}

function fillRoleSelect(roles, defaultId) {
  const list = roles?.length ? roles : FALLBACK_ROLES;
  roleSelect.innerHTML = "";
  roleBar.innerHTML = "";
  for (const role of list) {
    const name = role.name || role.label;
    const title = role.title || role.subtitle || "";
    const option = document.createElement("option");
    option.value = role.id;
    option.textContent = name;
    option.dataset.name = name;
    option.dataset.title = title;
    option.dataset.avatar = role.avatar || "";
    option.dataset.greeting = role.greeting || "";
    option.dataset.placeholder = role.placeholder || "";
    roleSelect.appendChild(option);

    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "role-chip";
    chip.dataset.roleId = role.id;
    chip.setAttribute("role", "radio");
    chip.setAttribute("aria-checked", "false");
    if (role.avatar) {
      const photo = document.createElement("img");
      photo.src = role.avatar;
      photo.alt = "";
      photo.width = 32;
      photo.height = 32;
      chip.appendChild(photo);
    }
    const text = document.createElement("span");
    text.className = "role-chip-text";
    const nameEl = document.createElement("span");
    nameEl.className = "role-chip-name";
    nameEl.textContent = name;
    const titleEl = document.createElement("span");
    titleEl.className = "role-chip-title";
    titleEl.textContent = title;
    text.appendChild(nameEl);
    text.appendChild(titleEl);
    chip.appendChild(text);
    chip.addEventListener("click", () => {
      if (roleSelect.value === role.id) return;
      roleSelect.value = role.id;
      roleSelect.dispatchEvent(new Event("change"));
    });
    roleBar.appendChild(chip);
  }

  const saved = localStorage.getItem(ROLE_STORAGE_KEY);
  if (saved && list.some((role) => role.id === saved)) {
    roleSelect.value = saved;
  } else if (defaultId && list.some((role) => role.id === defaultId)) {
    roleSelect.value = defaultId;
  }
  applyRolePresentation(currentRoles().find((role) => role.id === roleSelect.value));
}

async function loadRoles() {
  try {
    const response = await fetch("/api/v1/roles");
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const data = await response.json();
    if (!Array.isArray(data.roles)) {
      throw new Error("โหลดรายชื่อบทบาทไม่สำเร็จ");
    }
    fillRoleSelect(data.roles, data.default);
  } catch (err) {
    console.warn("[chat] ใช้รายชื่อบทบาทสำรอง:", err);
    fillRoleSelect(FALLBACK_ROLES, FALLBACK_ROLES[0].id);
  }
}

modelSelect.addEventListener("change", () => {
  localStorage.setItem(MODEL_STORAGE_KEY, modelSelect.value);
  updateModelButton();
});

modelButton.addEventListener("click", (event) => {
  event.stopPropagation();
  const open = modelMenu.classList.toggle("hidden") === false;
  modelButton.setAttribute("aria-expanded", open ? "true" : "false");
});

modelMenu.addEventListener("click", (event) => {
  event.stopPropagation();
});

document.addEventListener("click", () => {
  closeModelMenu();
});

roleSelect.addEventListener("change", async () => {
  localStorage.setItem(ROLE_STORAGE_KEY, roleSelect.value);
  applyRolePresentation(currentRoles().find((role) => role.id === roleSelect.value));
  await resetConversation();
  const next = currentRoles().find((item) => item.id === roleSelect.value);
  showNotice(next?.name ? `เปลี่ยนไปคุยกับ${next.name} แล้ว` : "เปลี่ยนผู้คุยแล้ว เริ่มใหม่");
});

creditsButton.addEventListener("click", () => {
  creditsDialog.showModal();
});

(async function boot() {
  await loadRoles();
  showIntro();
  await loadModels();
})();

creditsDialog.addEventListener("click", (event) => {
  const rect = creditsDialog.getBoundingClientRect();
  const clickedBackdrop =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;
  if (clickedBackdrop) {
    creditsDialog.close();
  }
});
