// Anti-flash de tema (VK-005). Script clássico e SÍNCRONO, carregado na região
// head:theme, antes dos CSS: sem defer, async nem type="module".
// Define data-theme e color-scheme no <html> antes da primeira pintura.
// A mesma regra está em resolveTheme() de theme.js; o teste unitário
// tests/unit/theme.test.mjs confere que os dois concordam em todos os casos.
(function () {
  var theme = null;
  try {
    theme = window.localStorage.getItem('velocikart-theme');
  } catch (error) {
    theme = null; // armazenamento bloqueado: segue o sistema, sem erro no console
  }
  if (theme !== 'dark' && theme !== 'light') {
    var prefersDark = false;
    try {
      prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (error) {
      prefersDark = false;
    }
    theme = prefersDark ? 'dark' : 'light';
  }
  var root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;
})();
