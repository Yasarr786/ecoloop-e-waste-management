// EcoLoop - application logic (state, pages, roles, events).
// Data is stored in the browser (localStorage). See README.md.

const STATUSES = [
  "Pending",
  "Approved",
  "Collection Scheduled",
  "Collected",
  "Recycling Completed",
];

const CATS = [
  "Mobile phones",
  "Laptops",
  "Computers",
  "Chargers",
  "Batteries",
  "Keyboards",
  "Cables",
  "Tablets",
  "Other electronics",
];

const ICON = {
  "Mobile phones": "📱",
  Laptops: "💻",
  Computers: "🖥️",
  Chargers: "🔌",
  Batteries: "🔋",
  Keyboards: "⌨️",
  Cables: "🧵",
  Tablets: "📟",
  "Other electronics": "📻",
};

const CONDS = ["Working", "Damaged", "Not working"];

const CENTRES0 = [
  [
    "Green Circuit Hub",
    "Chennai, Tamil Nadu",
    "Mobile phones, Laptops, Tablets, Chargers",
    "+91 90000 00001",
    "Mon–Sat, 9:00–18:00",
  ],
  [
    "Loop Point Collection",
    "Tiruchirappalli, Tamil Nadu",
    "Computers, Keyboards, Cables, Other electronics",
    "+91 90000 00002",
    "Mon–Fri, 10:00–17:00",
  ],
  [
    "Battery Safe Drop",
    "Coimbatore, Tamil Nadu",
    "Batteries, Chargers, Mobile phones",
    "+91 90000 00003",
    "Daily, 8:00–20:00",
  ],
  [
    "Campus E-Drive Point",
    "Kattankulathur, Tamil Nadu",
    "Laptops, Computers, Keyboards, Cables",
    "+91 90000 00004",
    "Mon–Sat, 9:30–16:30",
  ],
  [
    "Metro Tech Return",
    "Bengaluru, Karnataka",
    "Mobile phones, Tablets, Laptops, Batteries",
    "+91 90000 00005",
    "Tue–Sun, 10:00–19:00",
  ],
  [
    "Open Loop Depot",
    "Hyderabad, Telangana",
    "Computers, Cables, Chargers, Other electronics",
    "+91 90000 00006",
    "Mon–Fri, 9:00–17:00",
  ],
];

const GEO = {
  "Green Circuit Hub": [13.0827, 80.2707],
  "Loop Point Collection": [10.7905, 78.7047],
  "Battery Safe Drop": [11.0168, 76.9558],
  "Campus E-Drive Point": [12.8231, 80.0442],
  "Metro Tech Return": [12.9716, 77.5946],
  "Open Loop Depot": [17.385, 78.4867],
};

const CKEY = "ecoloop.centres.v1";

let CENTRES = (() => {
  try {
    const x = JSON.parse(localStorage.getItem(CKEY));
    if (x && x.length) return x;
  } catch (e) {}
  return CENTRES0.map((c, i) => [...c, GEO[c[0]][0], GEO[c[0]][1], "C" + (i + 1)]);
})();

const saveCentres = () => {
  try {
    localStorage.setItem(CKEY, JSON.stringify(CENTRES));
  } catch (e) {}
};

const KEY = "ecoloop.requests.v1";

let mem = [];

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch (e) {
    return mem;
  }
};

const save = (d) => {
  mem = d;
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch (e) {}
};

let data = load(),
  S = { q: "", cat: "All", menu: false, role: "user", dots: false, arm: "" };

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const fmt = (t) =>
  new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const kg = (n) => (Math.round(n * 10) / 10).toLocaleString("en-IN");

function genId() {
  let id;
  do {
    id =
      "EL-" +
      Date.now().toString(36).toUpperCase().slice(-5) +
      Math.random().toString(36).toUpperCase().slice(2, 4);
  } while (data.some((r) => r.id === id));
  return id;
}

function toast(m) {
  const t = document.getElementById("toast");
  t.textContent = m;
  t.classList.remove("hidden");
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.add("hidden"), 2600);
}

function stats(L = D()) {
  const done = (r) => ["Collected", "Recycling Completed"].includes(r.status);
  return {
    items: L.reduce((a, r) => a + r.qty, 0),
    reqs: L.length,
    pending: L.filter((r) => r.status === "Pending").length,
    completed: L.filter(done).length,
    kg: L.filter(done).reduce((a, r) => a + r.qty * r.weight, 0),
  };
}

const badge = (s) => {
  const c = [
    "bg-amber-100 text-amber-900",
    "bg-sky-100 text-sky-900",
    "bg-violet-100 text-violet-900",
    "bg-emerald-100 text-emerald-900",
    "bg-emerald-600 text-white",
  ][STATUSES.indexOf(s)];
  return `<span class="inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${c}">${esc(s)}</span>`;
};

const bars = (rows, max) =>
  rows
    .map(
      ([l, v]) =>
        `<div class="mb-2"><div class="flex justify-between text-sm"><span>${esc(l)}</span><b>${v}</b></div><div class="h-2.5 rounded-full bg-emerald-50"><div class="h-2.5 rounded-full bg-emerald-600" style="width:${max ? Math.round((v / max) * 100) : 0}%"></div></div></div>`,
    )
    .join("");

const empty = (t, l, h) =>
  `<div class="card p-8 text-center"><p class="text-lg font-semibold">${t}</p><a href="#${h}" class="btn btn-p mt-4">${l}</a></div>`;

function home() {
  const s = stats(data);
  const how = [
    ["📝", "Register", "Describe your item, its condition and weight."],
    ["📅", "Request pickup", "Add your address and contact number."],
    ["🚚", "Get collected", "Track the request from Pending to Collected."],
    ["♻️", "Recycled", "Final status shows recycling is complete."],
  ];
  const faq = [
    [
      "What counts as e-waste?",
      "Anything with a plug, battery or circuit board that no longer works or is no longer needed: phones, laptops, chargers, cables and more.",
    ],
    [
      "Is this a real collection service?",
      "No. EcoLoop is a course prototype. Requests are stored in your browser and status changes are simulated.",
    ],
    [
      "Can I put batteries in the bin?",
      "No. Batteries can leak or catch fire. Keep them separate and hand them to a battery drop point.",
    ],
    [
      "Is my data sent anywhere?",
      "No. Everything is saved in your browser’s localStorage on this device.",
    ],
  ];
  return `<section class="grid items-center gap-8 md:grid-cols-2"><div>
<p class="mb-3 inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-900">Recycle Smarter. Live Greener.</p>
<h1 class="font-display text-4xl font-bold leading-tight md:text-5xl">Give Your E-Waste a Second Life</h1>
<p class="mt-4 max-w-md text-lg text-emerald-950/75">Log old phones, laptops and batteries, request a pickup and follow each item until it is recycled. Responsible disposal, one request at a time.</p>
<div class="mt-6 flex flex-wrap gap-3"><a href="#signup" class="btn btn-p">Get started</a><a href="#awareness" class="btn btn-o">Explore recycling</a></div><p class="mt-4 text-sm text-emerald-950/70">Collector or recycler? <a href="#signup" data-act="joincol" class="font-semibold text-emerald-700 underline">Join as a collector</a> and receive pickup requests in your area.</p></div>
<div class="card grid place-items-center bg-gradient-to-br from-emerald-50 to-white p-6"><svg viewBox="0 0 300 260" class="w-full max-w-sm" role="img" aria-label="Loop showing a device being collected, recycled and reused">
<circle cx="150" cy="130" r="95" fill="none" stroke="#a7d9bf" stroke-width="14" stroke-dasharray="8 10"/><circle cx="150" cy="130" r="95" fill="none" stroke="#059669" stroke-width="14" stroke-dasharray="180 420" stroke-linecap="round" transform="rotate(-90 150 130)"/>
<g font-size="34" text-anchor="middle"><text x="150" y="28">📱</text><text x="258" y="142">🚚</text><text x="150" y="250">♻️</text><text x="42" y="142">🔩</text></g>
<text x="150" y="126" text-anchor="middle" font-family="Fraunces,serif" font-size="22" font-weight="700" fill="#065f46">${s.reqs}</text><text x="150" y="146" text-anchor="middle" font-size="12" fill="#4b6b5c">requests logged</text></svg></div></section>
<section class="mt-14"><h2 class="font-display text-2xl font-bold">How it works</h2><div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">${how.map((h, i) => `<div class="card p-5"><div class="text-3xl">${h[0]}</div><h3 class="mt-2 font-semibold">${i + 1}. ${h[1]}</h3><p class="mt-1 text-sm text-emerald-950/70">${h[2]}</p></div>`).join("")}</div></section>
<section class="mt-14 grid gap-6 md:grid-cols-2"><div class="card p-6"><h2 class="font-display text-2xl font-bold">Why e-waste matters</h2><p class="mt-2 text-emerald-950/75">Old electronics contain metals worth recovering and substances that harm soil and water when dumped. Recycling keeps both in check.</p></div>
<div class="card p-6"><h2 class="font-display text-2xl font-bold">Benefits of recycling</h2><ul class="mt-2 list-disc space-y-1 pl-5 text-emerald-950/75"><li>Recovers metals and plastics for reuse</li><li>Keeps toxic materials out of landfill</li><li>Reduces demand for new raw materials</li><li>Lets working devices find a second owner</li></ul></div></section>
<section class="mt-14"><h2 class="font-display text-2xl font-bold">What you can register</h2><div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">${CATS.map((c) => `<a href="#register" class="card p-4 text-center hover:bg-emerald-50"><div class="text-3xl">${ICON[c]}</div><p class="mt-1 text-sm font-medium">${c}</p></a>`).join("")}</div></section>
<section class="mt-14"><h2 class="font-display text-2xl font-bold">Live statistics from your saved data</h2><div class="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">${[
    ["Items registered", s.items],
    ["Requests", s.reqs],
    ["Collected", s.completed],
    ["Estimated kg collected", kg(s.kg)],
  ]
    .map(
      (x) =>
        `<div class="card p-5"><p class="text-sm text-emerald-950/70">${x[0]}</p><p class="font-display text-3xl font-bold text-emerald-700">${x[1]}</p></div>`,
    )
    .join("")}</div></section>
<section class="mt-14 max-w-3xl"><h2 class="font-display text-2xl font-bold">Frequently asked questions</h2><div class="mt-4 space-y-2">${faq.map((f) => `<details class="card px-4 py-3"><summary class="cursor-pointer font-semibold">${f[0]}</summary><p class="mt-2 text-emerald-950/75">${f[1]}</p></details>`).join("")}</div></section>`;
}

function dashboard() {
  const s = stats();
  if (!D().length)
    return `<h1 class="font-display text-3xl font-bold">Dashboard</h1><div class="mt-4">${empty("No requests yet. Register your first item to see statistics.", "Register waste", "register")}<p class="mt-4 text-center"></p></div>`;
  const byS = STATUSES.map((x) => [x, D().filter((r) => r.status === x).length]),
    cc = {};
  D().forEach((r) => (cc[r.category] = (cc[r.category] || 0) + r.qty));
  const byC = Object.entries(cc).sort((a, b) => b[1] - a[1]);
  const cards = [
    ["Registered items", s.items],
    ["Recycling requests", s.reqs],
    ["Pending requests", s.pending],
    ["Completed collections", s.completed],
    ["Est. kg collected", kg(s.kg)],
  ];
  return `<h1 class="font-display text-3xl font-bold">Dashboard</h1><div class="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-5">${cards.map((c) => `<div class="card p-4"><p class="text-sm text-emerald-950/70">${c[0]}</p><p class="font-display text-3xl font-bold text-emerald-700">${c[1]}</p></div>`).join("")}</div>
<p class="mt-2 text-xs text-emerald-950/60">Weight is estimated from user-entered weight × quantity, counted once an item is collected.</p>
<div class="mt-6 grid gap-4 md:grid-cols-2"><div class="card p-5"><h2 class="mb-3 font-semibold">Requests by status</h2>${bars(byS, Math.max(...byS.map((x) => x[1])))}</div><div class="card p-5"><h2 class="mb-3 font-semibold">Items by category</h2>${bars(byC, byC[0][1])}</div></div>
<div class="card mt-6 p-5"><h2 class="mb-3 font-semibold">Recent requests</h2><div class="overflow-box"><table class="w-full min-w-[520px] text-left text-sm"><thead class="text-emerald-950/60"><tr><th class="py-2">ID</th><th>Item</th><th>Category</th><th>Date</th><th>Status</th></tr></thead><tbody>${[
    ...D(),
  ]
    .reverse()
    .slice(0, 5)
    .map(
      (r) =>
        `<tr class="border-t border-emerald-100"><td class="py-2 font-mono">${esc(r.id)}</td><td>${esc(r.name)}</td><td>${esc(r.category)}</td><td>${fmt(r.date)}</td><td>${badge(r.status)}</td></tr>`,
    )
    .join("")}</tbody></table></div></div>`;
}

function register() {
  const f = (l, n, x = "") =>
    `<label class="block text-sm font-medium">${l}<input name="${n}" class="inp mt-1" ${x}></label>`;
  return `<h1 class="font-display text-3xl font-bold">Register e-waste</h1><form id="reg" class="card mt-4 grid gap-4 p-5 md:grid-cols-2" novalidate>
${f("Item name", "name", 'maxlength="80" placeholder="e.g. Old Android phone"')}
<label class="block text-sm font-medium">Category<select name="category" class="inp mt-1">${CATS.map((c) => `<option>${c}</option>`).join("")}</select></label>
${f("Brand", "brand", 'maxlength="40"')}
<label class="block text-sm font-medium">Condition<select name="condition" class="inp mt-1">${CONDS.map((c) => `<option>${c}</option>`).join("")}</select></label>
${f("Quantity", "qty", 'type="number" min="1" max="100" value="1"')}${f("Estimated weight per item (kg)", "weight", 'type="number" step="0.1" min="0.1" max="100" placeholder="0.2"')}
${f("Your name", "user", 'maxlength="60" value="' + esc((ME && ME.name) || "") + '"')}${f("Contact number", "phone", 'inputmode="tel" placeholder="+91 98765 43210" value="' + esc((ME && ME.phone) || "") + '"')}
${f("City / area", "city", 'maxlength="40" placeholder="e.g. Chennai"')}<label class="block text-sm font-medium md:col-span-2">Collection address<textarea name="address" rows="2" maxlength="200" class="inp mt-1"></textarea></label>
<label class="block text-sm font-medium md:col-span-2">Description (optional)<textarea name="desc" rows="2" maxlength="300" class="inp mt-1"></textarea></label>
${centreSelect()}<p id="err" role="alert" class="text-sm font-medium text-red-700 md:col-span-2"></p>
<div class="md:col-span-2"><button class="btn btn-p">Submit request</button></div></form><div id="done"></div>`;
}

function trackList() {
  const q = S.q.toLowerCase();
  const rows = mine()
    .filter((r) => !q || (r.id + r.name + r.category).toLowerCase().includes(q))
    .reverse();
  if (!rows.length)
    return S.q
      ? `<p class="card p-6 text-center">No request matches “${esc(S.q)}”. Check the ID or clear the search.</p>`
      : empty("You have no requests yet.", "Register waste", "register");
  return rows
    .map((r) => {
      const at = STATUSES.indexOf(r.status);
      return `<article class="card p-5"><div class="flex flex-wrap items-start justify-between gap-2"><div><p class="font-mono text-sm text-emerald-700">${esc(r.id)}</p><h3 class="text-lg font-semibold">${ICON[r.category] || ""} ${esc(r.name)}</h3><p class="text-sm text-emerald-950/70">${esc(r.category)} · ${r.qty} item(s) · submitted ${fmt(r.date)}</p></div>${badge(r.status)}</div>
<ol class="mt-4 grid gap-2 sm:grid-cols-5">${STATUSES.map((s, i) => {
        const h = (r.history || []).find((x) => x.status === s);
        return `<li class="rounded-lg p-2 text-xs ${i <= at ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-900/70"}"><b>${i < at ? "✓ " : ""}${s}</b><br>${h ? fmt(h.at) : "Waiting"}</li>`;
      }).join("")}</ol>${nextStep(r)}</article>`;
    })
    .join("");
}

function track() {
  if (!ME) return gate("track your requests");
  return `<h1 class="font-display text-3xl font-bold">Track requests</h1><p class="mt-1 text-sm text-emerald-950/70">Each update is made by your collector. Status changes are simulated in this prototype.</p><input id="q" class="inp mt-4 max-w-md" placeholder="Search by ID, item or category" value="${esc(S.q)}" aria-label="Search requests"><div id="list" class="mt-4 grid gap-4">${trackList()}</div>${markSeen()}`;
}

function centreList() {
  const q = S.q.toLowerCase();
  const r = [...CENTRES]
    .sort(byDist)
    .filter(
      (c) =>
        (S.cat === "All" || c[2].includes(S.cat)) &&
        (!q || (c[0] + c[1]).toLowerCase().includes(q)),
    );
  return r.length
    ? r
        .map(
          (c) =>
            `<article class="card p-5"><span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">SAMPLE · not verified</span><h3 class="mt-2 text-lg font-semibold">${c[0]}</h3>${dist(c)}<p class="text-sm">📍 ${c[1]}</p><p class="mt-2 text-sm"><b>Accepts:</b> ${c[2]}</p><p class="text-sm">📞 ${c[3]}</p><p class="text-sm">🕒 ${c[4]}</p></article>`,
        )
        .join("")
    : `<p class="card p-6 text-center md:col-span-2">No sample centres match. Try another city or category.</p>`;
}

function centres() {
  return `<h1 class="font-display text-3xl font-bold">Recycling centres</h1><p class="mt-1 text-sm text-emerald-950/70">These are invented sample centres for the demo. They are not real, authorised or verified facilities.</p><div class="mt-4 flex flex-wrap gap-3"><input id="q" class="inp max-w-xs" placeholder="Search name or city" value="${esc(S.q)}" aria-label="Search centres"><button class="btn btn-o" data-act="locate">📍 Find centres near me</button><select id="cat" class="inp max-w-xs" aria-label="Filter by category"><option>All</option>${CATS.map((c) => `<option ${S.cat === c ? "selected" : ""}>${c}</option>`).join("")}</select></div><div id="list" class="mt-4 grid gap-4 md:grid-cols-2">${centreList()}</div>`;
}

function awareness() {
  const b = [
    [
      "🌍",
      "What is e-waste?",
      "Discarded electrical and electronic devices: phones, computers, TVs, chargers, batteries and their parts.",
    ],
    [
      "⚠️",
      "Why is it dangerous?",
      "Lead, mercury, cadmium and brominated flame retardants can leak into soil and water. Burning devices releases toxic fumes.",
    ],
    [
      "🧰",
      "How to handle it",
      "Do not break devices open. Wipe your data, keep batteries separate, and hand items to a collection point.",
    ],
    [
      "💚",
      "Benefits of recycling",
      "Valuable metals are recovered, harmful materials are contained and fewer new resources are mined.",
    ],
    [
      "✅",
      "What can be recycled?",
      "Phones, laptops, desktops, tablets, keyboards, mice, cables, chargers, routers, printers and batteries.",
    ],
    [
      "🔋",
      "Safe battery disposal",
      "Tape the terminals of lithium batteries, store them in a cool dry place, never puncture or bin them, and use a battery drop point.",
    ],
  ];
  return `<h1 class="font-display text-3xl font-bold">Learn about e-waste</h1><div class="mt-4 grid gap-4 md:grid-cols-2">${b.map((x) => `<article class="card flex gap-4 p-5"><div class="text-4xl">${x[0]}</div><div><h2 class="font-semibold">${x[1]}</h2><p class="mt-1 text-sm text-emerald-950/75">${x[2]}</p></div></article>`).join("")}</div>
<div class="card mt-6 bg-emerald-50 p-5"><h2 class="font-semibold">Before you hand over a device</h2><ul class="mt-2 list-disc space-y-1 pl-5 text-sm"><li>Back up and factory-reset it. Remove SIM and memory cards.</li><li>Sign out of your accounts.</li><li>Pack damaged or swollen batteries separately and tell the collector.</li></ul></div>`;
}

function adminList() {
  const q = S.q.toLowerCase();
  const rows = data
    .filter((r) => !q || (r.id + r.name + r.user + r.category).toLowerCase().includes(q))
    .reverse();
  if (!rows.length)
    return data.length
      ? `<p class="card p-6 text-center">No request matches your search.</p>`
      : `<p class="card p-6 text-center">No requests to manage yet.</p>`;
  return `<div class="card overflow-box"><table class="w-full min-w-[820px] text-left text-sm"><thead class="text-emerald-950/60"><tr><th class="p-3">ID</th><th>Item</th><th>User</th><th>Status</th><th>Collector</th><th></th></tr></thead><tbody>${rows
    .map(
      (
        r,
      ) => `<tr class="border-t border-emerald-100"><td class="p-3 font-mono">${esc(r.id)}</td><td>${esc(r.name)}<br><span class="text-xs text-emerald-950/60">${esc(r.category)} · ${r.qty}×${r.weight} kg</span></td><td>${esc(r.user)}<br><span class="text-xs text-emerald-950/60">${esc(r.phone)}</span></td>
<td><select class="inp py-1" data-id="${esc(r.id)}" aria-label="Status for ${esc(r.id)}">${STATUSES.map((s) => `<option ${r.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></td><td><select class="inp py-1" data-col="${esc(r.id)}" aria-label="Collector for ${esc(r.id)}"><option value="">Unassigned</option>${cols()
        .map(
          (c) =>
            `<option value="${c.id}" ${r.collectorId === c.id ? "selected" : ""}>${esc(c.name)}</option>`,
        )
        .join(
          "",
        )}</select></td><td class="pr-3"><button class="btn btn-o py-1 text-red-700" data-act="del" data-id="${esc(r.id)}">Delete</button></td></tr>`,
    )
    .join("")}</tbody></table></div>`;
}

function admin() {
  if (!ME || ME.role !== "admin") return gate("use the demo admin");
  return `<h1 class="font-display text-3xl font-bold">Demo admin</h1><p class="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Prototype only. This page has no login and is not a secure admin system. Status changes here are simulated demonstration events.</p><div class="mt-4 flex flex-wrap gap-3"><input id="q" class="inp max-w-xs" placeholder="Search requests" value="${esc(S.q)}" aria-label="Search requests"><button class="btn btn-o" data-act="sample">Add sample requests</button><button class="btn btn-o" data-act="csv">Show CSV</button><button class="btn btn-o text-red-700" data-act="clear">Delete all</button></div><div id="list" class="mt-4">${adminList()}</div><div id="csvbox"></div>`;
}

const ROUTES = {
  home,
  dashboard,
  register,
  track,
  centres,
  awareness,
  login: authPage,
  signup: authPage,
  adminlogin,
  jobs,
  myjobs,
  admin: dashboard,
  adminreq: admin,
  adminpeople: adminPeople,
  admincentres: adminCentresPage,
};

let lastPage = "";

window.addEventListener("hashchange", () => {
  S.q = "";
  S.cat = "All";
  S.menu = false;
  render();
  window.scrollTo(0, 0);
});

document.addEventListener("click", (e) => {
  if (e.target.closest("#menuBtn")) {
    S.menu = !S.menu;
    render();
    return;
  }
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act;
  if (act === "del" && ask("del" + b.dataset.id)) {
    data = data.filter((r) => r.id !== b.dataset.id);
    save(data);
    document.getElementById("list").innerHTML = adminList();
    toast("Request deleted");
  }
  if (act === "clear" && data.length && ask("clear")) {
    data = [];
    save(data);
    render();
    toast("All requests deleted");
  }
  if (act === "sample") {
    const now = Date.now(),
      d = 864e5,
      mk = (n, c, q, w, s, ago) => ({
        id: genId(),
        name: n,
        category: c,
        brand: "Sample",
        condition: "Not working",
        qty: q,
        weight: w,
        desc: "",
        user: "Demo Student",
        phone: "+91 90000 00000",
        address: "Sample address",
        date: now - ago * d,
        status: s,
        history: STATUSES.slice(0, STATUSES.indexOf(s) + 1).map((x, i) => ({
          status: x,
          at: now - (ago - i) * d,
          simulated: true,
        })),
      });
    data = data.concat([
      mk("Old smartphone", "Mobile phones", 2, 0.2, "Recycling Completed", 9),
      mk("Student laptop", "Laptops", 1, 2.1, "Collected", 6),
      mk("Phone chargers", "Chargers", 5, 0.1, "Approved", 3),
      mk("Spare keyboard", "Keyboards", 1, 0.8, "Pending", 1),
    ]);
    save(data);
    render();
    toast("Sample demo requests added");
  }
});

document.addEventListener("input", (e) => {
  if (e.target.id === "q") {
    S.q = e.target.value;
    const p = location.hash.slice(1);
    document.getElementById("list").innerHTML =
      p === "track" ? trackList() : p === "admin" ? adminList() : centreList();
  }
  if (e.target.id === "cat") {
    S.cat = e.target.value;
    document.getElementById("list").innerHTML = centreList();
  }
});

document.addEventListener("change", (e) => {
  const id = e.target.dataset && e.target.dataset.id;
  if (!id || e.target.tagName !== "SELECT") return;
  const r = data.find((x) => x.id === id);
  if (!r) return;
  r.status = e.target.value;
  r.history = r.history || [];
  if (!r.history.some((h) => h.status === r.status))
    r.history.push({ status: r.status, at: Date.now(), simulated: true });
  save(data);
  toast(`${id} → ${r.status} (simulated)`);
});

document.addEventListener("submit", (e) => {
  if (e.target.id !== "reg") return;
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target)),
    t = (k) => (f[k] || "").trim(),
    qty = parseInt(f.qty, 10),
    w = parseFloat(f.weight),
    err = document.getElementById("err");
  let m = "";
  if (t("name").length < 2) m = "Enter the item name.";
  else if (!(qty >= 1 && qty <= 100)) m = "Quantity must be between 1 and 100.";
  else if (!(w > 0 && w <= 100)) m = "Enter an estimated weight between 0.1 and 100 kg.";
  else if (t("user").length < 2) m = "Enter your name.";
  else if (!/^[0-9+\-\s]{8,15}$/.test(t("phone")))
    m = "Enter a valid contact number (8–15 digits).";
  else if (clean(f.city).length < 2) m = "Enter your city or area.";
  else if (t("address").length < 8) m = "Enter your full collection address.";
  if (m) {
    err.textContent = m;
    return;
  }
  const now = Date.now(),
    req = {
      id: genId(),
      name: t("name"),
      category: f.category,
      brand: t("brand"),
      condition: f.condition,
      qty,
      weight: w,
      desc: t("desc"),
      user: t("user"),
      phone: t("phone"),
      address: t("address"),
      date: now,
      status: "Pending",
      owner: ME.phone,
      city: clean(f.city),
      centreId: "",
      seen: "Pending",
      history: [{ status: "Pending", at: now }],
    };
  data.push(req);
  save(data);
  autoLogin(req);
  err.textContent = "";
  e.target.reset();
  toast("Request submitted");
  document.getElementById("done").innerHTML =
    `<div class="card mt-4 border-emerald-500 bg-emerald-50 p-5" role="status"><p class="font-semibold">Request saved. Your request ID is <span class="font-mono">${req.id}</span>.</p><p class="mt-1 text-sm">Your request was sent to collectors in your area. You will see here when one accepts it. This is a prototype, so no real pickup is booked.</p><a href="#track" class="btn btn-p mt-3">Track requests</a></div>`;
});

const ownerKey = (s) => String(s).replace(/\D/g, "").slice(-10);

const clean = (s) =>
  String(s || "")
    .replace(/[<>&"'`]/g, "")
    .trim();

let ME = null;

try {
  ME = JSON.parse(localStorage.getItem("ecoloop.me"));
} catch (e) {}

let LOC = null;

const setMe = (m) => {
  ME = m;
  try {
    m
      ? localStorage.setItem("ecoloop.me", JSON.stringify(m))
      : localStorage.removeItem("ecoloop.me");
  } catch (e) {}
};

const cById = (id) => CENTRES.find((c) => c[7] === id);

const rad = (x) => (x * Math.PI) / 180;

const hav = (c) => {
  if (!LOC) return 0;
  const a =
    Math.sin(rad(c[5] - LOC.lat) / 2) ** 2 +
    Math.cos(rad(LOC.lat)) * Math.cos(rad(c[5])) * Math.sin(rad(c[6] - LOC.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
};

const km = (c) => Math.round(hav(c));

const byDist = (a, b) => hav(a) - hav(b);

const dist = (c) =>
  LOC
    ? `<p class="text-sm font-semibold text-emerald-700">📏 about ${km(c)} km from you (straight line)</p>`
    : "";

function gate(w) {
  return `<div class="card p-8 text-center"><p class="text-lg font-semibold">Sign in to ${w}.</p><a href="#login" class="btn btn-p mt-4">Go to sign in</a></div>`;
}

function markSeen() {
  if (ME && ME.role === "user") {
    mine().forEach((r) => (r.seen = r.status));
    save(data);
  }
  return "";
}

function setStatus(r, s) {
  r.status = s;
  r.history = r.history || [];
  if (!r.history.some((h) => h.status === s))
    r.history.push({ status: s, at: Date.now(), simulated: true });
}

function adminCentres() {
  return `<h2 class="mt-8 font-display text-2xl font-bold">Manage centres</h2><form id="cform" class="card mt-3 grid gap-2 p-4 md:grid-cols-3"><input name="name" class="inp" placeholder="Centre name" required><input name="loc" class="inp" placeholder="City, state" required><input name="acc" class="inp" placeholder="Accepts (comma separated)" required><input name="phone" class="inp" placeholder="Phone"><input name="hours" class="inp" placeholder="Hours"><div class="flex gap-2"><input name="lat" type="number" step="any" class="inp" placeholder="Latitude" required><input name="lng" type="number" step="any" class="inp" placeholder="Longitude" required></div><button class="btn btn-p md:col-span-3">Add centre</button></form><div class="mt-3 grid gap-2">${CENTRES.map((c) => `<div class="card flex items-center justify-between gap-2 p-3 text-sm"><span><b>${esc(c[0])}</b> · ${esc(c[1])}</span><button class="btn btn-o py-1 text-red-700" data-act="delc" data-id="${c[7]}">Remove</button></div>`).join("")}</div>`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const a = b.dataset.act,
    r = data.find((x) => x.id === b.dataset.id);
  if (a === "logout") {
    setMe(null);
    location.hash = "#home";
    render();
    toast("Signed out");
  }
  if (a === "locate") {
    if (!navigator.geolocation) {
      toast("Location is not supported. Search your city instead.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        LOC = { lat: p.coords.latitude, lng: p.coords.longitude };
        const l = document.getElementById("list"),
          s = document.getElementById("centreSel");
        if (l && document.getElementById("cat")) l.innerHTML = centreList();
        if (location.hash === "#myjobs") render();
        if (s) {
          s.innerHTML = centreOptions();
          s.selectedIndex = 1;
        }
        toast("Centres sorted by distance");
      },
      () => toast("Location blocked. Allow it in your browser or search your city."),
      { timeout: 8000 },
    );
  }
  if (a === "schedule" && r) {
    const d = document.querySelector(`[data-sched="${r.id}"]`).value;
    if (!d) {
      toast("Choose a pickup date");
      return;
    }
    r.schedule = d;
    setStatus(r, "Collection Scheduled");
    save(data);
    render();
    toast("Pickup scheduled");
  }
  if (a === "collect" && r) {
    const w = parseFloat(document.querySelector(`[data-kg="${r.id}"]`).value);
    const cs = document.querySelector(`[data-cen="${r.id}"]`);
    if (!(w > 0)) {
      toast("Enter the actual weight");
      return;
    }
    if (!cs || !cs.value) {
      toast("Choose the centre you will deliver to");
      return;
    }
    r.centreId = cs.value;
    r.actualKg = w;
    setStatus(r, "Collected");
    save(data);
    render();
    toast("Marked collected");
  }
  if (a === "recycle" && r) {
    setStatus(r, "Recycling Completed");
    save(data);
    render();
    toast("Recycling completed");
  }
  if (a === "delc" && ask("delc" + b.dataset.id)) {
    CENTRES = CENTRES.filter((c) => c[7] !== b.dataset.id);
    saveCentres();
    render();
  }
  if (a === "csv") {
    const rows = [
      [
        "id",
        "item",
        "category",
        "qty",
        "kg_each",
        "actual_kg",
        "status",
        "user",
        "phone",
        "centre",
      ],
      ...data.map((x) => [
        x.id,
        x.name,
        x.category,
        x.qty,
        x.weight,
        x.actualKg || "",
        x.status,
        x.user,
        x.phone,
        (cById(x.centreId) || [""])[0],
      ]),
    ];
    document.getElementById("csvbox").innerHTML =
      `<textarea readonly rows="6" class="inp mt-3 font-mono text-xs" aria-label="CSV export">${esc(rows.map((x) => x.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n"))}</textarea><p class="text-xs">Copy this into a .csv file or Excel.</p>`;
  }
});

document.addEventListener("submit", (e) => {
  const f = e.target;
  if (f.id === "cform") {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    CENTRES.push([
      clean(v.name),
      clean(v.loc),
      clean(v.acc),
      clean(v.phone),
      clean(v.hours),
      +v.lat,
      +v.lng,
      "C" + Date.now(),
    ]);
    saveCentres();
    render();
    toast("Centre added");
  }
});

const D = () => mine(),
  HOME = { guest: "home", user: "dashboard", collector: "jobs", admin: "admin" },
  OPEN = ["login", "signup", "adminlogin"];

const NAV = {
  guest: [
    ["home", "Home"],
    ["centres", "Centres"],
    ["awareness", "Learn"],
  ],
  user: [
    ["dashboard", "Dashboard"],
    ["register", "Register waste"],
    ["track", "My requests"],
    ["centres", "Centres"],
    ["awareness", "Learn"],
  ],
  collector: [
    ["jobs", "Available jobs"],
    ["myjobs", "My collections"],
    ["centres", "Centres"],
    ["awareness", "Learn"],
  ],
  admin: [
    ["admin", "Overview"],
    ["adminreq", "Requests"],
    ["adminpeople", "People"],
    ["admincentres", "Centres"],
  ],
};

const ACCK = "ecoloop.accounts.v1";

let ACC = [];

try {
  ACC = JSON.parse(localStorage.getItem(ACCK)) || [];
} catch (e) {}

const saveAcc = () => {
  try {
    localStorage.setItem(ACCK, JSON.stringify(ACC));
  } catch (e) {}
};

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

const newSalt = () => hex(crypto.getRandomValues(new Uint8Array(12)));

async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, [
    "deriveBits",
  ]);
  return hex(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 120000 },
      k,
      256,
    ),
  );
}

const cols = () => ACC.filter((a) => a.role === "collector" && a.active !== false);

const colName = (id) => (ACC.find((a) => a.role === "collector" && a.id === id) || {}).name || id;

function ask(k) {
  if (S.arm === k) {
    S.arm = "";
    return true;
  }
  S.arm = k;
  toast("Click again to confirm");
  setTimeout(() => {
    S.arm = "";
  }, 4000);
  return false;
}

function areaMatch(c, r) {
  const rc = (r.city || "").toLowerCase();
  if (!rc) return true;
  return (c.city || "")
    .toLowerCase()
    .split(/[,/]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .some((a) => rc.includes(a) || a.includes(rc));
}

function jobsFor() {
  if (!ME || ME.role !== "collector") return [];
  return data
    .filter(
      (r) =>
        r.status === "Pending" &&
        !r.collectorId &&
        (areaMatch(ME, r) || !cols().some((c) => areaMatch(c, r))),
    )
    .reverse();
}

function mine() {
  if (!ME) return [];
  if (ME.role === "admin") return data;
  if (ME.role === "collector") return data.filter((r) => r.collectorId === ME.phone);
  return data.filter((r) => r.owner && r.owner === ME.phone);
}

function autoLogin() {}

function centreSelect() {
  return "";
}

function centreOptions() {
  return (
    `<option value="">Select centre…</option>` +
    [...CENTRES]
      .sort(byDist)
      .map((c) => `<option value="${c[7]}">${esc(c[0])}${LOC ? ` — ${km(c)} km` : ""}</option>`)
      .join("")
  );
}

function sessionBar() {
  if (!ME) return "";
  let l = "";
  if (ME.role === "user") {
    const n = mine().filter((r) => r.seen !== r.status).length;
    if (n)
      l = `🔔 ${n} update(s) on your requests — <a class="font-semibold underline" href="#track">view</a>`;
  } else if (ME.role === "collector") {
    const n = jobsFor().length;
    if (n)
      l = `🔔 ${n} open request(s) near you — <a class="font-semibold underline" href="#jobs">view</a>`;
  }
  return l
    ? `<p class="mb-4 rounded-xl bg-emerald-100 px-3 py-2 text-sm" role="status">${l}</p>`
    : "";
}

function nextStep(r) {
  const c = cById(r.centreId),
    who = r.collectorId
      ? `<b>${esc(colName(r.collectorId))}</b> (📞 ${esc(r.collectorId)})`
      : "a collector";
  const t = {
    Pending: `Your request was sent to collectors${r.city ? " in " + esc(r.city) : ""}. You will see it here as soon as one accepts. Keep the items packed.`,
    Approved: `<b>Accepted</b> by ${who}. They will set a pickup date. Keep the items ready and your phone on.`,
    "Collection Scheduled": `Pickup on <b>${esc(r.schedule || "the scheduled date")}</b> by ${who}. Reset devices, remove SIM cards and keep items near the entrance.`,
    Collected: `Handed over${r.actualKg ? " (weight recorded: " + r.actualKg + " kg)" : ""}${c ? " and delivered to <b>" + esc(c[0]) + "</b>" : ""}. Recycling is in progress. Nothing more to do.`,
    "Recycling Completed": "Recycling completed. Thank you for recycling responsibly.",
  }[r.status];
  return `<div class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">${ME && ME.role === "user" && r.seen !== r.status ? '<span class="mr-2 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">New update</span>' : ""}<b>What to do next:</b> ${t}</div>`;
}

function render() {
  let role = ME && NAV[ME.role] ? ME.role : "guest";
  if (ME && !NAV[ME.role]) setMe(null);
  let page = (location.hash || "#home").slice(1);
  if (!ROUTES[page]) page = HOME[role];
  else if (role !== "guest" && OPEN.includes(page)) page = HOME[role];
  else if (!OPEN.includes(page) && !NAV[role].some((x) => x[0] === page))
    page = role === "guest" ? "login" : HOME[role];
  if (location.hash !== "#" + page) history.replaceState(null, "", "#" + page);
  if (S.last !== page) {
    S.dots = false;
    S.last = page;
  }
  const nj = role === "collector" ? jobsFor().length : 0;
  const links = NAV[role]
    .map(
      ([k, l]) =>
        `<a href="#${k}" class="rounded-lg px-3 py-2 ${k === page ? "bg-emerald-100 text-emerald-900" : "hover:bg-emerald-50"}" ${k === page ? 'aria-current="page"' : ""}>${l}${k === "jobs" && nj ? ` (${nj})` : ""}</a>`,
    )
    .join("");
  const auth =
    role === "guest"
      ? `<a href="#login" class="btn btn-o">Log in</a><a href="#signup" class="btn btn-p">Sign up</a><div class="relative"><button class="btn btn-o px-3" data-act="dots" aria-label="More options" aria-expanded="${S.dots}">⋮</button>${S.dots ? `<div class="absolute right-0 z-40 mt-2 w-48 rounded-xl border border-emerald-100 bg-white p-1 shadow-lg"><a href="#adminlogin" class="block rounded-lg px-3 py-2 text-sm hover:bg-emerald-50">Staff / admin login</a></div>` : ""}</div>`
      : `<span class="text-sm font-medium">${esc(ME.name || role)} <span class="text-emerald-950/60">· ${role}</span></span><button class="btn btn-o" data-act="logout">Log out</button>`;
  document.getElementById("nav").innerHTML = links;
  document.getElementById("auth").innerHTML = auth;
  const m = document.getElementById("mnav");
  m.innerHTML =
    links +
    `<div class="mt-2 flex flex-wrap items-center gap-2 border-t border-emerald-100 pt-2">${auth}</div>`;
  m.classList.toggle("hidden", !S.menu);
  m.classList.toggle("flex", S.menu);
  document.getElementById("menuBtn").setAttribute("aria-expanded", S.menu);
  document.getElementById("app").innerHTML =
    `<div class="swap">${sessionBar()}${ROUTES[page]()}</div>`;
}

function authPage() {
  const su = location.hash === "#signup",
    col = S.role === "collector",
    L = (t, x) => `<label class="block text-sm font-medium">${t}${x}</label>`,
    i = (n, x = "") => `<input name="${n}" class="inp mt-1" ${x}>`;
  return `<div class="mx-auto max-w-md"><h1 class="font-display text-3xl font-bold">${su ? "Create your account" : "Welcome back"}</h1>
<div class="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-emerald-100 p-1" role="tablist">${[
    ["user", "♻️ I have e-waste"],
    ["collector", "🚚 I collect & recycle"],
  ]
    .map(
      ([v, l]) =>
        `<button type="button" role="tab" aria-selected="${S.role === v}" data-act="role" data-v="${v}" class="rounded-lg px-2 py-2 text-sm font-semibold ${S.role === v ? "bg-white shadow" : "text-emerald-900/70"}">${l}</button>`,
    )
    .join("")}</div>
<p class="mt-3 text-sm text-emerald-950/70">${col ? "Collectors get open pickup requests from their area, accept jobs, collect, deliver and complete recycling." : "Users register e-waste, get it collected and follow every step."}</p>
<form data-auth="${su ? "signup" : "login"}" class="card mt-4 space-y-3 p-5">${su ? L("Full name", i("name", 'maxlength="60" required autocomplete="name"')) : ""}${L("Phone number (10 digits)", i("phone", 'inputmode="tel" required autocomplete="tel"'))}${su && col ? L("Area(s) you serve", i("city", 'maxlength="80" placeholder="e.g. Chennai, Tambaram"')) + L("Vehicle (optional)", i("vehicle", 'maxlength="40"')) : ""}${L("Password" + (su ? " (8+ characters)" : ""), i("password", 'type="password" minlength="8" required autocomplete="' + (su ? "new" : "current") + '-password"'))}
<p id="lerr" role="alert" class="text-sm font-medium text-red-700"></p><button class="btn btn-p w-full">${su ? "Create account" : "Log in"}</button>
<p class="text-center text-sm">${su ? 'Already registered? <a class="font-semibold text-emerald-700 underline" href="#login">Log in</a>' : 'New here? <a class="font-semibold text-emerald-700 underline" href="#signup">Sign up</a>'}</p></form></div>`;
}

function adminlogin() {
  return `<div class="mx-auto max-w-sm"><h1 class="font-display text-3xl font-bold">Staff login</h1><p class="mt-1 text-sm text-emerald-950/70">For administrators only.</p><form data-auth="admin" class="card mt-4 space-y-3 p-5"><label class="block text-sm font-medium">Username<input name="user" class="inp mt-1" required autocomplete="username"></label><label class="block text-sm font-medium">Password<input name="password" type="password" class="inp mt-1" required autocomplete="current-password"></label><p id="lerr" role="alert" class="text-sm font-medium text-red-700"></p><button class="btn btn-p w-full">Log in</button></form><p class="mt-3 text-xs text-emerald-950/60">Prototype note: demo admin is <b>admin</b> / <b>admin123</b>. A real system needs a private admin account.</p></div>`;
}

function jobs() {
  const L = jobsFor();
  return `<h1 class="font-display text-3xl font-bold">Available pickup requests</h1><p class="mt-1 text-sm text-emerald-950/70">New requests from your area appear here automatically. The first collector to accept gets the job. Full address and phone are shown after you accept.</p><div class="mt-4 grid gap-4 md:grid-cols-2">${L.length ? L.map((r) => `<article class="card p-5"><p class="font-mono text-sm text-emerald-700">${esc(r.id)}</p><h3 class="text-lg font-semibold">${ICON[r.category] || ""} ${esc(r.name)}</h3><p class="text-sm">${esc(r.category)} · ${r.qty} × ${r.weight} kg est. · ${esc(r.condition)}</p><p class="mt-1 text-sm">📍 ${esc(r.city || "Not given")} · requested ${fmt(r.date)}</p><button class="btn btn-p mt-3" data-act="accept" data-id="${esc(r.id)}">Accept this job</button></article>`).join("") : empty("No open requests in your area right now. New ones appear here the moment a user submits.", "See my collections", "myjobs")}</div>`;
}

function myjobs() {
  const rows = mine().reverse(),
    act = (r) =>
      r.status === "Approved"
        ? `<label class="text-sm">Pickup date<input type="date" class="inp" data-sched="${esc(r.id)}"></label><button class="btn btn-p" data-act="schedule" data-id="${esc(r.id)}">Schedule pickup</button>`
        : r.status === "Collection Scheduled"
          ? `<label class="text-sm">Actual weight (kg)<input type="number" step="0.1" min="0.1" class="inp" data-kg="${esc(r.id)}"></label><label class="text-sm">Deliver to centre<select class="inp" data-cen="${esc(r.id)}">${centreOptions()}</select></label><button class="btn btn-p" data-act="collect" data-id="${esc(r.id)}">Confirm collected</button>`
          : r.status === "Collected"
            ? `<button class="btn btn-p" data-act="recycle" data-id="${esc(r.id)}">Mark recycling completed</button>`
            : `<span class="text-sm">✔ Finished</span>`;
  return `<h1 class="font-display text-3xl font-bold">My collections</h1><p class="mt-1 text-sm text-emerald-950/70">Work through each job in order. The user sees every update.</p><button class="btn btn-o mt-3" data-act="locate">📍 Sort centres by distance</button><div class="mt-4 grid gap-4">${rows.length ? rows.map((r) => `<article class="card p-5"><div class="flex flex-wrap justify-between gap-2"><div><p class="font-mono text-sm text-emerald-700">${esc(r.id)}</p><h3 class="font-semibold">${esc(r.name)} · ${r.qty} × ${r.weight} kg est.</h3><p class="text-sm">${esc(r.user)} · 📞 ${esc(r.phone)}</p><p class="text-sm">📍 ${esc(r.address)}, ${esc(r.city || "")}</p></div>${badge(r.status)}</div><div class="mt-3 flex flex-wrap items-end gap-2">${act(r)}</div></article>`).join("") : empty("You have no accepted jobs yet.", "See available jobs", "jobs")}</div>`;
}

function adminPeople() {
  if (!ME || ME.role !== "admin") return gate("view people");
  const row = (a) =>
      `<tr class="border-t border-emerald-100"><td class="p-3">${esc(a.name)}</td><td>${esc(a.id)}</td><td>${esc(a.city || "–")}</td><td>${data.filter((r) => (a.role === "user" ? r.owner === a.id : r.collectorId === a.id)).length}</td><td>${a.active === false ? "Suspended" : "Active"}</td><td class="pr-3"><button class="btn btn-o py-1" data-act="toggleacc" data-role="${a.role}" data-id="${esc(a.id)}">${a.active === false ? "Activate" : "Suspend"}</button></td></tr>`,
    tbl = (t, role) =>
      `<h2 class="mt-6 font-display text-2xl font-bold">${t}</h2><div class="card overflow-box mt-3"><table class="w-full min-w-[640px] text-left text-sm"><thead class="text-emerald-950/60"><tr><th class="p-3">Name</th><th>Phone</th><th>Area</th><th>Requests</th><th>Status</th><th></th></tr></thead><tbody>${
        ACC.filter((a) => a.role === role)
          .map(row)
          .join("") || '<tr><td class="p-3" colspan="6">None yet.</td></tr>'
      }</tbody></table></div>`;
  return (
    `<h1 class="font-display text-3xl font-bold">People</h1>` +
    tbl("Collectors / agents", "collector") +
    tbl("Users", "user")
  );
}

function adminCentresPage() {
  if (!ME || ME.role !== "admin") return gate("manage centres");
  return `<h1 class="font-display text-3xl font-bold">Recycling centres</h1>${adminCentres()}`;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const a = b.dataset.act;
  if (a === "dots") {
    S.dots = !S.dots;
    render();
  }
  if (a === "role") {
    S.role = b.dataset.v;
    render();
  }
  if (a === "joincol") S.role = "collector";
  if (a === "accept") {
    const r = data.find((x) => x.id === b.dataset.id);
    if (!r || r.collectorId) {
      toast("Sorry, another collector already accepted this job.");
      render();
      return;
    }
    r.collectorId = ME.phone;
    setStatus(r, "Approved");
    save(data);
    location.hash = "#myjobs";
    render();
    toast("Job accepted. Schedule the pickup next.");
  }
  if (a === "toggleacc") {
    const x = ACC.find((y) => y.role === b.dataset.role && y.id === b.dataset.id);
    if (x) {
      x.active = x.active === false;
      saveAcc();
      render();
    }
  }
});

document.addEventListener("submit", async (e) => {
  const f = e.target,
    m = f.dataset && f.dataset.auth;
  if (!m) return;
  e.preventDefault();
  const v = Object.fromEntries(new FormData(f)),
    er = document.getElementById("lerr"),
    bad = (t) => {
      er.textContent = t;
    };
  try {
    if (m === "admin") {
      let a = ACC.find((x) => x.role === "admin");
      if (!a) {
        const salt = newSalt();
        a = {
          role: "admin",
          id: "admin",
          name: "Admin",
          salt,
          hash: await hashPw("admin123", salt),
          active: true,
        };
        ACC.push(a);
        saveAcc();
      }
      if (v.user.trim().toLowerCase() !== "admin" || (await hashPw(v.password, a.salt)) !== a.hash)
        return bad("Wrong username or password.");
      setMe({ role: "admin", name: "Admin", phone: "admin" });
      location.hash = "#admin";
      render();
      return;
    }
    const role = S.role,
      id = ownerKey(v.phone || "");
    if (id.length < 10) return bad("Enter a 10-digit phone number.");
    if (m === "signup") {
      const name = clean(v.name),
        city = clean(v.city);
      if (name.length < 2) return bad("Enter your name.");
      if ((v.password || "").length < 8) return bad("Password must be at least 8 characters.");
      if (role === "collector" && city.length < 2) return bad("Enter the area(s) you serve.");
      if (ACC.some((x) => x.role === role && x.id === id))
        return bad("This phone number is already registered. Log in instead.");
      const salt = newSalt();
      ACC.push({
        role,
        id,
        name,
        city,
        vehicle: clean(v.vehicle),
        salt,
        hash: await hashPw(v.password, salt),
        active: true,
        created: Date.now(),
      });
      saveAcc();
      setMe({ role, name, phone: id, city });
      toast("Account created");
      location.hash = "#" + HOME[role];
      render();
      return;
    }
    const a = ACC.find((x) => x.role === role && x.id === id);
    if (!a || (await hashPw(v.password, a.salt)) !== a.hash)
      return bad("Wrong phone number or password.");
    if (a.active === false) return bad("This account is suspended. Contact the admin.");
    setMe({ role, name: a.name, phone: id, city: a.city });
    toast("Welcome, " + a.name);
    location.hash = "#" + HOME[role];
    render();
  } catch (x) {
    bad("Could not complete. Open this page over https.");
  }
});

document.addEventListener("change", (e) => {
  const id = e.target.dataset && e.target.dataset.col;
  if (!id) return;
  const r = data.find((x) => x.id === id);
  if (!r) return;
  r.collectorId = e.target.value;
  if (r.collectorId && r.status === "Pending") setStatus(r, "Approved");
  save(data);
  render();
  toast(r.collectorId ? "Collector assigned" : "Collector cleared");
});

window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    data = load();
    if (!location.hash.startsWith("#register")) render();
  }
  if (e.key === ACCK) {
    try {
      ACC = JSON.parse(e.newValue) || [];
    } catch (x) {}
  }
});

render();
