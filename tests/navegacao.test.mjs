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
  await pagina.waitForSelector(".lista button");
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

for (const [endereco, titulos] of [["explorar/", ["Brasil", "Sudeste", "Belo Horizonte", "Belo Horizonte"]], ["en/explore/", ["Brazil", "Southeast", "Belo Horizonte", "Belo Horizonte"]]]) {
  for (const largura of [1440, 390]) {
    test(`${endereco} at ${largura} px: every tab opens, answers and fits`, async () => {
      const { pagina, problemas } = await abre(endereco, largura);
      for (const [i, aba] of ["estados", "regioes", "capitais", "cidades"].entries()) {
        await pagina.evaluate((aba) => window.clica(`.niveis [data-aba=${aba}]`), aba);
        await pagina.waitForFunction((aba) => document.querySelector(`.niveis [data-aba=${aba}]`).getAttribute("aria-pressed") === "true", aba);
        const visto = await pagina.evaluate(async () => {
          const texto = (s) => document.querySelector(s).textContent.trim();
          const lado = () => texto("#x-t-brasil") + texto("#x-resumo") + texto("#x-frase");
          const titulo = texto("#x-t-estado"), lideres = lado();
          for (let k = 0; k < 6; k++) await window.clica("#x-antes");
          const mudou = lado() !== lideres;
          for (const forma of ["evolucao", "historico", "ranking"]) await window.clica(`[data-forma=${forma}]`);
          await window.clica(".lista button:nth-child(2)");
          const modelo = texto(".lista .marcado b"), onde = texto(".brasil");
          await window.clica("#x-lideres");
          await window.clica("#x-barras button:last-child");
          const dialogo = document.querySelector("#explorar-dialogo");
          const [a, b] = [".brasil", ".estado"].map((s) => document.querySelector(s).getBoundingClientRect());
          return { titulo, mudou, modelo, onde, antes: lideres, depois: lado(), vaza: dialogo.scrollWidth - dialogo.clientWidth, lado: a.top === b.top, sobra: Math.abs(a.bottom - b.bottom) };
        });
        assert.ok(visto.titulo.startsWith(titulos[i]), `${aba}: ${visto.titulo}`);
        assert.ok(visto.mudou, `${aba}: nothing changed with the month`);
        assert.ok(visto.onde.includes(visto.modelo), `${aba}: the card on the left does not mention ${visto.modelo}`);
        assert.equal(visto.depois, visto.antes, `${aba}: the last month does not look the same again`);
        assert.ok(visto.vaza <= 0, `${aba}: ${visto.vaza} px wider than the screen`);
        if (visto.lado) assert.ok(visto.sobra <= 2, `${aba}: one card is ${visto.sobra} px taller`);
        assert.equal(visto.lado, largura > 900, aba);
      }
      // The place follows the reader from Curitiba to Paraná and to the South. A region has many capitals, so there it starts over.
      const destino = await pagina.evaluate(async () => {
        const lugar = document.querySelector("#x-uf");
        lugar.value = [...lugar.options].find((o) => o.textContent.includes("Curitiba")).value;
        lugar.dispatchEvent(new Event("change", { bubbles: true }));
        const nomes = [];
        for (const aba of ["estados", "regioes", "capitais"]) {
          await window.clica(`.niveis [data-aba=${aba}]`);
          nomes.push(document.querySelector("#x-t-estado").textContent.split(/[,(]/)[0].trim());
        }
        return nomes;
      });
      assert.deepEqual(destino, ["Paraná", titulos[1] === "Sudeste" ? "Sul" : "South", "Belo Horizonte"]);
      const tempos = (await pagina.evaluate(() => window.tempos)).sort((a, b) => a - b);
      const meio = tempos[tempos.length >> 1];
      assert.ok(meio < 100, `median click took ${meio.toFixed(0)} ms`);
      assert.deepEqual(problemas, []);
      await pagina.close();
    });
  }
}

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
