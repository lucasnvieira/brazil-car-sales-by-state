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
          const conteudo = () => [...caixa().querySelectorAll("button, h3, h4, p, strong, .texto")].map((e) => e.textContent).sort().join("|");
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
        assert.equal(visto.cartoes, ["estados", "capitais", "cidades"].includes(aba) ? 3 : 0, aba);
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
        const vista = () => document.querySelector(".estados .vista").textContent, inicial = vista();
        const vistas = [];
        for (const forma of ["indicadores", "historico", "evolucao"]) { await window.clica(`[data-forma=${forma}]`); vistas.push(vista()); }
        await aba("regioes");
        await window.clica(".nomes button");
        return { modelo, mapa, nomes, realce, marcado, vistas: new Set(vistas).size === 3 && vistas[2] === inicial, regioes: document.querySelectorAll(".grupo.apagado").length };
      });
      assert.ok(caminho.mapa.includes(caminho.modelo), caminho.mapa);
      assert.deepEqual(caminho.nomes, ["Paraná", "Paraná", "Curitiba", "Curitiba"]);
      assert.ok(caminho.realce && caminho.marcado && caminho.vistas);
      assert.equal(caminho.regioes, 4);
      const tempos = (await pagina.evaluate(() => window.tempos)).sort((a, b) => a - b);
      const meio = tempos[tempos.length >> 1];
      assert.ok(meio < 100, `median click took ${meio.toFixed(0)} ms`);
      assert.deepEqual(problemas, []);
      await pagina.close();
    });
  }
}

test("cities: search, map and state filter lead to the same place, with one file per state", async () => {
  const { pagina, problemas } = await abre("explorar/", 1440), pedidos = [];
  pagina.on("request", (r) => pedidos.push(r.url().split("/").slice(-2).join("/")));
  const titulo = () => pagina.textContent(".cidades .com-bandeira"), pontos = () => pagina.$$eval(".pontos g circle", (l) => l.filter((c) => c.style.display !== "none").length);
  await pagina.click(".niveis [data-aba=cidades]");
  await pagina.waitForSelector(".cidades .lista button");
  const todas = await pontos();
  // Typed without accents, chosen with the keyboard.
  await pagina.click(".busca input");
  await pagina.keyboard.type("sao jose do rio");
  assert.equal(await pagina.$$eval(".busca [role=option]", (l) => l.map((e) => e.textContent).join()), "São José do Rio Preto (SP)");
  await pagina.keyboard.press("Enter");
  await pagina.waitForFunction(() => document.querySelector(".cidades .com-bandeira").textContent.startsWith("São José do Rio Preto (SP)"));
  // A name that is not there says so, and leaving the field brings the city back.
  await pagina.click(".busca input");
  await pagina.keyboard.type("xyz");
  assert.ok((await pagina.textContent(".busca .nenhuma")).includes(String(todas)));
  await pagina.keyboard.press("Escape");
  assert.equal(await pagina.inputValue(".busca input"), "São José do Rio Preto (SP)");
  // The state filter leaves only its cities; a click near a dot opens it; the search for another state goes back to Brazil.
  await pagina.selectOption(".cidades .lugar select", "MG");
  const mineiras = await pontos();
  assert.ok(mineiras > 1 && mineiras < todas);
  const alvo = await pagina.$$eval(".pontos g circle", (l) => { const r = l.find((c) => c.style.display !== "none").getBoundingClientRect(); return [r.left + r.width / 2 + 4, r.top + r.height / 2]; });
  await pagina.mouse.click(...alvo);
  await pagina.waitForFunction(() => document.querySelector(".cidades .com-bandeira").textContent.startsWith("Belo Horizonte (MG)"));
  await pagina.click(".busca input");
  await pagina.keyboard.type("curitiba");
  await pagina.keyboard.press("Enter");
  await pagina.waitForFunction(() => document.querySelector(".cidades .com-bandeira").textContent.startsWith("Curitiba (PR)"));
  assert.equal(await pontos(), todas);
  assert.ok((await titulo()).startsWith("Curitiba"));
  const arquivos = pedidos.filter((p) => p.endsWith(".json"));
  assert.deepEqual(arquivos, [...new Set(arquivos)], "a file was asked for twice");
  assert.ok(arquivos.filter((p) => p.startsWith("cidades/")).length <= 5, arquivos.join());
  assert.deepEqual(problemas, []);
  await pagina.close();
});

test("cities: the tab still answers with every municipality of the country (invented numbers)", async () => {
  const pagina = await navegador.newPage({ viewport: { width: 1440, height: 900 } });
  await pagina.route("**/cidades.json", async (rota) => {
    const reais = await (await rota.fetch()).json(), meses = reais[0].lider.length, falsas = [];
    for (let k = reais.length; k < 5570; k++) {
      const vizinha = reais[k % reais.length];
      falsas.push({ id: `${vizinha.uf}-Cidade ${k}`, uf: vizinha.uf, nome: `Cidade ${k}`, hab: 5 + k % 90, x: vizinha.x + (k * 7 % 80) - 40, y: vizinha.y + (k * 13 % 80) - 40, lider: Array.from({ length: meses }, (_, m) => (k * 31 + m * 17) % 60) });
    }
    await rota.fulfill({ json: [...reais, ...falsas] });
  });
  await pagina.goto(raiz + "explorar/");
  await pagina.waitForSelector(".top3 button");
  await pagina.click(".niveis [data-aba=cidades]");
  await pagina.waitForSelector(".cidades .lista button");
  const { tempos, pontos, linhas } = await pagina.evaluate(async () => {
    const quadro = () => new Promise((ok) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); }));
    const tempos = [];
    for (let k = 0; k < 12; k++) {
      await quadro();
      const t = performance.now();
      document.querySelector("#x-antes").click();
      await quadro();
      tempos.push(performance.now() - t);
    }
    return { tempos: tempos.sort((a, b) => a - b), pontos: document.querySelectorAll(".pontos g circle").length, linhas: document.querySelectorAll(".cidades .lideres button").length };
  });
  assert.equal(pontos, 5570);
  assert.equal(linhas, 8);
  assert.ok(tempos[6] < 250, `median month change took ${tempos[6].toFixed(0)} ms`);
  console.log(`5,570 dots: median month change ${tempos[6].toFixed(0)} ms, slowest ${tempos[11].toFixed(0)} ms`);
  await pagina.close();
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
