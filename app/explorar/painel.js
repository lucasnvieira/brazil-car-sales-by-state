// The dashboard inside the report. Four tabs (states, regions, capitals, cities) share the month, the ranking on the right
// and the place: Minas Gerais in one tab is the Southeast, or Belo Horizonte, in the next. The numbers arrive once
// (dados.json, and cidades.json right after); a click only redraws the page, with no request to a server.
// Texts follow the page language (<html lang>).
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
  abas: { estados: "States", regioes: "Regions", capitais: "Capitals", cidades: "Cities" }, abasNome: "Level",
  regioes: { Norte: "North", Nordeste: "Northeast", "Centro-Oeste": "Central-West", Sudeste: "Southeast", Sul: "South" },
  niveis: { estados: ["state", "states"], regioes: ["region", "regions"], capitais: ["capital", "capitals"], cidades: ["city", "cities"] },
  barrasNota: (varios) => `${varios[0].toUpperCase()}${varios.slice(1)} led by Chinese brands in each month. Click a bar to change the month.`,
  barra: (m, n, de, varios) => `${m}\n${n} of ${de} ${varios} led by Chinese brands`,
  voltar: "← Back to the leaders", onde: "Place", escolher: (um) => `Choose a ${um}`, ver: "View",
  porMarca: (varios) => `${varios[0].toUpperCase()}${varios.slice(1)} led by each brand`, ondeMais: "States with the most registrations", doBrasil: " (% of Brazil)",
  ranking: "Ranking", evolucao: "Top 3 over time", historico: "History",
  explica: {
    ranking: "Bar: cars registered in the month. On the right, the change in position from the previous month.",
    evolucao: "Cars registered per month, all on the same scale. Striped: no data, outside the top 20.",
    historico: "Stronger color: more cars registered. Striped: no data, outside the top 20.",
  },
  explicaRegiao: "With +, the real number may be higher: some state left the model out of its top 20.",
  naLista: (n, p, piso) => `${piso ? "At least " : ""}${n} registered, ${ordinal(p)} place`,
  semDado: (n) => `No data: outside the top 20\nAt most ${n} registered`,
  semDadoRegiao: "Not among the 20 best-selling models of the region",
  foraDaCurta: (n) => `Not in the list, which had only ${n} models`, semCarro: "No car registered in the month.", semColeta: "This month was not collected.",
  semDadoCurto: "no data", entrou: "new",
  lideram: (m, um) => `Best-selling car in each ${um}, ${m}`,
  chinesas: (n, de, varios) => [`${n} of ${de} ${varios}`, ` ${n === 1 ? "has" : "have"} a Chinese brand in the lead.`],
  ondeEsta: (c, m) => `Where the ${c} ranks, ${m}`,
  emQuantos: (n, um, varios) => `In the top 20 of ${n} ${n === 1 ? um : varios}. The number is the position. Striped: no data.`,
  frase: (a, b, n, d, c, piso) => `${a} (${b}) leads with ${piso ? "at least " : ""}${n} registered${d ? `, ${d} more than the ${c}` : ""}.`,
  fraseIncerta: (a, b, n, c, max) => `${a} (${b}) comes first, with at least ${n}, but it is not certain: the ${c} may have reached ${max}.`,
  total: (n, cerca) => ` All models together: ${cerca ? "about " : ""}${n}.`,
  carros: "cars", pessoas: "people", mil: "per 100k", milNota: (n) => `${n} cars registered in the month per 100 thousand people`,
  pesoRegioes: "Share of the country's cars and of its people",
  pesoCapitais: (de, ate, ano) => `Share of each capital in its state, ${de} to ${ate} ${ano}`,
  pesoFrase: (c, carros, pessoas) => [c, `: ${carros} of the cars and ${pessoas} of the people of the state.`],
  pesoDica: (n, carros, pessoas) => `${n}\n${carros} of the cars, ${pessoas} of the people`,
  pesoNota: (c, m) => `On the left, the ${c ? `position of the ${c}` : "brand in the lead"} in ${m}. Brasília is left out: the Federal District has no other city.`,
  ajuda: { estados: "Click a state on the map or a model in the list to filter.", regioes: "Click a region on the map or a model in the list to filter.", capitais: "Click a capital or a model in the list to filter.", cidades: "The state capitals and the largest cities. Click a city or a model to filter." },
  carregando: "Loading the cities…", erro: "The cities did not load. Click the tab to try again.",
  zero: "No data does not mean zero.", zeroTexto: " Fenabrave only publishes the 20 best-selling models. For a model outside the list, we only know that it did not pass the 20th place.",
  fonte: "Source: Fenabrave, passenger cars registered, including direct and fleet sales. Population (2022 census) and state boundaries: IBGE.",
  imagens: "Car thumbnails: generated with Gemini from Wikimedia Commons photos. State flags: Wikimedia Commons (public domain); flag of Brazil: flag-icons (MIT license).",
  autores: "Photo authors and licenses",
} : {
  meses: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  mesesLongos: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
  curto: (m, a) => `${m}/${a}`,
  lugar: (p) => `${p}º`, brasil: "Brasil", outras: "Outras",
  mes: "Mês", ano: "Ano", mesAno: "Mês e ano", anterior: "Mês anterior", proximo: "Próximo mês", tocar: "Ver mês a mês", pausar: "Pausar",
  abas: { estados: "Estados", regioes: "Regiões", capitais: "Capitais", cidades: "Cidades" }, abasNome: "Nível",
  regioes: {},
  niveis: { estados: ["estado", "estados"], regioes: ["região", "regiões"], capitais: ["capital", "capitais"], cidades: ["cidade", "cidades"] },
  barrasNota: (varios) => `${varios[0].toUpperCase()}${varios.slice(1)} ${varios === "estados" ? "liderados" : "lideradas"} por marcas chinesas em cada mês. Clique em uma barra para mudar o mês.`,
  barra: (m, n, de, varios) => `${m}\n${n} de ${de} ${varios} ${varios === "estados" ? "liderados" : "lideradas"} por marcas chinesas`,
  voltar: "← Voltar aos líderes", onde: "Lugar", escolher: (um) => `Escolher ${um === "estado" ? "um" : "uma"} ${um}`, ver: "Forma de ver",
  porMarca: (varios) => `${varios[0].toUpperCase()}${varios.slice(1)} ${varios === "estados" ? "liderados" : "lideradas"} por marca`, ondeMais: "Estados com mais emplacamentos", doBrasil: " (% do Brasil)",
  ranking: "Ranking", evolucao: "Evolução do top 3", historico: "Histórico",
  explica: {
    ranking: "Barra: emplacamentos no mês. À direita, a mudança de posição em relação ao mês anterior.",
    evolucao: "Emplacamentos por mês, todos na mesma escala. Listrado: sem dado, fora do top 20.",
    historico: "Cor mais forte: mais emplacamentos. Listrado: sem dado, fora do top 20.",
  },
  explicaRegiao: "Com +, o número real pode ser maior: algum estado deixou o modelo fora do top 20.",
  naLista: (n, p, piso) => `${piso ? "Pelo menos " : ""}${n} emplacamentos, ${p}º lugar`,
  semDadoRegiao: "Fora dos 20 mais emplacados da região",
  foraDaCurta: (n) => `Fora da lista, que teve só ${n} modelos`, semCarro: "Nenhum carro emplacado no mês.", semColeta: "Este mês não foi coletado.",
  semDado: (n) => `Sem dado: fora do top 20\nNo máximo ${n} emplacamentos`,
  semDadoCurto: "sem dado", entrou: "entrou",
  lideram: (m, um) => `Quem lidera em cada ${um}, ${m}`,
  chinesas: (n, de, varios) => [`${n} de ${de} ${varios}`, ` ${n === 1 ? "tem" : "têm"} uma marca chinesa na liderança.`],
  ondeEsta: (c, m) => `Onde está o ${c}, ${m}`,
  emQuantos: (n, um, varios) => `No top 20 de ${n} ${n === 1 ? um : varios}. O número é a posição. Listrado: sem dado.`,
  frase: (a, b, n, d, c, piso) => `${a} (${b}) lidera com ${piso ? "pelo menos " : ""}${n} emplacamentos${d ? `, ${d} a mais que o ${c}` : ""}.`,
  fraseIncerta: (a, b, n, c, max) => `${a} (${b}) aparece na frente, com pelo menos ${n}, mas não é certo: o ${c} pode ter chegado a ${max}.`,
  total: (n, cerca) => ` Somando todos os modelos, foram ${cerca ? "cerca de " : ""}${n}.`,
  carros: "carros", pessoas: "população", mil: "por 100 mil", milNota: (n) => `${n} carros emplacados no mês por 100 mil habitantes`,
  pesoRegioes: "Fatia dos carros e da população do Brasil",
  pesoCapitais: (de, ate, ano) => `Fatia da capital no estado, ${de} a ${ate} de ${ano}`,
  pesoFrase: (c, carros, pessoas) => [c, `: ${carros} dos carros e ${pessoas} da população do estado.`],
  pesoDica: (n, carros, pessoas) => `${n}\n${carros} dos carros, ${pessoas} da população`,
  pesoNota: (c, m) => `À esquerda, a ${c ? `posição do ${c}` : "marca líder"} em ${m}. Brasília fica de fora: o Distrito Federal não tem outra cidade.`,
  ajuda: { estados: "Clique em um estado do mapa ou em um modelo da lista para filtrar.", regioes: "Clique em uma região do mapa ou em um modelo da lista para filtrar.", capitais: "Clique em uma capital ou em um modelo da lista para filtrar.", cidades: "As capitais e as cidades mais populosas. Clique em uma cidade ou em um modelo para filtrar." },
  carregando: "Carregando as cidades…", erro: "As cidades não carregaram. Clique na aba para tentar de novo.",
  zero: "Sem dado não é zero.", zeroTexto: " A Fenabrave só publica os 20 modelos mais emplacados. Fora da lista, sabemos apenas que o modelo não passou do 20º colocado.",
  fonte: "Fonte: Fenabrave, emplacamentos de automóveis, com vendas diretas e frotas. População (Censo 2022) e malha dos estados: IBGE.",
  imagens: "Miniaturas dos carros: geradas com o Gemini a partir de fotos do Wikimedia Commons. Bandeiras dos estados: Wikimedia Commons (domínio público); a do Brasil, flag-icons (licença MIT).",
  autores: "Autores e licenças das fotos",
};
const PAGINA = `
  <div class="niveis" role="group" aria-label="${T.abasNome}">
    ${Object.entries(T.abas).map(([k, v]) => `<button type="button" data-aba="${k}">${v}</button>`).join("")}
    <p class="nota" id="x-ajuda"></p>
  </div>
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
      <p class="nota" id="x-barras-nota"></p>
      <div id="x-barras" role="group" aria-labelledby="x-barras-nota"></div>
      <div class="eixo"><span id="x-de"></span><span id="x-ate"></span></div>
    </div>
  </div>
  <div class="colunas-painel">
    <section class="brasil" aria-labelledby="x-t-brasil">
      <h3 id="x-t-brasil"></h3>
      <p id="x-resumo"></p>
      <div id="x-onde"></div>
      <div id="x-legenda"></div>
      <button id="x-lideres" type="button" hidden>${T.voltar}</button>
    </section>
    <section class="estado" id="x-estado" aria-labelledby="x-t-estado">
      <div class="lugar" role="group" aria-label="${T.onde}">
        <button id="x-brasil" type="button">${T.brasil}</button>
        <span class="escolha" id="x-lugar-uf"><select id="x-uf"></select></span>
      </div>
      <div class="lider">
        <div><h3 class="com-bandeira"><img id="x-bandeira" alt="" width="42" height="30"><span id="x-t-estado"></span></h3><p id="x-frase"></p></div>
        <img id="x-carro" class="carro" alt="" width="200" height="100" hidden>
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
  <svg class="padroes" width="0" height="0" aria-hidden="true"><pattern id="x-falta" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="falta-fundo" width="5" height="5"/><rect class="falta-risco" width="1.2" height="5"/></pattern></svg>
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

let raiz, D, E = {};                       // data; place by code: BR, MG, Sudeste, MG-Belo Horizonte
const S = { aba: "estados", uf: "BR", mes: 0, forma: "ranking", modelo: null };
const PADRAO = { estados: "BR", regioes: "Sudeste", capitais: "MG-Belo Horizonte", cidades: "SP-São Paulo" };
const N = {};                               // places of each tab, and the box with its drawing: {lugares, caixa, pinta, chinesas}
const cor = (i) => CORES[D.modelos[i][1]] || CINZA;
const nome = (i) => D.modelos[i][0];
const marca = (i) => D.modelos[i][1];
const marcaTexto = (i) => marca(i) === "VW" ? "Volkswagen" : marca(i);   // full name in sentences and tooltips; VW only in the legend
const posicao = (uf, mes, i) => E[uf].rank[mes].get(i);   // {p, n, piso} or undefined
const lider = (uf, mes) => E[uf].listas[mes]?.[0];
const comPiso = (r) => num(r.n) + (r.piso ? "+" : "");
const pct = (n, casas = 0) => `${n.toLocaleString(LOCAL, { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
const eRegiao = (uf) => !!E[uf].fatias;
const nomeUf = (e) => e.sigla ? `${e.nome} (${e.sigla})` : e.nome;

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
const temFoto = (i) => !!D.modelos[i][3];
const foto = (i) => arq(`carros/${nome(i).replace(/[^A-Z0-9]/g, "_")}.webp`);
const logo = (i) => arq(`logos/${marca(i).replace("ë", "e").replace(/ /g, "_")}.png`);
const situacao = (uf, mes, i) => {
  const r = posicao(uf, mes, i), l = E[uf].listas[mes];
  if (r) return T.naLista(num(r.n), r.p, r.piso);
  if (!l?.length) return l ? T.semCarro : T.semColeta;
  if (eRegiao(uf)) return T.semDadoRegiao;
  return l.length < 40 ? T.foraDaCurta(l.length / 2) : T.semDado(num(l[l.length - 1]));   // a short list is the whole list
};

// ---------- change of selection ----------
function muda(novo) {
  Object.assign(S, novo);
  desenha();
}
function escolheUf(uf) {
  if (S.uf === uf) uf = "BR";   // a second click goes back to the whole country
  muda({ uf });
  if (matchMedia("(max-width: 900px)").matches) $("estado").scrollIntoView({ behavior: "smooth" });
}
const escolheModelo = (i) => muda({ modelo: S.modelo === i ? null : i });
// The place follows the reader from one tab to the next. A region has no single state or city, so there each tab starts at
// its own place.
function lugarNaAba(aba) {
  const { sigla, uf, regiao } = E[S.uf], estado = sigla || (regiao && uf);
  if (!estado) return S.aba === aba ? S.uf : PADRAO[aba];
  if (aba === "estados") return estado;
  if (aba === "regioes") return E[estado].regiao;
  if (aba === "cidades" && sigla) return S.uf;
  const capital = N.cidades.lugares.find((e) => e.capital && e.sigla === estado);
  return aba === "capitais" && !capital.anos ? PADRAO[aba] : capital.uf;
}
async function escolheAba(aba) {
  if (aba === "capitais" || aba === "cidades") {
    if (!N.cidades) $("ajuda").textContent = T.carregando;
    try { await carregaCidades(); } catch (e) { $("ajuda").textContent = T.erro; return; }
  }
  muda({ uf: lugarNaAba(aba), aba });
}
const botao = (e, acao) => {
  e.addEventListener("click", acao);
  if (e instanceof SVGElement) {
    e.setAttribute("tabindex", 0);
    e.setAttribute("role", "button");
    e.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); acao(ev); } });
  }
};

// ---------- left card: where each brand leads (built once per tab; later only colors, logos and numbers change) ----------
const textoLugar = (e) => () => {
  const i = S.modelo ?? lider(e.uf, S.mes);
  return `${nomeUf(e)}\n${i === undefined ? "" : `${nome(i)} (${marcaTexto(i)}): `}${situacao(e.uf, S.mes, i)}`;
};
function montaMapa(caixa, lugares) {
  const mapa = svg("svg", { viewBox: `-4 -4 ${D.w + 8} ${D.h + 8}`, class: "mapa" }, caixa);
  mapa.addEventListener("mousedown", (ev) => ev.preventDefault());   // a click must not leave the browser's focus frame
  const foco = svg("path", { class: "foco" });   // keyboard only
  const F = new Map(lugares.map((e) => [e, {}]));   // the pieces of each place
  // The lines come first, so the map covers them: each one shows only from the coast to its disc.
  for (const [e, f] of F) if (e.ext) f.linha = svg("line", { x1: e.ax, y1: e.ay, x2: e.x, y2: e.y }, mapa);
  for (const [e, f] of F) {
    f.path = svg("path", { d: e.d }, mapa);
    botao(f.path, () => escolheUf(e.uf));
    comDica(f.path, textoLugar(e));
    f.path.addEventListener("focus", () => foco.setAttribute("d", e.d));
    f.path.addEventListener("blur", () => foco.removeAttribute("d"));
  }
  // The outline of the chosen place goes above every neighbour and below the logos: a light halo, then the dark line.
  const contornos = ["halo", "escolhido"].map((c) => svg("path", { class: c }, mapa));
  mapa.append(foco);
  // Inside the border, the logo lies on the state and lets the click through to it. Only the small states of the coast,
  // whose logo is out at sea, have a disc of their own.
  for (const [e, f] of F) {
    const g = svg("g", { class: e.ext ? "uf fora" : "uf" }, mapa);
    f.disco = svg("circle", { cx: e.x, cy: e.y, r: e.ext ? e.r : e.fatias ? 15 : 10 }, g);
    f.logo = svg("image", { x: e.x - e.r, y: e.y - e.r, width: 2 * e.r, height: 2 * e.r }, g);
    f.numero = svg("text", { x: e.x, y: e.y }, g);
    if (!e.ext) continue;
    g.addEventListener("click", () => escolheUf(e.uf));
    comDica(g, textoLugar(e));
  }
  return () => {
    for (const c of contornos) c.setAttribute("d", E[S.uf].d || "");
    for (const [e, f] of F) {
      const i = S.modelo ?? lider(e.uf, S.mes);
      const r = posicao(e.uf, S.mes, i);
      // A lower position gets a lighter color, mixed with the background: a see-through state would show the lines behind it.
      const forca = r && S.modelo !== null ? Math.max(30, 100 - (r.p - 1) * 3.7) : 100;
      f.path.style.fill = !r ? "url(#x-falta)" : forca === 100 ? cor(i) : `color-mix(in srgb, ${cor(i)} ${forca}%, var(--superficie))`;
      f.disco.style.fill = S.modelo !== null && r ? "var(--superficie)" : cor(i);
      f.disco.style.display = r && (e.ext || S.modelo !== null) ? "" : "none";
      f.linha?.classList.toggle("sem", !r);
      f.disco.classList.toggle("contorno", S.modelo !== null);
      f.disco.classList.toggle("da-vez", e.uf === S.uf && (e.ext || e.r < 10));   // these are too small for the outline alone
      const comLogo = S.modelo === null && COM_LOGO.has(marca(i));
      f.logo.style.display = comLogo ? "" : "none";
      if (comLogo) f.logo.setAttribute("href", logo(i));
      f.numero.textContent = S.modelo !== null && r ? r.p : "";
      f.path.setAttribute("aria-pressed", e.uf === S.uf);
      f.path.setAttribute("aria-label", `${e.nome}: ${nome(i)}, ${situacao(e.uf, S.mes, i)}`);
    }
  };
}
// The brand that leads a city, or the position of the chosen model there, in a small circle.
function pintaSelo(selo, e) {
  const i = S.modelo ?? lider(e.uf, S.mes);
  const r = i === undefined ? null : posicao(e.uf, S.mes, i);
  selo.className = `selo${r ? S.modelo !== null ? " posicao" : "" : " vazio"}`;
  selo.style.background = r ? S.modelo !== null ? `color-mix(in srgb, ${cor(i)} ${Math.max(30, 100 - (r.p - 1) * 3.7)}%, var(--superficie))` : cor(i) : "";
  selo.replaceChildren();
  if (r && S.modelo !== null) el("b", { textContent: r.p }, selo);
  else if (r && COM_LOGO.has(marca(i))) el("img", { src: logo(i), alt: "" }, selo);
}
const linhaDeLugar = (e, pai) => {
  const b = el("button", { type: "button" }, pai);
  b.addEventListener("click", () => escolheUf(e.uf));
  comDica(b, textoLugar(e));
  return b;
};
const marcaLinha = (b, e) => {
  b.setAttribute("aria-pressed", e.uf === S.uf);
  b.ariaLabel = textoLugar(e)().replace("\n", ": ");
};
// Every city by name, in columns: on a map, the 29 of São Paulo would lie on top of each other.
function montaCidades(caixa, lugares) {
  const div = el("div", { className: "cidades" }, caixa);
  let antes = "";
  const linhas = lugares.map((e) => {
    const b = linhaDeLugar(e, div);
    el("span", { className: "sigla", textContent: e.sigla === antes ? "" : e.sigla }, b);
    antes = e.sigla;
    const selo = el("span", {}, b);
    el("span", { className: "nome", textContent: e.nome }, b);
    return [e, b, selo];
  });
  return () => { for (const [e, b, selo] of linhas) { marcaLinha(b, e); pintaSelo(selo, e); } };
}
// Two shares of the same whole, on the same line: cars (full circle) and people (empty circle).
function eixoFatias(b, maximo) {
  const plano = el("span", { className: "plano" }, b);
  const partes = Object.fromEntries(["liga", "gente", "carros"].map((c) => [c, el("i", { className: c }, plano)]));
  return (carros, gente) => {
    const x = (v) => `${v / maximo * 100}%`;
    partes.gente.style.left = x(gente);
    partes.carros.style.left = x(carros);
    Object.assign(partes.liga.style, { left: x(Math.min(carros, gente)), width: x(Math.abs(carros - gente)) });
  };
}
function cabecalho(pai, colunas) {
  const c = el("p", { className: "cabeca" }, pai);
  for (const [classe, texto] of colunas) el("span", { className: classe, textContent: texto }, c);
}
function montaCapitais(caixa, lugares) {
  const div = el("div", { className: "fatias capitais" }, caixa);
  cabecalho(div, [["", ""], ["", ""], ["", ""], ["carros", T.carros], ["gente", T.pessoas]]);
  const linhas = lugares.map((e) => {
    const b = linhaDeLugar(e, div), selo = el("span", {}, b);
    el("span", { className: "nome", textContent: e.nome }, b);
    return { e, b, selo, eixo: eixoFatias(b, 100), carros: el("b", {}, b), gente: el("span", { className: "valor" }, b) };
  });
  const nota = el("p", { className: "nota" }, caixa);
  let mostrado;
  return () => {
    nota.textContent = T.pesoNota(S.modelo === null ? "" : nome(S.modelo), rotulo(D.meses[S.mes]));
    const ano = D.meses[S.mes].slice(0, 4);
    const fatia = (e) => e.anos[ano][1];
    if (mostrado !== ano) {   // the shares are by year, so within a year only the circles change
      for (const l of [...linhas].sort((a, b) => (fatia(b.e) - b.e.pop) - (fatia(a.e) - a.e.pop))) {
        div.append(l.b);
        l.eixo(fatia(l.e), l.e.pop);
        l.carros.textContent = pct(fatia(l.e));
        l.gente.textContent = pct(l.e.pop);
      }
      mostrado = ano;
    }
    for (const l of linhas) { marcaLinha(l.b, l.e); pintaSelo(l.selo, l.e); }
  };
}
// Under the map of the regions: how much of the country each one is.
function tabelaRegioes() {
  let div = $("legenda").querySelector(".regioes");
  if (!div) {
    $("legenda").replaceChildren(el("p", { textContent: T.pesoRegioes }));
    div = el("div", { className: "fatias regioes" }, $("legenda"));
    cabecalho(div, [["", ""], ["", ""], ["carros", T.carros], ["gente", T.pessoas], ["", T.mil]]);
    div.linhas = [...N.regioes.lugares].sort((a, b) => b.pop - a.pop).map((e) => {
      const b = el("button", { type: "button" }, div);
      b.addEventListener("click", () => escolheUf(e.uf));
      comDica(b, () => `${T.pesoDica(e.nome, pct(e.fatias[S.mes], 1), pct(e.pop, 1))}\n${T.milNota(num(e.mil[S.mes]))}`);
      el("span", { className: "nome", textContent: e.nome }, b);
      return { e, b, eixo: eixoFatias(b, 60), carros: el("b", {}, b), gente: el("span", { className: "valor", textContent: pct(e.pop) }, b), mil: el("span", { className: "valor" }, b) };
    });
  }
  for (const l of div.linhas) {
    l.b.setAttribute("aria-pressed", l.e.uf === S.uf);
    l.eixo(l.e.fatias[S.mes], l.e.pop);
    l.carros.textContent = pct(l.e.fatias[S.mes]);
    l.mil.textContent = num(Math.round(l.e.mil[S.mes]));
  }
}

// ---------- months ----------
function montaMeses() {
  $("de").textContent = rotulo(D.meses[0]);
  $("ate").textContent = rotulo(D.meses[D.meses.length - 1]);
  D.barras = D.meses.map((m, k) => {
    const b = el("button", { type: "button" }, $("barras"));
    b.altura = el("span", {}, b).style;
    b.texto = () => T.barra(rotulo(m), N[S.aba].chinesas[k], N[S.aba].lugares.length, T.niveis[S.aba][1]);
    b.addEventListener("click", () => { toca(false); muda({ mes: k }); });
    comDica(b, b.texto);
    return b;
  });
}
function pintaMeses() {
  const { chinesas, lugares } = N[S.aba];
  $("barras-nota").textContent = T.barrasNota(T.niveis[S.aba][1]);
  D.barras.forEach((b, k) => {
    b.altura.height = `${chinesas[k] / lugares.length * 100 + 4}%`;
    b.ariaLabel = b.texto().replace("\n", ": ");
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
    // By region, only the 10 first: below them, too many numbers are floors for the order to mean much.
    const dez = eRegiao(S.uf);
    if (div.classList.toggle("dez", dez) !== div.dez) { div.dez = dez; div.linhas = new Map(); div.replaceChildren(); }
    const l = (E[S.uf].listas[S.mes] || []).slice(0, dez ? 20 : 40);
    const antes = div.linhas, agora = new Map();
    div.dataset.vazio = l.length ? "" : situacao(S.uf, S.mes);
    for (let k = 0; k < l.length; k += 2) {
      const i = l[k], n = Math.abs(l[k + 1]), p = k / 2 + 1;
      let b = antes.get(i);
      if (!b) {
        b = el("button", { type: "button" }, div);
        b.pos = el("span", { className: "pos" }, b);
        if (dez) temFoto(i) ? el("img", { src: foto(i), alt: "", width: 100, height: 50 }, b) : el("span", {}, b);
        el("b", { textContent: nome(i), title: nome(i) }, b);
        const barra = el("span", { className: "barra" }, b);
        b.i = el("i", {}, barra); b.i.style.background = cor(i);
        b.n = el("span", {}, barra);
        b.muda = el("span", { className: "muda" }, b);
        b.addEventListener("click", () => escolheModelo(i));
      }
      b.style.transform = `translateY(${(p - 1) * 100}%)`;   // in %, because the browser zoom would animate a distance in px
      b.pos.textContent = p;
      b.i.style.width = `${n / Math.abs(l[1]) * 100}%`;
      b.n.textContent = comPiso(posicao(S.uf, S.mes, i));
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
    const l = E[S.uf].listas[S.mes] || [], quantos = D.meses.length;
    const quais = [l[0], l[2], l[4]].filter((i) => i !== undefined);
    if (S.modelo !== null && !quais.includes(S.modelo)) quais.push(S.modelo);   // a model filtered by the reader comes along
    const max = Math.max(...quais.flatMap((i) => D.meses.map((_, m) => posicao(S.uf, m, i)?.n || 0)));
    for (const i of quais) {
      const r = posicao(S.uf, S.mes, i);
      const f = el("div", { className: "modelo" }, div);
      const t = el("button", { type: "button", className: "nome" }, f);
      if (temFoto(i)) el("img", { className: "carro", alt: "", src: foto(i), width: 150, height: 75 }, t);
      el("b", { textContent: `${r ? `${T.lugar(r.p)} ` : ""}${nome(i)}` }, t);
      el("span", { textContent: r ? `${marcaTexto(i)}, ${comPiso(r)}` : `${marcaTexto(i)}, ${T.semDadoCurto}` }, t);
      t.addEventListener("click", () => escolheModelo(i));
      const g = el("div", { className: "colunas" }, f);
      for (let m = 0; m < quantos; m++) {
        const q = posicao(S.uf, m, i);
        const c = el("button", { type: "button", tabIndex: -1, className: `${q ? "" : "vazio"}${m === S.mes ? " agora" : ""}`, ariaLabel: `${nome(i)}, ${rotulo(D.meses[m])}: ${situacao(S.uf, m, i)}` }, g);
        const barra = el("i", {}, c);
        if (q) { barra.style.height = `${q.n / max * 100}%`; barra.style.background = cor(i); }
        c.addEventListener("click", () => { toca(false); muda({ mes: m }); });
        comDica(c, () => `${nome(i)}, ${rotulo(D.meses[m])}\n${situacao(S.uf, m, i)}`);
      }
      const eixo = el("div", { className: "eixo" }, f);
      el("span", { textContent: rotulo(D.meses[0]) }, eixo);
      el("span", { textContent: rotulo(D.meses[quantos - 1]) }, eixo);
    }
    caixa.replaceChildren(div);
  },

  historico(caixa) {
    const div = el("div", { className: `grade${eRegiao(S.uf) ? " dez" : ""}` });
    const quantos = D.meses.length, l = (E[S.uf].listas[S.mes] || []).slice(0, eRegiao(S.uf) ? 20 : 40);
    div.style.gridTemplateColumns = `minmax(84px, 130px) repeat(${quantos}, minmax(0, 1fr))`;
    el("span", {}, div);
    D.meses.forEach((m, k) => el("span", { textContent: k % 6 === 0 ? T.curto(T.meses[+m.slice(5) - 1], m.slice(2, 4)) : "" }, div));
    let max = 0;
    for (let k = 0; k < l.length; k += 2) for (let m = 0; m < quantos; m++) max = Math.max(max, posicao(S.uf, m, l[k])?.n || 0);
    for (let k = 0; k < l.length; k += 2) {
      const i = l[k];
      const b = el("button", { type: "button", className: `nome${S.modelo === i ? " marcado" : ""}` }, div);
      el("b", { textContent: nome(i), title: nome(i) }, b);
      b.addEventListener("click", () => escolheModelo(i));
      for (let m = 0; m < quantos; m++) {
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
  const { lugares } = N[S.aba], grupos = new Map();
  for (const x of lugares) {
    if (lider(x.uf, S.mes) === undefined) continue;
    const b = marca(lider(x.uf, S.mes)), c = CORES[b] ? b : "Outras";
    grupos.set(c, [...(grupos.get(c) || []), x]);
  }
  const ordem = [...grupos].sort((a, b) => (a[0] === "Outras") - (b[0] === "Outras") || b[1].length - a[1].length);
  $("legenda").classList.toggle("em-linha", lugares.length > 27);   // a dot for each of 100 cities would be noise
  if (lugares.length > 27) return tabela(T.porMarca(T.niveis[S.aba][1]), ordem.map(([b, onde]) => {
    const selo = el("span", { className: "selo" });
    selo.style.background = CORES[b] || CINZA;
    if (COM_LOGO.has(b)) el("img", { src: arq(`logos/${b}.png`), alt: "" }, selo);
    return [selo, el("span", { textContent: b === "Outras" ? T.outras : b }), el("b", { textContent: onde.length })];
  }));
  tabela(T.porMarca(T.niveis[S.aba][1]), ordem.map(([b, ufs]) => {
    const selo = el("span", { className: "selo" }), pontos = el("span", { className: "pontos" });
    selo.style.background = pontos.style.color = CORES[b] || CINZA;
    if (COM_LOGO.has(b)) el("img", { src: arq(`logos/${b}.png`), alt: "" }, selo);
    for (const x of ufs) {
      const i = el("i", { className: x.uf === S.uf ? "da-vez" : "" }, pontos);
      i.addEventListener("click", () => escolheUf(x.uf));
      comDica(i, () => `${x.nome}\n${nome(lider(x.uf, S.mes))} (${marcaTexto(lider(x.uf, S.mes))})`);
    }
    return [selo, el("span", { textContent: b === "Outras" ? T.outras : b }), el("b", { textContent: ufs.length }), pontos];
  }));
}
function tabelaEstados(onde) {
  const total = posicao("BR", S.mes, S.modelo)?.n;
  $("legenda").classList.remove("em-linha");
  tabela(T.ondeMais + (total ? T.doBrasil : ""), onde.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([x, n]) => [
    el("img", { src: arq(`bandeiras/${x.uf}.webp`), alt: "", width: 28, height: 20 }),
    el("span", { textContent: x.nome }), el("b", { textContent: num(n) }),
    el("span", { className: "parte", textContent: !total ? "" : n / total < .01 ? "<1%" : `${Math.round(n / total * 100)}%` }),
  ]));
}

// Title, sentence and drawing of the left card, for the tab in use.
function desenhaOnde(m) {
  const { lugares, chinesas, caixa, pinta } = N[S.aba], [um, varios] = T.niveis[S.aba];
  for (const k in N) if (N[k].caixa) N[k].caixa.hidden = N[k].caixa !== caixa;
  pinta();
  const resumo = $("resumo");
  resumo.replaceChildren();
  const partes = (a, b) => resumo.append(el("strong", { textContent: a }), b);
  resumo.classList.toggle("sem-chinesas", S.aba === "capitais" && !!E[S.uf].anos);   // purple is for the Chinese brands
  if (S.aba === "capitais") {
    const [ate] = lugares[0].anos[D.meses[S.mes].slice(0, 4)], e = E[S.uf];
    $("t-brasil").textContent = T.pesoCapitais(T.meses[0], T.meses[+ate.slice(5) - 1], ate.slice(0, 4));
    if (e.anos) partes(...T.pesoFrase(e.nome, pct(e.anos[ate.slice(0, 4)][1]), pct(e.pop)));
    else partes(...T.chinesas(chinesas[S.mes], lugares.length, varios));
    $("legenda").replaceChildren();
    return;
  }
  if (S.modelo === null) {
    $("t-brasil").textContent = T.lideram(m, um);
    partes(...T.chinesas(chinesas[S.mes], lugares.length, varios));
  } else {
    $("t-brasil").textContent = T.ondeEsta(nome(S.modelo), m);
    resumo.textContent = T.emQuantos(lugares.filter((x) => posicao(x.uf, S.mes, S.modelo)).length, um, varios);
  }
  if (S.aba === "regioes") tabelaRegioes();
  else if (S.modelo === null) tabelaMarcas();
  else if (S.aba === "cidades") $("legenda").replaceChildren();
  else tabelaEstados(lugares.map((x) => [x, posicao(x.uf, S.mes, S.modelo)?.n]).filter((x) => x[1]));
}
function frase(e, l) {
  if (!l?.length) return situacao(e.uf, S.mes);
  const rival = e.rivais?.[S.mes], total = e.totais?.[S.mes];
  const [a, b, c, d] = [nome(l[0]), marcaTexto(l[0]), num(Math.abs(l[1])), l.length > 2 && l[1] > 0 && l[3] > 0 ? num(l[1] - l[3]) : ""];
  return (rival ? T.fraseIncerta(a, b, c, nome(rival[0]), num(rival[1])) : T.frase(a, b, c, d, d && nome(l[2]), l[1] < 0))
    + (!total ? "" : e.fatias ? T.total(num(Math.round(total / 100) * 100), true) : T.total(num(total)));   // by region, it comes from a rounded share
}
function montaLugares() {
  const { lugares } = N[S.aba], uf = $("uf");
  if (uf.aba === S.aba) return;
  uf.aba = S.aba;
  uf.ariaLabel = T.abas[S.aba];
  uf.replaceChildren(el("option", { value: "", hidden: true, textContent: T.escolher(T.niveis[S.aba][0]) }));
  const ordem = [...lugares].sort((a, b) => a.nome.localeCompare(b.nome));
  if (S.aba !== "cidades") return ordem.forEach((e) => el("option", { value: e.uf, textContent: e.nome }, uf));
  for (const estado of [...D.estados].sort((a, b) => a.nome.localeCompare(b.nome))) {
    const grupo = el("optgroup", { label: estado.nome }, uf);
    for (const e of ordem) if (e.sigla === estado.uf) el("option", { value: e.uf, textContent: e.nome }, grupo);
  }
}

function desenha() {
  const m = rotulo(D.meses[S.mes]), e = E[S.uf], l = e.listas[S.mes], primeiro = l?.[0];
  dica.hidden = true;
  raiz.querySelectorAll("[data-aba]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.aba === S.aba));
  $("ajuda").textContent = T.ajuda[S.aba];
  desenhaOnde(m);
  if (D.barras.aba !== S.aba) { D.barras.aba = S.aba; pintaMeses(); }
  D.barras.forEach((b, k) => b.setAttribute("aria-pressed", k === S.mes));
  const [ano, mes] = D.meses[S.mes].split("-");
  $("ano").value = ano;
  for (const o of $("mes").options) o.disabled = !D.meses.includes(`${ano}-${o.value}`);
  $("mes").value = mes;
  $("antes").disabled = S.mes === 0;
  $("depois").disabled = S.mes === D.meses.length - 1;
  montaLugares();
  $("uf").value = S.uf === "BR" ? "" : S.uf;
  const bandeira = e.sigla || (eRegiao(S.uf) ? "" : S.uf);
  $("bandeira").hidden = !bandeira;
  if (bandeira && $("bandeira").dataset.uf !== bandeira) Object.assign($("bandeira"), { src: arq(`bandeiras/${bandeira}.webp`) }).dataset.uf = bandeira;
  $("t-estado").textContent = `${nomeUf(e)}, ${m}`;
  $("frase").textContent = frase(e, l);
  $("carro").hidden = S.forma === "evolucao" || primeiro === undefined || !temFoto(primeiro);   // that view already shows the cars
  if (!$("carro").hidden && $("carro").getAttribute("src") !== foto(primeiro)) $("carro").src = foto(primeiro);
  // The control shows what is selected: "Brasil" or the name of the state is the filled side.
  $("brasil").setAttribute("aria-pressed", S.uf === "BR");
  $("lugar-uf").classList.toggle("ativo", S.uf !== "BR");
  $("lideres").hidden = S.modelo === null;
  $("explica").textContent = eRegiao(S.uf) && S.forma === "ranking" ? T.explicaRegiao : T.explica[S.forma];
  raiz.querySelectorAll("[data-forma]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.forma === S.forma));
  formas[S.forma]($("vista"));
}

// Older links carry the state, the month and the view after the #.
function leEndereco() {
  const [, uf, mes, vista] = location.hash.match(/^#explor(?:ar|e)-([A-Z]{2})-(\d{4}-\d{2})-(\w+)$/) || [];
  if (E[uf]) Object.assign(S, { uf, aba: "estados" });
  if (D.meses.includes(mes)) S.mes = D.meses.indexOf(mes);
  const forma = { evolution: "evolucao", history: "historico" }[vista] || vista;
  if (Object.hasOwn(formas, forma)) S.forma = forma;
}

// Gives each place its lists by model, and each tab its places and drawing.
function prepara(e) {
  E[e.uf] = e;
  e.rank = e.listas.map((l) => {
    const r = new Map();
    for (let k = 0; k < (l?.length || 0); k += 2) r.set(l[k], { p: k / 2 + 1, n: Math.abs(l[k + 1]), piso: l[k + 1] < 0 });
    return r;
  });
}
function preparaAba(aba, lugares, monta) {
  const chinesas = D.meses.map((_, m) => lugares.filter((e) => D.modelos[lider(e.uf, m)]?.[2]).length);
  const caixa = el("div", { className: "onde", hidden: true });
  $("onde").append(caixa);
  N[aba] = { lugares, chinesas, caixa, pinta: monta(caixa, lugares) };
}
let cidades = null;
const busca = async (arquivo) => {
  const resposta = await fetch(arq(arquivo));
  if (!resposta.ok) throw new Error(resposta.status);
  return resposta.json();
};
const carregaCidades = () => cidades ||= busca("cidades.json").then((lista) => {
  for (const e of lista) { e.sigla = e.uf; e.uf = e.id; prepara(e); }
  preparaAba("cidades", lista, montaCidades);
  preparaAba("capitais", lista.filter((e) => e.anos), montaCapitais);
}).catch((e) => { cidades = null; throw e; });

// ---------- called by abrir.js ----------
window.montaExplorar = async (caixa, pasta) => {
  base = pasta;
  raiz = caixa;
  D = await busca("dados.json");
  D.brasil.nome = T.brasil;
  for (const e of D.regioes) Object.assign(e, { nome: T.regioes[e.uf] || e.uf, r: 30 });
  [D.brasil, ...D.estados, ...D.regioes].forEach(prepara);
  S.mes = D.meses.length - 1;

  raiz.innerHTML = PAGINA;
  dica = $("dica");
  preparaAba("estados", D.estados, montaMapa);
  preparaAba("regioes", D.regioes, montaMapa);
  T.mesesLongos.forEach((m, k) => el("option", { value: String(k + 1).padStart(2, "0"), textContent: m }, $("mes")));
  for (const ano of new Set(D.meses.map((m) => m.slice(0, 4)))) el("option", { value: ano, textContent: ano }, $("ano"));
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
  raiz.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => escolheAba(b.dataset.aba)));
  montaMeses();
  (window.requestIdleCallback || setTimeout)(() => carregaCidades().catch(() => {}));   // ready before the first click on the tab
};
window.leExplorar = () => { leEndereco(); desenha(); };
window.paraExplorar = () => { if (D) toca(false); };
}
