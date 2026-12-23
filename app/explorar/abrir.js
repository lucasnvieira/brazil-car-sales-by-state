// Opens the state panel in a dialog over the report. Its styles, numbers and pictures load on the first opening only.
// Opening it changes the address to explorar/ (en/explore/ in English) and the browser's Back button closes it. A visit
// straight to that address gets its index.html, which sends the reader here with #explorar; the address is then cleaned.
// Older links, such as #explorar-MG-2026-11-ranking, still open the panel on that state and month.
(function () {
  const dialogo = document.getElementById("explorar-dialogo");
  // Absolute addresses, because the relative ones would be read from explorar/ once the address changes.
  const relatorio = location.pathname + location.search;
  const base = new URL(dialogo.dataset.base, location.href).href;
  const painel = new URL(document.querySelector(".explorar-abrir").getAttribute("href"), location.href).pathname;
  const naHora = () => location.pathname === painel || /^#explor(ar|e)(-|$)/.test(location.hash);
  const limpa = () => { try { history.replaceState(history.state, "", painel); } catch (e) { /* the frame may refuse it */ } };
  let carregado = null, empurrado = false, botao = null;

  const css = () => new Promise((ok, erro) => {
    const l = Object.assign(document.createElement("link"), { rel: "stylesheet", href: `${base}painel.css`, onload: ok, onerror: erro });
    document.head.append(l);
  });
  const js = () => new Promise((ok, erro) => {
    const s = Object.assign(document.createElement("script"), { src: `${base}painel.js`, onload: ok, onerror: erro });
    document.body.append(s);
  });

  async function abre() {
    if (dialogo.open) return;
    dialogo.showModal();
    document.documentElement.style.overflow = "hidden";   // the report must not scroll behind the panel
    try {
      await (carregado ||= Promise.all([css(), js()]).then(() => window.montaExplorar(dialogo.querySelector(".explorar"), base)));
      window.leExplorar();   // reads the state and month of an older link before the address is cleaned
    } catch (e) {
      carregado = null;
      dialogo.querySelector(".explorar").textContent = dialogo.dataset.erro;
    }
    if (dialogo.open) limpa();
  }
  function fechou() {
    document.documentElement.style.overflow = "";
    window.paraExplorar?.();
    if (naHora()) {
      try {
        if (empurrado) history.back();
        else history.replaceState(null, "", relatorio);
      } catch (e) { /* the frame may refuse it */ }
    }
    empurrado = false;
    botao?.focus({ preventScroll: true });
  }

  document.querySelectorAll(".explorar-abrir").forEach((a) => a.addEventListener("click", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;   // the reader asked for another tab
    ev.preventDefault();
    botao = a;
    try { history.pushState(null, "", painel); empurrado = true; } catch (e) { /* opens anyway */ }
    abre();
  }));
  dialogo.querySelector(".explorar-fechar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (ev) => { if (ev.target === dialogo) dialogo.close(); });   // click on the backdrop
  dialogo.addEventListener("close", fechou);
  addEventListener("popstate", () => { if (naHora()) abre(); else if (dialogo.open) dialogo.close(); });
  if (naHora()) abre();
})();
