const assert = require('node:assert/strict');
const { mkdir, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require('playwright');

const base = process.env.DASHBOARD_URL || 'http://127.0.0.1:5173/';
const salida = process.env.DASHBOARD_CAPTURAS || 'ejecuciones/tarea61';
const pantallas = [['1920', 1920, 1080], ['1366', 1366, 768], ['1280', 1280, 720], ['tableta', 820, 1180], ['movil', 390, 844]];

async function tomar(page, nombre) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter((img) => img.loading !== 'lazy').map((img) => img.decode()));
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: join(salida, `${nombre}.png`), animations: 'disabled' });
}

async function abrir(page, vista, titulo) {
  await page.goto(`${base}#${vista}`);
  await page.getByRole('heading', { name: titulo, exact: true }).waitFor();
}

async function sinDesborde(page, nombre) {
  const medidas = await page.evaluate(() => ({ viewport: window.innerWidth, documento: document.documentElement.scrollWidth }));
  assert.ok(medidas.documento <= medidas.viewport + 1, `${nombre}: ${JSON.stringify(medidas)}`);
}

async function main() {
  await mkdir(salida, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const externos = [], errores = [], tiempos = {};
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (['127.0.0.1', 'localhost'].includes(url.hostname)) return route.continue();
      externos.push(url.href);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror', (error) => errores.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errores.push(message.text()); });

    for (const [nombre, width, height] of pantallas) {
      await page.setViewportSize({ width, height });
      await page.goto(`${base}#resumen`);
      await page.locator('.home-metrics').waitFor();
      await sinDesborde(page, `Panorama ${nombre}`);
      await tomar(page, `despues-${nombre}`);
      const inicio = performance.now();
      await abrir(page, 'inteligencia-territorial', 'Inteligencia territorial');
      await page.locator('.intel-ranking li').first().waitFor();
      tiempos[nombre] = Math.round(performance.now() - inicio);
      await sinDesborde(page, `Inteligencia ${nombre}`);
      await tomar(page, `inteligencia-${nombre}`);
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    assert.match(await page.locator('.intel-score').innerText(), /680[.,\s]?504/);
    const ordenar = page.getByLabel('Ordenar por');
    await ordenar.selectOption('personas_sin');
    const provincia = page.locator('.intel-control select').nth(1);
    const area = page.locator('.intel-control select').nth(2);
    await provincia.selectOption('201');
    await area.selectOption('rural');
    await page.waitForFunction(() => [...document.querySelectorAll('.intel-ranking li')].every((el) => el.dataset.codigo.startsWith('201')) && document.querySelectorAll('.intel-ranking li').length > 0);
    assert.equal(await ordenar.inputValue(), 'personas_sin');
    await area.selectOption('ambas');
    await provincia.selectOption('');
    await page.getByRole('button', { name: 'Mapa', exact: true }).click();
    const mapa = page.getByRole('group', { name: /Mapa referencial/ });
    await mapa.locator('path').first().waitFor();
    assert.equal(await mapa.locator('path').count(), 87);
    await mapa.getByRole('button', { name: /^El Alto:/ }).press('Enter');
    assert.equal(await page.locator('#nombre-territorio').textContent(), 'El Alto');
    await page.locator('.intel-visual').first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(salida, 'mapa.png'), animations: 'disabled' });
    await page.getByText('Estimación y ruta del árbol municipal', { exact: true }).click();
    await page.getByText(/Variante B · muestra de/).waitFor();
    await page.getByRole('link', { name: /Simular intervención en este territorio/ }).click();
    await page.getByRole('heading', { name: 'Una meta, varias distribuciones' }).waitFor();
    assert.equal(await page.locator('.scenario-filters select').nth(1).inputValue(), '20105');
    assert.equal(await page.getByLabel('Área elegible').inputValue(), 'ambas');
    assert.equal(await page.getByRole('checkbox', { name: 'Más residentes' }).isChecked(), true);
    await page.getByLabel('Nuevas conexiones', { exact: true }).fill('60');
    await page.locator('.scenario-chart p', { hasText: /^60 nuevas conexiones/ }).waitFor();
    await page.getByRole('button', { name: 'Porcentaje', exact: true }).click();
    await page.getByRole('slider', { name: 'Ajustar porcentaje' }).focus();
    await page.keyboard.press('Home');
    await page.locator('.scenario-chart p', { hasText: /^0 nuevas conexiones/ }).waitFor();
    await page.getByLabel('Área elegible').selectOption('urbana');
    assert.equal(await page.getByRole('checkbox', { name: 'Área rural' }).isEnabled(), false);
    await page.getByLabel('Meta de mejora (pp)').fill('10');
    await page.getByText(/Meta de 10(?:,00)? pp/).waitFor();
    await page.getByRole('button', { name: 'Asignación manual' }).click();
    await page.getByRole('button', { name: /Simular impacto|Calcular escenario/ }).waitFor();
    await abrir(page, 'resumen', 'Conectividad digital en La Paz');
    await abrir(page, 'simulacion-impacto', 'Simulación de impacto');
    await page.getByRole('heading', { name: 'Una meta, varias distribuciones' }).waitFor();
    await page.getByRole('button', { name: 'Brecha', exact: true }).click();
    await page.locator('.scenario-chart').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(salida, 'escenarios.png'), animations: 'disabled' });
    await page.getByText('Mapa del cambio municipal', { exact: true }).click();
    await page.getByRole('group', { name: /Mapa referencial\. Cambio hipotético/ }).locator('path').first().waitFor();

    await abrir(page, 'potencial-inclusion', 'Potencial de inclusión digital');
    await page.locator('.recharts-scatter-symbol').first().waitFor();
    assert.equal(await page.locator('.recharts-scatter-symbol').count(), 87);
    assert.ok(await page.locator('.intel-stack i').count() >= 6);
    assert.deepEqual(await page.locator('.intel-references img').evaluateAll(async (imgs) => Promise.all(imgs.map(async (img) => {
      img.loading = 'eager'; await img.decode(); return img.naturalWidth > 0;
    }))), [true, true]);
    await page.locator('.intel-visual').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(salida, 'equipamiento.png'), animations: 'disabled' });
    await page.getByRole('button', { name: 'Activar tema oscuro' }).click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    await page.reload();
    await page.locator('.recharts-scatter-symbol').first().waitFor();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    assert.equal(await page.evaluate(() => localStorage.getItem('rocky-tema')), 'dark');
    const estilos = await page.locator('.intel-visual').evaluate((card) => {
      const css = getComputedStyle(card);
      const fuentes = [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
      return { color: css.color, fondo: css.backgroundColor, fuentes, duracion: css.transitionDuration };
    });
    assert.equal(estilos.color, 'rgb(243, 239, 255)');
    assert.equal(estilos.fondo, 'rgb(33, 29, 44)');
    assert.ok(estilos.fuentes.some((font) => font.includes('Manrope')) && estilos.fuentes.some((font) => font.includes('Plus Jakarta Sans')));
    assert.ok(estilos.duracion.split(',').every((t) => Number.parseFloat(t) < .01));
    await page.locator('.intel-visual').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(salida, 'tema-oscuro.png'), animations: 'disabled' });
    await page.getByRole('button', { name: 'Modo presentación' }).click();
    await page.getByLabel('Saltar a un módulo').selectOption('simulador-conectividad');
    await page.getByRole('heading', { name: 'Simulador de conectividad' }).waitFor();
    await page.getByRole('button', { name: 'Rural · con celular' }).click();
    await page.getByRole('button', { name: 'Estimar conectividad' }).click();
    await page.getByRole('heading', { name: 'Estimaciones de los modelos' }).waitFor();
    await page.getByText('Los modelos discrepan').waitFor();
    assert.match(await page.locator('.dwelling-probability').last().innerText(), /63[,.]63/);
    await page.getByRole('button', { name: /Común.*50/ }).click();
    await page.getByText('Los modelos coinciden').waitFor();
    await page.locator('.dwelling-route summary').first().click();
    await page.getByText(/Condición que sigue el caso:/).first().waitFor();
    await page.getByRole('heading', { name: 'Cómo se forma el logit' }).waitFor();
    await page.getByRole('button', { name: 'Activar tema claro' }).click();
    await page.locator('.dwelling-result').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(salida, 'simulador.png'), animations: 'disabled' });
    await page.getByRole('button', { name: 'Guardar para comparar' }).click();
    await page.getByRole('button', { name: 'Urbana · con dispositivos' }).click();
    await page.getByRole('button', { name: 'Estimar conectividad' }).click();
    await page.getByRole('region', { name: 'Comparación de casos' }).waitFor();
    await page.getByRole('button', { name: 'Reiniciar', exact: true }).click();
    assert.equal(await page.getByRole('progressbar', { name: 'Preguntas respondidas' }).getAttribute('value'), '0');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Modo presentación' }).click();
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await page.getByRole('button', { name: 'Cerrar menú' }).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Abrir menú' }).waitFor();
    await sinDesborde(page, 'Simulador móvil');
    await abrir(page, 'simulacion-impacto', 'Simulación de impacto');
    await page.getByRole('heading', { name: 'Una meta, varias distribuciones' }).waitFor();
    await sinDesborde(page, 'Comparador móvil');
    assert.deepEqual(externos, [], 'Dependencias externas con red bloqueada');
    assert.deepEqual(errores, [], 'Errores del navegador');
    await writeFile(join(salida, 'tiempos-ranking-ms.json'), JSON.stringify(tiempos, null, 2) + '\n');
    console.log('5 tamaños, mapa y filtros, ficha y transferencia, estrategias y meta, temas, presentación, simulador y red externa bloqueada: correctos.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
