// Hand-cut display lettering. All paths use the same 60 by 80 design grid.
const letters: Record<string, string> = {
  N: 'M0 80V0H20L40 38V0H60V80H40L20 42V80Z',
  E: 'M0 0H60V17H21V31H53V48H21V63H60V80H0Z',
  O: 'M12 0H60V68L48 80H0V12ZM21 18V62H39V18Z',
  C: 'M13 0H60V28H39V18H21V62H39V52H60V68L48 80H0V13Z',
  A: 'M0 80V12L12 0H60V80H39V54H21V80ZM21 18V37H39V18Z',
  Y: 'M0 0H21V31H39V0H60V38L47 50H41V80H19V50H12L0 38Z',
  D: 'M0 0H47L60 13V68L47 80H0ZM21 17V63H39V17Z',
  R: 'M0 0H60V37L48 48H43L62 80H39L21 50V80H0ZM21 17V33H39V17Z',
  I: 'M0 0H22V80H0Z',
  F: 'M0 0H60V18H21V32H53V50H21V80H0Z',
  T: 'M0 0H60V18H41V80H19V18H0Z',
}
function word(value: string) {
  let pos = 0
  return Array.from(value, c => {
    const path = '<path transform="translate(' + pos + ' 0)" d="' + letters[c] + '"/>'
    pos += c === 'I' ? 28 : 66
    return path
  }).join('')
}

export const logo = `<svg viewBox="0 0 480 282" role="img" aria-label="Neon Canyon Drift" fill-rule="evenodd">
  <defs>
    <linearGradient id="ice" x2="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".72" stop-color="#f5f6ff"/><stop offset="1" stop-color="#9bb9fc"/>
    </linearGradient>
    <linearGradient id="acid" x2="0" y2="1">
      <stop stop-color="#fff86a"/><stop offset="1" stop-color="#ffb71a"/>
    </linearGradient>
    <g id="title" transform="translate(62 7) skewX(-13)">
      <g transform="scale(1.51 1)">${word('NEON')}</g>
      <g transform="translate(0 86)">${word('CANYON')}</g>
    </g>
    <g id="logo-drift" transform="translate(95 184) rotate(-6) skewX(-19) scale(1.195 .94)">
      ${word('DRIFT')}
      <path d="M-18 84H326L16 92H-23ZM-40 71H-6V80H-52ZM-25 55H-6V64H-35Z"/>
    </g>
  </defs>
  <use href="#title" fill="#db1777" transform="translate(0 6)"/>
  <use href="#title" fill="url(#ice)"/>
  <path d="M55 20L6 28H54ZM49 48L12 55H48ZM444 26H479L442 33ZM433 135L478 127H435Z" fill="#39faff"/>
  <use href="#logo-drift" stroke="#111027" stroke-width="10" fill="#101025" stroke-linejoin="bevel"/>
  <use href="#logo-drift" fill="url(#acid)"/>
</svg>`

export const chevrons = `<svg viewBox="0 0 39 22" fill="currentColor" aria-hidden="true">
  <path d="M0 0H8L16 11L8 22H0L8 11Z" opacity=".35"/><path d="M11 0H19L27 11L19 22H11L19 11Z" opacity=".65"/>
  <path d="M22 0H30L38 11L30 22H22L30 11Z"/></svg>`
export const flag = `<svg viewBox="0 0 24 20" fill="currentColor" aria-hidden="true">
  <g transform="translate(4 0) skewX(-10)">
    <path d="M0 0H2V20H0ZM4 1H9V6H4ZM14 1H19V6H14ZM9 6H14V11H9ZM4 11H9V16H4ZM14 11H19V16H14Z"/>
  </g></svg>`

export const bolt = '<svg viewBox="0 0 20 26" fill="currentColor" aria-hidden="true"><path d="M7 0H19L11 10H20L1 26L7 15H0Z"/></svg>'

export function dial() {
  const mark = (i: number, r: number) => {
    const angle = (154 + i * 3.85) * Math.PI / 180
    return [143 + r * Math.cos(angle), 140 + r * Math.sin(angle)].map(n => n.toFixed(2)).join(',')
  }
  let out = '<svg id="dial" viewBox="0 0 300 210" fill="none" aria-hidden="true">'
  for (let i = 0; i < 48; i++) {
    const r = i % 6 === 0 ? 102 : 110
    out += '<path d="M' + mark(i, r) + 'L' + mark(i + 0.04, 122) + 'L' + mark(i + 0.04, 128) +
      'L' + mark(i + 0.75, 128) + 'L' + mark(i + 0.73, r) + 'Z"/>'
  }
  return out + '</svg>'
}
