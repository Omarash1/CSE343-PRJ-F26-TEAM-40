// Pictures for the demo image posts, drawn with SVG shapes (nothing is downloaded).
// Each one is 1200 x 800. seedDemo.js saves them in the Image collection.

const W = 1200;
const H = 800;

function svg(defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
}

const grad = (id, a, b, vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

// small random-looking stars, the same every time
function stars(count, maxY) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = (i * 397) % W;
    const y = (i * 211) % maxY;
    const r = (i % 3) * 0.6 + 0.8;
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.4 + (i % 5) * 0.12}"/>`;
  }
  return out;
}

const images = {
  pyramids: svg(
    grad("sky", "#2b1055", "#ff8a3d") + grad("sand", "#e0a458", "#b8732f") + grad("lit", "#f6c177", "#d98f3e"),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>
     <circle cx="900" cy="430" r="90" fill="#ffd27a" opacity="0.9"/>
     <polygon points="150,600 420,230 690,600" fill="#9a5a2a"/>
     <polygon points="420,230 690,600 470,600" fill="url(#lit)"/>
     <polygon points="560,600 760,330 960,600" fill="#8a4f24"/>
     <polygon points="760,330 960,600 800,600" fill="#e8a95c"/>
     <polygon points="900,600 1010,450 1120,600" fill="#7c4620"/>
     <polygon points="1010,450 1120,600 1040,600" fill="#dc9a50"/>
     <path d="M0 600 Q300 570 600 600 T1200 590 V800 H0Z" fill="url(#sand)"/>
     <path d="M0 680 Q400 650 800 690 T1200 670 V800 H0Z" fill="#c98a45" opacity="0.7"/>`
  ),

  nile: svg(
    grad("sky", "#0f2a4a", "#f39c6b") + grad("water", "#1d4e6e", "#0b2238"),
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>
     <circle cx="600" cy="420" r="70" fill="#ffcf8a" opacity="0.85"/>
     <g fill="#14213d">
       <rect x="40" y="300" width="60" height="180"/><rect x="110" y="250" width="45" height="230"/>
       <rect x="170" y="330" width="80" height="150"/><rect x="900" y="270" width="55" height="210"/>
       <rect x="965" y="210" width="40" height="270"/><rect x="975" y="170" width="20" height="40"/>
       <rect x="1020" y="320" width="90" height="160"/><rect x="1120" y="290" width="60" height="190"/>
     </g>
     <rect y="480" width="${W}" height="320" fill="url(#water)"/>
     <g stroke="#ffcf8a" stroke-width="4" opacity="0.6"><line x1="540" y1="520" x2="660" y2="520"/><line x1="560" y1="560" x2="640" y2="560"/><line x1="575" y1="600" x2="625" y2="600"/></g>
     <path d="M330 610 h170 l-25 35 h-120z" fill="#3b2a1a"/>
     <line x1="415" y1="610" x2="415" y2="430" stroke="#3b2a1a" stroke-width="6"/>
     <path d="M418 440 L505 600 L418 600Z" fill="#f2e8d5"/>`
  ),

  code: svg(
    grad("bg", "#1e1e2e", "#11111b"),
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>
     <rect x="120" y="110" width="960" height="580" rx="18" fill="#181825" stroke="#313244" stroke-width="3"/>
     <rect x="120" y="110" width="960" height="54" rx="18" fill="#313244"/>
     <circle cx="160" cy="137" r="10" fill="#f38ba8"/><circle cx="192" cy="137" r="10" fill="#f9e2af"/><circle cx="224" cy="137" r="10" fill="#a6e3a1"/>
     <g font-family="Consolas, monospace" font-size="30">
       <text x="170" y="230" fill="#cba6f7">useEffect<tspan fill="#cdd6f4">(() =&gt; {</tspan></text>
       <text x="210" y="285" fill="#89b4fa">const <tspan fill="#cdd6f4">timer = </tspan><tspan fill="#f9e2af">setInterval</tspan><tspan fill="#cdd6f4">(tick, </tspan><tspan fill="#fab387">1000</tspan><tspan fill="#cdd6f4">);</tspan></text>
       <text x="210" y="340" fill="#6c7086">// the cleanup runs when the component is removed</text>
       <text x="210" y="395" fill="#cba6f7">return <tspan fill="#cdd6f4">() =&gt; </tspan><tspan fill="#f9e2af">clearInterval</tspan><tspan fill="#cdd6f4">(timer);</tspan></text>
       <text x="170" y="450" fill="#cdd6f4">}, []);</text>
     </g>
     <rect x="170" y="520" width="420" height="60" rx="30" fill="#a6e3a1" opacity="0.15"/>
     <text x="200" y="560" font-family="Arial, sans-serif" font-size="28" fill="#a6e3a1">✓ no more memory leak</text>`
  ),

  pitch: svg(
    grad("grass", "#2f9e44", "#237a35"),
    `<rect width="${W}" height="${H}" fill="url(#grass)"/>
     <g fill="#ffffff" opacity="0.06">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${i * 200}" width="100" height="${H}"/>`).join("")}</g>
     <g fill="none" stroke="#fff" stroke-width="6" opacity="0.9">
       <rect x="80" y="70" width="1040" height="660"/>
       <line x1="600" y1="70" x2="600" y2="730"/>
       <circle cx="600" cy="400" r="95"/>
       <rect x="80" y="250" width="150" height="300"/><rect x="970" y="250" width="150" height="300"/>
     </g>
     <g font-family="Arial, sans-serif" font-size="30" font-weight="bold" text-anchor="middle">
       ${[[170, 400, "GK"], [360, 260, "D"], [360, 540, "D"], [520, 400, "M"], [700, 400, "F"]]
         .map(([x, y, t]) => `<circle cx="${x}" cy="${y}" r="38" fill="#ff4500" stroke="#fff" stroke-width="4"/><text x="${x}" y="${y + 11}" fill="#fff">${t}</text>`)
         .join("")}
     </g>
     <path d="M545 400 Q620 330 690 395" fill="none" stroke="#ffd43b" stroke-width="6" stroke-dasharray="14 10"/>
     <circle cx="740" cy="420" r="16" fill="#fff" stroke="#222" stroke-width="3"/>`
  ),

  bowl: svg(
    grad("bg", "#ffe8cc", "#ffc078") + grad("bowl", "#e8590c", "#a63c06"),
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>
     <ellipse cx="600" cy="640" rx="380" ry="50" fill="#000" opacity="0.12"/>
     <path d="M250 420 Q600 450 950 420 Q930 640 600 650 Q270 640 250 420Z" fill="url(#bowl)"/>
     <ellipse cx="600" cy="420" rx="350" ry="70" fill="#f4e3c3"/>
     <ellipse cx="600" cy="410" rx="320" ry="55" fill="#c2410c"/>
     <g fill="#f8e5b5">${[[430, 400], [480, 390], [530, 410], [670, 395], [720, 410], [770, 398], [600, 385]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="7" transform="rotate(${x % 50} ${x} ${y})"/>`).join("")}</g>
     <g fill="#7c2d12">${[[460, 380], [520, 372], [560, 395], [640, 375], [700, 380], [740, 392], [610, 400], [500, 405]].map(([x, y]) => `<path d="M${x} ${y} q12 -14 26 0" stroke="#7c2d12" stroke-width="7" fill="none" stroke-linecap="round"/>`).join("")}</g>
     <g fill="#f08c00">${[[580, 360], [610, 352], [640, 362], [560, 372]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10"/>`).join("")}</g>
     <path d="M520 230 q-20 -40 10 -70" stroke="#fff" stroke-width="8" fill="none" opacity="0.6" stroke-linecap="round"/>
     <path d="M600 220 q-20 -40 10 -70" stroke="#fff" stroke-width="8" fill="none" opacity="0.6" stroke-linecap="round"/>
     <path d="M680 230 q-20 -40 10 -70" stroke="#fff" stroke-width="8" fill="none" opacity="0.6" stroke-linecap="round"/>`
  ),

  controller: svg(
    grad("bg", "#5f3dc4", "#1c1440"),
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>
     <ellipse cx="600" cy="630" rx="360" ry="40" fill="#000" opacity="0.3"/>
     <path d="M330 330 Q600 290 870 330 Q990 350 1010 500 Q1025 620 930 630 Q860 635 800 540 L400 540 Q340 635 270 630 Q175 620 190 500 Q210 350 330 330Z" fill="#212529"/>
     <path d="M330 330 Q600 290 870 330 Q960 345 990 430 Q600 380 210 430 Q240 345 330 330Z" fill="#343a40"/>
     <g fill="#495057"><rect x="335" y="410" width="30" height="100" rx="6"/><rect x="300" y="445" width="100" height="30" rx="6"/></g>
     <circle cx="820" cy="420" r="24" fill="#40c057"/><circle cx="870" cy="465" r="24" fill="#fa5252"/>
     <circle cx="770" cy="465" r="24" fill="#228be6"/><circle cx="820" cy="510" r="24" fill="#fab005"/>
     <circle cx="500" cy="520" r="44" fill="#343a40"/><circle cx="700" cy="520" r="44" fill="#343a40"/>
     <circle cx="500" cy="520" r="30" fill="#495057"/><circle cx="700" cy="520" r="30" fill="#495057"/>
     <g fill="#fff" opacity="0.8"><path d="M300 200 l10 -24 l10 24 l24 10 l-24 10 l-10 24 l-10 -24 l-24 -10z"/><path d="M930 180 l7 -16 l7 16 l16 7 l-16 7 l-7 16 l-7 -16 l-16 -7z"/></g>`
  ),

  desk: svg(
    grad("wall", "#1b263b", "#0d1b2a") + `<radialGradient id="glow" cx="0.5" cy="0" r="1"><stop offset="0" stop-color="#ffd166" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#wall)"/>
     <polygon points="760,260 520,640 1180,640 960,260" fill="url(#glow)"/>
     <rect y="600" width="${W}" height="200" fill="#6b4226"/>
     <rect y="600" width="${W}" height="14" fill="#8b5a33"/>
     <line x1="880" y1="600" x2="880" y2="300" stroke="#adb5bd" stroke-width="10"/>
     <line x1="880" y1="300" x2="790" y2="230" stroke="#adb5bd" stroke-width="10"/>
     <path d="M700 250 L880 250 L830 180 L750 180Z" fill="#ffd166" transform="rotate(-20 790 230)"/>
     <rect x="830" y="590" width="100" height="14" rx="4" fill="#adb5bd"/>
     <rect x="260" y="470" width="260" height="40" rx="4" fill="#e63946"/>
     <rect x="275" y="430" width="230" height="40" rx="4" fill="#457b9d"/>
     <rect x="250" y="510" width="280" height="45" rx="4" fill="#2a9d8f"/>
     <rect x="240" y="555" width="300" height="45" rx="4" fill="#f4a261"/>
     <path d="M600 600 L590 500 L690 500 L680 600Z" fill="#f1faee"/>
     <path d="M690 525 q40 10 0 45" stroke="#f1faee" stroke-width="10" fill="none"/>
     <path d="M620 480 q-15 -30 5 -55 M655 480 q-15 -30 5 -55" stroke="#f1faee" stroke-width="5" fill="none" opacity="0.6"/>`
  ),

  planet: svg(
    grad("space", "#03001c", "#1a1a40") + grad("body", "#f4d58d", "#b08646") + grad("ring", "#e9d8a6", "#a68a64", false) +
      `<clipPath id="front"><rect x="-200" y="400" width="1600" height="600" transform="rotate(-15 600 400)"/></clipPath>`,
    `<rect width="${W}" height="${H}" fill="url(#space)"/>
     ${stars(140, H)}
     <ellipse cx="600" cy="400" rx="380" ry="90" fill="none" stroke="url(#ring)" stroke-width="34" opacity="0.9" transform="rotate(-15 600 400)"/>
     <circle cx="600" cy="400" r="190" fill="url(#body)"/>
     <g opacity="0.35" fill="none" stroke="#8a6d3b" stroke-width="16"><path d="M420 340 Q600 310 780 340"/><path d="M412 420 Q600 395 788 420"/><path d="M430 480 Q600 465 770 480"/></g>
     <ellipse cx="600" cy="400" rx="380" ry="90" fill="none" stroke="url(#ring)" stroke-width="34" transform="rotate(-15 600 400)" clip-path="url(#front)"/>`
  ),

  cat: svg(
    grad("sky", "#a5d8ff", "#e7f5ff") + grad("room", "#ffe3e3", "#fcc2d7"),
    `<rect width="${W}" height="${H}" fill="url(#room)"/>
     <rect x="300" y="90" width="600" height="440" rx="10" fill="#fff"/>
     <rect x="320" y="110" width="560" height="400" fill="url(#sky)"/>
     <line x1="600" y1="110" x2="600" y2="510" stroke="#fff" stroke-width="14"/>
     <line x1="320" y1="310" x2="880" y2="310" stroke="#fff" stroke-width="14"/>
     <g fill="#495057"><path d="M450 200 q12 -10 24 0 q12 -10 24 0" stroke="#495057" stroke-width="5" fill="none"/><path d="M720 240 q10 -8 20 0 q10 -8 20 0" stroke="#495057" stroke-width="5" fill="none"/></g>
     <rect x="260" y="520" width="680" height="40" rx="8" fill="#f8f9fa"/>
     <rect y="560" width="${W}" height="240" fill="#e599b2"/>
     <ellipse cx="600" cy="470" rx="130" ry="80" fill="#343a40"/>
     <circle cx="600" cy="360" r="80" fill="#343a40"/>
     <polygon points="535,315 545,245 585,295" fill="#343a40"/>
     <polygon points="665,315 655,245 615,295" fill="#343a40"/>
     <path d="M720 500 q90 -10 60 -110" stroke="#343a40" stroke-width="28" fill="none" stroke-linecap="round"/>`
  ),
};

module.exports = { images };
