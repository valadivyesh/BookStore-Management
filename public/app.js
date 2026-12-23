const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let token = sessionStorage.token, user = JSON.parse(sessionStorage.user || "null");
let page = "dashboard", rows = [], query = "", pageNo = 1, sort = { col: -1, dir: 1 };

const toast = (m) => { $("#msg").textContent = m; clearTimeout(toast.t); toast.t = setTimeout(() => ($("#msg").textContent = ""), 3000); };
async function api(url, method = "GET", body) {
    const headers = token ? { Authorization: "Bearer " + token } : {};
    if (body && !(body instanceof FormData)) { headers["Content-Type"] = "application/json"; body = JSON.stringify(body); }
    const res = await fetch("/api/" + url, { method, headers, body });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && token) logout();
    if (!res.ok) throw new Error(data.message || "Request failed");
    return data;
}
const run = (fn) => fn().catch((e) => toast(e.message));
const logout = () => { sessionStorage.clear(); token = user = null; $("#dlg").close(); showAuth(); };

// name, label, type, options / source list
const F = (n, l, t = "text", o) => ({ n, l, t, o });
const orderLabel = (b) => `${b.title} (Rs ${b.price}, stock ${b.stock})`;
const P = {
    categories: { add: "Admin Manager", edit: "Admin Manager", fields: [F("name", "Category"), F("description", "Description")],
        cols: { Category: (r) => r.name, Description: (r) => r.description } },
    authors: { add: "Admin Manager", edit: "Admin Manager", fields: [F("name", "Name"), F("country", "Country"), F("email", "Email", "email")],
        cols: { Name: (r) => r.name, Country: (r) => r.country, Email: (r) => r.email } },
    books: { add: "Admin Manager", edit: "Admin Manager", fields: [F("title", "Title"), F("isbn", "ISBN"), F("categoryId", "Category", "ref", ["categories", (c) => c.name]), F("authorId", "Author", "ref", ["authors", (a) => a.name]), F("price", "Price (Rs)", "number"), F("stock", "Stock", "number"), F("cover", "Cover (JPG/PNG, max 5 MB)", "file")],
        cols: { Title: (r) => r.title, Author: (r) => r.authorId?.name, Category: (r) => r.categoryId?.name, Price: (r) => r.price, Stock: (r) => r.stock } },
    customers: { add: "Admin Manager Cashier", edit: "Admin Manager Cashier", fields: [F("name", "Name"), F("email", "Email", "email"), F("mobile", "Mobile", "tel"), F("address", "Address")],
        cols: { Name: (r) => r.name, Email: (r) => r.email, Mobile: (r) => r.mobile, Address: (r) => r.address } },
    orders: { add: "Admin Manager Cashier", edit: "Admin Manager Cashier", fields: [F("customerId", "Customer", "ref", ["customers", (c) => `${c.name} (${c.mobile})`]), F("bookId", "Book", "ref", ["books", orderLabel]), F("quantity", "Quantity", "number")],
        cols: { Customer: (r) => r.customerId?.name, Book: (r) => r.bookId?.title, Qty: (r) => r.quantity, Total: (r) => r.total, Status: (r) => r.status } }
};
const can = (roles) => roles.split(" ").includes(user.role);
const NEXT = { Pending: ["Shipped", "Cancelled"], Shipped: ["Delivered", "Cancelled"] };

function showAuth(signup) {
    $("#root").innerHTML = `<form id="auth"><h2>${signup ? "Create account" : "Book Store"}</h2>
    ${signup ? '<label>Name<input name="name" required></label><label>Mobile<input name="mobile" required></label>' : ""}
    <label>Email<input name="email" type="email" required></label><label>Password<input name="password" type="password" minlength="6" required></label>
    <button>${signup ? "Create account" : "Log in"}</button> <button type="button" class="alt" id="sw">${signup ? "Back to login" : "Register"}</button><p>Developed by Divyesh</p></form>`;
    $("#sw").onclick = () => showAuth(!signup);
    $("#auth").onsubmit = (e) => { e.preventDefault(); run(async () => {
        const body = Object.fromEntries(new FormData(e.target));
        if (signup) { await api("register", "POST", body); toast("Account created. Log in now."); return showAuth(); }
        const d = await api("login", "POST", body);
        token = sessionStorage.token = d.token; user = d.user; sessionStorage.user = JSON.stringify(user);
        go("dashboard");
    }); };
}

function go(p) {
    page = p; query = ""; pageNo = 1; sort = { col: -1, dir: 1 };
    $("#root").innerHTML = `<header><div class="top"><strong>Book Store</strong><span>${esc(user.name)}, ${esc(user.role)} <button class="alt" id="out">Log out</button></span></div>
    <nav>${["dashboard", ...Object.keys(P)].map((k) => `<button data-p="${k}" class="${k === p ? "on" : ""}">${k[0].toUpperCase() + k.slice(1)}</button>`).join("")}</nav></header><main id="main">Loading...</main>`;
    $("#out").onclick = logout;
    document.querySelectorAll("[data-p]").forEach((b) => (b.onclick = () => go(b.dataset.p)));
    run(load);
}

async function load() {
    const current = page;
    if (user.role === "Customer") return ($("#main").textContent = "Your account has no staff access. Ask an Admin for it.");
    if (current === "dashboard") {
        if (user.role !== "Admin") return ($("#main").textContent = "Pick a section above.");
        const { dashboard } = await api("dashboard");
        if (page !== current) return;
        $("#main").innerHTML = `<div class="stats">${Object.keys(P).map((k) => `<button data-go="${k}"><b>${dashboard["total" + k[0].toUpperCase() + k.slice(1)]}</b>${k}</button>`).join("")}<button data-go="books"><b>${dashboard.lowStock}</b>low stock books</button><button data-go="orders"><b>Rs ${dashboard.revenue}</b>revenue</button></div>`;
        return document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => go(b.dataset.go)));
    }
    const data = (await api(current))[current];
    if (page !== current) return;
    rows = data;
    $("#main").innerHTML = `<div class="bar"><input id="q" placeholder="Search ${page}" value="${esc(query)}">${can(P[page].add) ? '<button id="add">Add new</button>' : ""}</div><div id="table"></div>`;
    $("#q").oninput = (e) => { query = e.target.value.toLowerCase(); pageNo = 1; draw(); };
    if ($("#add")) $("#add").onclick = () => run(() => openForm());
    draw();
}

function draw() {
    const cfg = P[page], heads = Object.keys(cfg.cols), fns = Object.values(cfg.cols);
    let list = rows.filter((r) => fns.some((f) => String(f(r) ?? "").toLowerCase().includes(query)));
    if (sort.col >= 0) list.sort((a, b) => String(fns[sort.col](a)).localeCompare(String(fns[sort.col](b)), undefined, { numeric: true }) * sort.dir);
    const pages = Math.max(1, Math.ceil(list.length / 8)); pageNo = Math.min(pageNo, pages);
    const actions = (r) => [
        page === "orders" && NEXT[r.status] && can("Admin Manager Cashier") ? `<select data-st="${r._id}"><option value="">Change status</option>${NEXT[r.status].map((s) => `<option>${s}</option>`).join("")}</select>` : "",
        r.cover ? `<a href="/uploads/covers/${esc(r.cover)}" target="_blank">Cover</a>` : "",
        can(cfg.edit) && !(page === "orders" && r.status !== "Pending") ? `<button class="alt" data-edit="${r._id}">Edit</button>` : "",
        can("Admin") ? `<button class="del" data-del="${r._id}">Delete</button>` : ""].join(" ");
    $("#table").innerHTML = `<div class="wrap"><table><tr>${heads.map((h, i) => `<th data-s="${i}">${h}${sort.col === i ? (sort.dir > 0 ? " ▲" : " ▼") : ""}</th>`).join("")}<th></th></tr>
    ${list.slice((pageNo - 1) * 8, pageNo * 8).map((r) => `<tr>${fns.map((f) => `<td>${esc(f(r))}</td>`).join("")}<td>${actions(r)}</td></tr>`).join("") || `<tr><td colspan="9">No records found.</td></tr>`}</table></div>
    <p><button class="alt" id="prev" ${pageNo < 2 ? "disabled" : ""}>Previous</button> Page ${pageNo} of ${pages} <button class="alt" id="next" ${pageNo >= pages ? "disabled" : ""}>Next</button></p>`;
    const each = (a, fn) => document.querySelectorAll(`[data-${a}]`).forEach(fn);
    $("#prev").onclick = () => { pageNo--; draw(); };
    $("#next").onclick = () => { pageNo++; draw(); };
    each("s", (th) => (th.onclick = () => { const col = +th.dataset.s; sort = { col, dir: sort.col === col ? -sort.dir : 1 }; draw(); }));
    each("edit", (b) => (b.onclick = () => run(() => openForm(rows.find((r) => r._id === b.dataset.edit)))));
    each("del", (b) => (b.onclick = () => confirm("Delete this record?") && run(async () => { toast((await api(`${page}/${b.dataset.del}`, "DELETE")).message); await load(); })));
    each("st", (s) => (s.onchange = () => s.value && run(async () => { await api(`orders/${s.dataset.st}/status`, "PATCH", { status: s.value }); await load(); })));
}

async function openForm(row) {
    const cfg = P[page], html = [];
    for (const f of cfg.fields) {
        let v = row?.[f.n] ?? "";
        if (v?._id) v = v._id;
        let input;
        if (f.t === "ref" || f.t === "select") {
            const opts = f.t === "ref" ? (await api(f.o[0]))[f.o[0]].map((x) => [x._id, f.o[1](x)]) : f.o.map((x) => [x, x]);
            input = `<select name="${f.n}" required><option value="">Select</option>${opts.map(([id, t]) => `<option value="${id}" ${id === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
        }
        else if (f.t === "file") input = `<input type="file" name="${f.n}" >`;
        else input = `<input name="${f.n}" type="${f.t === "optional" ? "text" : f.t}" value="${esc(v)}" ${f.t === "optional" ? "" : "required"} ${f.t === "number" ? 'min="0"' : ""}>`;
        html.push(`<label>${f.l}${input}</label>`);
    }
    $("#dlg").innerHTML = `<form><h3>${row ? "Edit" : "Add"} ${page.replace(/ies$/, "y").replace(/s$/, "")}</h3>${html.join("")}<button>Save</button> <button type="button" class="alt" id="close">Cancel</button></form>`;
    $("#close").onclick = () => $("#dlg").close();
    $("#dlg form").onsubmit = (e) => { e.preventDefault(); run(async () => {
        let body = new FormData(e.target);
        if (!cfg.fields.some((f) => f.t === "file")) {
            body = Object.fromEntries(body);
        }
        await api(row ? `${page}/${row._id}` : page, row ? "PUT" : "POST", body);
        $("#dlg").close(); toast("Saved"); await load();
    }); };
    $("#dlg").showModal();
}

token && user ? go("dashboard") : showAuth();
