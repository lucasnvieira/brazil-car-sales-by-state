// Prototype: Brazil map and state ranking on one screen. All numbers arrive once (dados.json);
// a click only redraws the page, with no request to a server.
{
const CORES = { VW: "#294373", BYD: "#1e8c7e", Hyundai: "#44afe6", Fiat: "#b02f28", Chevrolet: "#e1b54b", Toyota: "#da662f", Geely: "#7f5eac", Renault: "#3a3a3a" };
const CINZA = "#949494";
const COM_LOGO = new Set(["BYD", "Caoa Chery", "Chevrolet", "Citroën", "Fiat", "GWM", "Geely", "Honda", "Hyundai", "Jeep", "Nissan", "Omoda Jaecoo", "Renault", "Toyota", "VW", "Volvo"]);
const EXPLICA = {
  lista: "Barra: emplacamentos no mês. À direita, a mudança de posição em relação ao mês anterior.",
  linhas: "Posição no ranking, mês a mês. A linha para quando o modelo sai do top 20.",
  grade: "Cor mais escura: mais emplacamentos. Listrado: sem dado, fora do top 20.",
};
const arq = (p) => window.IMAGENS?.[p] || p;   // the single-file copy brings the images inside imagens.js
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, pai) => { const e = Object.assign(document.createElement(tag), props); if (pai) pai.append(e); return e; };
const svg = (tag, attrs = {}, pai) => {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (pai) pai.append(e);
  return e;
};
const num = (n) => n.toLocaleString("pt-BR");
const NOMES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const rotulo = (m) => `${NOMES[+m.slice(5) - 1]}/${m.slice(0, 4)}`;

let D, E = {};                       // data; state by code
const S = { uf: "MG", mes: 0, forma: "lista", modelo: null };
const cor = (i) => CORES[D.modelos[i][1]] || CINZA;
const nome = (i) => D.modelos[i][0];
const marca = (i) => D.modelos[i][1];
const posicao = (uf, mes, i) => E[uf].rank[mes].get(i);   // {p, n} or undefined
const teto = (uf, mes) => { const l = E[uf].listas[mes]; return l[l.length - 1]; };

// ---------- tooltip ----------
const dica = $("dica");
function comDica(e, texto) {
  const abre = (ev) => {
    dica.textContent = texto();
    dica.hidden = false;
    const r = ev.type === "focus" ? e.getBoundingClientRect() : { left: ev.clientX, top: ev.clientY, height: 0 };
    const w = dica.offsetWidth, h = dica.offsetHeight;
    dica.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + 14)) + "px";
    dica.style.top = (r.top + 18 + h > innerHeight ? r.top - h - 10 : r.top + 18) + "px";
  };
  e.addEventListener("pointermove", (ev) => ev.pointerType === "mouse" && abre(ev));
  e.addEventListener("focus", (ev) => e.matches(":focus-visible") && abre(ev));
  e.addEventListener("pointerleave", () => { dica.hidden = true; });
  e.addEventListener("blur", () => { dica.hidden = true; });
}
const situacao = (uf, mes, i) => {
  const r = posicao(uf, mes, i);
  return r ? `${num(r.n)} emplacamentos, ${r.p}º lugar` : `Sem dado: fora do top 20\nNo máximo ${num(teto(uf, mes))} emplacamentos`;
};

// ---------- change of selection, with the time it took ----------
function muda(novo, inicio = performance.now()) {
  Object.assign(S, novo);
  desenha();
  requestAnimationFrame(() => {
    const c = new MessageChannel();                       // runs right after the frame is painted
    c.port1.onmessage = () => {
      const ms = performance.now() - inicio;
      window.ultimoClique = ms;
      $("tempo").textContent = `Tempo da última ação: ${Math.round(ms)} ms`;
    };
    c.port2.postMessage(0);
  });
  try { history.replaceState(null, "", `#${S.uf}-${D.meses[S.mes]}-${S.forma}`); } catch (e) { /* the frame may refuse it */ }
}
function escolheUf(uf, ev) {
  muda({ uf }, ev.timeStamp);
  if (matchMedia("(max-width: 900px)").matches) $("estado").scrollIntoView({ behavior: "smooth" });
}
const escolheModelo = (i, ev) => muda({ modelo: S.modelo === i ? null : i }, ev.timeStamp);
const botao = (e, acao) => {
  e.addEventListener("click", acao);
  if (e instanceof SVGElement) {
    e.setAttribute("tabindex", 0);
    e.setAttribute("role", "button");
    e.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); acao(ev); } });
  }
};

// ---------- map (built once; later only colors and logos change) ----------
function montaMapa() {
  const raiz = svg("svg", { viewBox: `-4 -4 ${D.w + 8} ${D.h + 8}` }, $("mapa"));
  svg("defs", {}, raiz).innerHTML = '<pattern id="falta" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff"/><rect width="1.2" height="5" fill="#cfc9bb"/></pattern>';
  const texto = (e) => () => {
    const i = S.modelo ?? E[e.uf].listas[S.mes][0];
    return `${e.nome}\n${nome(i)} (${marca(i)}): ${situacao(e.uf, S.mes, i)}`;
  };
  for (const e of D.estados) {
    e.path = svg("path", { d: e.d }, raiz);
    botao(e.path, (ev) => escolheUf(e.uf, ev));
    comDica(e.path, texto(e));
  }
  for (const e of D.estados) if (e.ext) svg("line", { x1: e.ax, y1: e.ay, x2: e.x, y2: e.y }, raiz);
  for (const e of D.estados) {
    const g = svg("g", { class: "uf" }, raiz);
    e.disco = svg("circle", { cx: e.x, cy: e.y, r: e.r }, g);
    e.logo = svg("image", { x: e.x - e.r, y: e.y - e.r, width: 2 * e.r, height: 2 * e.r }, g);
    e.numero = svg("text", { x: e.x, y: e.y }, g);
    g.addEventListener("click", (ev) => escolheUf(e.uf, ev));
    comDica(g, texto(e));
  }
}
function pintaMapa() {
  for (const e of D.estados) {
    const lider = e.listas[S.mes][0];
    const i = S.modelo ?? lider;
    const r = posicao(e.uf, S.mes, i);
    const c = r ? cor(i) : "url(#falta)";
    e.path.style.fill = c;
    e.path.style.opacity = S.modelo === null || !r ? 1 : Math.max(.3, 1 - (r.p - 1) * .037);
    e.disco.style.fill = S.modelo !== null && r ? "#fff" : cor(i);
    e.disco.style.display = r ? "" : "none";
    e.disco.classList.toggle("contorno", S.modelo !== null);
    const logo = S.modelo === null && COM_LOGO.has(marca(i));
    e.logo.style.display = logo ? "" : "none";
    if (logo) e.logo.setAttribute("href", arq(`logos/${marca(i).replace("ë", "e").replace(/ /g, "_")}.png`));
    e.numero.textContent = S.modelo !== null && r ? r.p : "";
    e.path.classList.toggle("escolhido", e.uf === S.uf);
    e.path.setAttribute("aria-label", `${e.nome}: ${nome(i)}, ${situacao(e.uf, S.mes, i)}`);
  }
}

// ---------- months ----------
function montaMeses() {
  D.barras = D.meses.map((m, k) => {
    const b = el("button", { type: "button", ariaLabel: `${rotulo(m)}: ${D.chinesas[k]} estados` }, $("barras"));
    el("span", {}, b).style.height = `${D.chinesas[k] / 27 * 100 + 4}%`;
    b.addEventListener("click", (ev) => { para(); muda({ mes: k }, ev.timeStamp); });
    comDica(b, () => `${rotulo(m)}\n${D.chinesas[k]} de 27 estados liderados por marcas chinesas`);
    return b;
  });
}
let relogio = null;
function para() { clearInterval(relogio); relogio = null; $("tocar").textContent = "Tocar"; }
$("tocar").addEventListener("click", () => {
  if (relogio) return para();
  $("tocar").textContent = "Parar";
  muda({ mes: S.mes === D.meses.length - 1 ? 0 : S.mes });
  relogio = setInterval(() => { if (S.mes === D.meses.length - 1) para(); else muda({ mes: S.mes + 1 }); }, 700);
});

// ---------- three forms for the state ranking ----------
const formas = {
  lista(caixa) {
    let div = caixa.querySelector(".lista");
    if (!div) { caixa.replaceChildren(); div = el("div", { className: "lista" }, caixa); div.linhas = new Map(); }
    const l = E[S.uf].listas[S.mes];
    const antes = div.linhas, agora = new Map();
    for (let k = 0; k < l.length; k += 2) {
      const i = l[k], n = l[k + 1], p = k / 2 + 1;
      let b = antes.get(i);
      if (!b) {
        b = el("button", { type: "button" }, div);
        b.pos = el("span", { className: "pos" }, b);
        el("b", { textContent: nome(i), title: nome(i) }, b);
        const barra = el("span", { className: "barra" }, b);
        b.i = el("i", {}, barra); b.i.style.background = cor(i);
        b.n = el("span", {}, barra);
        b.muda = el("span", { className: "muda" }, b);
        b.addEventListener("click", (ev) => escolheModelo(i, ev));
      }
      b.style.transform = `translateY(${(p - 1) * 32}px)`;
      b.pos.textContent = p;
      b.i.style.width = `calc((100% - 52px) * ${n / l[1]})`;
      b.n.textContent = num(n);
      const a = S.mes ? posicao(S.uf, S.mes - 1, i) : null;
      b.muda.textContent = !S.mes ? "" : !a ? "entrou" : a.p === p ? "=" : a.p > p ? `▲ ${a.p - p}` : `▼ ${p - a.p}`;
      b.classList.toggle("marcado", S.modelo === i);
      b.setAttribute("aria-pressed", S.modelo === i);
      agora.set(i, b);
    }
    for (const [i, b] of antes) if (!agora.has(i)) b.remove();
    // Keyboard order follows the ranking. Moving a node cancels its animation, so this waits for the end.
    clearTimeout(div.ordem);
    div.ordem = setTimeout(() => { if (!div.contains(document.activeElement)) div.append(...agora.values()); }, 400);
    div.linhas = agora;
  },

  linhas(caixa) {
    const w = Math.max(320, caixa.clientWidth), h = 640, d = w < 520 ? 104 : 136, topo = 24, esq = 22;
    const N = D.meses.length;
    const x = (m) => esq + 6 + m / (N - 1) * (w - d - esq - 6), y = (p) => topo + 12 + (p - 1) * (h - topo - 24) / 19;
    const raiz = svg("svg", { viewBox: `0 0 ${w} ${h}`, class: "linhas" });
    svg("line", { x1: x(S.mes), x2: x(S.mes), y1: topo, y2: h, class: "agora" }, raiz);
    for (const m of [0, 6, 12, 18, N - 1]) if (w > 520 || m % 12 === 0 || m === N - 1) svg("text", { x: x(m), y: 12, "text-anchor": m ? "middle" : "start" }, raiz).textContent = rotulo(D.meses[m]).replace("/20", "/");
    for (const p of [1, 5, 10, 15, 20]) svg("text", { x: 0, y: y(p) + 4 }, raiz).textContent = p;
    const l = E[S.uf].listas[S.mes];
    for (let k = l.length - 2; k >= 0; k -= 2) {
      const i = l[k], p0 = k / 2 + 1;
      const g = svg("g", { class: `serie${S.modelo === null ? p0 <= 5 ? " forte" : "" : S.modelo === i ? " forte" : ""}`, "aria-label": `${nome(i)}, ${p0}º lugar em ${rotulo(D.meses[S.mes])}` }, raiz);
      let traco = "", aberto = false;
      for (let m = 0; m < N; m++) {
        const r = posicao(S.uf, m, i);
        if (r) {
          traco += `${aberto ? "L" : "M"}${x(m).toFixed(1)},${y(r.p).toFixed(1)}`;
          if (!aberto && !posicao(S.uf, Math.min(m + 1, N - 1), i) || m === N - 1 && !aberto) svg("circle", { cx: x(m), cy: y(r.p), r: 3, fill: cor(i) }, g);
        }
        aberto = !!r;
      }
      svg("path", { d: traco, stroke: cor(i) }, g);
      svg("path", { d: traco, class: "alvo" }, g);
      svg("circle", { cx: x(S.mes), cy: y(p0), r: 4.5, fill: cor(i), stroke: "#fff", "stroke-width": 1.5 }, g);
      // Names sit at the right edge, in the order of the chosen month.
      const t = svg("text", { x: w - d + 14, y: y(p0) + 4 }, g);
      t.textContent = nome(i).length > (d < 130 ? 12 : 17) ? nome(i).slice(0, d < 130 ? 11 : 16) + "…" : nome(i);
      botao(g, (ev) => escolheModelo(i, ev));
      comDica(g, () => `${nome(i)} (${marca(i)})\n${rotulo(D.meses[S.mes])}: ${situacao(S.uf, S.mes, i)}`);
    }
    caixa.replaceChildren(raiz);
  },

  grade(caixa) {
    const div = el("div", { className: "grade" });
    const N = D.meses.length, l = E[S.uf].listas[S.mes];
    div.style.gridTemplateColumns = `minmax(84px, 130px) repeat(${N}, minmax(0, 1fr))`;
    el("span", {}, div);
    D.meses.forEach((m, k) => el("span", { textContent: k % 6 === 0 ? rotulo(m).replace("/20", "/") : "" }, div));
    let max = 0;
    for (let k = 0; k < l.length; k += 2) for (let m = 0; m < N; m++) max = Math.max(max, posicao(S.uf, m, l[k])?.n || 0);
    for (let k = 0; k < l.length; k += 2) {
      const i = l[k];
      const b = el("button", { type: "button", className: `nome${S.modelo === i ? " marcado" : ""}` }, div);
      el("b", { textContent: nome(i), title: nome(i) }, b);
      b.addEventListener("click", (ev) => escolheModelo(i, ev));
      for (let m = 0; m < N; m++) {
        const r = posicao(S.uf, m, i);
        const c = el("button", { type: "button", tabIndex: -1, className: `${r ? "" : "vazio"}${m === S.mes ? " agora" : ""}`, ariaLabel: `${nome(i)}, ${rotulo(D.meses[m])}: ${situacao(S.uf, m, i)}` }, div);
        if (r) c.style.background = `color-mix(in oklab, #1f3a6b ${Math.round(8 + 92 * Math.sqrt(r.n / max))}%, #fff)`;
        c.addEventListener("click", (ev) => { para(); muda({ mes: m }, ev.timeStamp); });
        comDica(c, () => `${nome(i)}, ${rotulo(D.meses[m])}\n${situacao(S.uf, m, i)}`);
      }
    }
    caixa.replaceChildren(div);
  },
};

function desenha() {
  const m = rotulo(D.meses[S.mes]), e = E[S.uf], l = e.listas[S.mes], lider = l[0];
  dica.hidden = true;
  pintaMapa();
  D.barras.forEach((b, k) => b.setAttribute("aria-pressed", k === S.mes));
  const resumo = $("resumo"), legenda = $("legenda");
  resumo.replaceChildren(); legenda.replaceChildren();
  if (S.modelo === null) {
    $("t-brasil").textContent = `Quem lidera em cada estado, ${m}`;
    resumo.append(el("strong", { textContent: `${D.chinesas[S.mes]} de 27 estados` }), " têm uma marca chinesa na liderança.");
    const conta = {};
    for (const x of D.estados) { const b = marca(x.listas[S.mes][0]); const c = CORES[b] ? b : "Outras"; conta[c] = (conta[c] || 0) + 1; }
    for (const [b, n] of Object.entries(conta).sort((a, b) => (a[0] === "Outras") - (b[0] === "Outras") || b[1] - a[1])) {
      const s = el("span", {}, legenda);
      el("i", {}, s).style.background = CORES[b] || CINZA;
      s.append(`${b} ${n}`);
    }
  } else {
    const n = D.estados.filter((x) => posicao(x.uf, S.mes, S.modelo)).length;
    $("t-brasil").textContent = `Onde está o ${nome(S.modelo)}, ${m}`;
    resumo.textContent = `No top 20 de ${n} ${n === 1 ? "estado" : "estados"}. O número é a posição. Listrado: sem dado.`;
    el("button", { type: "button", textContent: "Voltar aos líderes" }, legenda).addEventListener("click", (ev) => muda({ modelo: null }, ev.timeStamp));
  }
  $("uf").value = S.uf;
  $("t-estado").textContent = `${e.nome}, ${m}`;
  $("frase").textContent = `${nome(lider)} (${marca(lider)}) lidera com ${num(l[1])} emplacamentos, ${num(l[1] - l[3])} a mais que o ${nome(l[2])}.`;
  const foto = arq(`carros/${nome(lider).replace(/[^A-Z0-9]/g, "_")}.webp`);
  if ($("carro").getAttribute("src") !== foto) $("carro").src = foto;
  $("explica").textContent = EXPLICA[S.forma];
  document.querySelectorAll("[data-forma]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.forma === S.forma));
  formas[S.forma]($("vista"));
}

function leEndereco() {
  const [, uf, mes, forma] = location.hash.match(/^#([A-Z]{2})-(\d{4}-\d{2})-(\w+)$/) || [];
  if (E[uf]) S.uf = uf;
  if (D.meses.includes(mes)) S.mes = D.meses.indexOf(mes);
  if (formas[forma]) S.forma = forma;
}

$("carro").addEventListener("error", () => { $("carro").style.visibility = "hidden"; });
$("carro").addEventListener("load", () => { $("carro").style.visibility = ""; });
fetch("dados.json").then((r) => r.json()).then((dados) => {
  D = dados;
  for (const e of D.estados) {
    E[e.uf] = e;
    e.rank = e.listas.map((l) => { const r = new Map(); for (let k = 0; k < l.length; k += 2) r.set(l[k], { p: k / 2 + 1, n: l[k + 1] }); return r; });
  }
  D.chinesas = D.meses.map((_, m) => D.estados.filter((e) => D.modelos[e.listas[m][0]][2]).length);
  S.mes = D.meses.length - 1;
  leEndereco();
  for (const e of [...D.estados].sort((a, b) => a.nome.localeCompare(b.nome))) el("option", { value: e.uf, textContent: e.nome }, $("uf"));
  $("uf").addEventListener("change", (ev) => muda({ uf: ev.target.value }, ev.timeStamp));
  document.querySelectorAll("[data-forma]").forEach((b) => b.addEventListener("click", (ev) => muda({ forma: b.dataset.forma }, ev.timeStamp)));
  addEventListener("hashchange", () => { leEndereco(); desenha(); });
  montaMapa();
  montaMeses();
  desenha();
  let largura = $("vista").clientWidth;
  addEventListener("resize", () => { if (S.forma === "linhas" && $("vista").clientWidth !== largura) { largura = $("vista").clientWidth; desenha(); } });
}).catch(() => { $("t-brasil").textContent = "Os dados não carregaram. Recarregue a página."; });
}
