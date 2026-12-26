import type { Race } from '../sim/race.js'
import { angle } from '../sim/track.js'
import { logo, bolt, flag, chevrons, dial } from './graphics.js'
import { RouteMap } from './map.js'

const $ = (id: string) => document.getElementById(id)!
const two = (n: number) => String(n).padStart(2, '0')
function time(seconds: number | null) {
  if (seconds === null) return '--:--.---'
  const ms = Math.round(seconds * 1000)
  return two(Math.floor(ms / 60000)) + ':' + two(Math.floor(ms / 1000) % 60) + '.' + String(ms % 1000).padStart(3, '0')
}
function put(id: string, value: string) {
  const el = $(id)
  if (el.textContent !== value) el.textContent = value
}

const help = [
  ['W / S', '油门 / 制动倒车'], ['A / D', '转向'], ['SHIFT', '漂移'], ['SPACE', '氮气'],
  ['R', '复位'], ['ESC', '暂停'],
].map(([key, help]) => '<span><kbd>' + key + '</kbd>' + help + '</span>').join('')

function start(id: string, title: string, key: string) {
  return `<button class="play" id="${id}"><b>${title}</b><kbd>${key}</kbd>${chevrons}</button>`
}

export class Hud {
  private route: RouteMap
  private segments: Element[]
  private checkpoints: Element[]
  private before = ''
  private lastPassed = 0
  private lastReset = 0
  private noticeEnd = 0
  private notice = ''
  private driftStart: number | null = null
  private dialCount = -1

  constructor(race: Race) {
    $('ui').innerHTML = `
      <section id="menu" class="layer">
        <div class="menu-stack">
          <h1><span class="slashes"></span>霓虹峡谷漂移</h1>
          <div class="wordmark">${logo}</div>
          <div class="format">${flag}<strong>计时赛</strong><i></i>${race.track.spec.laps} 圈<i></i>
            <span>${(race.track.length/1000).toFixed(2)} KM / 圈</span>
          </div>
          ${start('start', '开始比赛', 'ENTER')}
        </div>
        <div id="pb">个人最佳 <strong id="record"></strong></div>
        <footer>${help}</footer>
      </section>
      <section id="hud" class="layer">
        <div id="standing">
          <div class="lap"><span>LAP</span><b id="lap">01</b><i>/ ${two(race.track.spec.laps)}</i></div>
          <div class="cp-progress"><span id="progress"></span><span>CHECKPOINT</span></div>
          <div class="segments">${race.track.gates.map(() => '<i></i>').join('')}</div>
        </div>
        <div id="timing">
          <div class="total"><label>总用时</label><b id="time"></b></div>
          <div><label>当前圈</label><b id="split"></b></div>
          <div class="best"><label>最快圈</label><b id="best"></b></div>
        </div>
        <div id="target"><span id="nextCP"></span><span id="distance"></span></div>
        <div id="meter">
          ${dial()}
          <div class="speed"><strong id="speed"></strong><span><i id="gear"></i> KM/H</span></div>
          <div class="nos">${bolt}<div><span>NITRO</span><b id="charge"></b></div>
            <div class="track"><div id="fuel"></div></div>
          </div>
        </div>
        <div id="map">
          <canvas id="route" aria-label="赛道小地图"></canvas>
          <div id="ghostKey"><span></span>个人最佳幽灵</div>
        </div>
        <div id="effects">
          <div id="drift">DRIFT <small id="driftTime"></small></div>
          <div id="nitro">${bolt} NITRO</div>
        </div>
        <div id="notice" role="status"></div>
        <div id="countdown" role="status"></div>
        <div id="hit" class="layer"></div>
        <div id="boostFx" class="layer"></div>
      </section>
      <aside id="prefs">
        <button id="quality" title="Q 切换画质"><kbd>Q</kbd><span id="qualityText"></span></button>
        <button id="sound" title="M 切换声音"><kbd>M</kbd>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M2 8H7L13 3V21L7 16H2Z"/>
            <path id="waves" d="M16 8Q20 12 16 16M19 5Q26 12 19 19" stroke="currentColor" stroke-width="2" fill="none"/>
            <path id="mute" d="M16 8L23 16M23 8L16 16" stroke="currentColor" stroke-width="2" fill="none"/>
          </svg><span id="soundText"></span>
        </button>
      </aside>
      <section id="pause" class="layer">
        <div class="dialog">
          <div class="eyebrow"><span class="slashes"></span>TIME ATTACK</div>
          <h2>比赛暂停</h2>
          <p>计时与车辆已冻结</p>
          ${start('resume', '继续比赛', 'ESC')}
        </div>
        <footer>${help}</footer>
      </section>
      <section id="finish" class="layer">
        <div class="dialog">
          <div class="eyebrow">${flag}<span id="finishTitle"></span></div>
          <h2>完赛成绩</h2>
          <div id="result"></div>
          <div id="splits"></div>
          <p id="bestTotal"></p>
          ${start('again', '重新挑战', 'ENTER')}
        </div>
      </section>
    `
    this.route = new RouteMap($('route') as HTMLCanvasElement, race.track)
    this.checkpoints = Array.from(document.querySelectorAll('.segments i'))
    this.segments = Array.from(document.querySelectorAll('#dial path'))
    if (race.records.total) put('record', time(race.records.total))
    else $('pb').hidden = true
    this.draw(race)
  }

  preferences(muted: boolean, high: boolean) {
    put('soundText', muted ? '静音' : '音效')
    put('qualityText', high ? '高清' : '自动')
    $('sound').setAttribute('aria-pressed', String(muted))
    $('quality').setAttribute('aria-pressed', String(high))
  }

  private results(race: Race) {
    put('finishTitle', race.newTotal ? 'NEW RECORD  /  新纪录' : 'FINISH  /  三圈完成')
    put('result', time(race.total))
    put('bestTotal', '历史最快全程  ' + time(race.records.total))
    $('splits').innerHTML = race.laps.map((lap, i) =>
      '<div><span>LAP 0' + (i + 1) + '</span><small>' +
        (lap === Math.min(...race.laps) ? '最快圈' : '') + '</small><b>' + time(lap) + '</b></div>').join('')
  }

  private updateNotice(race: Race) {
    if (race.resets !== this.lastReset) {
      this.notice = '检查点复位  +' + race.spec.resetPenalty + ' s'
      this.noticeEnd = race.total + 1.15
    }
    if (race.passed !== this.lastPassed) {
      this.notice = race.passed % this.checkpoints.length === 0 ?
        (race.newLap ? '最快圈  ' : '单圈  ') + time(race.laps[race.laps.length - 1]) :
        'CP 0' + (race.passed % this.checkpoints.length) + '  /  氮气 +' + race.spec.gateCharge
      this.noticeEnd = race.total + 1.37
    }
    this.lastReset = race.resets
    this.lastPassed = race.passed
    const text = race.car.speed < -2 ? '逆行  /  WRONG WAY' :
      race.car.impact > 0.29 ? '护栏碰撞' : race.total < this.noticeEnd ? this.notice : ''
    $('notice').hidden = !text || race.phase === 'countdown'
    put('notice', text)
  }

  draw(race: Race) {
    const { phase, car, track } = race
    if (phase !== this.before) {
      document.body.dataset.phase = phase
      this.before = phase
      if (phase === 'finished') this.results(race)
      if (phase === 'countdown') {
        this.lastPassed = this.lastReset = this.noticeEnd = 0
        this.driftStart = null
      }
    }
    if (phase === 'menu' || phase === 'finished') return
    const gates = race.passed % this.checkpoints.length
    put('lap', two(race.lap))
    put('progress', two(gates) + ' / ' + two(this.checkpoints.length))
    this.checkpoints.forEach((el, i) => {
      el.classList.toggle('done', i < gates)
      el.classList.toggle('next', i === gates)
    })
    put('time', time(race.total))
    put('split', time(race.lapTime))
    put('best', time(race.best))
    put('nextCP', race.next === 0 ? 'CP 00' : 'CP ' + two(race.next))
    put('distance', Math.ceil(race.targetS - car.s) + ' M')
    const curve = angle(track.sample(car.s + 64).yaw - track.sample(car.s + 8).yaw)
    $('target').dataset.bend = Math.abs(curve) < 0.18 ? '↑' : curve > 0 ? '↱' : '↰'
    put('speed', Math.round(Math.abs(car.speed * 3.6)).toString().padStart(3, '0'))
    put('gear', car.speed < 0 ? 'R' : 'D')
    const bars = Math.round(Math.abs(car.speed) / race.spec.boostMaxSpeed * this.segments.length)
    if (bars !== this.dialCount) {
      this.dialCount = bars
      this.segments.forEach((el, i) => el.classList.toggle('lit', i < bars))
    }
    put('charge', Math.floor(car.nitro).toString())
    $('fuel').style.transform = 'scaleX(' + (car.nitro / 100) + ')'
    if (car.drifting && this.driftStart === null) this.driftStart = race.total
    if (!car.drifting) this.driftStart = null
    $('drift').hidden = !car.drifting
    $('nitro').hidden = !car.boosting
    $('boostFx').hidden = !car.boosting
    $('hit').style.opacity = String(car.impact)
    if (this.driftStart !== null) put('driftTime', (race.total - this.driftStart).toFixed(1) + ' s')
    const countdown = phase === 'countdown' ? String(Math.ceil(race.countdown / 60)) :
      race.total < 0.76 ? 'GO' : ''
    put('countdown', countdown)
    $('countdown').hidden = !countdown
    $('ghostKey').hidden = !race.ghost
    this.updateNotice(race)
    this.route.draw(race)
  }
}
