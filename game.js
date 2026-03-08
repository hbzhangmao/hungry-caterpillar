// 好饿好饿的毛毛虫 · 小小花园（原创简版）
// 目标：为 5~7 岁儿童设计，拖拽水果喂毛毛虫，分日程推进，无文字压力

(function(){
  const gameRoot = document.getElementById('game')
  const eatenEl = document.getElementById('eaten')
  const goalEl = document.getElementById('goal')
  const levelText = document.getElementById('levelText')
  const overlay = document.getElementById('overlay')
  const overlayTitle = document.getElementById('overlayTitle')
  const overlayDesc = document.getElementById('overlayDesc')
  const nextBtn = document.getElementById('nextBtn')
  const mouth = document.getElementById('mouth')

  const FRUITS = [
    {type: 'apple', label: '苹果'},
    {type: 'pear',  label: '梨子'},
    {type: 'plum',  label: '李子'},
  ]

  const LEVELS = [
    { day: 1, goals: { apple: 3 }, dropZone: 56 },
    { day: 2, goals: { apple: 2, pear: 2 }, dropZone: 56 },
    { day: 3, goals: { apple: 2, pear: 2, plum: 1 }, dropZone: 56 },
  ]

  const state = {
    level: 0,
    eaten: { apple: 0, pear: 0, plum: 0 },
    dragging: null,
  }

  function qs(sel, el=document){ return el.querySelector(sel) }
  function qsa(sel, el=document){ return [...el.querySelectorAll(sel)] }

  function clearFruits(){ qsa('.fruit', gameRoot).forEach(n => n.remove()) }

  function randomPos(){
    const r = gameRoot.getBoundingClientRect()
    const x = 40 + Math.random() * (r.width - 80)
    const y = r.height * 0.25 + Math.random() * (r.height * 0.45)
    return {x, y}
  }

  function createFruit(type){
    const div = document.createElement('div')
    div.className = `fruit ${type}`
    div.dataset.type = type
    div.innerHTML = `<div class="stem"></div><div class="leaf"></div>`
    const {x, y} = randomPos()
    div.style.left = x + 'px'
    div.style.top  = y + 'px'

    makeDraggable(div)
    gameRoot.appendChild(div)
  }

  function setupLevel(){
    const cfg = LEVELS[state.level]
    state.eaten = { apple: 0, pear: 0, plum: 0 }
    eatenEl.textContent = '0'
    goalEl.textContent = Object.values(cfg.goals).reduce((a,b)=>a+b,0)
    levelText.textContent = `第${cfg.day}天 · 目标：` +
      Object.entries(cfg.goals).map(([k,v]) => ({apple:'吃'+v+'个苹果', pear:'吃'+v+'个梨子', plum:'吃'+v+'个李子'}[k])).join('，')

    clearFruits()

    Object.entries(cfg.goals).forEach(([type, count]) => {
      for(let i=0;i<count+1;i++){ // 比目标多1个，留有选择
        createFruit(type)
      }
    })
  }

  function playPop(){
    try {
      const ctx = new (window.AudioContext||window.webkitAudioContext)()
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'; o.frequency.value = 660
      g.gain.value = 0.08
      o.connect(g); g.connect(ctx.destination)
      o.start(); setTimeout(()=>{o.stop(); ctx.close()}, 120)
    } catch(e) {}
  }

  function checkGoal(){
    const cfg = LEVELS[state.level]
    const need = Object.entries(cfg.goals).reduce((s,[k,v])=>s+v,0)
    const has  = Object.values(state.eaten).reduce((s,v)=>s+v,0)
    eatenEl.textContent = has
    if(has >= need){
      overlayTitle.textContent = '做得好！'
      overlayDesc.textContent = state.level === LEVELS.length-1 ? '毛毛虫吃得饱饱的，准备变身了！' : '毛毛虫吃饱了，准备迎接新一天。'
      overlay.classList.add('show')
    }
  }

  function mouthRect(){
    const r = mouth.getBoundingClientRect()
    return { x: r.left, y: r.top, w: r.width, h: r.height }
  }

  function hitMouth(px, py){
    const m = mouthRect()
    return px > m.x && px < m.x + m.w && py > m.y && py < m.y + m.h
  }

  function makeDraggable(el){
    let startX=0, startY=0, startLeft=0, startTop=0

    function onDown(e){
      const p = e.touches ? e.touches[0] : e
      startX = p.clientX; startY = p.clientY
      const br = el.getBoundingClientRect()
      startLeft = br.left; startTop = br.top
      state.dragging = el
      el.style.transition = 'none'
      e.preventDefault()
    }

    function onMove(e){
      if(!state.dragging) return
      const p = e.touches ? e.touches[0] : e
      const dx = p.clientX - startX
      const dy = p.clientY - startY
      el.style.left = (startLeft + dx) + 'px'
      el.style.top  = (startTop + dy) + 'px'
    }

    function onUp(e){
      if(!state.dragging) return
      const br = el.getBoundingClientRect()
      const cx = br.left + br.width/2
      const cy = br.top + br.height/2
      const type = el.dataset.type

      if(hitMouth(cx, cy)){
        // 被吃掉
        el.remove()
        state.eaten[type] = (state.eaten[type]||0) + 1
        mouth.animate([{transform:'translateX(-50%) scaleY(1)'},{transform:'translateX(-50%) scaleY(0.6)'},{transform:'translateX(-50%) scaleY(1)'}],{duration:180})
        playPop()
        checkGoal()
      }else{
        // 回弹
        el.style.transition = 'transform .2s ease, left .2s ease, top .2s ease'
        el.animate([{transform:'scale(1.05)'},{transform:'scale(1)'}], {duration:120})
      }
      state.dragging = null
    }

    el.addEventListener('mousedown', onDown)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)

    el.addEventListener('touchstart', onDown, {passive:false})
    window.addEventListener('touchmove', onMove, {passive:false})
    window.addEventListener('touchend', onUp)
  }

  nextBtn.addEventListener('click', () => {
    overlay.classList.remove('show')
    if(state.level < LEVELS.length-1){
      state.level++
      setupLevel()
    }else{
      // 结局：化蝶动画（简版）
      const head = document.getElementById('head')
      const wings = document.createElement('div')
      wings.style.position='absolute'; wings.style.left='50%'; wings.style.top='50%'; wings.style.transform='translate(-50%,-50%)';
      wings.style.width='120px'; wings.style.height='80px'
      wings.style.borderRadius='40% 60% 40% 60% / 60% 40% 60% 40%'
      wings.style.background='radial-gradient(circle at 30% 30%, #ffb6a1, #ff79b0)'
      wings.style.boxShadow='0 8px 24px rgba(0,0,0,0.2)'
      gameRoot.appendChild(wings)
      wings.animate([
        {transform:'translate(-50%,-50%) rotate(0deg) scale(0.8)'},
        {transform:'translate(-50%,-50%) rotate(5deg) scale(1.0)'},
        {transform:'translate(-50%,-50%) rotate(0deg) scale(0.8)'}
      ], {duration:600, iterations: 8})
      levelText.textContent = '变成了小蝴蝶！再玩一次？'
      nextBtn.textContent='再来一次'
      nextBtn.onclick = () => location.reload()
      overlay.classList.add('show')
    }
  })

  setupLevel()
})();
