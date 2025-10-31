// Простой скрипт для создания иконок (требует Node.js с canvas)
// Альтернатива: используйте generate-icons.html в браузере

const fs = require('fs');
const path = require('path');

// Создаем простые SVG иконки как placeholder
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const iconsDir = path.join(__dirname, 'icons');

if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
}

// SVG шаблон для иконки
const createSVGIcon = (size) => `
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#8b5cf6;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#grad)" rx="${size * 0.15}"/>
  <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="${size * 0.4}" font-weight="bold" fill="white" text-anchor="middle" dominant-baseline="middle">✓</text>
</svg>
`;

console.log('Создание SVG иконок...');
sizes.forEach(size => {
    const svg = createSVGIcon(size);
    const svgPath = path.join(iconsDir, `icon-${size}x${size}.svg`);
    fs.writeFileSync(svgPath, svg);
    console.log(`Создана: icon-${size}x${size}.svg`);
});

console.log('\nДля использования в PWA нужно конвертировать SVG в PNG.');
console.log('Используйте generate-icons.html в браузере для создания PNG иконок.');
console.log('Или используйте онлайн конвертер SVG->PNG.');

