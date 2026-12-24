// The dashboard inside the report. Five tabs, the same as in the Tableau version: Brazil, regions, states, capitals and cities.
// They share the month and the place: Minas Gerais in one tab is Belo Horizonte in the next. The numbers arrive once
// (dados.json, and cidades.json right after); a click only redraws the tab in use, with no request to a server.
// The indicators are not calculated here: they come from the gold tables, with the name and the explanation in gold.yml.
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
  mes: "Month", ano: "Year", mesAno: "Month and year", ate: (m) => `data through ${m}`, anterior: "Previous month", proximo: "Next month", tocar: "Play month by month", pausar: "Pause",
  abas: { brasil: "Brazil", regioes: "Regions", estados: "States", capitais: "Capitals", cidades: "Cities" }, abasNome: "Tab",
  regioes: { Norte: "North", Nordeste: "Northeast", "Centro-Oeste": "Central-West", Sudeste: "Southeast", Sul: "South" },
  niveis: { estados: ["state", "states"], regioes: ["region", "regions"], capitais: ["capital", "capitals"], cidades: ["city", "cities"] },
  barrasNota: (varios) => `${varios[0].toUpperCase()}${varios.slice(1)} led by Chinese brands in each month. Click a bar to change the month.`,
  barra: (m, n, de, varios) => `${m}\n${n} of ${de} ${varios} led by Chinese brands`,
  ajuda: {
    brasil: "Click a state to see its top 3, or a model to see where it ranks.", regioes: "Click a region to highlight it.",
    estados: "Click a card or a model to highlight it.", capitais: "Click a capital to see its top 20.", cidades: "The 100 largest cities in the country (2022 census).",
  },
  onde: "Place", escolher: (um) => `Choose a ${um}`, estado: "State", cidade: "City", capital: "Capital",
  voltar: "← Back to the leaders", ver20: (l) => `See the top 20: ${l} →`,
  lideram: (m) => `Best-selling car in each state, ${m}`, top3: (l) => `${l}: the 3 best sellers`,
  chinesas: (n, de, varios) => [`${n} of ${de} ${varios}`, ` ${n === 1 ? "has" : "have"} a Chinese brand in the lead.`],
  ondeEsta: (c, m) => `Where the ${c} ranks, ${m}`,
  emQuantos: (n) => `In the top 20 of ${n} ${n === 1 ? "state" : "states"}. The number is the position. Striped: no data.`,
  ondeMais: "States with the most registrations", doBrasil: " (% of Brazil)",
  lideraEstados: "How many states each model leads", lideraEstadosNota: "Each dot is a state. Click a model to see it on the map.",
  lideraCidades: "How many of the 100 cities each model leads", lideraCidadesNota: (m) => `In ${m}. Click a model to see where it leads.`,
  umaCada: "One city each", ondeLidera: (c, n) => `Where the ${c} leads: ${n} ${n === 1 ? "city" : "cities"}`,
  unidades: (n) => `${n} cars`, dosVinte: (p) => `${p} of the top 20`,
  fatias: "Share of each region in the cars registered in Brazil",
  fatiasNota: (n, de) => `The Southeast had more than half in ${n === de ? `all ${de}` : `${n} of the ${de}`} months. The vertical line marks the chosen month; click the chart to change it.`,
  mil: "Cars registered in the month per 100 thousand people",
  milNota: (n, de) => `North and Northeast came last in ${n === de ? `all ${de}` : `${n} of the ${de}`} months.`,
  milLinha: (carros, gente) => `${carros} of the cars, ${gente} of the people of Brazil`, cerca: (n) => `About ${n} cars in the month`,
  carroDaRegiao: "The car of each region: top 3 in the month",
  carroNota: "Sum of the top 20 of each state in the region. With +, the real number is higher: some state left the model out of its list.", roxo: " In purple, Chinese brands.",
  incerto: (r, a, c, max) => `${r}: the ${a} comes first, but it is not certain, because the ${c} may have reached ${max}.`,
  vinte: "The 20 best sellers", vinteNota: "Bar: cars registered in the month. On the right, the change in position from the previous month.",
  evolucao: "Top 3 over time", historico: "History", ver: "View",
  explica: { evolucao: "Cars registered per month, all on the same scale. Striped: no data, outside the top 20.", historico: "Stronger color: more cars registered. Striped: no data, outside the top 20." },
  semAno: "no earlier year", sobreAno: (v, m) => `${v} vs ${m}`, doTotal: (p) => `${p} of the official total`,
  agora: (p) => `now in ${ordinal(p)} place`, semAlta: "no model moved up", semAnterior: "no earlier month", posicoes: (n) => `▲ ${n} ${n === 1 ? "place" : "places"} in the month`, destacar: "click to highlight",
  capitais: "In every capital, the share of cars is larger than the share of people",
  capitaisNota: (de, ate, ano) => `Weight of the capital in its state, ${de} to ${ate} ${ano}. The widest gaps come first. On the left, the brand in the lead in the chosen month.`,
  capitaisPosicao: (c) => `On the left, the position of the ${c} in the chosen month.`,
  carros: "cars", pessoas: "people", pesoDica: (n, carros, pessoas) => `${n}\n${carros} of the cars, ${pessoas} of the people of the state`,
  lupa: "Why Belo Horizonte and Curitiba stand out",
  lupaTexto: (a, b, c, d) => `Belo Horizonte has ${a} of the cars and ${b} of the people of Minas Gerais; Curitiba, ${c} and ${d} of those of Paraná. The most likely explanation is rental companies registering their fleets where the yearly tax is lower. Brasília is left out: the Federal District has no other city.`,
  naLista: (n, p, piso) => `${piso ? "At least " : ""}${n} registered, ${ordinal(p)} place`,
  semDado: (n) => `No data: outside the top 20\nAt most ${n} registered`,
  foraDaCurta: (n) => `Not in the list, which had only ${n} models`, semCarro: "No car registered in the month.", semColeta: "This month was not collected.",
  semDadoCurto: "no data", entrou: "new",
  carregando: "Loading the cities…", erro: "The cities did not load. Click the tab to try again.",
  como: "How each indicator is calculated", base: "Documentation of the tables", csv: "Indicators of every place and month (CSV)",
  copiar: "Copy for an AI agent", copiado: "Copied", copiarDica: "Copies the numbers of this tab, with definitions and limits, to paste into Claude, ChatGPT or another agent.",
  md: { titulo: "Best-selling cars in Brazil", indicadores: "Indicators", posicao: "Position", modelo: "Model", marca: "Brand", n: "Cars registered", antes: "Position in the previous month", lidera: "Places led", estado: "State", regiao: "Region", fatia: "Share of the cars of Brazil", mil: "Cars per 100 thousand people", capital: "Capital", carros: "Share of the cars of the state", gente: "Share of the people of the state", cuidados: "Before drawing conclusions", mais: "More data" },
  zero: "No data does not mean zero.", zeroTexto: " Fenabrave only publishes the 20 best-selling models. For a model outside the list, we only know that it did not pass the 20th place.",
  fonte: "Source: Fenabrave, passenger cars registered, including direct and fleet sales. Population (2022 census) and state boundaries: IBGE.",
  imagens: "Car thumbnails: generated with Gemini from Wikimedia Commons photos. State flags: Wikimedia Commons (public domain); flag of Brazil: flag-icons (MIT license).",
  autores: "Photo authors and licenses",
} : {
  meses: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
  mesesLongos: ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"],
  curto: (m, a) => `${m}/${a}`,
  lugar: (p) => `${p}º`, brasil: "Brasil", outras: "Outras",
  mes: "Mês", ano: "Ano", mesAno: "Mês e ano", ate: (m) => `dados até ${m}`, anterior: "Mês anterior", proximo: "Próximo mês", tocar: "Ver mês a mês", pausar: "Pausar",
  abas: { brasil: "Brasil", regioes: "Regiões", estados: "Estados", capitais: "Capitais", cidades: "Cidades" }, abasNome: "Aba",
  regioes: {},
  niveis: { estados: ["estado", "estados"], regioes: ["região", "regiões"], capitais: ["capital", "capitais"], cidades: ["cidade", "cidades"] },
  barrasNota: (varios) => `${varios[0].toUpperCase()}${varios.slice(1)} ${varios === "estados" ? "liderados" : "lideradas"} por marcas chinesas em cada mês. Clique em uma barra para mudar o mês.`,
  barra: (m, n, de, varios) => `${m}\n${n} de ${de} ${varios} ${varios === "estados" ? "liderados" : "lideradas"} por marcas chinesas`,
  ajuda: {
    brasil: "Clique em um estado para ver o top 3 dele, ou em um modelo para ver onde ele está.", regioes: "Clique em uma região para destacá-la.",
    estados: "Clique em um cartão ou em um modelo para destacar.", capitais: "Clique em uma capital para ver os 20 mais vendidos dela.", cidades: "As 100 maiores cidades do país (Censo 2022).",
  },
  onde: "Lugar", escolher: (um) => `Escolher ${um === "estado" ? "um" : "uma"} ${um}`, estado: "Estado", cidade: "Cidade", capital: "Capital",
  voltar: "← Voltar aos líderes", ver20: (l) => `Ver os 20 mais vendidos: ${l} →`,
  lideram: (m) => `Quem lidera em cada estado, ${m}`, top3: (l) => `${l}: os 3 mais vendidos`,
  chinesas: (n, de, varios) => [`${n} de ${de} ${varios}`, ` ${n === 1 ? "tem" : "têm"} uma marca chinesa na liderança.`],
  ondeEsta: (c, m) => `Onde está o ${c}, ${m}`,
  emQuantos: (n) => `No top 20 de ${n} ${n === 1 ? "estado" : "estados"}. O número é a posição. Listrado: sem dado.`,
  ondeMais: "Estados com mais emplacamentos", doBrasil: " (% do Brasil)",
  lideraEstados: "Em quantos estados cada modelo lidera", lideraEstadosNota: "Cada ponto é um estado. Clique em um modelo para vê-lo no mapa.",
  lideraCidades: "Em quantas das 100 cidades cada modelo lidera", lideraCidadesNota: (m) => `Em ${m}. Clique em um modelo para ver onde ele lidera.`,
  umaCada: "Com uma cidade cada", ondeLidera: (c, n) => `Onde o ${c} lidera: ${n} ${n === 1 ? "cidade" : "cidades"}`,
  unidades: (n) => `${n} emplacamentos`, dosVinte: (p) => `${p} da soma dos 20`,
  fatias: "Fatia de cada região nos emplacamentos do Brasil",
  fatiasNota: (n, de) => `O Sudeste ficou com mais da metade em ${n === de ? `todos os ${de}` : `${n} dos ${de}`} meses. A linha vertical marca o mês escolhido; clique no gráfico para mudar.`,
  mil: "Carros emplacados no mês por 100 mil habitantes",
  milNota: (n, de) => `Norte e Nordeste ficaram nas duas últimas posições em ${n === de ? `todos os ${de}` : `${n} dos ${de}`} meses.`,
  milLinha: (carros, gente) => `${carros} dos carros e ${gente} da população do Brasil`, cerca: (n) => `Cerca de ${n} carros no mês`,
  carroDaRegiao: "O carro da região: top 3 no mês",
  carroNota: "Soma dos 20 mais vendidos de cada estado da região. Com +, o número real é maior: algum estado deixou o modelo fora da lista.", roxo: " Em roxo, marcas chinesas.",
  incerto: (r, a, c, max) => `${r}: o ${a} aparece na frente, mas não é certo, porque o ${c} pode ter chegado a ${max}.`,
  vinte: "Os 20 mais vendidos", vinteNota: "Barra: emplacamentos no mês. À direita, a mudança de posição em relação ao mês anterior.",
  evolucao: "Evolução do top 3", historico: "Histórico", ver: "Forma de ver",
  explica: { evolucao: "Emplacamentos por mês, todos na mesma escala. Listrado: sem dado, fora do top 20.", historico: "Cor mais forte: mais emplacamentos. Listrado: sem dado, fora do top 20." },
  semAno: "sem ano anterior", sobreAno: (v, m) => `${v} sobre ${m}`, doTotal: (p) => `${p} do total oficial`,
  agora: (p) => `agora em ${p}º lugar`, semAlta: "nenhum modelo subiu", semAnterior: "sem mês anterior", posicoes: (n) => `▲ ${n} ${n === 1 ? "posição" : "posições"} no mês`, destacar: "clique para destacar",
  capitais: "Em toda capital, a fatia dos carros supera a da população",
  capitaisNota: (de, ate, ano) => `Peso da capital no estado, ${de} a ${ate} de ${ano}. A maior distância fica no topo. À esquerda, a marca líder no mês escolhido.`,
  capitaisPosicao: (c) => `À esquerda, a posição do ${c} no mês escolhido.`,
  carros: "carros", pessoas: "população", pesoDica: (n, carros, pessoas) => `${n}\n${carros} dos carros e ${pessoas} da população do estado`,
  lupa: "Por que Belo Horizonte e Curitiba destoam",
  lupaTexto: (a, b, c, d) => `Belo Horizonte tem ${a} dos carros e ${b} da população de Minas Gerais; Curitiba, ${c} e ${d} do Paraná. A hipótese mais provável são as locadoras, que registram as frotas onde o imposto anual é menor. Brasília fica de fora: o Distrito Federal não tem outra cidade.`,
  naLista: (n, p, piso) => `${piso ? "Pelo menos " : ""}${n} emplacamentos, ${p}º lugar`,
  semDado: (n) => `Sem dado: fora do top 20\nNo máximo ${n} emplacamentos`,
  foraDaCurta: (n) => `Fora da lista, que teve só ${n} modelos`, semCarro: "Nenhum carro emplacado no mês.", semColeta: "Este mês não foi coletado.",
  semDadoCurto: "sem dado", entrou: "entrou",
  carregando: "Carregando as cidades…", erro: "As cidades não carregaram. Clique na aba para tentar de novo.",
  como: "Como cada indicador é calculado", base: "Documentação das tabelas", csv: "Indicadores de todos os lugares e meses (CSV)",
  copiar: "Copiar para um agente de IA", copiado: "Copiado", copiarDica: "Copia os números desta aba, com as definições e os limites, para colar no Claude, no ChatGPT ou em outro agente.",
  md: { titulo: "Carros mais vendidos no Brasil", indicadores: "Indicadores", posicao: "Posição", modelo: "Modelo", marca: "Marca", n: "Emplacamentos", antes: "Posição no mês anterior", lidera: "Lugares em que lidera", estado: "Estado", regiao: "Região", fatia: "Fatia dos carros do Brasil", mil: "Carros por 100 mil habitantes", capital: "Capital", carros: "Fatia dos carros do estado", gente: "Fatia da população do estado", cuidados: "Antes de concluir", mais: "Mais dados" },
  zero: "Sem dado não é zero.", zeroTexto: " A Fenabrave só publica os 20 modelos mais emplacados. Fora da lista, sabemos apenas que o modelo não passou do 20º colocado.",
  fonte: "Fonte: Fenabrave, emplacamentos de automóveis, com vendas diretas e frotas. População (Censo 2022) e malha dos estados: IBGE.",
  imagens: "Miniaturas dos carros: geradas com o Gemini a partir de fotos do Wikimedia Commons. Bandeiras dos estados: Wikimedia Commons (domínio público); a do Brasil, flag-icons (licença MIT).",
  autores: "Autores e licenças das fotos",
};
const PAGINA = `
  <div class="niveis" role="group" aria-label="${T.abasNome}">
    ${Object.entries(T.abas).map(([k, v]) => `<button type="button" data-aba="${k}">${v}</button>`).join("")}
    <p class="nota" id="x-ajuda"></p>
    <button id="x-copiar" type="button"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M5.5 5.5h8v9h-8zM10.5 5.5v-4h-8v9h3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg><span>${T.copiar}</span></button>
  </div>
  <div class="tempo">
    <div class="campo"><span class="rotulo-campo">${T.mesAno}<span class="nota" id="x-dados-ate"></span></span>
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
  <div id="x-abas"></div>
  <details class="como"><summary>${T.como}</summary><dl id="x-como"></dl><p><a id="x-base">${T.base}</a> · <a id="x-csv" download>${T.csv}</a></p></details>
  <div class="rodape-painel nota"><p><strong>${T.zero}</strong>${T.zeroTexto}</p><p>${T.fonte}</p><p>${T.imagens} <a href="https://github.com/lucasnvieira/brazil-car-sales-by-state#cr%C3%A9ditos-das-fotos">${T.autores}</a>.</p></div>
  <svg class="padroes" width="0" height="0" aria-hidden="true"><pattern id="x-falta" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="falta-fundo" width="5" height="5"/><rect class="falta-risco" width="1.2" height="5"/></pattern></svg>
  <div id="x-dica" role="tooltip" hidden></div>`;
const CORES = { VW: "var(--vw)", BYD: "var(--byd)", Hyundai: "var(--hyundai)", Fiat: "var(--fiat)", Chevrolet: "var(--chevrolet)", Toyota: "var(--toyota)", Geely: "var(--geely)", Renault: "var(--renault)" };   // from style.css, with the dark theme
const CINZA = "var(--sem-cor)";
const COM_LOGO = new Set(["BYD", "Caoa Chery", "Chevrolet", "Citroën", "Fiat", "GWM", "Geely", "Honda", "Hyundai", "Jeep", "Nissan", "Omoda Jaecoo", "Renault", "Toyota", "VW", "Volvo"]);
const REGIOES = ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"];   // north to south, as in the Tableau version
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

let raiz, D, E = {};                       // data; place by code: BR, MG, MG-Belo Horizonte
// uf: place shown in the tab. lugar: last place the reader chose, which goes along to the next tab.
const S = { aba: "brasil", uf: "BR", lugar: null, mes: 0, forma: "evolucao", modelo: null, chinesas: false, regiao: null };
const N = {};                               // places of each level, and how many have a Chinese brand in the lead each month
const ABAS = {};                            // {nivel, monta, caixa, pinta}: a tab is built on its first visit
const cor = (i) => CORES[marca(i)] || CINZA;
const nome = (i) => D.modelos[i][0];
const marca = (i) => D.modelos[i][1];
const chinesa = (i) => !!D.modelos[i][2];
const marcaTexto = (i) => marca(i) === "VW" ? "Volkswagen" : marca(i);   // full name in sentences and tooltips; VW only in the legend
const posicao = (uf, mes, i) => E[uf].rank[mes]?.get(i);   // {p, n} or undefined
const lider = (uf, mes) => E[uf].listas[mes]?.[0];
const pct = (n, casas = 0) => `${n.toLocaleString(LOCAL, { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
const variacao = (v) => v ? `${v > 0 ? "▲" : "▼"} ${pct(Math.abs(v), 1)}` : `= ${pct(0, 1)}`;
const nomeUf = (e) => e.sigla ? `${e.nome} (${e.sigla})` : e.nome;
const mesAtual = () => rotulo(D.meses[S.mes]);

// ---------- tooltip ----------
let dica;
function comDica(e, texto) {
  const abre = (ev) => {
    dica.textContent = texto();
    dica.hidden = !dica.textContent;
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
const temFoto = (i) => i !== undefined && !!D.modelos[i][3];
const foto = (i) => arq(`carros/${nome(i).replace(/[^A-Z0-9]/g, "_")}.webp`);
const logo = (i) => arq(`logos/${marca(i).replace("ë", "e").replace(/ /g, "_")}.png`);
const situacao = (uf, mes, i) => {
  const r = posicao(uf, mes, i), l = E[uf].listas[mes];
  if (r) return T.naLista(num(r.n), r.p);
  if (!l?.length) return l ? T.semCarro : T.semColeta;
  return l.length < 40 ? T.foraDaCurta(l.length / 2) : T.semDado(num(l[l.length - 1]));   // a short list is the whole list
};
// The brand in a small circle, in its color. A brand without a logo here shows its first letters.
function selo(i, pai) {
  const s = el("span", { className: "selo" }, pai);
  s.style.background = cor(i);
  if (COM_LOGO.has(marca(i))) el("img", { src: logo(i), alt: "" }, s);
  else el("b", { textContent: marca(i).slice(0, 2) }, s);
  return s;
}

// ---------- change of selection ----------
function muda(novo) {
  Object.assign(S, novo);
  desenha();
}
const vaiPara = (uf) => muda({ uf, lugar: uf });
const escolheUf = (uf) => vaiPara(S.uf === uf ? "BR" : uf);   // a second click goes back to the whole country
const escolheModelo = (i) => muda({ modelo: S.modelo === i ? null : i });
const escolheRegiao = (r) => muda({ regiao: S.regiao === r ? null : r });
// The place follows the reader from one tab to the next. Without a choice yet, each tab opens on the same place as in Tableau.
function lugarNaAba(aba) {
  const { sigla, regiao } = E[S.lugar] || {}, estado = sigla || (regiao && S.lugar);
  if (aba === "brasil" || aba === "regioes") return estado || "BR";
  if (aba === "estados") return estado || S.lugar || "SP";
  if (!estado) return aba === "capitais" ? "MG-Belo Horizonte" : "SP-São Paulo";
  if (aba === "cidades" && sigla) return S.lugar;
  const capital = N.cidades.lugares.find((e) => e.capital && e.sigla === estado);
  return aba === "capitais" && !capital.anos ? "MG-Belo Horizonte" : capital.uf;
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

// ---------- pieces used by more than one tab. Each one builds itself once and returns the function that repaints it ----------
const secao = (pai, titulo = "", classe = "") => {
  const s = el("section", { className: classe }, pai);
  s.titulo = el("h3", { textContent: titulo }, s);
  return s;
};
const colunas = (pai, classe = "") => el("div", { className: `colunas-painel ${classe}` }, pai);
function escolha(pai, rotuloCampo, aoMudar) {
  const span = el("span", { className: "escolha" }, pai), s = el("select", { ariaLabel: rotuloCampo }, span);
  s.addEventListener("change", () => aoMudar(s.value));
  return s;
}
const opcoes = (select, lugares, vazio) => select.replaceChildren(
  ...vazio ? [el("option", { value: "", hidden: true, textContent: vazio })] : [],
  ...[...lugares].sort((a, b) => a.nome.localeCompare(b.nome)).map((e) => el("option", { value: e.uf, textContent: e.nome })));
// "Brazil" and the state are the two sides of one control; the filled side is the one shown.
function montaBrasilOuEstado(pai) {
  const div = el("div", { className: "lugar", role: "group", ariaLabel: T.onde }, pai);
  const br = el("button", { type: "button", textContent: T.brasil }, div);
  br.addEventListener("click", () => vaiPara("BR"));
  const uf = escolha(div, T.estado, vaiPara);
  uf.id = "x-uf";
  opcoes(uf, D.estados, T.escolher(T.niveis.estados[0]));
  return () => {
    uf.value = S.uf === "BR" ? "" : S.uf;
    br.setAttribute("aria-pressed", S.uf === "BR");
    uf.parentNode.classList.toggle("ativo", S.uf !== "BR");
  };
}
function montaTituloDoLugar(pai, texto) {
  const h = el("h3", { className: "com-bandeira" }, pai);
  const bandeira = el("img", { alt: "", width: 42, height: 30 }, h), t = el("span", {}, h);
  return () => {
    const e = E[S.uf], uf = e.sigla || S.uf;
    if (bandeira.dataset.uf !== uf) Object.assign(bandeira, { src: arq(`bandeiras/${uf}.webp`) }).dataset.uf = uf;
    t.textContent = texto(e);
  };
}

// The indicators of the place. What each one means is in gold.yml and shows up in the tooltip and at the foot of the page.
const definicao = (c) => D.indicadores[c][EN ? "en" : "pt"];
const CARTOES = {
  soma: ["soma_lista", ({ ind, totais }, m) => ({
    valor: ind.soma[m] === null ? "–" : num(ind.soma[m]),
    linhas: [ind.ano[m] === null ? T.semAno : T.sobreAno(variacao(ind.ano[m]), rotulo(D.meses[m - 12])), totais?.[m] ? T.doTotal(pct(ind.soma[m] / totais[m] * 100)) : ""],
    serie: ind.soma, texto: num,
  })],
  lider: ["fatia_lider", ({ ind, listas }, m) => listas[m]?.length ? {
    valor: nome(listas[m][0]), linhas: [T.dosVinte(pct(ind.lider[m], 1)), T.unidades(num(listas[m][1]))], modelo: listas[m][0],
  } : { valor: "–", linhas: [""] }],
  chinesas: ["fatia_chinesas", ({ ind }, m) => ({
    valor: ind.chinesas[m] === null ? "–" : pct(ind.chinesas[m], 1), linhas: [T.dosVinte("").trim(), T.destacar], serie: ind.chinesas, texto: (v) => pct(v, 1),
  })],
  alta: ["maior_alta", ({ ind, listas }, m) => {
    const a = ind.alta[m];
    return a ? { valor: nome(a[0]), linhas: [T.posicoes(a[1]), T.agora(listas[m].indexOf(a[0]) / 2 + 1)], modelo: a[0] } : { valor: "–", linhas: [m ? T.semAlta : T.semAnterior] };
  }],
};
function montaCartoes(pai, quais) {
  const div = el("div", { className: `cartoes de-${quais.length}` }, pai);
  const cartoes = quais.map((k) => {
    const [coluna, le] = CARTOES[k];
    const c = el(k === "soma" ? "div" : "button", { className: `cartao ${k}` }, div);
    if (k !== "soma") c.type = "button";
    const titulo = el("span", { className: "titulo", textContent: definicao(coluna)[0] }, c), texto = el("span", { className: "texto" }, c);
    const valor = el("strong", {}, texto), linhas = [0, 1].map(() => el("span", { className: "linha" }, texto));
    const mini = k === "soma" || k === "chinesas" ? el("span", { className: "mini", ariaHidden: "true" }, c) : null;
    const carro = mini ? null : el("img", { alt: "", width: 100, height: 50 }, c);
    const barras = mini && D.meses.map((mes, m) => {
      const b = el("i", {}, mini);
      comDica(b, () => { const { serie, texto: escreve } = le(E[S.uf], S.mes); return `${rotulo(mes)}\n${serie[m] === null ? T.semDadoCurto : escreve(serie[m])}`; });
      return b;
    });
    for (const x of [titulo, texto]) comDica(x, () => definicao(coluna)[1] + (k === "soma" ? `\n${definicao("variacao_ano")[1]}` : ""));
    if (k === "chinesas") c.addEventListener("click", () => muda({ chinesas: !S.chinesas }));
    else if (k !== "soma") c.addEventListener("click", () => { const { modelo } = le(E[S.uf], S.mes); if (modelo !== undefined) escolheModelo(modelo); });
    return () => {
      const v = le(E[S.uf], S.mes);
      valor.textContent = v.valor;
      linhas.forEach((l, n) => { l.textContent = v.linhas[n] || ""; });
      if (mini) {
        const max = Math.max(...v.serie);
        barras.forEach((b, m) => { b.style.height = `${(v.serie[m] || 0) / max * 100}%`; b.className = m === S.mes ? "agora" : ""; });
      } else {
        carro.hidden = !temFoto(v.modelo);
        if (!carro.hidden && carro.getAttribute("src") !== foto(v.modelo)) carro.src = foto(v.modelo);
      }
      if (k === "chinesas") c.setAttribute("aria-pressed", S.chinesas);
      else if (k !== "soma") c.setAttribute("aria-pressed", v.modelo !== undefined && S.modelo === v.modelo);
    };
  });
  return () => cartoes.forEach((c) => c());
}

function montaLista(pai) {
  const div = el("div", { className: "lista" }, pai);
  let antes = new Map(), ordem;
  return () => {
    const l = E[S.uf].listas[S.mes] || [], agora = new Map();
    div.dataset.vazio = l.length ? "" : situacao(S.uf, S.mes);
    div.classList.toggle("so-chinesas", S.chinesas);
    for (let k = 0; k < l.length; k += 2) {
      const i = l[k], p = k / 2 + 1;
      let b = antes.get(i);
      if (!b) {
        b = el("button", { type: "button", className: chinesa(i) ? "chinesa" : "" }, div);
        b.pos = el("span", { className: "pos" }, b);
        selo(i, b).title = marcaTexto(i);
        el("b", { textContent: nome(i), title: nome(i) }, b);
        const barra = el("span", { className: "barra" }, b);
        b.i = el("i", {}, barra); b.i.style.background = cor(i);
        b.n = el("span", {}, barra);
        b.muda = el("span", { className: "muda" }, b);
        b.addEventListener("click", () => escolheModelo(i));
      }
      b.style.transform = `translateY(${(p - 1) * 100}%)`;   // in %, because the browser zoom would animate a distance in px
      b.pos.textContent = p;
      b.i.style.width = `${l[k + 1] / l[1] * 100}%`;
      b.n.textContent = num(l[k + 1]);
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
    clearTimeout(ordem);
    ordem = setTimeout(() => { if (!div.contains(document.activeElement)) div.append(...agora.values()); }, 400);
    antes = agora;
  };
}

// Models by the number of places they lead: a dot for each state, or a bar when there are 100 cities.
const quemLidera = (nivel) => {
  const grupos = new Map();
  for (const e of N[nivel].lugares) {
    const i = lider(e.uf, S.mes);
    if (i !== undefined) grupos.set(i, [...(grupos.get(i) || []), e]);
  }
  return [...grupos].sort((a, b) => b[1].length - a[1].length || nome(a[0]).localeCompare(nome(b[0])));
};
function linhaDeModelo(i, pai) {
  const b = el("button", { type: "button", className: S.modelo === i ? "marcado" : "" }, pai);
  b.setAttribute("aria-pressed", S.modelo === i);
  selo(i, b).title = marcaTexto(i);
  el("b", { textContent: nome(i) }, b);
  b.addEventListener("click", () => escolheModelo(i));
  return b;
}

// ---------- Brazil: the map, the top 3 and how many states each model leads ----------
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
    f.disco = svg("circle", { cx: e.x, cy: e.y, r: e.ext ? e.r : 10 }, g);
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
// Under the map: the key to the colors or, with a model chosen, the states where it sells the most.
function pintaLegenda(div) {
  div.replaceChildren();
  if (S.modelo === null) {
    const marcas = new Map();
    for (const e of D.estados) {
      const i = lider(e.uf, S.mes);
      if (i !== undefined) { const c = CORES[marca(i)] ? marca(i) : ""; marcas.set(c, [i, (marcas.get(c)?.[1] || 0) + 1]); }
    }
    const ul = el("ul", { className: "marcas" }, div);
    for (const [c, [i, n]] of [...marcas].sort((a, b) => !a[0] - !b[0] || b[1][1] - a[1][1])) {
      const li = el("li", {}, ul);
      if (c) selo(i, li); else el("span", { className: "selo" }, li).style.background = CINZA;
      li.append(el("span", { textContent: c || T.outras }), el("b", { textContent: n }));
    }
    return;
  }
  const total = posicao("BR", S.mes, S.modelo)?.n;
  const onde = D.estados.map((e) => [e, posicao(e.uf, S.mes, S.modelo)?.n]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  el("p", { textContent: T.ondeMais + (total ? T.doBrasil : "") }, div);
  const ul = el("ul", { className: "estados" }, div);
  for (const [e, n] of onde) el("li", {}, ul).append(
    el("img", { src: arq(`bandeiras/${e.uf}.webp`), alt: "", width: 28, height: 20 }), el("span", { textContent: e.nome }), el("b", { textContent: num(n) }),
    el("span", { className: "parte", textContent: !total ? "" : n / total < .01 ? "<1%" : pct(Math.round(n / total * 100)) }));
}
function montaTop3(pai) {
  const div = el("div", { className: "top3" }, pai);
  return () => {
    const l = E[S.uf].listas[S.mes] || [];
    div.replaceChildren(...[0, 2, 4].filter((k) => l[k] !== undefined).map((k) => {
      const i = l[k], b = el("button", { type: "button", className: S.modelo === i ? "marcado" : "" });
      b.setAttribute("aria-pressed", S.modelo === i);
      el("span", { className: "pos", textContent: T.lugar(k / 2 + 1) }, b);
      selo(i, b);
      el("img", { className: "carro", alt: "", src: foto(i), width: 150, height: 75, hidden: !temFoto(i) }, b);
      const t = el("span", { className: "texto" }, b);
      el("b", { textContent: nome(i) }, t);
      el("span", { textContent: `${marcaTexto(i)}, ${T.unidades(num(l[k + 1]))}` }, t);
      b.addEventListener("click", () => escolheModelo(i));
      return b;
    }));
  };
}
function montaBrasil(caixa) {
  const c = colunas(caixa), a = secao(c, "", "onde"), b = secao(c, "", "detalhe");
  const resumo = el("p", { className: "resumo" }, a), pintaMapa = montaMapa(el("div", { className: "caixa-mapa" }, a), D.estados), legenda = el("div", { className: "chave-mapa" }, a);
  const voltar = el("button", { type: "button", className: "voltar", textContent: T.voltar }, a);
  voltar.addEventListener("click", () => muda({ modelo: null }));
  b.titulo.remove();
  const partes = [montaBrasilOuEstado(b), montaTituloDoLugar(b, (e) => T.top3(nomeUf(e))), montaTop3(b)];
  const ver = el("button", { type: "button", className: "ir-estados" }, b);
  ver.addEventListener("click", () => muda({ lugar: S.uf, aba: "estados" }));
  el("h3", { textContent: T.lideraEstados }, b);
  el("p", { className: "nota", textContent: T.lideraEstadosNota }, b);
  const lideres = el("div", { className: "lideres com-pontos" }, b);
  return () => {
    const n = N.estados.chinesas[S.mes];
    a.titulo.textContent = S.modelo === null ? T.lideram(mesAtual()) : T.ondeEsta(nome(S.modelo), mesAtual());
    if (S.modelo === null) { const [x, y] = T.chinesas(n, 27, T.niveis.estados[1]); resumo.replaceChildren(el("strong", { textContent: x }), y); }
    else resumo.textContent = T.emQuantos(D.estados.filter((e) => posicao(e.uf, S.mes, S.modelo)).length);
    pintaMapa();
    pintaLegenda(legenda);
    voltar.hidden = S.modelo === null;
    partes.forEach((p) => p());
    ver.textContent = T.ver20(E[S.uf].nome);
    lideres.replaceChildren();
    for (const [i, onde] of quemLidera("estados")) {
      const linha = linhaDeModelo(i, lideres);
      linha.append(el("span", { className: "quantos", textContent: onde.length }));
      const pontos = el("span", { className: "bolinhas" }, linha);
      pontos.style.color = cor(i);
      for (const e of onde) {
        const p = el("i", { className: e.uf === S.uf ? "da-vez" : "" }, pontos);
        p.addEventListener("click", (ev) => { ev.stopPropagation(); escolheUf(e.uf); });
        comDica(p, () => e.nome);
      }
    }
  };
}

// ---------- Regions: exact shares from the bulletin, and the top 3 added up from the lists of the states ----------
const corRegiao = (r) => `var(--r-${r.toLowerCase()})`;
function montaFatias(pai) {
  const TETO = 60, ALTURA = 270, n = D.meses.length;   // %, px
  const div = el("div", { className: "fatias-tempo" }, pai), plano = el("div", { className: "plano-linhas" }, div), nomes = el("div", { className: "nomes" }, div);
  for (let v = 0; v <= TETO; v += 20) el("span", { className: "grade-y", textContent: pct(v) }, plano).style.bottom = `${v / TETO * 100}%`;
  const s = svg("svg", { viewBox: `0 0 ${n} ${TETO}`, preserveAspectRatio: "none" }, plano);
  const marca = el("div", { className: "marca-mes" }, plano);
  const partes = D.regioes.map((e) => {
    const linha = svg("polyline", { points: e.fatias.map((v, m) => `${m + .5},${TETO - v}`).join(" ") }, s);
    const ponto = el("i", { className: "ponto-mes" }, plano), b = el("button", { type: "button" }, nomes);
    linha.style.stroke = ponto.style.background = corRegiao(e.uf);
    el("i", {}, b).style.background = corRegiao(e.uf);
    el("span", { textContent: e.nome }, b);
    b.addEventListener("click", () => escolheRegiao(e.uf));
    return { e, linha, ponto, b, valor: el("b", {}, b) };
  });
  const faixas = el("div", { className: "faixas" }, plano);
  D.meses.forEach((mes, m) => {
    const b = el("button", { type: "button", tabIndex: -1, ariaLabel: rotulo(mes) }, faixas);
    b.addEventListener("click", () => { toca(false); muda({ mes: m }); });
    comDica(b, () => [rotulo(mes), ...[...D.regioes].sort((a, c) => c.fatias[m] - a.fatias[m]).map((e) => `${e.nome}: ${pct(e.fatias[m], 1)}`)].join("\n"));
  });
  const eixo = el("div", { className: "eixo-meses" }, div);
  D.meses.forEach((mes, m) => el("span", { textContent: m % 3 === 1 ? rotulo(mes) : "" }, eixo));
  return () => {
    const x = `${(S.mes + .5) / n * 100}%`;
    marca.style.left = x;
    let piso = -Infinity;   // names are 23 px apart at least, from the bottom up
    for (const p of [...partes].sort((a, b) => a.e.fatias[S.mes] - b.e.fatias[S.mes])) {
      const v = p.e.fatias[S.mes], fora = S.regiao !== null && S.regiao !== p.e.uf;
      Object.assign(p.ponto.style, { left: x, bottom: `${v / TETO * 100}%` });
      piso = Math.max(v / TETO * ALTURA, piso + 23);
      p.b.style.bottom = `${piso}px`;
      p.valor.textContent = pct(v, 1);
      p.b.setAttribute("aria-pressed", S.regiao === p.e.uf);
      for (const parte of [p.linha, p.ponto, p.b]) parte.classList.toggle("apagado", fora);
    }
  };
}
function montaPorMil(pai) {
  const div = el("div", { className: "por-mil" }, pai);
  const linhas = D.regioes.map((e) => {
    const b = el("button", { type: "button" }, div);
    el("b", { textContent: e.nome }, b);
    const barra = el("span", { className: "barra" }, b), i = el("i", {}, barra), n = el("strong", {}, barra), nota = el("span", { className: "nota" }, b);
    i.style.background = corRegiao(e.uf);
    b.addEventListener("click", () => escolheRegiao(e.uf));
    comDica(b, () => T.cerca(num(Math.round(e.totais[S.mes] / 100) * 100)));   // it comes from a rounded share
    return { e, b, i, n, nota };
  });
  return () => {
    const ordem = [...linhas].sort((a, b) => b.e.mil[S.mes] - a.e.mil[S.mes]);
    ordem.forEach(({ e, b, i, n, nota }, k) => {
      b.style.transform = `translateY(${k * 100}%)`;
      i.style.width = `${e.mil[S.mes] / ordem[0].e.mil[S.mes] * 100}%`;
      n.textContent = num(Math.round(e.mil[S.mes]));
      nota.textContent = T.milLinha(pct(e.fatias[S.mes], 1), pct(e.pop, 1));
      b.setAttribute("aria-pressed", S.regiao === e.uf);
      b.classList.toggle("apagado", S.regiao !== null && S.regiao !== e.uf);
    });
  };
}
function montaCarroDaRegiao(pai) {
  const div = el("div", { className: "carro-regiao" }, pai), incerto = el("p", { className: "nota" }, pai);
  return () => {
    const max = Math.max(...D.regioes.map((e) => Math.abs(e.listas[S.mes][1])));
    div.replaceChildren(...REGIOES.map((r) => {
      const e = D.regioes.find((x) => x.uf === r), l = e.listas[S.mes];
      const g = el("div", { className: `grupo${S.regiao !== null && S.regiao !== r ? " apagado" : ""}` });
      const b = el("button", { type: "button" }, g);
      b.setAttribute("aria-pressed", S.regiao === r);
      b.addEventListener("click", () => escolheRegiao(r));
      el("b", { textContent: e.nome }, b);
      el("img", { alt: "", src: foto(l[0]), width: 116, height: 58, hidden: !temFoto(l[0]) }, b);
      for (const k of [0, 2, 4]) {
        const linha = el("div", { className: `linha${chinesa(l[k]) ? " chinesa" : ""}` }, g);
        selo(l[k], linha).title = marcaTexto(l[k]);
        el("span", { textContent: nome(l[k]) }, linha);
        const barra = el("span", { className: "barra" }, linha);
        el("i", {}, barra).style.width = `${Math.abs(l[k + 1]) / max * 100}%`;
        el("span", { textContent: num(Math.abs(l[k + 1])) + (l[k + 1] < 0 ? "+" : "") }, barra);
      }
      return g;
    }));
    incerto.textContent = D.regioes.filter((e) => e.rivais[S.mes]).map((e) => T.incerto(e.nome, nome(e.listas[S.mes][0]), nome(e.rivais[S.mes][0]), num(e.rivais[S.mes][1]))).join(" ");
  };
}
function montaRegioes(caixa) {
  const meses = D.meses.length, [se, norte, nordeste] = ["Sudeste", "Norte", "Nordeste"].map((r) => D.regioes.find((e) => e.uf === r));
  const metade = se.fatias.filter((v) => v > 50).length;
  const ultimas = D.meses.filter((_, m) => D.regioes.every((e) => e === norte || e === nordeste || e.mil[m] > Math.max(norte.mil[m], nordeste.mil[m]))).length;
  const topo = secao(caixa, T.fatias, "largura");
  el("p", { className: "nota", textContent: T.fatiasNota(metade, meses) }, topo);
  const partes = [montaFatias(topo)], c = colunas(caixa, "regioes");
  const a = secao(c, T.mil), b = secao(c, T.carroDaRegiao);
  el("p", { className: "nota", textContent: T.milNota(ultimas, meses) }, a);
  partes.push(montaPorMil(a));
  el("p", { className: "nota", textContent: T.carroNota + T.roxo }, b);
  partes.push(montaCarroDaRegiao(b));
  return () => partes.forEach((p) => p());
}

// ---------- States: indicators, the top 20 and, only here, the series. In the cities, too many months of a model are missing ----------
const formas = {
  // The three leaders of the month, on the same scale. A month without data stays striped, never at zero.
  evolucao(caixa) {
    const div = el("div", { className: "evolucao" });
    const l = E[S.uf].listas[S.mes] || [], quantos = D.meses.length;
    const quais = [l[0], l[2], l[4]].filter((i) => i !== undefined);
    if (S.modelo !== null && !quais.includes(S.modelo)) quais.push(S.modelo);   // a model chosen by the reader comes along
    const max = Math.max(...quais.flatMap((i) => D.meses.map((_, m) => posicao(S.uf, m, i)?.n || 0)));
    for (const i of quais) {
      const r = posicao(S.uf, S.mes, i);
      const f = el("div", { className: "modelo" }, div);
      const t = el("button", { type: "button", className: `nome${S.modelo === i ? " marcado" : ""}` }, f);
      if (temFoto(i)) el("img", { className: "carro", alt: "", src: foto(i), width: 150, height: 75 }, t);
      el("b", { textContent: `${r ? `${T.lugar(r.p)} ` : ""}${nome(i)}` }, t);
      el("span", { textContent: `${marcaTexto(i)}, ${r ? num(r.n) : T.semDadoCurto}` }, t);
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
    const div = el("div", { className: "grade" }), quantos = D.meses.length, l = E[S.uf].listas[S.mes] || [];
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
function montaEstados(caixa) {
  const topo = el("section", { className: "largura" }, caixa), linha = el("div", { className: "linha-lugar" }, topo);
  const partes = [montaTituloDoLugar(linha, (e) => `${nomeUf(e)}, ${mesAtual()}`), montaBrasilOuEstado(linha), montaCartoes(topo, ["soma", "lider", "chinesas", "alta"])];
  const c = colunas(caixa), a = secao(c, T.vinte), b = el("section", {}, c);
  el("p", { className: "nota", textContent: T.vinteNota }, a);
  partes.push(montaLista(a));
  const abas = el("div", { className: "formas", role: "group", ariaLabel: T.ver }, b), explica = el("p", { className: "nota" }, b), vista = el("div", { className: "vista" }, b);
  const botoes = Object.keys(formas).map((f) => {
    const x = el("button", { type: "button", textContent: T[f] }, abas);
    x.dataset.forma = f;
    x.addEventListener("click", () => muda({ forma: f }));
    return x;
  });
  return () => {
    partes.forEach((p) => p());
    botoes.forEach((x) => x.setAttribute("aria-pressed", x.dataset.forma === S.forma));
    explica.textContent = T.explica[S.forma];
    formas[S.forma](vista);
  };
}

// ---------- Capitals: weight in the state, cars against people ----------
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
function montaPesos(pai) {
  const div = el("div", { className: "pesos" }, pai), cabeca = el("p", { className: "cabeca" }, div);
  for (const [classe, texto] of [["", ""], ["", ""], ["", ""], ["carros", T.carros], ["gente", T.pessoas]]) el("span", { className: classe, textContent: texto }, cabeca);
  const linhas = N.capitais.lugares.map((e) => {
    const b = el("button", { type: "button" }, div), selo = el("span", {}, b);
    b.addEventListener("click", () => vaiPara(e.uf));
    comDica(b, textoLugar(e));
    el("span", { className: "nome", textContent: e.nome }, b);
    return { e, b, selo, eixo: eixoFatias(b, 100), carros: el("b", {}, b), gente: el("span", { className: "valor" }, b) };
  });
  let mostrado;
  return () => {
    const ano = D.meses[S.mes].slice(0, 4), fatia = (e) => e.anos[ano][1];
    if (mostrado !== ano) {   // the shares are by year, so within a year only the circles change
      for (const l of [...linhas].sort((a, b) => (fatia(b.e) - b.e.pop) - (fatia(a.e) - a.e.pop))) {
        div.append(l.b);
        l.eixo(fatia(l.e), l.e.pop);
        l.carros.textContent = pct(fatia(l.e));
        l.gente.textContent = pct(l.e.pop);
      }
      mostrado = ano;
    }
    for (const { e, b, selo } of linhas) {
      b.setAttribute("aria-pressed", e.uf === S.uf);
      b.ariaLabel = `${textoLugar(e)().replace("\n", ": ")}. ${T.pesoDica(e.nome, pct(fatia(e)), pct(e.pop))}`;
      pintaSelo(selo, e);
    }
  };
}
const tresCartoes = ["soma", "lider", "chinesas"];   // no "biggest climb": in a city, a few cars move a model many places
function montaCapitais(caixa) {
  const c = colunas(caixa), a = secao(c, T.capitais), b = secao(c, "", "detalhe");
  const nota = el("p", { className: "nota duas-linhas" }, a), pintaPesos = montaPesos(a);
  el("h4", { textContent: T.lupa }, a);
  const lupa = el("p", { className: "nota" }, a);
  b.titulo.remove();
  const qual = escolha(el("div", { className: "filtros" }, b), T.capital, vaiPara), pintaTitulo = montaTituloDoLugar(b, (e) => `${nomeUf(e)}, ${mesAtual()}`);
  opcoes(qual, N.capitais.lugares);
  const partes = [pintaPesos, pintaTitulo, montaCartoes(b, tresCartoes)];
  el("h3", { textContent: T.vinte }, b);
  el("p", { className: "nota", textContent: T.vinteNota }, b);
  partes.push(montaLista(b));
  return () => {
    const ano = D.meses[S.mes].slice(0, 4), [ate] = N.capitais.lugares[0].anos[ano];
    nota.textContent = S.modelo === null ? T.capitaisNota(T.meses[0], T.meses[+ate.slice(5) - 1], ano) : T.capitaisPosicao(nome(S.modelo));
    lupa.textContent = T.lupaTexto(...["MG-Belo Horizonte", "PR-Curitiba"].flatMap((id) => [pct(E[id].anos[ano][1]), pct(E[id].pop)]));
    qual.value = S.uf;
    partes.forEach((p) => p());
  };
}

// ---------- Cities: state and city filters, the top 20 and how many cities each model leads ----------
function montaCidades(caixa) {
  const c = colunas(caixa, "cidades"), a = secao(c, "", "detalhe"), b = secao(c, T.lideraCidades);
  a.titulo.remove();
  const { lugares } = N.cidades, daUf = (uf) => lugares.filter((e) => e.sigla === uf);
  const filtros = el("div", { className: "filtros" }, a), pintaTitulo = montaTituloDoLugar(a, (e) => `${nomeUf(e)}, ${mesAtual()}`);
  const estado = escolha(filtros, T.estado, (uf) => vaiPara(daUf(uf).find((e) => e.capital).uf)), cidade = escolha(filtros, T.cidade, vaiPara);
  opcoes(estado, D.estados);
  const partes = [pintaTitulo, montaCartoes(a, tresCartoes)];
  el("h3", { textContent: T.vinte }, a);
  el("p", { className: "nota", textContent: T.vinteNota }, a);
  partes.push(montaLista(a));
  const nota = el("p", { className: "nota" }, b), lideres = el("div", { className: "lideres com-barras" }, b);
  const umaCada = el("h4", { textContent: T.umaCada }, b), uma = el("div", { className: "etiquetas" }, b);
  const onde = el("h4", {}, b), etiquetas = el("div", { className: "etiquetas" }, b);
  return () => {
    partes.forEach((p) => p());
    const { sigla } = E[S.uf];
    if (estado.value !== sigla || !cidade.options.length) { estado.value = sigla; opcoes(cidade, daUf(sigla)); }
    cidade.value = S.uf;
    nota.textContent = T.lideraCidadesNota(mesAtual());
    const todos = quemLidera("cidades"), maximo = todos[0][1].length;
    lideres.replaceChildren();
    uma.replaceChildren();
    for (const [i, { length }] of todos) {
      if (length === 1) { linhaDeModelo(i, uma); continue; }
      const l = linhaDeModelo(i, lideres), barra = el("span", { className: "barra" }, l), x = el("i", {}, barra);
      Object.assign(x.style, { width: `${length / maximo * 100}%`, background: cor(i) });
      el("span", { textContent: length }, barra);
    }
    umaCada.hidden = !uma.children.length;
    const [i, cidades] = todos.find((t) => t[0] === S.modelo) || todos[0];
    onde.textContent = T.ondeLidera(nome(i), cidades.length);
    etiquetas.replaceChildren(...cidades.map((e) => {
      const x = el("button", { type: "button", textContent: nomeUf(e) });
      x.setAttribute("aria-pressed", e.uf === S.uf);
      x.addEventListener("click", () => vaiPara(e.uf));
      return x;
    }));
  };
}
Object.assign(ABAS, {
  brasil: { nivel: "estados", monta: montaBrasil }, regioes: { nivel: "regioes", monta: montaRegioes }, estados: { nivel: "estados", monta: montaEstados },
  capitais: { nivel: "capitais", monta: montaCapitais }, cidades: { nivel: "cidades", monta: montaCidades },
});

// ---------- the same numbers as text, for an AI agent: values, definitions and limits travel together ----------
const tabelaTexto = (cabeca, linhas) => [cabeca, cabeca.map(() => "---"), ...linhas].map((l) => `| ${l.join(" | ")} |`).join("\n");
function comoTexto() {
  const e = E[S.uf], m = S.mes, M = T.md, partes = [];
  const lista = (quantos) => tabelaTexto([M.posicao, M.modelo, M.marca, M.n, M.antes], [...e.rank[m]].slice(0, quantos).map(([i, r]) => [r.p, nome(i), marcaTexto(i), r.n, posicao(S.uf, m - 1, i)?.p ?? "-"]));
  if (S.aba === "regioes") {
    partes.push(`## ${T.fatias}`, tabelaTexto([M.regiao, M.fatia, M.mil], REGIOES.map((r) => D.regioes.find((x) => x.uf === r)).map((r) => [r.nome, pct(r.fatias[m], 1), num(r.mil[m])])));
    partes.push(`## ${T.carroDaRegiao}`, T.carroNota, tabelaTexto([M.regiao, M.posicao, M.modelo, M.marca, M.n], REGIOES.map((r) => D.regioes.find((x) => x.uf === r)).flatMap((r) => [0, 2, 4].map((k) => { const l = r.listas[m]; return [r.nome, k / 2 + 1, nome(l[k]), marcaTexto(l[k]), `${Math.abs(l[k + 1])}${l[k + 1] < 0 ? "+" : ""}`]; }))));
  } else {
    if (S.aba !== "brasil") {
      const quais = S.aba === "estados" ? Object.keys(CARTOES) : tresCartoes;
      partes.push(`## ${M.indicadores}`, quais.map((k) => { const [c, le] = CARTOES[k], v = le(e, m); return `- ${definicao(c)[0]}: ${v.valor}${k === "chinesas" ? "" : ` (${v.linhas.filter(Boolean).join("; ")})`}. ${definicao(c)[1]}`; }).join("\n"));
    }
    partes.push(`## ${S.aba === "brasil" ? T.top3(nomeUf(e)) : `${T.vinte}: ${nomeUf(e)}`}`, lista(S.aba === "brasil" ? 3 : 20));
    if (S.aba === "brasil") partes.push(`## ${T.lideram(mesAtual())}`, tabelaTexto([M.estado, M.modelo, M.marca, M.n], D.estados.map((x) => [x.nome, nome(lider(x.uf, m)), marcaTexto(lider(x.uf, m)), x.listas[m][1]])));
    if (S.aba === "capitais") partes.push(`## ${T.capitais}`, tabelaTexto([M.capital, M.carros, M.gente], N.capitais.lugares.map((x) => [nomeUf(x), pct(x.anos[D.meses[m].slice(0, 4)][1], 1), pct(x.pop, 1)])));
    if (S.aba === "cidades") partes.push(`## ${T.lideraCidades}`, tabelaTexto([M.modelo, M.marca, M.lidera], quemLidera("cidades").map(([i, onde]) => [nome(i), marcaTexto(i), onde.length])));
  }
  return [`# ${M.titulo}: ${S.aba === "regioes" ? T.abas.regioes : nomeUf(e)}, ${mesAtual()}`, ...partes,
    `## ${M.cuidados}`, `- ${T.zero}${T.zeroTexto}\n- ${T.fonte}`, `## ${M.mais}`, `- ${T.csv}: ${$("csv").href}\n- ${T.base}: ${$("base").href}`].join("\n\n") + "\n";
}
async function copia() {
  const texto = comoTexto(), rotuloDoBotao = $("copiar").querySelector("span");
  try { await navigator.clipboard.writeText(texto); } catch (e) {   // an older browser, or a frame without that permission
    const area = el("textarea", { value: texto, className: "copia" }, raiz);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  rotuloDoBotao.textContent = T.copiado;
  setTimeout(() => { rotuloDoBotao.textContent = T.copiar; }, 2000);
}

// ---------- months ----------
function montaMeses() {
  $("de").textContent = rotulo(D.meses[0]);
  $("ate").textContent = rotulo(D.meses[D.meses.length - 1]);
  D.barras = D.meses.map((m, k) => {
    const b = el("button", { type: "button" }, $("barras"));
    b.altura = el("span", {}, b).style;
    b.texto = () => { const { nivel } = ABAS[S.aba]; return T.barra(rotulo(m), N[nivel].chinesas[k], N[nivel].lugares.length, T.niveis[nivel][1]); };
    b.addEventListener("click", () => { toca(false); muda({ mes: k }); });
    comDica(b, b.texto);
    return b;
  });
}
function pintaMeses() {
  const { nivel } = ABAS[S.aba], { chinesas, lugares } = N[nivel];
  $("barras-nota").textContent = T.barrasNota(T.niveis[nivel][1]);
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
function desenha() {
  const aba = ABAS[S.aba], [ano, mes] = D.meses[S.mes].split("-");
  dica.hidden = true;
  if (!aba.caixa) {
    aba.caixa = el("div", { className: `aba ${S.aba}` }, $("abas"));
    aba.pinta = aba.monta(aba.caixa);
  }
  for (const k in ABAS) if (ABAS[k].caixa) ABAS[k].caixa.hidden = k !== S.aba;
  raiz.querySelectorAll("[data-aba]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.aba === S.aba));
  $("ajuda").textContent = T.ajuda[S.aba];
  if (D.barras.nivel !== aba.nivel) { D.barras.nivel = aba.nivel; pintaMeses(); }
  D.barras.forEach((b, k) => b.setAttribute("aria-pressed", k === S.mes));
  $("ano").value = ano;
  for (const o of $("mes").options) o.disabled = !D.meses.includes(`${ano}-${o.value}`);
  $("mes").value = mes;
  $("antes").disabled = S.mes === 0;
  $("depois").disabled = S.mes === D.meses.length - 1;
  aba.pinta();
}

// Older links carry the state, the month and the view after the #.
function leEndereco() {
  const [, uf, mes, vista] = location.hash.match(/^#explor(?:ar|e)-([A-Z]{2})-(\d{4}-\d{2})-(\w+)$/) || [];
  if (E[uf]) Object.assign(S, { uf, lugar: uf, aba: "estados" });
  if (D.meses.includes(mes)) S.mes = D.meses.indexOf(mes);
  const forma = { evolution: "evolucao", history: "historico" }[vista] || vista;
  if (Object.hasOwn(formas, forma)) S.forma = forma;
}

// Gives each place its lists by model, and each level its places.
function prepara(e) {
  E[e.uf] = e;
  e.rank = e.listas.map((l) => {
    const r = new Map();
    for (let k = 0; k < (l?.length || 0); k += 2) r.set(l[k], { p: k / 2 + 1, n: l[k + 1] });
    return r;
  });
}
function preparaNivel(nivel, lugares) {
  N[nivel] = { lugares, chinesas: D.meses.map((_, m) => lugares.filter((e) => D.modelos[e.listas[m]?.[0]]?.[2]).length) };
}
let cidades = null;
const busca = async (arquivo) => {
  const resposta = await fetch(arq(arquivo));
  if (!resposta.ok) throw new Error(resposta.status);
  return resposta.json();
};
const carregaCidades = () => cidades ||= busca("cidades.json").then((lista) => {
  for (const e of lista) { e.sigla = e.uf; e.uf = e.id; prepara(e); }
  preparaNivel("cidades", lista);
  preparaNivel("capitais", lista.filter((e) => e.anos));
}).catch((e) => { cidades = null; throw e; });

// ---------- called by abrir.js ----------
window.montaExplorar = async (caixa, pasta) => {
  base = pasta;
  raiz = caixa;
  D = await busca("dados.json");
  D.brasil.nome = T.brasil;
  for (const e of D.regioes) e.nome = T.regioes[e.uf] || e.uf;
  [D.brasil, ...D.estados].forEach(prepara);
  S.mes = D.meses.length - 1;
  preparaNivel("estados", D.estados);
  preparaNivel("regioes", D.regioes);

  raiz.innerHTML = PAGINA;
  dica = $("dica");
  $("dados-ate").textContent = T.ate(rotulo(D.meses[S.mes]));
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
  raiz.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => escolheAba(b.dataset.aba)));
  for (const c in D.indicadores) $("como").append(el("dt", { textContent: definicao(c)[0] }), el("dd", { textContent: definicao(c)[1] }));
  $("base").href = new URL("../base/", base).href;
  $("csv").href = new URL("../base/indicadores.csv", base).href;
  $("copiar").addEventListener("click", copia);
  comDica($("copiar"), () => T.copiarDica);
  montaMeses();
  (window.requestIdleCallback || setTimeout)(() => carregaCidades().catch(() => {}));   // ready before the first click on the tab
};
window.leExplorar = () => { leEndereco(); desenha(); };
window.paraExplorar = () => { if (D) toca(false); };
}
