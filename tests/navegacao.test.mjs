// Opens the published pages in a real browser and walks through the dashboard as a reader would: every tab, in both
// languages, on a wide screen and on a phone. Fails on a script error, a file that does not load, a layout that leaks
// sideways or a slow click.
//
// Run: npm install --no-save playwright && npx playwright install chromium && node --test tests/navegacao.test.mjs
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const APP = fileURLToPath(new URL("../app", import.meta.url));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png" };
let servidor, navegador, raiz;

before(async () => {
  servidor = createServer((pedido, resposta) => {
    let arquivo = join(APP, normalize(decodeURIComponent(new URL(pedido.url, "http://x").pathname)));
    try {
      if (statSync(arquivo).isDirectory()) arquivo = join(arquivo, "index.html");
      statSync(arquivo);
    } catch { return resposta.writeHead(404).end(); }
    resposta.writeHead(200, { "Content-Type": TIPOS[extname(arquivo)] || "application/octet-stream" });
    createReadStream(arquivo).pipe(resposta);
  });
  await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
  raiz = `http://127.0.0.1:${servidor.address().port}/`;
  navegador = await chromium.launch();
});
after(async () => { await navegador?.close(); servidor?.close(); });

async function abre(endereco, largura) {
  const pagina = await navegador.newPage({ viewport: { width: largura, height: largura > 900 ? 900 : 844 } });
  const problemas = [];
  pagina.on("pageerror", (e) => problemas.push(e.message));
  pagina.on("response", (r) => { if (r.status() >= 400) problemas.push(`${r.status()} ${r.url()}`); });
  await pagina.goto(raiz + endereco);
  await pagina.waitForSelector(".top3 button");
  // Time from the click to the next painted frame, in ms.
  await pagina.evaluate(() => {
    const quadro = () => new Promise((ok) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); }));
    window.tempos = [];
    window.clica = async (alvo) => {
      const e = typeof alvo === "string" ? document.querySelector(alvo) : alvo;
      if (!e) throw new Error(`not on the page: ${alvo}`);
      await quadro();
      const t = performance.now();
      e.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      await quadro();
      window.tempos.push(performance.now() - t);
    };
  });
  return { pagina, problemas };
}

const ABAS = ["brasil", "regioes", "estados", "capitais", "cidades"];
for (const [endereco, titulos] of [
  ["explorar/", { brasil: "Brasil", estados: "São Paulo", capitais: "Belo Horizonte", cidades: "São Paulo" }],
  ["en/explore/", { brasil: "Brazil", estados: "São Paulo", capitais: "Belo Horizonte", cidades: "São Paulo" }]]) {
  for (const largura of [1440, 390]) {
    test(`${endereco} at ${largura} px: every tab opens, answers and fits`, async () => {
      const { pagina, problemas } = await abre(endereco, largura);
      for (const aba of ABAS) {
        await pagina.evaluate((aba) => window.clica(`.niveis [data-aba=${aba}]`), aba);
        await pagina.waitForFunction((aba) => document.querySelector(`.niveis [data-aba=${aba}]`).getAttribute("aria-pressed") === "true", aba);
        const visto = await pagina.evaluate(async () => {
          const caixa = () => document.querySelector(".aba:not([hidden])");
          // Row by row and sorted, because the top 20 moves its rows on screen first and in the document a moment later.
          const conteudo = () => [...caixa().querySelectorAll("button, h3, h4, p, strong, .linha")].map((e) => e.textContent).sort().join("|");
          const titulo = document.querySelector(".aba:not([hidden]) .com-bandeira")?.textContent.trim(), antes = conteudo();
          for (let k = 0; k < 6; k++) await window.clica("#x-antes");
          const mudou = conteudo() !== antes;
          await window.clica("#x-barras button:last-child");
          const depois = conteudo(), dialogo = document.querySelector("#explorar-dialogo");
          const pares = [...caixa().querySelectorAll(".colunas-painel")].map((c) => [...c.children].map((s) => s.getBoundingClientRect()));
          return {
            titulo, mudou, igual: depois === antes, vaza: dialogo.scrollWidth - dialogo.clientWidth, series: caixa().querySelectorAll(".formas").length,
            pares: pares.map(([a, b]) => ({ lado: a.top === b.top, sobra: Math.abs(a.bottom - b.bottom) })), cartoes: caixa().querySelectorAll(".cartao").length,
            cortado: [...caixa().querySelectorAll(".cartao strong, .com-bandeira span")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
          };
        });
        assert.ok(aba === "regioes" || visto.titulo.startsWith(titulos[aba]), `${aba}: ${visto.titulo}`);
        assert.ok(visto.mudou, `${aba}: nothing changed with the month`);
        assert.ok(visto.igual, `${aba}: the last month does not look the same again`);
        assert.ok(visto.vaza <= 0, `${aba}: ${visto.vaza} px wider than the screen`);
        assert.deepEqual(visto.cortado, [], aba);
        assert.equal(visto.cartoes, { estados: 4, capitais: 3, cidades: 3 }[aba] || 0, aba);
        assert.equal(visto.series, aba === "estados" ? 1 : 0, `${aba}: the series over time belong to the states only`);
        for (const { lado, sobra } of visto.pares) {
          assert.equal(lado, largura > 900, aba);
          if (lado) assert.ok(sobra <= 1, `${aba}: one card is ${sobra} px taller`);
        }
      }
      const caminho = await pagina.evaluate(async () => {
        const aba = (a) => window.clica(`.niveis [data-aba=${a}]`), texto = (s) => document.querySelector(`.aba:not([hidden]) ${s}`).textContent.trim();
        const lugar = () => texto(".com-bandeira").split(/[,(:]/)[0].trim(), nomes = [];
        // A model on the map, and back.
        await aba("brasil");
        await window.clica(".lideres button");
        const modelo = texto(".lideres .marcado b"), mapa = texto(".onde h3");
        await window.clica(".voltar");
        // Paraná in the first tab is Curitiba in the capitals and in the cities.
        await window.clica(document.querySelector('.mapa path[aria-label^="Paraná"]'));
        nomes.push(lugar());
        for (const a of ["estados", "capitais", "cidades"]) { await aba(a); nomes.push(lugar()); }
        // The cards act on the list, and the two series answer.
        await aba("estados");
        await window.clica(".aba:not([hidden]) .cartao.chinesas");
        const apagados = [...document.querySelectorAll(".estados .lista button")].filter((b) => !b.classList.contains("chinesa")).length;
        const realce = document.querySelector(".estados .lista").classList.contains("so-chinesas") && apagados > 0;
        await window.clica(".aba:not([hidden]) .cartao.lider");
        const marcado = texto(".lista .marcado b") === texto(".cartao.lider strong");
        for (const forma of ["historico", "evolucao"]) await window.clica(`[data-forma=${forma}]`);
        await aba("regioes");
        await window.clica(".nomes button");
        return { modelo, mapa, nomes, realce, marcado, regioes: document.querySelectorAll(".grupo.apagado").length };
      });
      assert.ok(caminho.mapa.includes(caminho.modelo), caminho.mapa);
      assert.deepEqual(caminho.nomes, ["Paraná", "Paraná", "Curitiba", "Curitiba"]);
      assert.ok(caminho.realce && caminho.marcado);
      assert.equal(caminho.regioes, 4);
      const tempos = (await pagina.evaluate(() => window.tempos)).sort((a, b) => a - b);
      const meio = tempos[tempos.length >> 1];
      assert.ok(meio < 100, `median click took ${meio.toFixed(0)} ms`);
      assert.deepEqual(problemas, []);
      await pagina.close();
    });
  }
}

test("the copy for an AI agent carries the numbers, the definitions and the limits", async () => {
  const contexto = await navegador.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const pagina = await contexto.newPage();
  await pagina.goto(raiz + "explorar/");
  await pagina.waitForSelector(".top3 button");
  for (const aba of ABAS) {
    await pagina.click(`.niveis [data-aba=${aba}]`);
    await pagina.waitForSelector(`.aba.${aba}:not([hidden])`);
    await pagina.click("#x-copiar");
    const texto = await pagina.evaluate(() => navigator.clipboard.readText());
    assert.ok(texto.startsWith("# ") && texto.includes("| --- |") && texto.includes("Sem dado não é zero") && texto.includes("indicadores.csv"), texto);
    assert.ok(!/undefined|null|NaN/.test(texto), texto);
    const cartoes = await pagina.$$eval(`.aba.${aba} .cartao`, (l) => l.map((c) => [c.querySelector(".titulo").textContent, c.querySelector("strong").textContent]));
    for (const [nome, valor] of cartoes) assert.ok(texto.includes(`- ${nome}: ${valor}`), `${aba}: ${nome} ${valor}`);
  }
  await contexto.close();
});

test("the report itself fits a phone and a wide screen, in both languages", async () => {
  for (const endereco of ["", "en/"]) {
    for (const largura of [390, 1440]) {
      const pagina = await navegador.newPage({ viewport: { width: largura, height: 900 } });
      const problemas = [];
      pagina.on("pageerror", (e) => problemas.push(e.message));
      pagina.on("response", (r) => { if (r.status() >= 400) problemas.push(`${r.status()} ${r.url()}`); });
      await pagina.goto(raiz + endereco);
      await pagina.waitForSelector("#liderancas svg");
      assert.ok(await pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${endereco} at ${largura}`);
      assert.deepEqual(problemas, []);
      await pagina.close();
    }
  }
});
