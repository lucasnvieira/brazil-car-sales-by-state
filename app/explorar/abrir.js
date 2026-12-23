// Opens the state panel in a dialog over the report. Its styles, numbers and pictures load on the first opening only.
// The address (#explorar, or #explorar-MG-2026-11-ranking; #explore in English) opens it directly, and the browser's Back button closes it.
(function () {
  const dialogo = document.getElementById("explorar-dialogo");
  const base = dialogo.dataset.base;
  const ancora = document.documentElement.lang.startsWith("en") ? "#explore" : "#explorar";
  const naHora = () => /^#explor(ar|e)(-|$)/.test(location.hash);   // both words work on both pages, so old links stay valid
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
      window.leExplorar();
    } catch (e) {
      carregado = null;
      dialogo.querySelector(".explorar").textContent = dialogo.dataset.erro;
    }
  }
  function fechou() {
    document.documentElement.style.overflow = "";
    window.paraExplorar?.();
    if (naHora()) {
      try {
        if (empurrado) history.back();
        else history.replaceState(null, "", location.pathname + location.search);
      } catch (e) { /* the frame may refuse it */ }
    }
    empurrado = false;
    botao?.focus({ preventScroll: true });
  }

  document.querySelectorAll(".explorar-abrir").forEach((a) => a.addEventListener("click", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;   // the reader asked for another tab
    ev.preventDefault();
    botao = a;
    try { history.pushState(null, "", ancora); empurrado = true; } catch (e) { /* opens anyway */ }
    abre();
  }));
  dialogo.querySelector(".explorar-fechar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (ev) => { if (ev.target === dialogo) dialogo.close(); });   // click on the backdrop
  dialogo.addEventListener("close", fechou);
  addEventListener("popstate", () => { if (naHora()) abre(); else if (dialogo.open) dialogo.close(); });
  if (naHora()) abre();
})();
