// Draws the two report charts as SVG from window.FENABRAVE (app/data.js). Labels follow the
// page language (<html lang>), and colors come from CSS variables so both themes work.
const D = window.FENABRAVE;
const EN = document.documentElement.lang.startsWith("en");
const LOCALE = EN ? "en-US" : "pt-BR";
const SVG_NS = "http://www.w3.org/2000/svg";

const T = EN
  ? {
      months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      others: "Others",
      states: "states",
      chinese: "led by a Chinese brand",
      ledBy: (brand, n) => `${brand}: ${n} ${n === 1 ? "state" : "states"}`,
      leadersAria: "Number of states led by each brand, month by month, January 2025 to November 2026",
      capitalsAria: "Capital's share of the state's car registrations and of the state's population",
      capTip: (r) => `${r.capital} (${r.uf}): ${fmt(r.reg)}% of the state's cars, ${fmt(r.pop)}% of its population`,
      fleetAria: "Share of each model's state registrations made in Belo Horizonte and in Curitiba, January to November 2026",
      popLabel: (v) => `population: ${fmt(v)}%`,
      rank: (i) => `${i}${["st","nd","rd"][i-1] || "th"}`,
      mapAria: (m) => `Map of Brazil: best-selling car in each state, ${m}`,
      mapTitle: "Best-selling car in each state",
      mapTip: (st) => `${st.uf}: ${st.model} (${brandName(st.maker)}), ${st.units.toLocaleString(LOCALE)} units`,
      fleetTip: (m, c) => `${m.model}: ${m.capital.toLocaleString(LOCALE)} of ${m.state.toLocaleString(LOCALE)} registered in ${c} (${fmt(m.share)}%)`,
    }
  : {
      months: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
      others: "Outras",
      states: "estados",
      chinese: "liderados por marca chinesa",
      ledBy: (brand, n) => `${brand}: ${n} ${n === 1 ? "estado" : "estados"}`,
      leadersAria: "Quantos estados cada marca liderou, mês a mês, de janeiro de 2025 a novembro de 2026",
      capitalsAria: "Fatia da capital nos carros emplacados do estado e na população do estado",
      capTip: (r) => `${r.capital} (${r.uf}): ${fmt(r.reg)}% dos carros do estado, ${fmt(r.pop)}% da população`,
      fleetAria: "Fatia dos emplacamentos de cada modelo no estado feita em Belo Horizonte e em Curitiba, janeiro a novembro de 2026",
      popLabel: (v) => `população: ${fmt(v)}%`,
      rank: (i) => `${i}º`,
      mapAria: (m) => `Mapa do Brasil: carro mais vendido em cada estado, ${m}`,
      mapTitle: "Carro mais vendido em cada estado",
      mapTip: (st) => `${st.uf}: ${st.model} (${brandName(st.maker)}), ${st.units.toLocaleString(LOCALE)} unidades`,
      fleetTip: (m, c) => `${m.model}: ${m.capital.toLocaleString(LOCALE)} de ${m.state.toLocaleString(LOCALE)} emplacados em ${c} (${fmt(m.share)}%)`,
    };

function fmt(v, digits = 1) {
  return v.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function svg(tag, attrs = {}, parent) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
}

function tip(el, text) {
  svg("title", {}, el).textContent = text;
}

const brandName = (b) => (b === "Outras" ? T.others : b === "VW" ? "Volkswagen" : b);

// 1. States led by each brand, month by month. Chinese brands sit at the bottom of each bar,
// so their growth reads from the baseline; the line marks all states led by any Chinese brand.
function leaders(container) {
  const order = ["BYD", "Geely", "VW", "Hyundai", "Fiat", "Chevrolet", "Toyota", "Renault", "Outras"];
  const W = 720, H = 320, m = { t: 14, r: 76, b: 40, l: 34 };
  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": T.leadersAria }, container);
  const n = D.months.length;
  const bw = (W - m.l - m.r) / n;
  const y = (v) => m.t + (H - m.t - m.b) * (1 - v / 27);
  for (const t of [0, 9, 18, 27]) {
    svg("line", { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), class: t === 0 ? "linha-zero" : "grade-linha" }, root);
    svg("text", { x: m.l - 8, y: y(t) + 4, "text-anchor": "end", class: "eixo-texto" }, root).textContent = t;
  }
  D.months.forEach((mo, i) => {
    let acc = 0;
    const x = m.l + i * bw + 2;
    for (const b of order) {
      const v = mo.counts[b] || 0;
      if (!v) continue;
      const r = svg("rect", { x, y: y(acc + v), width: bw - 4, height: Math.max(1, y(acc) - y(acc + v) - 1.5), class: `m-${b}` }, root);
      tip(r, `${label(mo.month)} · ${T.ledBy(brandName(b), v)}`);
      // Brand names beside the last bar, so the chart does not depend on color alone.
      if (i === n - 1) {
        svg("text", { x: x + bw + 2, y: (y(acc) + y(acc + v)) / 2 + 4, class: "rotulo-linha" }, root).textContent = brandName(b);
      }
      acc += v;
    }
    const [yr, mm] = mo.month.split("-");
    if (+mm % 3 === 1) {
      svg("text", { x: x + (bw - 4) / 2, y: H - m.b + 16, "text-anchor": "middle", class: "eixo-texto" }, root).textContent = T.months[+mm - 1];
    }
    if (mm === "01") {
      svg("text", { x: x + (bw - 4) / 2, y: H - m.b + 32, "text-anchor": "middle", class: "eixo-texto" }, root).textContent = yr;
    }
  });
  // Outline: states led by any Chinese brand (BYD, Geely and others counted in "Others").
  const pts = D.months.map((mo, i) => `${m.l + i * bw + bw / 2},${y(mo.chinese)}`).join(" ");
  svg("polyline", { points: pts, class: "marca-china" }, root);
  D.months.forEach((mo, i) => {
    tip(svg("circle", { cx: m.l + i * bw + bw / 2, cy: y(mo.chinese), r: 3, class: "ponto-pop" }, root), `${label(mo.month)} · ${mo.chinese} ${T.states} ${T.chinese}`);
  });
}

function label(month) {
  const [yr, mm] = month.split("-");
  return EN ? `${T.months[+mm - 1]} ${yr}` : `${T.months[+mm - 1]}/${yr}`;
}

// 2. Capital's share of the state's registrations vs its share of the population (Jan-Nov 2026).
function capitals(container) {
  const rows = D.capitals;
  const rowH = 22, W = 720, m = { t: 8, r: 16, b: 30, l: 150 };
  const H = m.t + m.b + rowH * rows.length;
  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": T.capitalsAria }, container);
  const x = (v) => m.l + (W - m.l - m.r) * v / 100;
  for (const t of [0, 20, 40, 60, 80, 100]) {
    svg("line", { x1: x(t), x2: x(t), y1: m.t, y2: H - m.b, class: t === 0 ? "linha-zero" : "grade-linha" }, root);
    svg("text", { x: x(t), y: H - m.b + 18, "text-anchor": "middle", class: "eixo-texto" }, root).textContent = `${t}%`;
  }
  rows.forEach((r, i) => {
    const cy = m.t + rowH * i + rowH / 2;
    const focus = r.uf === "MG" || r.uf === "PR";
    svg("text", { x: m.l - 10, y: cy + 4, "text-anchor": "end", class: "rotulo-linha" + (focus ? " foco" : "") }, root).textContent = `${r.capital} (${r.uf})`;
    svg("line", { x1: x(r.pop), x2: x(r.reg), y1: cy, y2: cy, class: "haste" }, root);
    tip(svg("circle", { cx: x(r.pop), cy, r: 5, class: "ponto-pop" }, root), T.capTip(r));
    tip(svg("circle", { cx: x(r.reg), cy, r: 5, class: "ponto-reg" }, root), T.capTip(r));
  });
}

// 3. For the 8 best-selling models of each state, the share registered in the capital (Jan-Nov 2026),
// next to the capital's share of the state population.
function fleet(container) {
  const W = 720, rowH = 22, panelGap = 40, m = { t: 46, r: 56, l: 116 };
  const panelW = (W - panelGap) / 2;
  const n = Math.max(...D.fleet.map((p) => p.models.length));
  const H = m.t + rowH * n + 30;
  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": T.fleetAria }, container);
  D.fleet.forEach((p, k) => {
    const x0 = k * (panelW + panelGap) + m.l, x1 = k * (panelW + panelGap) + panelW - m.r;
    const x = (v) => x0 + (x1 - x0) * v / 100;
    svg("text", { x: x0 - m.l, y: 15, class: "rotulo-linha foco" }, root).textContent = `${p.capital} (${p.uf})`;
    for (const t of [0, 50, 100]) {
      svg("line", { x1: x(t), x2: x(t), y1: m.t - 4, y2: m.t + rowH * n, class: t === 0 ? "linha-zero" : "grade-linha" }, root);
      svg("text", { x: x(t), y: m.t + rowH * n + 16, "text-anchor": "middle", class: "eixo-texto" }, root).textContent = `${t}%`;
    }
    p.models.forEach((mo, i) => {
      const cy = m.t + rowH * i + rowH / 2;
      svg("text", { x: x0 - 8, y: cy + 4, "text-anchor": "end", class: "rotulo-linha" }, root).textContent = `${T.rank(i + 1)} ${mo.model}`;
      tip(svg("rect", { x: x(0), y: cy - 7, width: x(mo.share) - x(0), height: 14, rx: 2, class: "barra-capital" }, root), T.fleetTip(mo, p.capital));
      svg("text", { x: x(mo.share) + 5, y: cy + 4, class: "rotulo-valor" }, root).textContent = `${fmt(mo.share)}%`;
    });
    svg("line", { x1: x(p.pop), x2: x(p.pop), y1: m.t - 6, y2: m.t + rowH * n, class: "linha-pop" }, root);
    svg("text", { x: x(p.pop) + 4, y: m.t - 9, class: "rotulo-valor" }, root).textContent = T.popLabel(p.pop);
  });
}

// Cover map: same encoding as the dashboard's Brasil map (brand color, white logo, discs at sea
// with a call-out line for the small coastal states). Colors are the dashboard's own hex values.
const MAP_COLORS = { VW: "#294373", BYD: "#1e8c7e", Hyundai: "#44afe6", Fiat: "#b02f28", Chevrolet: "#e1b54b",
  Toyota: "#da662f", Geely: "#7f5eac", Renault: "#3a3a3a", Outras: "#949494" };
function coverMap(container) {
  const M = D.map;
  const [y, mo] = M.month.split("-").map(Number);
  const label = `${T.months[mo - 1]}/${y}`;
  const pad = 4;
  const root = svg("svg", { viewBox: `${-pad} ${-pad} ${M.w + 2 * pad} ${M.h + 2 * pad}`, role: "img", "aria-label": T.mapAria(label) }, container);
  // Lines first: the map covers them up to the coast.
  for (const st of M.states.filter((s) => s.ext)) svg("line", { x1: st.ax, y1: st.ay, x2: st.x, y2: st.y, class: "mapa-linha" }, root);
  for (const st of M.states) tip(svg("path", { d: st.d, fill: MAP_COLORS[st.brand], class: "mapa-uf" }, root), T.mapTip(st));
  for (const st of M.states) {
    const g = svg("g", {}, root);
    if (st.ext) svg("circle", { cx: st.x, cy: st.y, r: st.r, fill: MAP_COLORS[st.brand] }, g);
    svg("image", { href: `${EN ? "../" : ""}logos/${encodeURIComponent(st.maker)}.png`, x: st.x - st.r, y: st.y - st.r, width: 2 * st.r, height: 2 * st.r }, g);
    tip(g, T.mapTip(st));
  }
  const cap = document.createElement("p");
  cap.className = "mapa-rotulo";
  cap.innerHTML = `<strong>${label}</strong>`;
  container.appendChild(cap);
}

// ---------- theme and start ----------
document.querySelector(".tema").addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
});

coverMap(document.getElementById("mapa-capa"));
leaders(document.getElementById("liderancas"));
capitals(document.getElementById("capitais"));
fleet(document.getElementById("frotas"));
