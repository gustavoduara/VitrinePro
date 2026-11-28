import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const site = JSON.parse(readFileSync(resolve(root, 'content/site.json'), 'utf-8'));

mkdirSync(resolve(root, 'src'), { recursive: true });
writeFileSync(
  resolve(root, 'src/catalog.json'),
  JSON.stringify(site, null, 2),
  'utf-8'
);

const modelsDataAttr = JSON.stringify(site.models);

const pinsHTML = site.models
  .map(
    (m, i) => `
        <div class="runway-model" data-index="${i}" data-look-id="${m.id}">
          <img src="${m.image}" alt="${m.name}" loading="${i < 2 ? 'eager' : 'lazy'}" draggable="false">
          ${m.pieces
            .map(
              (p, pi) =>
                `<button class="pin" data-piece="${pi}" style="left:${p.pin[0] * 100}%;top:${p.pin[1] * 100}%"><span>${pi + 1}</span></button>`
            )
            .join('\n          ')}
        </div>`
  )
  .join('\n');

const dotsHTML = site.models
  .map((_, i) => `<button class="runway-dot${i === 0 ? ' active' : ''}" data-index="${i}"></button>`)
  .join('\n        ');

const marqueeItems = [
  `Frete grátis para Lages`,
  `Troca garantida em 30 dias`,
  `Nike · Jordan · Adidas · Vans · Puma · Crocs`,
  `A maior rede de streetwear de Lages`,
];
const marqueeHTML = [...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems]
  .map(t => `<span>${t}</span>`)
  .join('\n      ');

const template = readFileSync(resolve(root, 'src/template.html'), 'utf-8');

const html = template
  .replaceAll('{{BRAND}}', site.brand)
  .replaceAll('{{TAGLINE}}', site.tagline)
  .replaceAll('{{LOGO}}', site.logo || '')
  .replace('{{NAV_LINKS}}', site.nav.map(n => `<a href="#">${n}</a>`).join('\n      '))
  .replace('{{MARQUEE_ITEMS}}', marqueeHTML)
  .replace('{{MODELS_DATA}}', modelsDataAttr)
  .replace('{{MODELS_HTML}}', pinsHTML)
  .replace('{{DOTS_HTML}}', dotsHTML)
  .replace('{{YEAR}}', new Date().getFullYear().toString());

writeFileSync(resolve(root, 'index.html'), html, 'utf-8');

console.log(`Built index.html with ${site.models.length} models.`);
console.log(`Wrote src/catalog.json`);
