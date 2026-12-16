// "Corrida em duas voltas" / "Two-lap race": lap 1 = states led, lap 2 = national registrations.
// Plain SVG + JavaScript, no library. Data: window.FENABRAVE.race (app/data.js, from build_data.py).
// Opened from a button in the cover; on narrow screens a static table takes the race's place.
(function () {
  const raiz = document.getElementById("corrida");
  if (!raiz) return;
  const R = window.FENABRAVE.race;
  const EN = document.documentElement.lang.startsWith("en");
  const LOC = EN ? "en-US" : "pt-BR";
  const BASE = raiz.dataset.base;                    // "corrida/" (PT) or "../corrida/" (EN)
  const fmt = n => n.toLocaleString(LOC);
  const pct = v => v.toLocaleString(LOC, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
  const montadora = m => (m === "VW" ? "Volkswagen" : m);
  const nome = m => m.replace("T CROSS", "T-Cross").split(" ")
    .map(w => /[0-9-]/.test(w) ? w : w[0] + w.slice(1).toLowerCase()).join(" ");
  const [ano, mes] = R.month.split("-").map(Number);
  const MESES = EN ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    : ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const mesTxt = EN ? `${MESES[mes - 1]} ${ano}` : `${MESES[mes - 1]}/${ano}`;
  const carros = R.cars;
  const c0 = carros[0];
  const lider2 = [...carros].sort((a, b) => (b.units || 0) - (a.units || 0))[0];
  const E = R.states;
  const menor = c0.ufs.reduce((a, b) => (E[b].units < E[a].units ? b : a));
  const maior = "SP";                          // the most populous state, the reference a reader knows
  const foraLider2 = Math.round((1 - lider2.unitsLed / lider2.units) * 100);
  const ordinal = i => EN ? `${i}${["st", "nd", "rd"][i - 1] || "th"}` : `${i}º`;
  // "1 estado" / "2 estados" and "MS, PR e SC" / "MS, PR and SC": the national leader may lead 1 state or 3+
  const nEstados = n => EN ? (n === 1 ? "1 state" : `${n} states`) : (n === 1 ? "1 estado" : `${n} estados`);
  const lista = ufs => ufs.length < 2 ? ufs.join("") : `${ufs.slice(0, -1).join(", ")}${EN ? " and " : " e "}${ufs[ufs.length - 1]}`;

  const T = EN ? {
    eixo1: "One sign per state led",
    eixo2: "Cars registered in Brazil",
    estados: nEstados,
    fora: "outside the national top 20",
    mil: v => `${fmt(v / 1000)}k`,
    leg1: `<strong>Lap 1:</strong> by states, the ${nome(c0.model)} pulls away, with ${c0.ufs.length} signs, one for each state it leads. On the map, every state counts the same, whatever its size: in ${mesTxt}, ${E[menor].name}${menor === "RR" ? ", in the Amazon and Brazil's least populous state," : ""} registered ${fmt(E[menor].units)} cars; ${E[maior].name}, the most populous state, ${fmt(E[maior].units)}.`,
    leg2: `<strong>Lap 2:</strong> by cars registered nationwide, the ${nome(lider2.model)} takes the lead and the ${nome(c0.model)} drops to ${ordinal(c0.rank)}. The ${nome(lider2.model)} leads only ${nEstados(lider2.ufs.length)} (${lista(lider2.ufs)}), but it is in the top 20 of ${lider2.top20 === 27 ? "all 27 states" : lider2.top20 + " states"}: ${foraLider2}% of its registrations come from states it does not lead. The ${c0.ufs.length} states led by the ${nome(c0.model)} add up to ${pct(c0.share)} of the country's registrations.`,
    nota: `Passenger cars registered in ${mesTxt}, including direct and fleet sales. Source: Fenabrave (top 20 per state and nationwide).`,
    aria: `Race between the models that led at least one state in ${mesTxt}: number of states led, then cars registered in Brazil`,
    tabela: ["Model", "States led", "Cars registered in Brazil"],
    movel: `The ${nome(c0.model)} leads ${nEstados(c0.ufs.length)} but ranks ${ordinal(c0.rank)} in cars registered nationwide, where the ${nome(lider2.model)} leads. On the map every state counts the same: in ${mesTxt}, ${E[menor].name}${menor === "RR" ? ", in the Amazon and Brazil's least populous state," : ""} registered ${fmt(E[menor].units)} cars; ${E[maior].name}, the most populous, ${fmt(E[maior].units)}. The ${nome(lider2.model)} leads only ${nEstados(lider2.ufs.length)}, yet ${foraLider2}% of its registrations come from states it does not lead.`,
  } : {
    eixo1: "Uma placa por estado liderado",
    eixo2: "Carros emplacados no Brasil",
    estados: nEstados,
    fora: "fora do top 20 nacional",
    mil: v => `${fmt(v / 1000)} mil`,
    leg1: `<strong>Volta 1:</strong> em estados, o ${nome(c0.model)} dispara, com ${c0.ufs.length} placas, uma para cada estado que lidera. No mapa, cada estado conta igual, seja qual for o tamanho: em ${mesTxt}, ${E[menor].name} emplacou ${fmt(E[menor].units)} carros; ${E[maior].name}, o estado mais populoso, ${fmt(E[maior].units)}.`,
    leg2: `<strong>Volta 2:</strong> em carros emplacados no país, o ${nome(lider2.model)} passa à frente e o ${nome(c0.model)} cai para ${ordinal(c0.rank)}. O ${nome(lider2.model)} lidera só ${nEstados(lider2.ufs.length)} (${lista(lider2.ufs)}), mas está entre os 20 mais vendidos ${lider2.top20 === 27 ? "de todos os 27 estados" : "de " + lider2.top20 + " estados"}: ${foraLider2}% dos seus emplacamentos vêm de estados onde ele não lidera. Os ${c0.ufs.length} estados do ${nome(c0.model)} somam ${pct(c0.share)} dos emplacamentos do país.`,
    nota: `Automóveis emplacados em ${mesTxt}, incluindo vendas diretas e frotas. Fonte: Fenabrave (top 20 de cada estado e do Brasil).`,
    aria: `Corrida entre os modelos que lideraram pelo menos um estado em ${mesTxt}: estados liderados e depois carros emplacados no Brasil`,
    tabela: ["Modelo", "Estados liderados", "Emplacados no Brasil"],
    movel: `O ${nome(c0.model)} lidera ${nEstados(c0.ufs.length)}, mas fica em ${ordinal(c0.rank)} em carros emplacados no país, onde o ${nome(lider2.model)} lidera. No mapa, cada estado conta igual: em ${mesTxt}, ${E[menor].name} emplacou ${fmt(E[menor].units)} carros; ${E[maior].name}, o mais populoso, ${fmt(E[maior].units)}. O ${nome(lider2.model)} lidera só ${nEstados(lider2.ufs.length)}, mas ${foraLider2}% dos seus emplacamentos vêm de estados onde ele não lidera.`,
  };
  raiz.querySelectorAll("[data-mes]").forEach(e => (e.textContent = mesTxt));
  raiz.querySelector(".corrida-nota").textContent = T.nota;

  // ---- Static table (phones) ----
  const tab = raiz.querySelector(".corrida-movel");
  tab.innerHTML = `<thead><tr>${T.tabela.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>` +
    carros.map(c => `<tr><th scope="row">${nome(c.model)} <small>${montadora(c.maker)}</small></th><td>${c.ufs.length}</td>` +
      `<td>${c.units ? `${fmt(c.units)} <small>(${ordinal(c.rank)})</small>` : `<small>${T.fora}</small>`}</td></tr>`).join("") + "</tbody>";
  raiz.querySelector(".corrida-movel-legenda").textContent = T.movel;

  // ---- Race (desktop) ----
  const svg = raiz.querySelector("svg");
  const legenda = raiz.querySelector("figcaption");
  const NS = "http://www.w3.org/2000/svg";
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  svg.setAttribute("aria-label", T.aria);

  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, e) => a + (b - a) * e;
  let anim = null, seq = 0;
  function tween(dur, fn) {
    cancelAnimationFrame(anim);
    return new Promise(res => {
      if (reduzir) { fn(1); return res(); }
      const t0 = performance.now();
      const passo = agora => {
        const t = Math.min(1, (agora - t0) / dur);
        fn(t);
        if (t < 1) anim = requestAnimationFrame(passo); else res();
      };
      anim = requestAnimationFrame(passo);
    });
  }
  const espera = ms => new Promise(r => setTimeout(r, reduzir ? 0 : ms));
  const marca = v => raiz.querySelectorAll("[data-volta]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.volta === v)));

  // The race is drawn for a viewBox width W chosen when the dialog opens, so short, wide screens
  // get a longer track instead of a smaller one.
  const ALTURA = 40 + carros.length * (50 + 44 + 4);
  function montar(W) {
    svg.replaceChildren();
    const X0 = 205, X1 = W - 25, CARRO = 84;
    const TOPO = 40, PLACA = 50, ESTRADA = 44, RAIA = PLACA + ESTRADA + 4;
    const LARGADA = X0 + CARRO + 14;          // start line; cars wait with the front 6 units behind it
    const FRENTE0 = LARGADA - 6;
    const U = CARRO + 24;                      // one state = one car length (+ gap): 1 state puts the whole car past the line
    const H = TOPO + carros.length * RAIA;
    const NMAX = Math.max(...carros.map(c => c.ufs.length));
    const maxUn = Math.ceil(Math.max(...carros.map(c => c.units || 0)) / 2000) * 2000;

    // Lap 1: racing view (k = 1, camera follows the leader), then an overview scaled to fit.
    const CORRIDA = { k: 1, placa: 64 };
    const kG = (X1 - 40 - FRENTE0) / (NMAX * U);
    const GERAL = { k: kG, placa: Math.max(34, 64 * kG) };
    const frente1 = (p, z) => FRENTE0 + p * U * z.k;
    const chegada1 = z => frente1(NMAX, z) + 26;
    const frente2 = u => FRENTE0 + (u / maxUn) * (X1 - 10 - FRENTE0);

    const el = (tag, attrs, pai) => {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      (pai || svg).appendChild(e);
      return e;
    };
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const clip = el("clipPath", { id: "corrida-janela" }, el("defs", {}));
    el("rect", { x: X0, y: 0, width: W - X0, height: H }, clip);
    const mundo = el("g", {}, el("g", { "clip-path": "url(#corrida-janela)" }));
    const eixo = el("g", {}, mundo);
    const LARG_MUNDO = chegada1(CORRIDA) + 60;
    const rotulos = el("g", {});
    const xadrez = (x, yE, pai) => {
      for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++)
        el("rect", { x: x + k * 3, y: yE + r * (ESTRADA / 8), width: 3, height: ESTRADA / 8, fill: (r + k) % 2 ? "#fff" : "#111", opacity: 0.85 }, pai);
    };

    const raias = carros.map((c, i) => {
      const y = TOPO + i * RAIA, yE = y + PLACA;
      el("rect", { x: 0, y: yE + 2, width: 40, height: 40, rx: 5, fill: "#fff", stroke: "var(--borda)" }, rotulos);
      el("image", { href: `${BASE}logos/${c.maker}.webp`, x: 5, y: yE + 7, width: 30, height: 30 }, rotulos);
      el("text", { x: 50, y: yE + 20, class: "rotulo-modelo" }, rotulos).textContent = nome(c.model);
      el("text", { x: 50, y: yE + 39, class: "rotulo-marca" }, rotulos).textContent = montadora(c.maker);
      const g = el("g", {}, mundo);
      el("rect", { x: X0, y: yE, width: LARG_MUNDO - X0, height: ESTRADA, rx: 3, fill: "var(--asfalto)" }, g);
      el("line", { x1: X0 + 4, x2: LARG_MUNDO - 4, y1: yE + ESTRADA - 5, y2: yE + ESTRADA - 5, stroke: "var(--faixa)", "stroke-width": 1.5, "stroke-dasharray": "10 8" }, g);
      xadrez(LARGADA, yE, g);
      const fim = el("g", {}, g);
      xadrez(0, yE, fim);
      const placas = c.ufs.map((uf, k) => {
        const p = el("g", { class: "placa oculta" }, g);
        const img = el("image", { href: `${BASE}placa_curta.webp`, preserveAspectRatio: "none" }, p);
        const band = el("image", { href: `${BASE}bandeiras/${uf}.webp`, preserveAspectRatio: "xMidYMid slice" }, p);
        const txt = el("text", { "text-anchor": "middle", class: "sigla" }, p);
        txt.textContent = uf;
        return { el: p, img, band, txt, n: k + 1 };
      });
      // the thumbnails face left: mirrored so the cars drive to the right
      const carro = el("g", {}, g);
      el("ellipse", { cx: -CARRO / 2, cy: ESTRADA - 9, rx: CARRO * 0.46, ry: 3, fill: "#000", opacity: 0.35 }, carro);
      el("image", { href: `${BASE}carros/${c.image}.webp`, x: 0, y: 2, width: CARRO, height: ESTRADA - 8, transform: "scale(-1,1)", preserveAspectRatio: "xMidYMax meet" }, carro);
      const valor = el("text", { y: yE + ESTRADA / 2 + 4, class: "valor" }, g);
      return { c, y, yE, carro, placas, fim, valor };
    });
    const bandeira = el("image", { href: `${BASE}bandeira.webp`, y: TOPO + PLACA - 36, width: 28, height: 34 }, mundo);
    const tituloEixo = el("text", { x: 0, y: TOPO - 14, class: "eixo-titulo" }, rotulos);

    function desenhaEixo(volta) {
      eixo.replaceChildren();
      if (volta !== 2) return;
      for (let t = 0; t <= maxUn; t += 2000) {
        const x = frente2(t);
        el("line", { x1: x, x2: x, y1: TOPO - 8, y2: H - 6, class: "grade" }, eixo);
        el("text", { x, y: TOPO - 14, "text-anchor": "middle", class: "eixo" }, eixo).textContent = t ? T.mil(t) : "0";
      }
    }
    const texto = (r, volta) => volta === 1 ? T.estados(r.c.ufs.length) : (r.c.units ? fmt(r.c.units) : T.fora);

    function quadro({ volta, p, z, cam, t, final }) {
      mundo.setAttribute("transform", `translate(${-cam},0)`);
      const xFim = volta === 1 ? chegada1(z) : X1 - 6;
      bandeira.setAttribute("x", xFim + 2);
      tituloEixo.textContent = volta === 1 ? T.eixo1 : T.eixo2;
      raias.forEach((r, i) => {
        r.fim.setAttribute("transform", `translate(${xFim},0)`);
        const front = volta === 1 ? frente1(p[i], z) : frente2(p[i]);
        const kc = volta === 1 ? z.k : 1;
        const pulo = t > 0 && t < 1 ? Math.sin(t * 120 + r.y) * 0.8 : 0;
        r.carro.setAttribute("transform", `translate(${front},${r.yE + pulo + (ESTRADA - 6) * (1 - kc)}) scale(${kc})`);
        const SW = z.placa, SH = SW * 0.75, f = SW / 64;
        r.placas.forEach(pl => {
          const x = frente1(pl.n, z) - 8 - SW / 2, y = r.yE - SH + 1;
          pl.img.setAttribute("x", x); pl.img.setAttribute("y", y);
          pl.img.setAttribute("width", SW); pl.img.setAttribute("height", SH);
          pl.band.setAttribute("x", x + 6 * f); pl.band.setAttribute("y", y + 9 * f);
          pl.band.setAttribute("width", 22 * f); pl.band.setAttribute("height", 15 * f);
          pl.txt.setAttribute("x", x + 45 * f); pl.txt.setAttribute("y", y + 21 * f);
          pl.txt.setAttribute("font-size", 12 * f);
          pl.el.classList.toggle("oculta", volta !== 1 || p[i] < pl.n - 0.5);
        });
        // values always to the left of the car; if that would cross the start line, they end before it
        const v = r.valor;
        v.textContent = final ? texto(r, volta) : "";
        v.classList.toggle("fraco", volta === 2 && !r.c.units);
        v.classList.toggle("grande", volta === 2);
        v.setAttribute("y", r.yE + ESTRADA / 2 + (volta === 2 ? 7 : 4));
        const larg = v.textContent.length * (volta === 2 ? 13 : 7.4), traseira = front - CARRO * kc - 8;
        if (volta === 2 && !r.c.units) { v.setAttribute("x", LARGADA + 14); v.setAttribute("text-anchor", "start"); }
        else { v.setAttribute("x", traseira - larg > LARGADA + 14 ? traseira : LARGADA - 6); v.setAttribute("text-anchor", "end"); }
      });
    }

    const camPara = front => Math.max(0, front - (X0 + 0.62 * (W - X0)));
    // A lap the reader has already watched is shown finished, without running again ("Ver novamente" replays).
    const vista = { 1: false, 2: false };
    function pronta(v) {
      seq++; cancelAnimationFrame(anim); marca(v); desenhaEixo(v);
      const p = v === 1 ? carros.map(c => c.ufs.length) : carros.map(c => c.units || 0);
      quadro({ volta: v, p, z: GERAL, cam: 0, t: 1, final: true });
      legenda.innerHTML = v === 1 ? T.leg1 : T.leg2;
    }
    // "Ver novamente" replays only the lap on screen
    function repete() {
      const v = raiz.querySelector('[data-volta="2"]').getAttribute("aria-pressed") === "true" ? 2 : 1;
      const id = ++seq;
      (v === 1 ? volta1 : volta2)(id);
    }
    function escolhe(v) {
      if (vista[2] || vista[v]) return pronta(v);
      const id = ++seq;
      (v === 1 ? volta1 : volta2)(id);
    }
    async function volta1(id) {
      marca(1); desenhaEixo(1); legenda.innerHTML = vista[1] ? T.leg1 : "";   // a caption already read stays
      const fim = carros.map(c => c.ufs.length);
      // same speed for everyone: each car brakes softly at its own number of states
      const trava = (s, n) => (s <= n - 0.4 ? s : n - 0.4 * Math.exp(-(s - (n - 0.4)) / 0.4));
      await tween(9000, t => {
        const v = t < 0.1 ? 0.5 * (t / 0.1) * t : 0.05 + (t - 0.1);   // gentle start, then constant speed
        const p = fim.map(n => trava((NMAX + 1.2) * Math.min(1, v / 0.95), n));
        quadro({ volta: 1, p, z: CORRIDA, cam: camPara(Math.max(...p.map(x => frente1(x, CORRIDA)))), t });
      });
      if (id !== seq) return;
      const camFim = camPara(frente1(NMAX, CORRIDA));
      quadro({ volta: 1, p: fim, z: CORRIDA, cam: camFim, t: 1 });
      await espera(900); if (id !== seq) return;
      await tween(1400, t => {
        const e = ease(t);
        quadro({ volta: 1, p: fim, z: { k: lerp(1, GERAL.k, e), placa: lerp(CORRIDA.placa, GERAL.placa, e) }, cam: lerp(camFim, 0, e), t: 1, final: t === 1 });
      });
      if (id === seq) { legenda.innerHTML = T.leg1; vista[1] = true; }
    }
    async function volta2(id) {
      marca(2); desenhaEixo(2); legenda.innerHTML = vista[2] ? T.leg2 : "";
      const fim = carros.map(c => c.units || 0);
      await tween(4500, t => quadro({ volta: 2, p: fim.map(u => u * ease(t)), z: GERAL, cam: 0, t, final: t === 1 }));
      if (id === seq) { legenda.innerHTML = T.leg2; vista[1] = vista[2] = true; }
    }
    async function completa() {
      const id = ++seq;
        await volta1(id);
      // 15 s to read the intro and the lap 1 caption before lap 2 starts (Lucas);
      // meanwhile the lap 2 button pulses, so the reader can also jump ahead
      const leitura = 15000;
      raiz.querySelector('[data-volta="2"]').classList.add("proxima");
      await espera(leitura);
      raiz.querySelector('[data-volta="2"]').classList.remove("proxima");
      if (id !== seq) return;
      await volta2(id);
    }
    const parado = () => { vista[1] = vista[2] = false; seq++; cancelAnimationFrame(anim); desenhaEixo(1); legenda.innerHTML = ""; marca(1);
      quadro({ volta: 1, p: carros.map(() => 0), z: CORRIDA, cam: 0, t: 0 }); };

    parado();
    return { escolhe, repete, completa, parado };
  }
  let atual = montar(1000), larguraAtual = 1000;
  const semPulso = () => raiz.querySelector('[data-volta="2"]').classList.remove("proxima");
  raiz.querySelectorAll("[data-volta]").forEach(b => b.addEventListener("click", () => {
    semPulso();
    atual.escolhe(+b.dataset.volta);
  }));
  raiz.querySelector(".de-novo").addEventListener("click", () => { semPulso(); atual.repete(); });

  // Opens from the button next to the cover map, in a dialog over the page; the race starts on open
  // (on phones the figure is hidden and the dialog shows the table instead).
  const dialogo = document.getElementById("corrida-dialogo");
  let abrir = document.querySelector(".corrida-abrir");
  // two openers: the button under the cover map and the header link
  const abreCorrida = function () {
    abrir = this;
    dialogo.showModal();
    if (svg.getBoundingClientRect().width === 0) return;          // phones: table only
    const fig = raiz.querySelector(".corrida-figura");
    const altDisp = innerHeight * 0.98 - (svg.getBoundingClientRect().top - dialogo.getBoundingClientRect().top) - 90;
    const escala = Math.min(fig.clientWidth / 1000, altDisp / ALTURA);
    const W = Math.round(Math.min(1800, Math.max(1000, fig.clientWidth / escala)));
    if (Math.abs(W - larguraAtual) > 20) { seq++; cancelAnimationFrame(anim); atual = montar(W); larguraAtual = W; }
    atual.completa();
  };
  document.querySelectorAll(".corrida-abrir, .corrida-abrir-topo").forEach(b => b.addEventListener("click", abreCorrida));
  raiz.querySelector(".corrida-fechar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", e => { if (e.target === dialogo) dialogo.close(); });   // click on the backdrop
  dialogo.addEventListener("close", () => { semPulso(); atual.parado(); abrir.focus(); });
})();
