import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

import { extractTrackingFromPage } from '../src/extract.js';

const ETA_BLOCK = `<div class="border-b border-gray-300 py-4">
    <span class="block text-pxblue font-medium">Fecha de entrega estimada</span>
    <span class="font-medium text-xl"> 09 de Octubre del 2026</span>
  </div>`;

const pageHtml = (etaBlock) => `<!doctype html><html lang="es"><body>
<div class="bg-white text-pxtx"><div class="w-4/5 mx-auto py-6">
  <h1 class="font-bold text-2xl text-pxblue">Rastrea tu envío</h1>
  <div class="border-b border-gray-300 py-4 lg:flex">
    <div class="lg:w-1/4"><span class="block text-pxblue font-medium">Rastreo</span><span class="font-medium text-xl">111253951108</span></div>
    <div class="mt-2 lg:w-1/4 lg:mt-0"><span class="block text-pxblue font-medium">Guía</span><span class="font-medium text-xl">GDL02WE9026919</span></div>
  </div>
  ${etaBlock}
  <div class="border-b border-gray-300 py-4"><p class="text-pxblue font-medium">Estatus</p>
    <div class="py-4 flex flex-wrap relative">
      <div class="TrackingStatus relative w-full flex"><div class="TrackingStatusCircle"><span></span></div><div class="font-medium"><span>Mercancía documentada</span></div></div>
      <div class="TrackingStatus relative w-full flex TrackingStatusActive"><div class="TrackingStatusCircle"><span></span></div><div class="font-medium"><span>En tránsito</span></div></div>
      <div class="TrackingStatus relative w-full flex TrackingStatusActive"><div class="TrackingStatusCircle"><span></span></div><div class="font-medium"><span>En sucursal de destino</span></div></div>
      <div class="TrackingStatus relative w-full flex TrackingStatusInActive"><div class="TrackingStatusCircle"><span></span></div><div class="font-medium"><span>Entrega a Domicilio</span></div></div>
      <div class="TrackingStatus relative w-full flex TrackingStatusInActive"><div class="TrackingStatusCircle"><span></span></div><div class="font-medium"><span>Entregado</span></div></div>
    </div>
  </div>
</div></div></body></html>`;

let browser;

before(async () => {
    browser = await chromium.launch();
});

after(async () => {
    await browser.close();
});

test('captures the estimated delivery date rendered as its own label and value', async () => {
    const page = await browser.newPage();
    await page.setContent(pageHtml(ETA_BLOCK));
    const data = await page.evaluate(extractTrackingFromPage);
    assert.equal(data.guide, 'GDL02WE9026919');
    assert.equal(data.estimatedDeliveryDate, '09 de Octubre del 2026');
    assert.equal(data.status, 'En sucursal de destino');
    assert.equal(data.statusStep, 3);
    await page.close();
});

test('leaves the estimated delivery date empty when the page does not render it', async () => {
    const page = await browser.newPage();
    await page.setContent(pageHtml(''));
    const data = await page.evaluate(extractTrackingFromPage);
    assert.equal(data.estimatedDeliveryDate, '');
    await page.close();
});
