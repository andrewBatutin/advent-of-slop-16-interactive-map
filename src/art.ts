// Engraved rings are fixed to the page. The projected vertices turn inside them.
const repeat = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('')
const around = (n: number, draw: (i: number) => string) =>
  repeat(n, i => `<g transform="rotate(${360*i/n})">${draw(i)}</g>`)
const circle = (r: number, width = 1, dash = '', color = 'currentColor') =>
  `<circle r="${r}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash || 'none'}"/>`
const star = '<path d="M0 -16L2 -3L10 -10L3 -2L16 0L3 2L10 10L2 3L0 16L-2 3L-10 10L-3 2L-16 0L-3 -2L-10 -10L-2 -3Z" fill="currentColor" stroke="none"/>'
export const rose = `<svg viewBox="-17 -17 34 34" aria-hidden="true">${star}</svg>`
export const corner = `<svg class="corner" viewBox="0 0 80 80" fill="none" stroke="currentColor" aria-hidden="true">
 <path d="M1 65V1H65M8 59V8H59M1 28Q28 28 28 1M1 39Q39 39 39 1M8 49L2 55L8 61M49 8L55 2L61 8"/>
 <g transform="translate(15 15) rotate(45)">${star}</g>
 <path d="M5 5L30 30M26 26L35 31L38 38L31 35Z" fill="currentColor"/></svg>`

export const dial = `<svg class="dial" viewBox="-500 -500 1000 1000" aria-hidden="true" fill="none" stroke="currentColor">
  ${circle(477,.85)}${circle(469,1.7)}${circle(451)}${circle(446,1.2)}
  ${around(360,i => `<path stroke-width="${i%5?.88:1.6}" d="M0 -469v${i%5 ? 6 : i%10 ? 12 : 18}"/>`)}
  ${circle(426,1.35,'2 6')}${circle(379,.9)}${circle(375,.7)}
  ${circle(322,1,'4 7')}${circle(279,.9)}${circle(274,1.2,'1 4')}
  ${circle(193,1.2)}${circle(187,1,'5 4')}
  ${around(8,()=>`<g transform="rotate(22.5)">
    <path d="M0 -495V-163M-8 -477L0 -491L8 -477L0 -463Z"/>
    <path d="M0 -440L15 -381L0 -310L-15 -381ZM-15 -381H15" stroke-width=".9"/>
    <path d="M0 -430L5 -381L0 -337L-5 -381Z" fill="#973122"/>
    <g transform="translate(0 -381)"><circle r="10" fill="#f1ddba"/>${star}</g>
    <circle cy="-292" r="4" fill="currentColor"/>
    <g transform="translate(0 -234) scale(1.35)" color="#942d20">${star}</g>
    </g>
    <path d="M0 -476V476" stroke-dasharray="2 6" opacity=".55"/>
    <circle cy="-166" r="166" stroke="#9c3523" stroke-width="1.4" opacity=".72"/>
    <circle cy="-161" r="161" stroke-width=".8" opacity=".65"/>
    <path d="M0 -330L233 233H-233Z" stroke-width=".85" opacity=".46"/>
  `)}
  ${around(144,i => `<path d="M0 -183v${i%6?8:19}"/>`)}
  ${circle(163)}${circle(158,2)}${circle(150,.9,'2 4')}
  ${around(16,()=>`<g transform="rotate(11.25) translate(0 -458) scale(.76)">${star}</g>`)}
</svg>`

export function sky() {
  let seed = 891
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  return `<svg class="sky" viewBox="0 0 1500 900" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden="true">
    <g transform="translate(750 422)" opacity=".42">
      ${circle(446,1,'1 7')}${circle(470,.75)}${circle(478,.65,'6 4')}${circle(548,.85,'1 6')}
      <ellipse rx="880" ry="305" transform="rotate(18)" stroke-width=".8"/>
      <ellipse rx="880" ry="305" transform="rotate(-18)" stroke-width=".8"/>
      ${around(32,()=>'<path d="M0 -410V-900" stroke-width=".6" stroke-dasharray="6 6"/>')}
    </g>
    ${repeat(370,i => {
      const x = 23 + random()*1454, y = 22 + random()*720
      if ((x < 435 || x>1100) && y < 188 || Math.hypot(x-750,y-422)<406) return ''
      return `<g transform="translate(${x} ${y}) scale(${.1+random()**4*.46})" opacity="${.35+random()*.65}">${i%3?star:'<circle r="4" fill="currentColor"/>'}</g>`
    })}
    ${['67 370,159 315,237 341,263 292,333 249,314 324,237 341','1157 316,1235 254,1286 294,1399 224,1363 346,1314 369,1286 294'].map(points =>
      `<polyline points="${points}" opacity=".58" stroke-width=".85"/>
      ${points.split(',').map((xy,i)=>`<g transform="translate(${xy}) scale(${i%3===0?1.1:.56})">${star}<circle r="8"/></g>`).join('')}`
    ).join('')}
  </svg>`
}
