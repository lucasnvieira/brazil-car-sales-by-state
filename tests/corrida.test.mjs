// Testes de app/corrida.js ("Quem domina o Brasil?") com node:test, sem dependências.
// O script roda num contexto isolado com um DOM mínimo simulado. A preferência por menos
// movimento fica ligada, então cada volta termina na hora e as legendas aparecem em seguida.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CODIGO = fs.readFileSync(path.join(RAIZ, "app", "corrida.js"), "utf8");

function dadosPublicados() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(RAIZ, "app", "data.js"), "utf8"), ctx);
  return JSON.parse(JSON.stringify(ctx.window.FENABRAVE));
}

class El {
  constructor(tag) {
    this.tagName = tag;
    this.attrs = {};
    this.children = [];
    this.dataset = {};
    this.textContent = "";
    this.innerHTML = "";
    this.listeners = {};
    this.q = {};
    this.qa = {};
    this.rect = { width: 0, top: 0 };
    const classes = new Set();
    this.classList = {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, f) => ((f ?? !classes.has(c)) ? classes.add(c) : classes.delete(c), classes.has(c)),
    };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) { this.children.push(c); return c; }
  replaceChildren(...c) { this.children = c; }
  addEventListener(tipo, f) { (this.listeners[tipo] ||= []).push(f); }
  dispara(tipo, ev = {}) { for (const f of this.listeners[tipo] || []) f.call(this, { target: this, ...ev }); }
  click() { this.dispara("click"); }
  querySelector(s) { return this.q[s] ?? null; }
  querySelectorAll(s) { return this.qa[s] ?? []; }
  getBoundingClientRect() { return this.rect; }
  focus() { this.focado = true; }
}

// Monta a página com os elementos que corrida.js procura e roda o script.
function rodar(race, { lang = "pt-BR", largura = 1000 } = {}) {
  const raiz = new El("div");
  raiz.dataset.base = lang.startsWith("en") ? "../corrida/" : "corrida/";
  const p = {
    raiz,
    mes: new El("span"), nota: new El("p"), tabela: new El("table"), tabelaLegenda: new El("p"),
    svg: new El("svg"), legenda: new El("figcaption"), figura: new El("figure"),
    v1: new El("button"), v2: new El("button"), deNovo: new El("button"), fechar: new El("button"),
    dialogo: new El("dialog"), abrir: new El("button"), abrirTopo: new El("button"),
  };
  p.svg.rect = { width: largura, top: 0 };   // largura 0 = celular, só a tabela
  p.figura.clientWidth = 1000;
  p.v1.dataset.volta = "1"; p.v1.setAttribute("aria-pressed", "true");
  p.v2.dataset.volta = "2"; p.v2.setAttribute("aria-pressed", "false");
  Object.assign(raiz.q, {
    ".corrida-nota": p.nota, ".corrida-movel": p.tabela, ".corrida-movel-legenda": p.tabelaLegenda,
    svg: p.svg, figcaption: p.legenda, '[data-volta="2"]': p.v2, ".de-novo": p.deNovo,
    ".corrida-fechar": p.fechar, ".corrida-figura": p.figura,
  });
  Object.assign(raiz.qa, { "[data-mes]": [p.mes], "[data-volta]": [p.v1, p.v2] });
  p.dialogo.showModal = () => { p.dialogo.open = true; };
  p.dialogo.close = () => { p.dialogo.open = false; p.dialogo.dispara("close"); };
  const document = {
    documentElement: { lang },
    getElementById: (id) => ({ corrida: raiz, "corrida-dialogo": p.dialogo })[id] ?? null,
    querySelector: (s) => (s === ".corrida-abrir" ? p.abrir : null),
    querySelectorAll: (s) => (s === ".corrida-abrir, .corrida-abrir-topo" ? [p.abrir, p.abrirTopo] : []),
    createElementNS: (ns, tag) => new El(tag),
  };
  vm.runInNewContext(CODIGO, {
    window: { FENABRAVE: { race } }, document, innerHeight: 900,
    matchMedia: () => ({ matches: true }),
    requestAnimationFrame: (f) => setTimeout(() => f(0), 0), cancelAnimationFrame: () => {},
    performance: { now: () => 0 }, setTimeout,
  });
  return p;
}

const pausa = () => new Promise((r) => setTimeout(r, 20));

function textos(el, saida = []) {
  if (el.tagName === "text") saida.push(el.textContent);
  for (const c of el.children) textos(c, saida);
  return saida;
}

const RACE = dadosPublicados().race;

test("textos fixos da corrida de nov/2026 em português", () => {
  const p = rodar(RACE);
  assert.equal(p.mes.textContent, "nov/2026");
  assert.equal(p.nota.textContent,
    "Automóveis emplacados em nov/2026, incluindo vendas diretas e frotas. Fonte: Fenabrave (top 20 de cada estado e do Brasil).");
  assert.equal(p.svg.getAttribute("aria-label"),
    "Corrida entre os modelos que lideraram pelo menos um estado em nov/2026: estados liderados e depois carros emplacados no Brasil");
  assert.equal(p.tabelaLegenda.textContent,
    "O Dolphin Mini lidera 17 estados, mas fica em 5º em carros emplacados no país, onde o Tera lidera. " +
    "No mapa, cada estado conta igual: em nov/2026, Roraima emplacou 385 carros; São Paulo, o mais populoso, 49.024. " +
    "O Tera lidera só 2 estados, mas 69% dos seus emplacamentos vêm de estados onde ele não lidera.");
});

test("tabela do celular: nomes, montadora, posição e quem está fora do top 20", () => {
  const p = rodar(RACE);
  const html = p.tabela.innerHTML;
  assert.match(html, /^<thead><tr><th scope="col">Modelo<\/th><th scope="col">Estados liderados<\/th><th scope="col">Emplacados no Brasil<\/th><\/tr><\/thead><tbody>/);
  const linhas = html.split("<tr>").slice(2);
  assert.equal(linhas.length, RACE.cars.length);
  assert.equal(linhas[0], '<th scope="row">Dolphin Mini <small>BYD</small></th><td>17</td><td>7.963 <small>(5º)</small></td></tr>');
  assert.ok(html.includes('<th scope="row">T-Cross <small>Volkswagen</small></th><td>2</td><td>9.597 <small>(3º)</small></td>'));
  assert.ok(html.includes('<th scope="row">Tera <small>Volkswagen</small></th><td>2</td><td>11.409 <small>(1º)</small></td>'));
  assert.ok(html.includes('<th scope="row">EX2 <small>Geely</small></th><td>1</td><td><small>fora do top 20 nacional</small></td>'));
  assert.ok(html.endsWith("</tbody>"));
});

test("legendas das duas voltas em português", async () => {
  const p = rodar(RACE);
  p.v1.click();
  await pausa();
  assert.equal(p.legenda.innerHTML,
    "<strong>Volta 1:</strong> em estados, o Dolphin Mini dispara, com 17 placas, uma para cada estado que lidera. " +
    "No mapa, cada estado conta igual, seja qual for o tamanho: em nov/2026, Roraima emplacou 385 carros; " +
    "São Paulo, o estado mais populoso, 49.024.");
  p.v2.click();
  await pausa();
  assert.equal(p.legenda.innerHTML,
    "<strong>Volta 2:</strong> em carros emplacados no país, o Tera passa à frente e o Dolphin Mini cai para 5º. " +
    "O Tera lidera só 2 estados (MS e PR), mas está entre os 20 mais vendidos de todos os 27 estados: " +
    "69% dos seus emplacamentos vêm de estados onde ele não lidera. " +
    "Os 17 estados do Dolphin Mini somam 26,3% dos emplacamentos do país.");
  assert.equal(p.v2.getAttribute("aria-pressed"), "true");
  assert.equal(p.v1.getAttribute("aria-pressed"), "false");
  // eixo da volta 2 em milhares, até o múltiplo de 2.000 acima do maior valor (11.409)
  const eixo = textos(p.svg);
  assert.ok(eixo.includes("0") && eixo.includes("12 mil") && !eixo.includes("14 mil"), eixo.join("|"));
  assert.ok(eixo.includes("fora do top 20 nacional"));
});

test("versão em inglês: nota, tabela e legendas", async () => {
  const p = rodar(RACE, { lang: "en" });
  assert.equal(p.mes.textContent, "Nov 2026");
  assert.equal(p.nota.textContent,
    "Passenger cars registered in Nov 2026, including direct and fleet sales. Source: Fenabrave (top 20 per state and nationwide).");
  assert.equal(p.tabelaLegenda.textContent,
    "The Dolphin Mini leads 17 states but ranks 5th in cars registered nationwide, where the Tera leads. " +
    "On the map every state counts the same: in Nov 2026, Roraima, in the Amazon and Brazil's least populous state, " +
    "registered 385 cars; São Paulo, the most populous, 49,024. " +
    "The Tera leads only 2 states, yet 69% of its registrations come from states it does not lead.");
  assert.ok(p.tabela.innerHTML.includes("<td>7,963 <small>(5th)</small></td>"));
  assert.ok(p.tabela.innerHTML.includes("<td>11,409 <small>(1st)</small></td>"));
  p.v2.click();
  await pausa();
  assert.equal(p.legenda.innerHTML,
    "<strong>Lap 2:</strong> by cars registered nationwide, the Tera takes the lead and the Dolphin Mini drops to 5th. " +
    "The Tera leads only 2 states (MS and PR), but it is in the top 20 of all 27 states: " +
    "69% of its registrations come from states it does not lead. " +
    "The 17 states led by the Dolphin Mini add up to 26.3% of the country's registrations.");
  assert.ok(textos(p.svg).includes("12k"));
});

test("no celular o diálogo abre só com a tabela, sem rodar a corrida", async () => {
  const p = rodar(RACE, { largura: 0 });
  p.abrir.click();
  await pausa();
  assert.equal(p.dialogo.open, true);
  assert.equal(p.legenda.innerHTML, "");
  assert.equal(p.v1.getAttribute("aria-pressed"), "true");
});

test("no computador abrir roda as duas voltas e fechar volta ao início", async () => {
  const p = rodar(RACE);
  p.abrirTopo.click();
  await pausa();
  assert.equal(p.dialogo.open, true);
  assert.match(p.legenda.innerHTML, /^<strong>Volta 2:<\/strong>/);
  assert.equal(p.v2.classList.contains("proxima"), false);
  p.fechar.click();
  assert.equal(p.dialogo.open, false);
  assert.equal(p.legenda.innerHTML, "");
  assert.equal(p.v1.getAttribute("aria-pressed"), "true");
  assert.equal(p.abrirTopo.focado, true);   // o foco volta para o botão que abriu
});

// Corrida sintética: o líder nacional ("Lider") lidera `ufsLider`; o "Espalhado" lidera mais estados.
function corridaSintetica(ufsLider) {
  const nomes = { SP: "São Paulo", RR: "Roraima", BA: "Bahia", CE: "Ceará", PE: "Pernambuco", PI: "Piauí",
    MS: "Mato Grosso do Sul", PR: "Paraná", SC: "Santa Catarina", MT: "Mato Grosso" };
  const espalhado = ["BA", "CE", "PE", "PI", "RR"];
  const states = Object.fromEntries(Object.entries(nomes).map(([uf, name], i) => [uf, { name, units: 1000 + 100 * i }]));
  return {
    month: "2026-12",
    cars: [
      { model: "ESPALHADO", maker: "BYD", ufs: espalhado, units: 5000, rank: 4, share: 20.0, top20: 20, unitsLed: 3000, image: "ESPALHADO" },
      { model: "LIDER", maker: "VW", ufs: ufsLider, units: 9000, rank: 1, share: 30.0, top20: 27, unitsLed: 2700, image: "LIDER" },
    ],
    states,
  };
}

test("líder nacional com 1 estado: singular nas legendas", async () => {
  const pt = rodar(corridaSintetica(["SP"]));
  assert.ok(pt.tabelaLegenda.textContent.includes("O Lider lidera só 1 estado, mas 70% dos seus emplacamentos"),
    pt.tabelaLegenda.textContent);
  pt.v2.click();
  await pausa();
  assert.ok(pt.legenda.innerHTML.includes("O Lider lidera só 1 estado (SP), mas está entre"), pt.legenda.innerHTML);

  const en = rodar(corridaSintetica(["SP"]), { lang: "en" });
  assert.ok(en.tabelaLegenda.textContent.includes("The Lider leads only 1 state, yet 70% of its registrations"),
    en.tabelaLegenda.textContent);
  en.v2.click();
  await pausa();
  assert.ok(en.legenda.innerHTML.includes("The Lider leads only 1 state (SP), but it is in"), en.legenda.innerHTML);
});

test("líder nacional com 3 estados: lista com vírgula e 'e'", async () => {
  const pt = rodar(corridaSintetica(["MS", "PR", "SC"]));
  pt.v2.click();
  await pausa();
  assert.ok(pt.legenda.innerHTML.includes("O Lider lidera só 3 estados (MS, PR e SC), mas"), pt.legenda.innerHTML);
  const en = rodar(corridaSintetica(["MS", "PR", "SC"]), { lang: "en" });
  en.v2.click();
  await pausa();
  assert.ok(en.legenda.innerHTML.includes("The Lider leads only 3 states (MS, PR and SC), but"), en.legenda.innerHTML);
});
