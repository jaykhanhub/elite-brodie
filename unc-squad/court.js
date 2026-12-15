(() => {
  // Each marker represents a whole area of the court, never an inferred shot coordinate.
  const zones = {
    rim:     ['At the rim', 270, 77],
    paint:   ['In the lane', 270, 152],
    midC:    ['Middle jumper', 270, 227],
    midL:    ['Left midrange', 134, 133],
    midR:    ['Right midrange', 406, 133],
    cornerL: ['Left corner', 37, 72],
    cornerR: ['Right corner', 503, 72],
    wingL:   ['Left wing', 73, 246],
    wingR:   ['Right wing', 467, 246],
    top:     ['Above the key', 270, 325],
    heave:   ['Half-court heave'],
    ft:      ['Free throw']
  }
  const floor = `
    <g fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 352V13H528V352" />
      <path d="M48 13V134A232 232 0 0 0 492 134V13" />
      <path d="M188 13V209H352V13" fill="#ffffff" fill-opacity=".026"/>
      <path d="M208 209a62 62 0 0 0 124 0" />
      <path d="M208 209a62 62 0 0 1 124 0" stroke-dasharray="8 7" />
      <path d="M229 61v7a41 41 0 0 0 82 0v-7"/>
      <path d="M180 83h8m-8 32h8m-8 32h8m-8 31h8m164-95h8m-8 32h8m-8 32h8m-8 31h8"/>
      <path d="M12 284H35M505 284H528"/>
      <g stroke="#cbd6e9" stroke-width="3">
        <path d="M239 49H301M270 49V55" />
        <circle cx="270" cy="63" r="8" />
      </g>
    </g>`
  const time = t => {
    const sec = Math.round(t)
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2,'0')
  }
  const made = shots => shots.reduce((a, s) => a + Number(s.m), 0)
  const record = shots => made(shots) + '/' + shots.length
  const press = (action, label, active) =>
    `<button type="button" data-event="${action}" aria-pressed="${active}">${label}</button>`
  const escape = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')

  function courtPlot(field, heat, selected) {
    const areas = Object.entries(zones).filter(([k]) => k !== 'ft' && k !== 'heave').map(([key, [label, x, y]]) =>
      ({key, label, x, y, attempts: field.filter(s => s.z === key)})
    ).filter(z => z.attempts.length)
    const peak = Math.max(...areas.map(z => z.attempts.length), 1)
    // Use the same continuous gradient and scale for every zone in this view.
    const halos = heat ? areas.map(({x, y, attempts}) => {
      const f = Math.sqrt(attempts.length / peak)
      return `<circle cx="${x}" cy="${y}" r="${62 + 40 * f}" fill="url(#shot-heat)" opacity="${.22 + .78 * f}"/>`
    }).join('') : ''
    const markers = areas.map(({key, label, x, y, attempts}) => {
      const accuracy = made(attempts) / attempts.length
      const size = attempts.length
      return `<button type="button" class="court-marker" data-event="zone-${key}" aria-pressed="${key === selected}"
        title="${label} · ${record(attempts)}" aria-label="${label}, ${made(attempts)} made out of ${size} shots"
        style="left:${100*x/540}%;top:${100*y/364}%">
          ${heat ? '' : `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" pathLength="100"/>
            <circle cx="24" cy="24" r="22" pathLength="100" stroke-dasharray="${accuracy * 100} 100" transform="rotate(-90 24 24)"/></svg>`}
          <span>${heat ? size : record(attempts)}</span>
        </button>`
    }).join('')
    return `<div class="court-floor${heat ? ' is-hot' : ''}">
      <svg viewBox="0 0 540 364" aria-hidden="true">
        <defs>
          <radialGradient id="shot-heat">
            <stop offset="0" stop-color="#fff695"/>
            <stop offset=".23" stop-color="#ffb138"/>
            <stop offset=".5" stop-color="#ff5a38" stop-opacity=".85"/>
            <stop offset=".76" stop-color="#ea3288" stop-opacity=".35"/>
            <stop offset="1" stop-color="#be37ff" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${halos}${floor}
      </svg>${markers}
    </div>`
  }

  function shotRow(s, i, team, players) {
    const category = zones[s.z][0]
    const result = s.m ? 'Made' : 'Miss'
    const type = s.v === 1 ? 'FT' : s.v + 'PT'
    return `<button type="button" data-event="play-${i}" class="court-row${s.m ? ' is-made' : ''}" title="${escape(s.note)}">
      <span class="court-time">${time(s.t)}</span>
      <span class="court-shot">${team ? `<b>${escape(players[s.n].name)}</b>` : ''}${category}${s.uncertain ? ' *' : ''}</span>
      <span class="court-result">${type} · ${result}</span>
      <svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="13" stroke="currentColor" stroke-opacity=".5" />
        <path fill="currentColor" d="M11 8.5L20 14L11 19.5Z"/>
      </svg><span class="court-sr">Play clip</span>
    </button>`
  }

  window.drawCourt = function (playerNum, shots, players, play) {
    const root = document.getElementById('court')
    const player = players[playerNum]
    let team = false
    let heat = false
    let zone = ''
    let filter = 'all'
    let playlist = []
    function refresh() {
      const pool = shots.filter(s => team || Number(s.n) === Number(playerNum))
      const field = pool.filter(s => s.v !== 1)
      const selected = zone ? pool.filter(s => s.z === zone) : pool
      playlist = selected.filter(s => filter === 'all' || (filter === 'made' ? s.m : filter === 'miss' ? !s.m : s.v === 1))
      const free = pool.filter(s => s.v === 1)
      const heading = zone ? zones[zone][0] : filter === 'ft' ? 'Free throws' : 'Shot log'
      const group = team ? 'Unc Squad' : player.name
      root.innerHTML = `
        <div class="court-title">
          <h2>Shot chart</h2>
          <div class="court-tabs" role="group" aria-label="Select shooter">
            ${press('player', escape(player.name), !team)}
            ${press('team', 'Team', team)}
          </div>
        </div>
        <div class="court-grid">
          <div class="court-panel">
            <div class="court-bar">
              <div class="court-view" role="group" aria-label="Chart view">
                ${press('zones','Zones', !heat)}${press('heat','Heatmap', heat)}
              </div>
              <span class="court-fig">FG <b>${record(field)}</b></span>
            </div>
            ${courtPlot(field, heat, zone)}
            <div class="court-key">
              ${heat ? '<span>Fewer <i></i> More</span><span>Attempts by zone</span>' :
                '<span><em></em> Made / taken</span><span>Tap a zone for clips</span>'}
            </div>
          </div>
          <div class="court-log">
            <div class="court-caption">
              <h3 aria-live="polite"><span class="court-sr">${escape(group)} </span>${heading} <small>${playlist.length}</small></h3>
              ${zone ? '<button type="button" data-event="reset">All zones ×</button>' : ''}
            </div>
            <div class="court-filters" role="group" aria-label="Filter shot clips">
              ${press('all','All', filter==='all')}
              ${made(selected) ? press('made','Makes', filter==='made') : ''}
              ${selected.length - made(selected) ? press('miss','Misses', filter==='miss') : ''}
              ${!zone && free.length ? press('ft','FT '+record(free), filter==='ft') : ''}
            </div>
            <div class="court-scroll" role="group" aria-label="Shot clips">
              ${playlist.map((s, i) => shotRow(s, i, team, players)).join('')}
            </div>
          </div>
        </div>
        <p class="court-note">Estimated zones. Free throws${pool.some(s=>s.z==='heave')?' and the half-court heave':''} appear in the log only.${playlist.some(s=>s.uncertain) ? ' * Close call on video.' : ''}</p>`
    }
    root.onclick = e => {
      const button = e.target.closest('button[data-event]')
      if (!button || !root.contains(button)) return
      const action = button.dataset.event
      if (action.startsWith('play-')) {
        play(playlist[Number(action.slice(5))], playlist)
        return
      }
      if (action === 'player' || action === 'team') {
        team = action === 'team'
        zone = ''
        filter = 'all'
      } else if (action === 'zones' || action === 'heat') {
        heat = action === 'heat'
      } else if (action.startsWith('zone-') || action === 'reset') {
        const key = action === 'reset' ? '' : action.slice(5)
        zone = key === zone ? '' : key
        filter = 'all'
      } else {
        filter = action
      }
      const scroll = root.querySelector('.court-scroll').scrollTop
      refresh()
      if (action === 'zones' || action === 'heat') root.querySelector('.court-scroll').scrollTop = scroll
      if (e.detail === 0) {
        const target = root.querySelector('[data-event="'+action+'"]') || root.querySelector('[data-event="all"]')
        target.focus({preventScroll:true})
      }
    }
    refresh()
  }
})()
