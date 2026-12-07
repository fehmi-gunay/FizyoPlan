// Runs before the first paint (loaded from index.html) so there is no flash from light to dark.
// Keeps the rules of web/src/lib/theme.ts; this is a plain script because the Content-Security-Policy
// blocks inline scripts.
(function () {
  var theme = 'system';
  var text = '100';
  try {
    var storedTheme = window.localStorage.getItem('fizyoplan.theme');
    if (storedTheme === 'system' || storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'hc') {
      theme = storedTheme;
    }
    var storedText = window.localStorage.getItem('fizyoplan.text');
    if (storedText === '100' || storedText === '115' || storedText === '130') {
      text = storedText;
    }
  } catch (error) {
    // Storage is blocked: use the defaults
  }
  if (theme === 'system') {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-text', text);
})();
