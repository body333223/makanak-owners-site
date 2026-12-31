"use strict";
const $ = (id) => document.getElementById(id),
  sheet = $("sheet"),
  content = $("content");
const origin = "https://ovpdlufldilameaoponb.supabase.co",
  base = origin + "/functions/v1/makanak";
const esc = (x) =>
  String(x ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let token = sessionStorage.ownerAccess || "", user, busy = false;
const src = new URLSearchParams(location.search).get("utm_source");
if (src && /^[\w-]{1,35}$/.test(src)) sessionStorage.campaign = src;
async function api(path, body, method = body ? "POST" : "GET") {
  const form = body instanceof FormData;
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(form ? {} : { "Content-Type": "application/json" }),
    },
    body: form ? body : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(55000),
  });
  const data = await res.json();
  if (res.status === 401 && token) {
    sessionStorage.removeItem("ownerAccess");
    token = "";
    location.replace("/");
    throw Error("سجّل الدخول تاني");
  }
  if (!res.ok) throw Error(data.message || "حاول مرة تانية");
  return data;
}
function show(title, html) {
  $("sheetTitle").textContent = title;
  content.innerHTML = html;
  $("error").textContent = "";
  if (!sheet.open) sheet.showModal();
  content.scrollTop = 0;
}
async function run(fn) {
  if (busy) return;
  busy = true;
  const buttons = Array.from(
    document.querySelectorAll("button:not(:disabled)"),
  );
  buttons.forEach((b) => b.disabled = true);
  $("error").textContent = "";
  try {
    await fn();
  } catch (e) {
    if (!sheet.open) {
      show("تعذر إكمال الخطوة", '<button id="retry">إعادة المحاولة</button>');
    }
    if ($("retry")) $("retry").onclick = () => location.reload();
    $("error").textContent = e instanceof TypeError || e instanceof DOMException
      ? "راجع الاتصال وحاول تاني."
      : e.message;
  } finally {
    busy = false;
    buttons.forEach((b) => b.disabled = false);
  }
}
// Keep the controls within the visible part of the screen when a mobile keyboard opens.
if (window.visualViewport) {
  const viewport = window.visualViewport;
  function fitDialogs() {
    if (viewport.scale !== 1) return;
    const root = document.documentElement.style;
    root.setProperty("--visible-height", viewport.height + "px");
    root.setProperty("--visible-middle", (viewport.offsetTop + viewport.height / 2) + "px");
  }
  viewport.addEventListener("resize", fitDialogs);
  viewport.addEventListener("scroll", fitDialogs);
  fitDialogs();
}
sheet.oncancel = (e) => {
  if (busy) e.preventDefault();
};
$("close").onclick = () => sheet.close();
$("policy").onclick = () => $("terms").showModal();
function bind(fn) {
  const form = content.querySelector("form");
  form.onsubmit = (e) => {
    e.preventDefault();
    run(() => fn(Object.fromEntries(new FormData(form)), form));
  };
}
const field = (name, label, type = "text", extra = "required", value = "") =>
  `<label>${label}<input type="${type}" name="${name}" ${extra} value="${
    esc(value)
  }"></label>`;
const profileFields = () =>
  field(
    "name",
    "الاسم بالكامل",
    "text",
    'required minlength="2" maxlength="80"',
  ) +
  field(
    "phone",
    "رقم الموبايل للإدارة فقط",
    "tel",
    'required pattern="(01[0125][0-9]{8}|[+]201[0125][0-9]{8})" placeholder="01xxxxxxxxx" dir="ltr"',
  ) +
  `<label><input type="checkbox" required> أوافق على <button type="button" class="link" id="termsLink">الشروط والخصوصية</button></label>`;
const profile = (x) => ({
  name: x.name.trim(),
  phone: x.phone.replace(/^0/, "+20"),
  role: "owner",
  acceptTerms: true,
  termsVersion: "2026-10-06",
});
function auth(login = false) {
  show(
    login ? "دخول الملّاك" : "سجّل كمالك",
    `<form><button class="outline google" type="button" id="google"><b>G</b> متابعة بحساب جوجل</button>${
      field(
        "email",
        "أو بالبريد الإلكتروني",
        "email",
        'dir="ltr" required autocomplete="email"',
      )
    }${
      login
        ? field(
          "password",
          "كلمة المرور",
          "password",
          'required autocomplete="current-password"',
        )
        : ""
    }<button>${
      login ? "دخول" : "ابعت كود على البريد"
    }</button><button type="button" class="link" id="switch">${
      login ? "إنشاء حساب مالك" : "عندي حساب بالفعل"
    }</button></form>`,
  );
  $("switch").onclick = () => auth(!login);
  $("google").onclick = () => run(google);
  bind(async (x) => {
    if (login) return enter(await api("/auth/login", x));
    const email = x.email.trim();
    await api("/auth/email/request-code", { email, purpose: "registration" });
    show(
      "تأكيد البريد",
      `<form><small>بعتنا كود على ${
        esc(email)
      }. راجع البريد غير المرغوب فيه لو مش ظاهر.</small>${
        field(
          "code",
          "كود التحقق",
          "text",
          'required autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}"',
        )
      }${profileFields()}${
        field(
          "password",
          "كلمة المرور، ٨ حروف على الأقل",
          "password",
          'required minlength="8" maxlength="128" autocomplete="new-password"',
        )
      }<button>أنشئ الحساب</button><button type="button" id="resend" class="link">إعادة إرسال الكود</button></form>`,
    );
    $("termsLink").onclick = $("policy").onclick;
    $("resend").onclick = () =>
      run(async () => {
        await api("/auth/email/request-code", {
          email,
          purpose: "registration",
        });
        $("resend").textContent = "تم الإرسال";
      });
    bind(async (x) => {
      const { verificationToken } = await api("/auth/email/verify-code", {
        email,
        purpose: "registration",
        code: x.code,
      });
      await enter(
        await api("/auth/register", {
          ...profile(x),
          email,
          password: x.password,
          emailVerificationToken: verificationToken,
        }),
      );
    });
  });
}
const encode = (b) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll("+", "-")
    .replaceAll("/", "_").replace(/=+$/, "");
async function google() {
  const verifier = encode(crypto.getRandomValues(new Uint8Array(48)));
  sessionStorage.ownerPKCE = verifier;
  const params = new URLSearchParams({
    provider: "google",
    redirect_to: location.origin + "/",
    code_challenge_method: "s256",
    code_challenge: encode(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
    ),
    prompt: "select_account",
  });
  location.assign(origin + "/auth/v1/authorize?" + params);
}
async function callback(code) {
  const verifier = sessionStorage.ownerPKCE;
  sessionStorage.removeItem("ownerPKCE");
  history.replaceState(null, "", "/");
  if (!verifier || !code) throw Error("ابدأ تسجيل جوجل من جديد.");
  const r = await fetch(origin + "/auth/v1/token?grant_type=pkce", {
    method: "POST",
    headers: {
      apikey: "sb_publishable_HYvFenywcLJu6tq4ieFk3A_Xk65gEBS",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
  });
  if (!r.ok) throw Error("تعذر تأكيد حساب جوجل. جرّب تسجيل الدخول بالبريد.");
  token = (await r.json()).access_token;
  const me = await api("/auth/social", {});
  if (!me.needsProfile) return enter(me);
  show(
    "كمّل بيانات المالك",
    `<form>${profileFields()}<button>إنشاء حساب مالك</button></form>`,
  );
  $("termsLink").onclick = $("policy").onclick;
  bind(async (x) => enter(await api("/auth/social", profile(x))));
}
async function enter(me) {
  token = me.token || token;
  if (me.role !== "owner") {
    token = "";
    sessionStorage.removeItem("ownerAccess");
    throw Error("الحساب ده مش حساب مالك. استخدم بريد مالك مختلف.");
  }
  user = me;
  sessionStorage.ownerAccess = token;
  sheet.close();
  $("landing").hidden = true;
  $("account").hidden = false;
  $("start").hidden = true;
  $("login").textContent = "خروج";
  $("login").onclick = () =>
    run(async () => {
      try {
        await api("/auth/logout", {});
      } finally {
        sessionStorage.removeItem("ownerAccess");
        location.replace("/");
      }
    });
  await dashboard();
}
async function dashboard() {
  const root = $("account");
  root.innerHTML = "<p>بنحمّل عقاراتك…</p>";
  const { founder } = await api("/auth/owner-join", {
    source: sessionStorage.campaign || "direct",
  });
  const homes = user.status === "rejected"
    ? []
    : await api("/apartments/owner/" + user.uid);
  root.innerHTML = `<div class="row"><h2>أهلًا، ${
    esc(user.name)
  }</h2><button class="outline" id="refresh">تحديث</button></div><p class="note">${
    user.isApproved
      ? "حساب مالك معتمد"
      : user.status === "pending_approval"
      ? "حسابك قيد المراجعة. تقدر تضيف عقارك دلوقتي وهيظهر بعد اعتماد الحساب والإعلان."
      : "لم يتم اعتماد الحساب. راجع الإدارة."
  }</p><div class="row"><h3>عقاراتي (${homes.length})</h3>${
    user.status === "rejected" ? "" : '<button id="new">+ إضافة عقار</button>'
  }</div><div class="list">${
    homes.map((h, i) =>
      `<div class="unit row"><img src="${
        esc(h.images[0])
      }" alt=""><div><strong>${esc(h.title)}</strong><small>${esc(h.city)} · ${
        h.reviewStatus === "approved"
          ? (h.isAvailable ? "معتمد" : "متوقف")
          : h.reviewStatus === "rejected"
          ? "مرفوض"
          : "قيد المراجعة"
      }</small>${
        esc(h.reviewReason)
      }</div><button class="outline" data-i="${i}">تعديل</button></div>`
    ).join("") || "<p>مفيش عقارات مسجّلة لسه.</p>"
  }</div>`;
  if (founder) root.querySelector("h2").append(" · مالك مؤسّس");
  $("refresh").onclick = () => run(async () => enter(await api("/auth/me")));
  if ($("new")) $("new").onclick = () => editor({});
  root.querySelectorAll("[data-i]").forEach((btn) =>
    btn.onclick = () => editor(homes[btn.dataset.i])
  );
}

async function compress(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    for (let width = 1440; width >= 400; width *= .78) {
      const scale = Math.min(1, width / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", .8)
      );
      if (blob && blob.size <= 195000) return blob;
    }
    throw Error("الصورة كبيرة جدًا. اختار صورة أصغر.");
  } finally {
    bitmap.close();
  }
}
function editor(h) {
  const text = (key, label, extra = 'required maxlength="100"') =>
    field(key, label, "text", extra, h[key]);
  const n = (key, label, min = 1, max = 100) =>
    field(
      key,
      label,
      "number",
      `required min="${min}" max="${max}"`,
      h[key] ?? min,
    );
  const prices = [
    ["monthlyPrice", "شهري"],
    ["dailyPrice", "يومي"],
    ["yearlyPrice", "سنوي"],
    ["semesterPrice", "ترم"],
    ["academicYearPrice", "سنة دراسية"],
  ];
  show(
    h.id ? "تعديل وإعادة مراجعة" : "إضافة عقار",
    `<form>
 <label>نوع السكن<select id="kind" name="kind"><option value="general">شقة كاملة</option><option value="students">شقة للطلاب</option><option value="bed">سرير في سكن طلاب</option></select></label>
 ${text("title", "عنوان الإعلان")}<div class="duo">${text("city", "المدينة")}${
      text("address", "الحي فقط")
    }</div>
 <label>وصف السكن<textarea name="description" required maxlength="2000">${
      esc(h.description)
    }</textarea></label>
 <div class="duo">${n("bedrooms", "غرف النوم")}${n("bathrooms", "الحمامات")}${
      n("area", "المساحة بالمتر", 1, 100000)
    }${n("maxGuests", "أقصى عدد للنزلاء")}</div>
 ${
      field(
        "amenities",
        "المميزات، افصل بينها بفاصلة",
        "text",
        'maxlength="400"',
        h.amenities?.join("، "),
      )
    }
 <div id="academic" class="duo">${
      text("university", "الجامعة")
    }<label>السكن متاح لـ<select name="studentGender"><option value="male">طلاب</option><option value="female" ${
      h.studentGender === "female" ? "selected" : ""
    }>طالبات</option></select></label>
 ${n("studentCapacity", "سعة الشقة")}${
      n("currentResidents", "الطلاب الموجودين", 0)
    }${n("semesterMonths", "شهور الترم", 3, 6)}${
      n("academicYearMonths", "شهور السنة الدراسية", 7, 12)
    }</div>
 <div id="bed" class="duo">${n("roomCapacity", "سعة الغرفة", 1, 20)}${
      n("availableBeds", "الأسرة المتاحة", 1, 20)
    }</div>
 <strong>الإيجار بالجنيه لكل مدة متاحة</strong><small>اكتب سعر السرير الواحد لو بتعرض سرير. سيب المدة غير المتاحة فاضية.</small>
 <div class="duo">${
      prices.map(([k, label]) =>
        field(k, label, "number", 'min="1" max="100000000"', h[k] || "")
      ).join("")
    }</div>
 ${text("cancellationPolicy", "شروط الحجز والإلغاء", 'maxlength="500"')}
 <details ${
      h.pin ? "open" : ""
    }><summary>موقع العقار الدقيق (اختياري)</summary><p>استخدم موقعك لو أنت في الشقة، أو الصق الإحداثيات من خرائط جوجل. الموقع للإدارة وللمستأجر بعد التأكيد.</p>
 ${
      field(
        "pin",
        "خط العرض، خط الطول",
        "text",
        'dir="ltr" placeholder="30.04, 31.23"',
        h.pin?.join(", "),
      )
    }
 <button type="button" class="link" id="locate">استخدم موقعي</button></details>
 <label class="fileField">صور العقار (من ١ إلى ٦)<span><b>اختار الصور</b><small aria-live="polite">لم تُحدّد صور</small><input type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple ${
      h.id ? "" : "required"
    }></span></label>
 <small>${
      h.id ? "اختيار صور جديدة هيستبدل كل الصور القديمة. " : ""
    }صور السكن فقط. ممنوع المستندات وبيانات التواصل.</small>
 <label class="fileField">فيديو جولة اختياري (MP4 حتى ١٠ ميجا، ٥ دقائق)<span><b>اختار الفيديو</b><small aria-live="polite">لم تُحدّد فيديو</small><input type="file" name="tour" accept="video/mp4"></span></label>
 <button id="submitHome">إرسال للمراجعة</button></form>`,
  );
  const f = content.querySelector("form"), kind = $("kind");
  for (const input of f.querySelectorAll('input[type="file"]')) {
    const status = input.previousElementSibling;
    const empty = status.textContent;
    status.dir = "auto";
    input.addEventListener("change", () => {
      const files = input.files;
      status.textContent = !files.length ? empty : files.length === 1
        ? files[0].name
        : "عدد الصور المختارة " + files.length.toLocaleString("ar-EG");
    });
  }
  kind.value = h.listingType === "bed" ? "bed" : h.housingCategory || "general";
  const toggle = (el, off) => {
    el.hidden = off;
    el.querySelectorAll("input,select").forEach((x) => x.disabled = off);
  };
  kind.onchange = () => {
    toggle($("academic"), kind.value === "general");
    toggle($("bed"), kind.value !== "bed");
    prices.forEach(([k], i) =>
      toggle(
        f.elements[k].parentElement,
        (i < 3) !== (kind.value === "general"),
      )
    );
  };
  kind.onchange();
  $("locate").onclick = () =>
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      f.elements.pin.value = coords.latitude + ", " + coords.longitude;
    }, () => {
      $("error").textContent =
        "تعذر تحديد الموقع. اكتب الإحداثيات أو تخطى الخطوة.";
    }, { timeout: 9000 });
  bind(async (x) => {
    const data = {
      housingCategory: x.kind === "general" ? "general" : "students",
      listingType: x.kind === "bed" ? "bed" : "apartment",
      amenities: x.amenities.split(/[,،]/).map((v) => v.trim()).filter(Boolean),
      availableRentTypes: [],
      images: h.images,
      securityDeposit: h.securityDeposit || 0,
      source: sessionStorage.campaign || "direct",
      pin: null,
    };
    for (
      const key of [
        "city",
        "address",
        "title",
        "description",
        "university",
        "studentGender",
        "cancellationPolicy",
      ]
    ) if (x[key]) data[key] = x[key].trim();
    for (const el of f.querySelectorAll("input[type=number]:enabled")) {
      data[el.name] = Number(el.value);
    }
    for (const [k, label] of prices) {
      if (data[k] > 0) data.availableRentTypes.push(label);
    }
    if (!data.availableRentTypes.length) {
      throw Error("اكتب سعر مدة واحدة على الأقل.");
    }
    if (
      data.currentResidents > data.studentCapacity ||
      data.availableBeds > data.roomCapacity ||
      data.availableBeds > data.studentCapacity - data.currentResidents
    ) throw Error("راجع سعة السكن وعدد الأسرّة المتاحة.");
    if (x.pin.trim()) {
      const match = x.pin.trim().match(
        /^(?:https:\/\/(?:www\.)?google\.com\/maps\?q=)?(-?\d{1,3}(?:\.\d+)?)\s*[,،]\s*(-?\d{1,3}(?:\.\d+)?)$/,
      );
      if (!match || Math.abs(+match[1]) > 90 || Math.abs(+match[2]) > 180) {
        throw Error("اكتب الإحداثيات بالشكل 30.04, 31.23");
      }
      data.pin = [+match[1], +match[2]];
    }
    const photos = [...f.elements.photos.files];
    if (photos.length > 6 || photos.some((p) => p.size > 15000000)) {
      throw Error("ارفع حتى ٦ صور، كل واحدة أقل من ١٥ ميجا.");
    }
    if (x.tour.size > 10000000) throw Error("الفيديو أكبر من ١٠ ميجا.");
    $("submitHome").textContent = "جاري حفظ الإعلان…";
    try {
      if (photos.length) {
        const upload = new FormData();
        for (const p of photos) {
          upload.append("files", await compress(p), "home.jpg");
        }
        data.images = (await api("/apartments/upload-images", upload)).urls;
      }
      if (x.tour.size) {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.src = URL.createObjectURL(x.tour);
        try {
          await new Promise((res, rej) => {
            v.onloadedmetadata = res;
            v.onerror = () => rej(Error("اختار فيديو MP4 صالح."));
          });
          if (!(v.duration > 0 && v.duration <= 300)) {
            throw Error("اختار فيديو مدته ٥ دقائق أو أقل.");
          }
        } finally {
          URL.revokeObjectURL(v.src);
        }
        const upload = new FormData();
        upload.append("files", x.tour);
        data.videoUrl = (await api("/apartments/upload-video", upload)).url;
      } else if (h.videoUrl) data.videoUrl = h.videoUrl;
      await api(
        "/apartments" + (h.id ? "/" + h.id : ""),
        data,
        h.id ? "PUT" : "POST",
      );
      sheet.close();
      await dashboard();
    } finally {
      if ($("submitHome")) $("submitHome").textContent = "إرسال للمراجعة";
    }
  });
}
$("start").onclick = () => auth();
$("login").onclick = () => auth(true);
const query = new URLSearchParams(location.search);
if (query.has("code") || query.has("error")) {
  run(() => callback(query.get("code")));
} else if (token && location.pathname.startsWith("/owners/")) {
  run(async () => enter(await api("/auth/me")));
} else if (token) {
  $("login").textContent = "حسابي";
  $("start").textContent = "إدارة عقاراتي";
  $("login").onclick = $("start").onclick = () => location.assign("/owners/");
} else if (query.get("mode") === "login") auth(true);
else if (query.get("mode") === "register") auth();
