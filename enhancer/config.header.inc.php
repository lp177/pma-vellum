<?php
// phpMyAdmin custom header (copy to its root folder): loads the Vellum enhancer, which does nothing under another theme.
?>
<script>
if (document.querySelector('link[rel=stylesheet][href*="/vellum/css/theme"]')) {
  try { const s = localStorage.getItem('pv-scheme'); if (s) document.documentElement.dataset.theme = s } catch (e) {}
}
</script>
<script type="module" src="themes/vellum/js/vellum-pma.js"></script>
