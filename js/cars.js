/* Side-profile cars drawn in SVG. Paint comes from the --paint custom property. */
window.GlideCars = (() => {
  const wheel = (x, y, r, luxe) => {
    const n = luxe ? 16 : 10, spokes = Array.from({ length: n }, (_, i) => `<path d="M-${luxe ? 1.4 : 2.6} -9 L-${luxe ? 1.8 : 4.4} -${r * .7} H${luxe ? 1.8 : 4.4} L${luxe ? 1.4 : 2.6} -9Z" transform="rotate(${i * 360 / n})"/>`).join('');
    return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#0b0c0e"/><circle r="${r * .76}" fill="#24262b"/><g class="wheel" fill="#c9c9c9"><circle r="${r * .73}" fill="none" stroke="#dcdcdc" stroke-width="2.500"/>${spokes}</g><circle r="8" fill="#d8d8d8"/><circle r="3.500" fill="#33353a"/></g>`;
  };
  const cars = [
    { id: 'sedan', name: 'Executive sedan', desc: 'Quiet and easy to park. For one to three people with cabin bags.', seats: 3, bags: 2, rate: 1,
      body: 'M62 214C56 198 57 172 66 156C72 147 92 143 128 140C172 137 206 132 232 121C286 88 338 66 432 64C522 63 574 88 634 127C716 133 790 146 826 166C846 180 850 200 844 218L836 226H80Z',
      glass: 'M246 124C298 93 346 77 430 75C510 74 556 94 610 127C480 131 360 130 246 124Z', pillars: [[428, 74, 436, 132], [318, 84, 300, 130]], doors: [300, 440, 604],
      crease: 'M72 163C260 150 560 146 828 172', lamp: 'M790 160C812 166 830 174 838 186L800 178Z', tail: 'M64 162C76 154 92 152 112 152L108 164L63 172Z', w: [206, 708, 43], g: 215 },
    { id: 'suv', name: 'Executive SUV', desc: 'A higher seat and a deep boot. For families and full luggage.', seats: 5, bags: 5, rate: 1.25, sill: 26, nose: 798, ly: 142,
      body: 'M112 206C104 180 106 140 116 108C130 66 148 36 178 28C290 14 440 14 512 24C562 32 598 66 630 98C704 104 770 114 792 134C806 150 808 184 803 206L794 218H126Z',
      glass: 'M160 96C170 64 182 46 198 42C300 32 430 32 502 40C540 48 570 74 598 102C440 108 290 106 160 96Z', pillars: [[462, 32, 470, 112], [318, 28, 314, 110], [222, 34, 208, 104]], doors: [314, 474, 612],
      crease: 'M112 126C280 118 560 114 798 142', lamp: 'M752 123C778 127 797 138 802 153L762 146Z', tail: 'M116 108L138 106L132 150L107 154Z', w: [226, 690, 53], g: 203, hy: 130, my: 94 },
    { id: 'van', name: 'First class van', desc: 'Seats that face each other and room for everyone. For groups of up to seven.', seats: 7, bags: 7, rate: 1.5,
      body: 'M115.7 214C110.6 180 112.3 80 122.4 48C127.4 32 139.2 26 159.4 25C307.2 18 458.4 20 542.4 28C594.5 34 633.1 76 665 116C713.8 124 759.1 136 774.2 158C784.3 178 784.3 204 779.3 220L772.6 228H127.4Z',
      glass: 'M134.2 104C134.2 70 137.5 48 149.3 44C307.2 36 450 38 532.3 44C572.6 50 606.2 84 629.8 114C458.4 116 290.4 112 134.2 104Z', pillars: [[522, 38, 532, 120], [379, 34, 379, 118], [243, 36, 240, 114]], doors: [379, 536, 647],
      crease: 'M117.4 142C290.4 136 559.2 136 775.9 166', lamp: 'M737.3 146C757.4 150 770.9 162 775.9 178L744 168Z', tail: 'M117.4 96L132.5 96L130.8 158L114 158Z', w: [234, 668, 47], g: 211, nose: 774, ly: 162 },
    { id: 'luxe', name: 'First class sedan', desc: 'A long-wheelbase saloon with a rear cabin built for one or two.', seats: 2, bags: 2, rate: 2.1, luxe: true,
      body: 'M42 214C36 194 40 160 52 146C66 134 130 130 170 128C206 124 226 114 250 100C296 70 344 56 440 55C536 55 580 74 634 112C730 112 812 118 844 130C858 138 862 178 860 212L850 226H62Z',
      glass: 'M266 112C304 82 352 67 438 66C520 66 562 82 610 114C480 120 360 119 266 112Z', pillars: [[452, 64, 458, 120], [330, 74, 314, 118]], doors: [314, 462, 616],
      crease: 'M46 152C260 136 600 128 856 146', lamp: 'M826 142H852L855 166H822Z', tail: 'M46 148H64V178H42Z', w: [200, 734, 50], g: 208, upper: 'M30 158C260 140 600 132 870 150V20H30Z' }
  ];
  const svg = c => {
    const [x1, x2, r] = c.w, arch = (x) => `<path d="M${x - r - 9} 232V${c.g}A${r + 9} ${r + 9} 0 0 1 ${x + r + 9} ${c.g}V232Z" fill="#08090b"/>`;
    const k = c.id;
    return `<svg viewBox="0 0 900 285" role="img" aria-label="${c.name}, side view"><defs>
<clipPath id="${k}b"><path d="${c.body}"/></clipPath><clipPath id="${k}g"><path d="${c.glass}"/></clipPath>
<linearGradient id="${k}s" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".34" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset=".56" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".66"/></linearGradient>
<linearGradient id="${k}w" x2=".5" y2="1"><stop stop-color="#6d7680"/><stop offset=".45" stop-color="#272c34"/><stop offset="1" stop-color="#0e1014"/></linearGradient>
<linearGradient id="${k}l" x1="0" x2="1"><stop stop-color="#ffe9b8" stop-opacity=".85"/><stop offset="1" stop-color="#ffd48a" stop-opacity="0"/></linearGradient>
<radialGradient id="${k}f"><stop stop-color="#000" stop-opacity=".62"/><stop offset=".7" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="452" cy="256" rx="452" ry="17" fill="url(#${k}f)"/>
<path class="beam" d="M${c.nose || 838} ${c.ly || 168}L1500 92V300L${c.nose || 838} ${(c.ly || 168) + 16}Z" fill="url(#${k}l)"/>
<path d="${c.body}" style="fill:var(--paint)"/>
<g clip-path="url(#${k}b)">${c.upper ? `<path d="${c.upper}" fill="#0c0d10" fill-opacity=".72"/>` : ''}<path d="${c.body}" fill="url(#${k}s)"/>
<path d="${c.crease}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.500"/><path d="${c.crease}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="9" transform="translate(0 7)"/>
<path d="M40 219H870" stroke="#050607" stroke-width="${c.sill || 16}"/><path d="M${x1 + r + 16} ${c.sill ? 196 : 206}H${x2 - r - 16}" stroke="#d8d8d8" stroke-opacity=".7" stroke-width="2.500"/>
${c.doors.map((x, i) => `<path d="M${x} 118C${x + (i ? 5 : -8)} 150 ${x + (i ? 3 : -4)} 180 ${x - (i == 2 ? 16 : 0)} 208" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1.800"/>`).join('')}${arch(x1)}${arch(x2)}</g>
<path d="${c.glass}" fill="url(#${k}w)"/><g clip-path="url(#${k}g)"><path d="M250 30L350 30L250 140L150 140ZM500 30L530 30L430 140L400 140Z" fill="#fff" opacity=".09"/>${c.pillars.map(p => `<path d="M${p[0]} ${p[1]}L${p[2]} ${p[3]}" stroke="#0a0b0d" stroke-width="9"/>`).join('')}</g>
<path d="${c.glass}" fill="none" stroke="#d9d9d9" stroke-opacity=".75" stroke-width="2.200"/>
${c.doors.slice(0, 2).map((x) => `<rect x="${x + 16}" y="${c.hy || (c.id == 'sedan' ? 154 : 142)}" width="34" height="5" rx="2.500" fill="#dedede" fill-opacity=".85"/>`).join('')}
<path d="M${c.doors[2] - 26} ${c.my || 112}c14-10 30-9 34 2l-4 9h-26Z" style="fill:var(--paint)" stroke="#0008"/>
<path class="lamp" d="${c.lamp}" fill="#e6e3da"/><path d="${c.tail}" fill="#d62c18"/>
${wheel(x1, 254 - r, r, c.luxe)}${wheel(x2, 254 - r, r, c.luxe)}</svg>`;
  };
  return { cars, svg };
})();
