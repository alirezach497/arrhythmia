const DEFAULT_MODEL_JSON = null; // ← اینجا محتوای model.json را قرار دهید یا از fetch استفاده کنید

/* ============================================================
   STATE
   ============================================================ */
let MODEL = null;
let LANG = "fa";
let currentProbs = { p0: 0.5, p1: 0.5 };

/* ============================================================
   ترجمه‌ها
   ============================================================ */
const I18N = {
  fa: {
    title: "🫀 تشخیص آریتمی قلبی",
    subtitle: "با استفاده از ۸ ویژگی مهم قلبی",
    modelUpload: "📂 بارگذاری فایل model.json (اختیاری)",
    modelNotLoaded: "مدل پیش‌فرض بارگذاری شد",
    modelLoaded: "✅ مدل از فایل بارگذاری شد",
    modelDefault: "✅ مدل پیش‌فرض فعال است",
    probLabel: "احتمال",
    statusLow: "✅ کم‌خطر",
    statusMid: "⚠️ مرزی",
    statusHigh: "🚨 پرخطر",
    adviceLow: "شاخص‌های قلبی در محدوده طبیعی هستند. توصیه: چکاپ دوره‌ای.",
    adviceMid: "برخی شاخص‌ها خارج از محدوده طبیعی هستند. توصیه: مشاوره با پزشک.",
    adviceHigh: "احتمال آریتمی بالا است. توصیه: مراجعه فوری به متخصص قلب.",
    disclaimer: "⚠️ این برنامه صرفاً یک <strong>پروژه دانشگاهی</strong> برای درس آزمایشگاه هوش مصنوعی است و <strong>جایگزین تشخیص پزشک</strong> نیست. لطفاً برای تشخیص دقیق به متخصص قلب مراجعه کنید.",
    author: "علیرضا چراغعلی",
    github_title: "مخزن برنامه در گیت‌هاب",
    year: "تولید ۲۰۲۶",
    features: {
      heart_rate: "ضربان قلب",
      pr_interval: "فاصله PR",
      qrs_duration: "مدت QRS",
      qt_interval: "فاصله QT",
      rr_variability: "تغییرپذیری RR",
      st_elevation: "ارتفاع ST",
      t_wave_inversion: "معکوس شدن موج T",
      lf_hf_ratio: "نسبت LF/HF",
    },
    
  },
  en: {
    title: "🫀 Arrhythmia Detection",
    subtitle: "Using 8 key cardiac features",
    modelUpload: "📂 Upload model.json (optional)",
    modelNotLoaded: "Default model loaded",
    modelLoaded: "✅ Model loaded from file",
    modelDefault: "✅ Default model active",
    probLabel: "Probability",
    statusLow: "✅ Low Risk",
    statusMid: "⚠️ Borderline",
    statusHigh: "🚨 High Risk",
    adviceLow: "Cardiac indices are within normal range. Recommendation: periodic checkup.",
    adviceMid: "Some indices are outside normal range. Recommendation: consult a physician.",
    adviceHigh: "High arrhythmia probability. Recommendation: immediate cardiology visit.",
    disclaimer: "⚠️ This application is a <strong>university project</strong> for the Artificial Intelligence Laboratory course and is <strong>not a substitute for medical diagnosis</strong>. Please consult a cardiologist for accurate diagnosis.",
    author: "Alireza Cheraghali",
    github_title: "My repository on GitHub",
    year: "Produced 2026",
    features: {
      heart_rate: "Heart Rate",
      pr_interval: "PR Interval",
      qrs_duration: "QRS Duration",
      qt_interval: "QT Interval",
      rr_variability: "RR Variability",
      st_elevation: "ST Elevation",
      t_wave_inversion: "T-Wave Inversion",
      lf_hf_ratio: "LF/HF Ratio",
    },
  },
};

/* ============================================================
   تنظیمات محدوده اسلایدرها (min, max, step)
   ============================================================ */
const RANGES = {
  heart_rate:       { min: 70,  max: 170, step: 1   },
  pr_interval:      { min: 130, max: 210, step: 1   },
  qrs_duration:     { min: 85,  max: 155, step: 1   },
  qt_interval:      { min: 370, max: 480, step: 1   },
  rr_variability:   { min: 25,  max: 125, step: 1   },
  st_elevation:     { min: 0.0, max: 0.32, step: 0.01 },
  t_wave_inversion: { min: 0.2, max: 0.95, step: 0.01 },
  lf_hf_ratio:      { min: 0.8, max: 2.8,  step: 0.05 },
};

/* ============================================================
   تبدیل اعداد به فارسی
   ============================================================ */
const FA_DIGITS = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];
function toFaDigits(str) {
  return String(str).replace(/\d/g, d => FA_DIGITS[d]);
}
function fmtVal(v, lang) {
  const s = Number.isInteger(v) ? String(v) : v.toFixed(2);
  return lang === "fa" ? toFaDigits(s) : s;
}

/* ============================================================
   1) بارگذاری مدل پیش‌فرض (fetch از model.json)
   ============================================================ */
async function loadDefaultModel() {
  try {
    // ابتدا تلاش با fetch
    const href = location.href.endsWith('/') ? location.href : location.href + '/';
    const res = await fetch(`${href}model.json`);
    if (res.ok) {
      MODEL = await res.json();
      console.log("✅ model.json از طریق fetch بارگذاری شد");
      return true;
    }
  } catch (e) {
    console.warn("fetch model.json ناموفق:", e.message);
  }

  // اگر fetch نشد و DEFAULT_MODEL_JSON پر است
  if (DEFAULT_MODEL_JSON) {
    MODEL = DEFAULT_MODEL_JSON;
    console.log("✅ مدل از متغیر داخلی بارگذاری شد");
    return true;
  }

  console.warn("⚠️ هیچ مدلی بارگذاری نشد. لطفاً model.json را کنار index.html قرار دهید.");
  return false;
}

/* ============================================================
   2) بارگذاری مدل از فایل (اختیاری)
   ============================================================ */
document.getElementById("modelFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    MODEL = JSON.parse(text);
    document.getElementById("modelSection").classList.add("loaded");
    document.getElementById("modelStatus").textContent =
      t("modelLoaded") + ` (${MODEL.n_estimators} trees)`;
    buildSliders();
    updatePrediction();
    console.log("✅ مدل از فایل بارگذاری شد");
  } catch (err) {
    document.getElementById("modelStatus").textContent = "❌ Error: " + err.message;
  }
});

/* ============================================================
   3) تابع پیش‌بینی RandomForest
   ============================================================ */
function predictTree(tree, x) {
  let node = 0;
  while (tree.children_left[node] !== -1) {
    const f = tree.feature[node];
    const t = tree.threshold[node];
    node = (x[f] <= t) ? tree.children_left[node] : tree.children_right[node];
  }
  return tree.value[node];
}

/*function predictForest(model, x) {
  const votes = new Array(model.n_classes).fill(0);
  for (const tree of model.estimators) {
    const v = predictTree(tree, x);
    const sum = v.reduce((a, b) => a + b, 0) || 1;
    for (let i = 0; i < model.n_classes; i++) votes[i] += v[i] / sum;
  }
  return votes.map(v => v / model.estimators.length);
}*/

function predictForest(model, x) {
  const nClasses = model.n_classes;
  const votes = new Array(nClasses).fill(0);

  for (const tree of model.estimators) {
    // برگ را پیدا کن
    let node = 0;
    while (tree.children_left[node] !== -1) {
      const f = tree.feature[node];
      const t = tree.threshold[node];
      node = (x[f] <= t) ? tree.children_left[node] : tree.children_right[node];
    }

    // value تخت است: برای هر گره nClasses مقدار پشت سر هم
    // پس برای گره node، مقادیر در ایندکس‌های node*nClasses تا node*nClasses+nClasses-1 هستند
    const base = node * nClasses;
    let sum = 0;
    for (let c = 0; c < nClasses; c++) sum += tree.value[base + c] || 0;
    if (sum === 0) sum = 1;

    for (let c = 0; c < nClasses; c++) {
      votes[c] += (tree.value[base + c] || 0) / sum;
    }
  }

  return votes.map(v => v / model.estimators.length);
}

/* ============================================================
   4) ساخت اسلایدرها
   ============================================================ */
function buildSliders() {
  if (!MODEL) return;
  const grid = document.getElementById("sliderGrid");
  grid.innerHTML = "";

  MODEL.features.forEach((f, i) => {
    const r = RANGES[f] || { min: 0, max: 100, step: 1 };
    const mean = MODEL.mean[i];
    const defaultVal = Math.min(Math.max(mean, r.min), r.max);

    const div = document.createElement("div");
    div.className = "slider-field";

    const label = document.createElement("label");
    const nameSpan = document.createElement("span");
    nameSpan.dataset.i18n = "feat_" + f;
    nameSpan.textContent = t("features")[f] || f;
    const valSpan = document.createElement("span");
    valSpan.className = "val";
    valSpan.id = "val_" + f;
    valSpan.textContent = fmtVal(defaultVal, LANG);
    label.appendChild(nameSpan);
    label.appendChild(valSpan);

    const input = document.createElement("input");
    input.type = "range";
    input.id = "rng_" + f;
    input.min = r.min;
    input.max = r.max;
    input.step = r.step;
    input.value = defaultVal;
    input.addEventListener("input", () => {
      valSpan.textContent = fmtVal(parseFloat(input.value), LANG);
      updatePrediction();
    });

    const limits = document.createElement("div");
    limits.className = "range-limits";
    limits.innerHTML = `<span>${fmtVal(r.min, LANG)}</span><span>${fmtVal(r.max, LANG)}</span>`;

    div.appendChild(label);
    div.appendChild(input);
    div.appendChild(limits);
    grid.appendChild(div);
  });
}

/* ============================================================
   5) به‌روزرسانی پیش‌بینی (خودکار در حین تغییر)
   ============================================================ */
let rafId = null;
function updatePrediction() {
  if (!MODEL) return;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => {
    // خواندن مقادیر
    const raw = MODEL.features.map(f => parseFloat(document.getElementById("rng_" + f).value));
    // نرمال‌سازی
    const x = raw.map((v, i) => (v - MODEL.mean[i]) / MODEL.scale[i]);
    // پیش‌بینی
    const probs = predictForest(MODEL, x);
    const prob = probs[1];
    currentProbs = { p0: probs[0], p1: prob };

    // نمایش
    renderResult(prob);
  });
}

function renderResult(prob) {
  const pct = prob * 100;
  const pctStr = (LANG === "fa" ? toFaDigits(pct.toFixed(1)) : pct.toFixed(1)) + "%";

  // عدد وسط
  document.getElementById("pct").textContent = pctStr;

  // حلقه
  const circumference = 2 * Math.PI * 58; // ≈ 364.4
  const offset = circumference * (1 - prob);
  const ring = document.getElementById("ringFg");
  ring.style.strokeDashoffset = offset;

  // حالت
  const resultEl = document.getElementById("result");
  resultEl.className = "result";

  let status, advice, cls;
  if (prob < 0.3) {
    cls = "low";
    status = t("statusLow");
    advice = t("adviceLow");
  } else if (prob < 0.7) {
    cls = "mid";
    status = t("statusMid");
    advice = t("adviceMid");
  } else {
    cls = "high";
    status = t("statusHigh");
    advice = t("adviceHigh");
  }
  resultEl.classList.add(cls);
  document.getElementById("status").textContent = status;
  document.getElementById("advice").textContent = advice;
}

/* ============================================================
   6) ترجمه / تعویض زبان
   ============================================================ */
function t(key) {
  const dict = I18N[LANG];
  return key.split(".").reduce((o, k) => o && o[k], dict) || key;
}

function applyLanguage() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = (LANG === "fa") ? "rtl" : "ltr";

  // ترجمه عناصر data-i18n
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (key.startsWith("feat_")) {
      const f = key.slice(5);
      el.textContent = I18N[LANG].features[f] || f;
    } else if (key === "disclaimer") {
      el.innerHTML = I18N[LANG].disclaimer;
    } else {
      const v = key.split(".").reduce((o, k) => o && o[k], I18N[LANG]);
      if (v) el.textContent = v;
    }
  });

  // به‌روزرسانی مقادیر اسلایدرها (فارسی/انگلیسی)
  if (MODEL) {
    MODEL.features.forEach(f => {
      const inp = document.getElementById("rng_" + f);
      const valSpan = document.getElementById("val_" + f);
      if (inp && valSpan) valSpan.textContent = fmtVal(parseFloat(inp.value), LANG);
      // به‌روزرسانی limit ها
      const limits = inp?.parentElement.querySelector(".range-limits");
      if (limits) {
        const r = RANGES[f];
        limits.innerHTML = `<span>${fmtVal(r.min, LANG)}</span><span>${fmtVal(r.max, LANG)}</span>`;
      }
    });
    updatePrediction();
  }

  // دکمه زبان
  document.getElementById("langBtn").textContent = (LANG === "fa") ? "EN" : "فا";
}

document.getElementById("langBtn").addEventListener("click", () => {
  LANG = (LANG === "fa") ? "en" : "fa";
  applyLanguage();
});

/* ============================================================
   7) راه‌اندازی اولیه
   ============================================================ */
(async function initApp(model_url) {
  if (location.href.includes('index.html'))
    location.replace(location.href.replace('index.html', ''))
  applyLanguage();
  const ok = await loadDefaultModel(model_url);
  if (ok) {
    document.getElementById("modelSection").classList.add("loaded");
    document.getElementById("modelStatus").textContent = t("modelDefault");
    buildSliders();
    updatePrediction();
  } else {
    document.getElementById("modelStatus").textContent =
      "⚠️ model.json یافت نشد. لطفاً فایل را بارگذاری کنید.";
  }
})();