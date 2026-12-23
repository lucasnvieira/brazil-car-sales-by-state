// The state panel: Brazil map and ranking on one screen, inside the report. All numbers arrive once (dados.json);
// a click only redraws the page, with no request to a server. Texts follow the page language (<html lang>).
{
const EN = document.documentElement.lang.startsWith("en");
const LOCAL = EN ? "en-US" : "pt-BR";
const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
const T = EN ? {
  meses: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  mesesLongos: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  curto: (m, a) => `${m} ${a}`,
  lugar: (p) => ordinal(p), brasil: "Brazil", outras: "Other",
  mes: "Month", ano: "Year", mesAno: "Month and year", anterior: "Previous month", proximo: "Next month", tocar: "Play month by month", pausar: "Pause",
  barrasNota: "States led by Chinese brands in each month. Click a bar to change the month.",
  barra: (m, n) => `${m}\n${n} of 27 states led by Chinese brands`,
  voltar: "← Back to the leaders", onde: "Place", estado: "State", escolher: "Choose a state", ver: "View",
  porMarca: "States led by each brand", ondeMais: "States with the most registrations",
  parte: (p) => `${p < .01 ? "under 1%" : Math.round(p * 100) + "%"} of its total in Brazil`,
  ranking: "Ranking", evolucao: "Top 3 over time", historico: "History",
  explica: {
    ranking: "Bar: cars registered in the month. On the right, the change in position from the previous month.",
    evolucao: "Cars registered per month, all on the same scale. Striped: no data, outside the top 20.",
    historico: "Stronger color: more cars registered. Striped: no data, outside the top 20.",
  },
  naLista: (n, p) => `${n} registered, ${ordinal(p)} place`,
  semDado: (n) => `No data: outside the top 20\nAt most ${n} registered`,
  semDadoCurto: "no data", entrou: "new",
  lideram: (m) => `Best-selling car in each state, ${m}`,
  chinesas: (n) => [`${n} of 27 states`, ` ${n === 1 ? "has" : "have"} a Chinese brand in the lead.`],
  ondeEsta: (c, m) => `Where the ${c} ranks, ${m}`,
  emQuantos: (n) => `In the top 20 of ${n} ${n === 1 ? "state" : "states"}. The number is the position. Striped: no data.`,
  frase: (a, b, n, d, c) => `${a} (${b}) leads with ${n} registered, ${d} more than the ${c}.`,
  total: (n) => ` All models together: ${n}.`,
  ajuda: "Click a state on the map or a model in the list to filter.",
  zero: "No data does not mean zero.", zeroTexto: " Fenabrave only publishes the 20 best-selling models. For a model outside the list, we only know that it did not pass the 20th place.",
  fonte: "Source: Fenabrave, passenger cars registered, including direct and fleet sales. State boundaries: IBGE.",
  imagens: "Car thumbnails: generated with Gemini from Wikimedia Commons photos. State flags: Wikimedia Commons (public domain); flag of Brazil: flag-icons (MIT license).",
  autores: "Photo authors and licenses",
} : {
  meses: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  mesesLongos: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
  curto: (m, a) => `${m}/${a}`,
  lugar: (p) => `${p}º`, brasil: "Brasil", outras: "Outras",
  mes: "Mês", ano: "Ano", mesAno: "Mês e ano", anterior: "Mês anterior", proximo: "Próximo mês", tocar: "Ver mês a mês", pausar: "Pausar",
  barrasNota: "Estados liderados por marcas chinesas em cada mês. Clique em uma barra para mudar o mês.",
  barra: (m, n) => `${m}\n${n} de 27 estados liderados por marcas chinesas`,
  voltar: "← Voltar aos líderes", onde: "Lugar", estado: "Estado", escolher: "Escolher um estado", ver: "Forma de ver",
  porMarca: "Estados liderados por marca", ondeMais: "Estados com mais emplacamentos",
  parte: (p) => `${p < .01 ? "menos de 1%" : Math.round(p * 100) + "%"} do total dele no Brasil`,
  ranking: "Ranking", evolucao: "Evolução do top 3", historico: "Histórico",
  explica: {
    ranking: "Barra: emplacamentos no mês. À direita, a mudança de posição em relação ao mês anterior.",
    evolucao: "Emplacamentos por mês, todos na mesma escala. Listrado: sem dado, fora do top 20.",
    historico: "Cor mais forte: mais emplacamentos. Listrado: sem dado, fora do top 20.",
  },
  naLista: (n, p) => `${n} emplacamentos, ${p}º lugar`,
  semDado: (n) => `Sem dado: fora do top 20\nNo máximo ${n} emplacamentos`,
  semDadoCurto: "sem dado", entrou: "entrou",
  lideram: (m) => `Quem lidera em cada estado, ${m}`,
  chinesas: (n) => [`${n} de 27 estados`, ` ${n === 1 ? "tem" : "têm"} uma marca chinesa na liderança.`],
  ondeEsta: (c, m) => `Onde está o ${c}, ${m}`,
  emQuantos: (n) => `No top 20 de ${n} ${n === 1 ? "estado" : "estados"}. O número é a posição. Listrado: sem dado.`,
  frase: (a, b, n, d, c) => `${a} (${b}) lidera com ${n} emplacamentos, ${d} a mais que o ${c}.`,
  total: (n) => ` Somando todos os modelos, foram ${n}.`,
  ajuda: "Clique em um estado do mapa ou em um modelo da lista para filtrar.",
  zero: "Sem dado não é zero.", zeroTexto: " A Fenabrave só publica os 20 modelos mais emplacados. Fora da lista, sabemos apenas que o modelo não passou do 20º colocado.",
  fonte: "Fonte: Fenabrave, emplacamentos de automóveis, com vendas diretas e frotas. Malha dos estados: IBGE.",
  imagens: "Miniaturas dos carros: geradas com o Gemini a partir de fotos do Wikimedia Commons. Bandeiras dos estados: Wikimedia Commons (domínio público); a do Brasil, flag-icons (licença MIT).",
  autores: "Autores e licenças das fotos",
};
const PAGINA = `
  <p class="nota">${T.ajuda}</p>
  <div class="tempo">
    <div class="campo"><span class="rotulo-campo">${T.mesAno}</span>
      <div class="passador" role="group" aria-label="${T.mesAno}">
        <button id="x-antes" type="button" aria-label="${T.anterior}"><i class="seta esq"></i></button>
        <span class="escolha"><select id="x-mes" aria-label="${T.mes}"></select></span>
        <span class="escolha"><select id="x-ano" aria-label="${T.ano}"></select></span>
        <button id="x-depois" type="button" aria-label="${T.proximo}"><i class="seta dir"></i></button>
      </div>
    </div>
    <button id="x-tocar" type="button"><i aria-hidden="true"></i><span>${T.tocar}</span></button>
    <div class="linha-tempo">
      <p class="nota">${T.barrasNota}</p>
      <div id="x-barras" role="group" aria-label="${T.barrasNota}"></div>
      <div class="eixo"><span id="x-de"></span><span id="x-ate"></span></div>
    </div>
  </div>
  <div class="colunas-painel">
    <section class="brasil" aria-labelledby="x-t-brasil">
      <h3 id="x-t-brasil"></h3>
      <p id="x-resumo"></p>
      <div id="x-mapa"></div>
      <div id="x-legenda"></div>
      <button id="x-lideres" type="button" hidden>${T.voltar}</button>
    </section>
    <section class="estado" id="x-estado" aria-labelledby="x-t-estado">
      <div class="lugar" role="group" aria-label="${T.onde}">
        <button id="x-brasil" type="button">${T.brasil}</button>
        <span class="escolha" id="x-lugar-uf"><select id="x-uf" aria-label="${T.estado}"><option value="" hidden>${T.escolher}</option></select></span>
      </div>
      <div class="lider">
        <div><h3 class="com-bandeira"><img id="x-bandeira" alt="" width="42" height="30"><span id="x-t-estado"></span></h3><p id="x-frase"></p></div>
        <img id="x-carro" class="carro" alt="" width="200" height="100">
      </div>
      <div class="formas" role="group" aria-label="${T.ver}">
        <button type="button" data-forma="ranking">${T.ranking}</button>
        <button type="button" data-forma="evolucao">${T.evolucao}</button>
        <button type="button" data-forma="historico">${T.historico}</button>
      </div>
      <p class="nota" id="x-explica"></p>
      <div id="x-vista"></div>
    </section>
  </div>
  <div class="rodape-painel nota"><p><strong>${T.zero}</strong>${T.zeroTexto}</p><p>${T.fonte}</p><p>${T.imagens} <a href="https://github.com/lucasnvieira/brazil-car-sales-by-state#cr%C3%A9ditos-das-fotos">${T.autores}</a>.</p></div>
  <div id="x-dica" role="tooltip" hidden></div>`;
const CORES = { VW: "var(--vw)", BYD: "var(--byd)", Hyundai: "var(--hyundai)", Fiat: "var(--fiat)", Chevrolet: "var(--chevrolet)", Toyota: "var(--toyota)", Geely: "var(--geely)", Renault: "var(--renault)" };   // from style.css, with the dark theme
const CINZA = "var(--sem-cor)";
const COM_LOGO = new Set(["BYD", "Caoa Chery", "Chevrolet", "Citroën", "Fiat", "GWM", "Geely", "Honda", "Hyundai", "Jeep", "Nissan", "Omoda Jaecoo", "Renault", "Toyota", "VW", "Volvo"]);
const PASSO = 1500;   // ms per month in the playback
let base = "";
const arq = (p) => base + p;
const $ = (id) => document.getElementById(`x-${id}`);
const el = (tag, props = {}, pai) => { const e = Object.assign(document.createElement(tag), props); if (pai) pai.append(e); return e; };
const svg = (tag, attrs = {}, pai) => {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (pai) pai.append(e);
  return e;
};
const num = (n) => n.toLocaleString(LOCAL);
const rotulo = (m) => T.curto(T.meses[+m.slice(5) - 1], m.slice(0, 4));

let raiz, D, E = {};                       // data; state by code
const S = { uf: "BR", mes: 0, forma: "ranking", modelo: null };
const cor = (i) => CORES[D.modelos[i][1]] || CINZA;
const nome = (i) => D.modelos[i][0];
const marca = (i) => D.modelos[i][1];
const marcaTexto = (i) => marca(i) === "VW" ? "Volkswagen" : marca(i);   // full name in sentences and tooltips; VW only in the legend
const posicao = (uf, mes, i) => E[uf].rank[mes].get(i);   // {p, n} or undefined
const teto = (uf, mes) => { const l = E[uf].listas[mes]; return l[l.length - 1]; };

// ---------- tooltip ----------
let dica;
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
const foto = (i) => arq(`carros/${nome(i).replace(/[^A-Z0-9]/g, "_")}.webp`);
const situacao = (uf, mes, i) => {
  const r = posicao(uf, mes, i);
  return r ? T.naLista(num(r.n), r.p) : T.semDado(num(teto(uf, mes)));
};

// ---------- change of selection ----------
function muda(novo) {
  Object.assign(S, novo);
  desenha();
}
function escolheUf(uf) {
  if (S.uf === uf) return muda({ uf: "BR" });   // a second click goes back to the whole country
  muda({ uf });
  if (matchMedia("(max-width: 900px)").matches) $("estado").scrollIntoView({ behavior: "smooth" });
}
const escolheModelo = (i) => muda({ modelo: S.modelo === i ? null : i });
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
  const mapa = svg("svg", { viewBox: `-4 -4 ${D.w + 8} ${D.h + 8}` }, $("mapa"));
  svg("defs", {}, mapa).innerHTML = '<pattern id="x-falta" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="falta-fundo" width="5" height="5"/><rect class="falta-risco" width="1.2" height="5"/></pattern>';
  mapa.addEventListener("mousedown", (ev) => ev.preventDefault());   // a click must not leave the browser's focus frame
  const foco = svg("path", { class: "foco" });   // keyboard only
  const texto = (e) => () => {
    const i = S.modelo ?? E[e.uf].listas[S.mes][0];
    return `${e.nome}\n${nome(i)} (${marcaTexto(i)}): ${situacao(e.uf, S.mes, i)}`;
  };
  // The lines come first, so the map covers them: each one shows only from the coast to its disc.
  for (const e of D.estados) if (e.ext) e.linha = svg("line", { x1: e.ax, y1: e.ay, x2: e.x, y2: e.y }, mapa);
  for (const e of D.estados) {
    e.path = svg("path", { d: e.d }, mapa);
    botao(e.path, () => escolheUf(e.uf));
    comDica(e.path, texto(e));
    e.path.addEventListener("focus", () => foco.setAttribute("d", e.d));
    e.path.addEventListener("blur", () => foco.removeAttribute("d"));
  }
  // The outline of the chosen state goes above every neighbour and below the logos: a light halo, then the dark line.
  D.halo = svg("path", { class: "halo" }, mapa);
  D.contorno = svg("path", { class: "escolhido" }, mapa);
  mapa.append(foco);
  // Inside the border, the logo lies on the state and lets the click through to it. Only the small states of the coast,
  // whose logo is out at sea, have a disc of their own.
  for (const e of D.estados) {
    const g = svg("g", { class: e.ext ? "uf fora" : "uf" }, mapa);
    e.disco = svg("circle", { cx: e.x, cy: e.y, r: e.ext ? e.r : 10 }, g);
    e.logo = svg("image", { x: e.x - e.r, y: e.y - e.r, width: 2 * e.r, height: 2 * e.r }, g);
    e.numero = svg("text", { x: e.x, y: e.y }, g);
    if (!e.ext) continue;
    g.addEventListener("click", () => escolheUf(e.uf));
    comDica(g, texto(e));
  }
}
function pintaMapa() {
  for (const c of [D.halo, D.contorno]) c.setAttribute("d", S.uf === "BR" ? "" : E[S.uf].d);
  for (const e of D.estados) {
    const lider = e.listas[S.mes][0];
    const i = S.modelo ?? lider;
    const r = posicao(e.uf, S.mes, i);
    // A lower position gets a lighter color, mixed with the background: a see-through state would show the lines behind it.
    const forca = r && S.modelo !== null ? Math.max(30, 100 - (r.p - 1) * 3.7) : 100;
    e.path.style.fill = !r ? "url(#x-falta)" : forca === 100 ? cor(i) : `color-mix(in srgb, ${cor(i)} ${forca}%, var(--superficie))`;
    e.disco.style.fill = S.modelo !== null && r ? "var(--superficie)" : cor(i);
    e.disco.style.display = r && (e.ext || S.modelo !== null) ? "" : "none";
    e.linha?.classList.toggle("sem", !r);
    e.disco.classList.toggle("contorno", S.modelo !== null);
    e.disco.classList.toggle("da-vez", e.uf === S.uf && (e.ext || e.r < 10));   // these are too small for the outline alone
    const logo = S.modelo === null && COM_LOGO.has(marca(i));
    e.logo.style.display = logo ? "" : "none";
    if (logo) e.logo.setAttribute("href", arq(`logos/${marca(i).replace("ë", "e").replace(/ /g, "_")}.png`));
    e.numero.textContent = S.modelo !== null && r ? r.p : "";
    e.path.setAttribute("aria-pressed", e.uf === S.uf);
    e.path.setAttribute("aria-label", `${e.nome}: ${nome(i)}, ${situacao(e.uf, S.mes, i)}`);
  }
}

// ---------- months ----------
function montaMeses() {
  $("de").textContent = rotulo(D.meses[0]);
  $("ate").textContent = rotulo(D.meses[D.meses.length - 1]);
  D.barras = D.meses.map((m, k) => {
    const b = el("button", { type: "button", ariaLabel: T.barra(rotulo(m), D.chinesas[k]).replace("\n", ": ") }, $("barras"));
    el("span", {}, b).style.height = `${D.chinesas[k] / 27 * 100 + 4}%`;
    b.addEventListener("click", () => { toca(false); muda({ mes: k }); });
    comDica(b, () => T.barra(rotulo(m), D.chinesas[k]));
    return b;
  });
}
let relogio = null;
function toca(sim) {
  clearInterval(relogio);
  relogio = null;
  if (sim) relogio = setInterval(() => { if (S.mes === D.meses.length - 1) toca(false); else muda({ mes: S.mes + 1 }); }, PASSO);
  $("tocar").classList.toggle("tocando", !!sim);
  $("tocar").querySelector("span").textContent = sim ? T.pausar : T.tocar;
}
// ---------- three forms for the ranking ----------
const formas = {
  ranking(caixa) {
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
        b.addEventListener("click", () => escolheModelo(i));
      }
      b.style.transform = `translateY(${(p - 1) * 100}%)`;   // in %, because the browser zoom would animate a distance in px
      b.pos.textContent = p;
      b.i.style.width = `${n / l[1] * 100}%`;
      b.n.textContent = num(n);
      const a = S.mes ? posicao(S.uf, S.mes - 1, i) : null;
      const mudou = a && a.p - p;
      b.muda.classList.toggle("entrou", !a);
      b.muda.replaceChildren(...!S.mes ? [] : !a ? [T.entrou] : [mudou ? mudou > 0 ? "▲" : "▼" : "=", mudou ? Math.abs(mudou) : ""].map((t) => el("span", { textContent: t })));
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

  // The three leaders of the month, on the same scale. A month without data stays striped, never at zero.
  evolucao(caixa) {
    const div = el("div", { className: "evolucao" });
    const l = E[S.uf].listas[S.mes], N = D.meses.length;
    const quais = [l[0], l[2], l[4]];
    if (S.modelo !== null && !quais.includes(S.modelo)) quais.push(S.modelo);   // a model filtered by the reader comes along
    const max = Math.max(...quais.flatMap((i) => D.meses.map((_, m) => posicao(S.uf, m, i)?.n || 0)));
    for (const i of quais) {
      const r = posicao(S.uf, S.mes, i);
      const f = el("div", { className: "modelo" }, div);
      const t = el("button", { type: "button", className: "nome" }, f);
      const img = el("img", { className: "carro", alt: "", src: foto(i), width: 150, height: 75 }, t);
      img.addEventListener("error", () => { img.style.visibility = "hidden"; });
      el("b", { textContent: `${r ? `${T.lugar(r.p)} ` : ""}${nome(i)}` }, t);
      el("span", { textContent: r ? `${marcaTexto(i)}, ${num(r.n)}` : `${marcaTexto(i)}, ${T.semDadoCurto}` }, t);
      t.addEventListener("click", () => escolheModelo(i));
      const g = el("div", { className: "colunas" }, f);
      for (let m = 0; m < N; m++) {
        const q = posicao(S.uf, m, i);
        const c = el("button", { type: "button", tabIndex: -1, className: `${q ? "" : "vazio"}${m === S.mes ? " agora" : ""}`, ariaLabel: `${nome(i)}, ${rotulo(D.meses[m])}: ${situacao(S.uf, m, i)}` }, g);
        const barra = el("i", {}, c);
        if (q) { barra.style.height = `${q.n / max * 100}%`; barra.style.background = cor(i); }
        c.addEventListener("click", () => { toca(false); muda({ mes: m }); });
        comDica(c, () => `${nome(i)}, ${rotulo(D.meses[m])}\n${situacao(S.uf, m, i)}`);
      }
      const eixo = el("div", { className: "eixo" }, f);
      el("span", { textContent: rotulo(D.meses[0]) }, eixo);
      el("span", { textContent: rotulo(D.meses[N - 1]) }, eixo);
    }
    caixa.replaceChildren(div);
  },

  historico(caixa) {
    const div = el("div", { className: "grade" });
    const N = D.meses.length, l = E[S.uf].listas[S.mes];
    div.style.gridTemplateColumns = `minmax(84px, 130px) repeat(${N}, minmax(0, 1fr))`;
    el("span", {}, div);
    D.meses.forEach((m, k) => el("span", { textContent: k % 6 === 0 ? T.curto(T.meses[+m.slice(5) - 1], m.slice(2, 4)) : "" }, div));
    let max = 0;
    for (let k = 0; k < l.length; k += 2) for (let m = 0; m < N; m++) max = Math.max(max, posicao(S.uf, m, l[k])?.n || 0);
    for (let k = 0; k < l.length; k += 2) {
      const i = l[k];
      const b = el("button", { type: "button", className: `nome${S.modelo === i ? " marcado" : ""}` }, div);
      el("b", { textContent: nome(i), title: nome(i) }, b);
      b.addEventListener("click", () => escolheModelo(i));
      for (let m = 0; m < N; m++) {
        const r = posicao(S.uf, m, i);
        const c = el("button", { type: "button", tabIndex: -1, className: `${r ? "" : "vazio"}${m === S.mes ? " agora" : ""}`, ariaLabel: `${nome(i)}, ${rotulo(D.meses[m])}: ${situacao(S.uf, m, i)}` }, div);
        if (r) c.style.background = `color-mix(in oklab, var(--destaque) ${Math.round(8 + 92 * Math.sqrt(r.n / max))}%, var(--superficie))`;
        c.addEventListener("click", () => { toca(false); muda({ mes: m }); });
        comDica(c, () => `${nome(i)}, ${rotulo(D.meses[m])}\n${situacao(S.uf, m, i)}`);
      }
    }
    caixa.replaceChildren(div);
  },
};

// Under the map, two small tables. The brands, with one dot for each state they lead, are also the key to the colors.
// With a model selected, the states where it sells the most. No bars here: those belong to the ranking beside it.
function tabela(titulo, linhas) {
  $("legenda").replaceChildren();
  if (!linhas.length) return;
  el("p", { textContent: titulo }, $("legenda"));
  const ul = el("ul", {}, $("legenda"));
  for (const celulas of linhas) el("li", {}, ul).append(...celulas);
}
function tabelaMarcas() {
  const grupos = new Map();
  for (const x of D.estados) {
    const b = marca(x.listas[S.mes][0]), c = CORES[b] ? b : "Outras";
    grupos.set(c, [...(grupos.get(c) || []), x]);
  }
  const ordem = [...grupos].sort((a, b) => (a[0] === "Outras") - (b[0] === "Outras") || b[1].length - a[1].length);
  tabela(T.porMarca, ordem.map(([b, ufs]) => {
    const selo = el("span", { className: "selo" }), pontos = el("span", { className: "pontos" });
    selo.style.background = pontos.style.color = CORES[b] || CINZA;
    if (COM_LOGO.has(b)) el("img", { src: arq(`logos/${b}.png`), alt: "" }, selo);
    for (const x of ufs) {
      const i = el("i", { className: x.uf === S.uf ? "da-vez" : "" }, pontos);
      i.addEventListener("click", () => escolheUf(x.uf));
      comDica(i, () => `${x.nome}\n${nome(x.listas[S.mes][0])} (${marcaTexto(x.listas[S.mes][0])})`);
    }
    return [selo, el("span", { textContent: b === "Outras" ? T.outras : b }), el("b", { textContent: ufs.length }), pontos];
  }));
}
function tabelaEstados(onde) {
  const total = posicao("BR", S.mes, S.modelo)?.n;
  tabela(T.ondeMais, onde.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([x, n]) => [
    el("img", { src: arq(`bandeiras/${x.uf}.webp`), alt: "", width: 28, height: 20 }),
    el("span", { textContent: x.nome }), el("b", { textContent: num(n) }),
    el("span", { className: "parte", textContent: total ? T.parte(n / total) : "" }),
  ]));
}

function desenha() {
  const m = rotulo(D.meses[S.mes]), e = E[S.uf], l = e.listas[S.mes], lider = l[0];
  dica.hidden = true;
  pintaMapa();
  D.barras.forEach((b, k) => b.setAttribute("aria-pressed", k === S.mes));
  const resumo = $("resumo");
  resumo.replaceChildren();
  if (S.modelo === null) {
    $("t-brasil").textContent = T.lideram(m);
    const [quantos, resto] = T.chinesas(D.chinesas[S.mes]);
    resumo.append(el("strong", { textContent: quantos }), resto);
    tabelaMarcas();
  } else {
    const onde = D.estados.map((x) => [x, posicao(x.uf, S.mes, S.modelo)?.n]).filter((x) => x[1]);
    const n = onde.length;
    tabelaEstados(onde);
    $("t-brasil").textContent = T.ondeEsta(nome(S.modelo), m);
    resumo.textContent = T.emQuantos(n);
  }
  const [ano, mes] = D.meses[S.mes].split("-");
  $("ano").value = ano;
  for (const o of $("mes").options) o.disabled = !D.meses.includes(`${ano}-${o.value}`);
  $("mes").value = mes;
  $("antes").disabled = S.mes === 0;
  $("depois").disabled = S.mes === D.meses.length - 1;
  $("uf").value = S.uf === "BR" ? "" : S.uf;
  if ($("bandeira").dataset.uf !== S.uf) Object.assign($("bandeira"), { src: arq(`bandeiras/${S.uf}.webp`) }).dataset.uf = S.uf;
  $("t-estado").textContent = `${e.nome}, ${m}`;
  $("frase").textContent = T.frase(nome(lider), marcaTexto(lider), num(l[1]), num(l[1] - l[3]), nome(l[2])) + (e.totais ? T.total(num(e.totais[S.mes])) : "");
  $("carro").hidden = S.forma === "evolucao";   // that view already shows the cars
  if ($("carro").getAttribute("src") !== foto(lider)) $("carro").src = foto(lider);
  // The control shows what is selected: "Brasil" or the name of the state is the filled side.
  $("brasil").setAttribute("aria-pressed", S.uf === "BR");
  $("lugar-uf").classList.toggle("ativo", S.uf !== "BR");
  $("lideres").hidden = S.modelo === null;
  $("explica").textContent = T.explica[S.forma];
  raiz.querySelectorAll("[data-forma]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.forma === S.forma));
  formas[S.forma]($("vista"));
}

// Older links carry the state, the month and the view after the #.
function leEndereco() {
  const [, uf, mes, vista] = location.hash.match(/^#explor(?:ar|e)-([A-Z]{2})-(\d{4}-\d{2})-(\w+)$/) || [];
  if (E[uf]) S.uf = uf;
  if (D.meses.includes(mes)) S.mes = D.meses.indexOf(mes);
  const forma = { evolution: "evolucao", history: "historico" }[vista] || vista;
  if (Object.hasOwn(formas, forma)) S.forma = forma;
}

// ---------- called by abrir.js ----------
window.montaExplorar = async (caixa, pasta) => {
  base = pasta;
  raiz = caixa;
  const resposta = await fetch(arq("dados.json"));
  if (!resposta.ok) throw new Error(resposta.status);
  D = await resposta.json();
  D.brasil.nome = T.brasil;
  for (const e of [...D.estados, D.brasil]) {
    E[e.uf] = e;
    e.rank = e.listas.map((l) => { const r = new Map(); for (let k = 0; k < l.length; k += 2) r.set(l[k], { p: k / 2 + 1, n: l[k + 1] }); return r; });
  }
  D.chinesas = D.meses.map((_, m) => D.estados.filter((e) => D.modelos[e.listas[m][0]][2]).length);
  S.mes = D.meses.length - 1;

  raiz.innerHTML = PAGINA;
  dica = $("dica");
  T.mesesLongos.forEach((m, k) => el("option", { value: String(k + 1).padStart(2, "0"), textContent: m }, $("mes")));
  for (const ano of new Set(D.meses.map((m) => m.slice(0, 4)))) el("option", { value: ano, textContent: ano }, $("ano"));
  for (const e of [...D.estados].sort((a, b) => a.nome.localeCompare(b.nome))) el("option", { value: e.uf, textContent: e.nome }, $("uf"));
  const vaiMes = (k) => { toca(false); muda({ mes: k }); };
  $("mes").addEventListener("change", () => vaiMes(D.meses.indexOf(`${$("ano").value}-${$("mes").value}`)));
  // Another year keeps the month; where that month has no data yet, the closest one in that year.
  $("ano").addEventListener("change", () => {
    const pedido = `${$("ano").value}-${$("mes").value}`;
    const doAno = D.meses.filter((m) => m.startsWith($("ano").value));
    vaiMes(D.meses.indexOf(doAno.findLast((m) => m <= pedido) || doAno[0]));
  });
  $("antes").addEventListener("click", () => vaiMes(S.mes - 1));
  $("depois").addEventListener("click", () => vaiMes(S.mes + 1));
  $("tocar").addEventListener("click", () => {
    if (relogio) return toca(false);
    if (S.mes === D.meses.length - 1) muda({ mes: 0 });
    toca(true);
  });
  $("brasil").addEventListener("click", () => muda({ uf: "BR" }));
  $("uf").addEventListener("change", (ev) => muda({ uf: ev.target.value }));
  $("lideres").addEventListener("click", () => muda({ modelo: null }));
  raiz.querySelectorAll("[data-forma]").forEach((b) => b.addEventListener("click", () => muda({ forma: b.dataset.forma })));
  $("carro").addEventListener("error", () => { $("carro").style.visibility = "hidden"; });
  $("carro").addEventListener("load", () => { $("carro").style.visibility = ""; });
  montaMapa();
  montaMeses();
};
window.leExplorar = () => { leEndereco(); desenha(); };
window.paraExplorar = () => { if (D) toca(false); };
}
