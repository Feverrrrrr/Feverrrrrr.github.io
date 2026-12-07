(() => {
  const button = document.getElementById('themeToggle');
  const KEY = 'fever-theme';
  function apply(theme) {
    const light = theme === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    button.textContent = light ? '☾' : '☀';
    button.setAttribute('aria-label', light ? '切换到深色主题' : '切换到浅色主题');
  }
  let saved;
  try { saved = localStorage.getItem(KEY); } catch {}
  apply(saved);
  button.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem(KEY, next); } catch {}
  });
})();

// The featured illustration gathers with the scroll, and unwinds when scrolling back.
(() => {
  const feature = document.querySelector('.feature');
  if (!feature) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const blades = [...feature.querySelectorAll('.sword-flier')].map((el, i) => ({
    el, dx: Number(el.dataset.dx), dy: Number(el.dataset.dy), delay: i * .057
  }));
  const clamp = value => Math.min(1, Math.max(0, value));
  const ease = value => 1 - Math.pow(1 - value, 2.2);
  let frame = null;

  function draw() {
    frame = null;
    const box = feature.getBoundingClientRect();
    const viewport = document.documentElement.clientHeight;
    const start = Math.max(8, window.scrollY + box.top + box.height * .12 - viewport * .88);
    const travel = Math.min(210, Math.max(130, viewport * .25));
    const progress = clamp((window.scrollY - start) / travel);
    for (const {el, dx, dy, delay} of blades) {
      const phase = clamp((progress - delay) / .70);
      const rest = 1 - ease(phase);
      el.setAttribute('transform', `translate(${(dx * rest).toFixed(2)} ${(dy * rest).toFixed(2)})`);
      el.style.opacity = (Math.min(.92, phase * 4.4)).toFixed(3);
    }
    feature.style.setProperty('--seal-opacity', ease(clamp((progress - .48) / .48)).toFixed(3));
    feature.style.setProperty('--cta-glow', (.37 * ease(clamp((progress - .72) / .28))).toFixed(3));
    feature.classList.add('is-gathering');
  }

  function schedule() {
    if (frame === null && !motion.matches) frame = requestAnimationFrame(draw);
  }

  motion.addEventListener('change', () => {
    if (motion.matches) {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      feature.classList.remove('is-gathering');
    } else {
      schedule();
    }
  });
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule, {passive:true});
  addEventListener('pageshow', schedule);
  schedule();
})();

// Observe the stationary stage, not the animated letters inside it.
(() => {
  const stage = document.querySelector('.footer-stage');
  if (!stage || !('IntersectionObserver' in window)) return;
  const mark = stage.querySelector('.footer-wordmark');
  let fullyVisible = false;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const inside = entry.isIntersecting && entry.intersectionRatio >= 1;
      if (inside !== fullyVisible) {
        fullyVisible = inside;
        mark.classList.toggle('is-fully-visible', inside);
      }
    }
  }, { threshold: [0, 1] });
  observer.observe(stage);
})();

// A native scrollbar drives four crossfades. No scroll capture or fixed-page jumps.
(() => {
  const reel = document.querySelector('.showcase');
  const finale = document.querySelector('.games-finale');
  if (!reel || !finale) return;
  const stage = reel.querySelector('.showcase-stage');
  const chapters = [...stage.querySelectorAll('.game-chapter')];
  const cards = [...finale.querySelectorAll('.card')];
  const supported = 'IntersectionObserver' in window;
  const mode = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 480px)');
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const p = clamp(x); return p * p * (3 - 2 * p); };
  let frame = 0;
  let observer;

  function render() {
    frame = 0;
    if (!mode.matches || !supported) return;
    const box = reel.getBoundingClientRect();
    const extra = Math.max(1, box.height - stage.clientHeight);
    const position = clamp(-box.top / extra) * chapters.length;
    const active = Math.min(chapters.length - 1, Math.floor(position));
    // Begin the first shot while the reel is entering, before the stage sticks.
    const lead = Math.min(stage.clientHeight * .64, 540);
    const phase = active === 0
      ? clamp((lead - box.top) / (lead + extra / chapters.length))
      : position - active;
    const current = phase < .16 && active > 0 ? active - 1 : active;
    const reveal = smooth(phase / .66);
    const incoming = smooth((phase - .14) / .52);
    const actions = smooth((phase - .27) / .39);
    const outgoing = 1 - smooth(phase / .16);
    chapters.forEach((chapter,i) => {
      const backdrop = i < active ? 1 : i === active
        ? (i === 0 ? .25 + .75 * reveal : reveal)
        : 0;
      const text = i === active ? incoming : i === active - 1 ? outgoing : 0;
      const controls = i === active ? actions : i === active - 1 ? outgoing : 0;
      chapter.style.setProperty('--scene-in', backdrop.toFixed(4));
      chapter.style.setProperty('--copy-in', text.toFixed(4));
      chapter.style.setProperty('--action-in', controls.toFixed(4));
      chapter.style.setProperty('--copy-y', ((1-text)*(i === active ? 56 : -18)).toFixed(1)+'px');
      chapter.style.setProperty('--action-y', ((1-controls)*(i === active ? 76 : -26)).toFixed(1)+'px');
      // Never gate the current project on its animation progress.
      chapter.inert = i !== current;
    });
  }

  function queue() {
    if (!frame && mode.matches && supported) frame = requestAnimationFrame(render);
  }
  function configure() {
    const enabled = mode.matches && supported;
    reel.classList.toggle('is-cinematic', enabled);
    finale.classList.toggle('is-enhanced', enabled);
    observer?.disconnect();
    cards.forEach(card => card.classList.remove('is-popping'));
    if (!enabled) {
      chapters.forEach(chapter => { chapter.inert = false; });
      return;
    }
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) entry.target.classList.add('is-popping');
        else if (entry.boundingClientRect.top > entry.rootBounds.bottom) entry.target.classList.remove('is-popping');
      }
    }, { threshold:.20 });
    cards.forEach(card => observer.observe(card));
    render();
  }
  mode.addEventListener('change', configure);
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue,{passive:true});
  addEventListener('pageshow',queue);
  reel.addEventListener('focusout',queue);
  configure();
})();

// Keep a native anchor without JS; float it on pages that can check clearance.
(() => {
  const button = document.querySelector('.back-to-top');
  const footer = document.querySelector('.site-footer');
  if (!button || !footer) return;
  footer.classList.add('has-floating-top');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const protectedUI = [...document.querySelectorAll(
    'a[href]:not(.back-to-top),button,input,textarea,select,.footer-end>span,.footer-intro>p,.footer-wordmark span,.chapter-copy>h3,.chapter-summary,.feature-copy h2,.feature-kicker,.section-head h2,.about p,.contact p,.card-copy p,.card-copy h3,.lead,.tags'
  )];
  let frame = 0;
  let lift = 0;
  const show = value => button.classList.toggle('is-visible', value);

  function place() {
    frame = 0;
    const height = document.documentElement.clientHeight;
    if (scrollY < Math.min(340, height * .42)) {
      show(false);
      return;
    }
    const rect = button.getBoundingClientRect();
    const baseTop = rect.top + lift;
    const baseBottom = rect.bottom + lift;
    const candidates = [0, 54, 108, 162];
    const obstacles = protectedUI.filter(node => !node.closest('[inert]')).map(node => node.getBoundingClientRect())
      .filter(r => r.width && r.height && r.left < rect.right + 8 && r.right > rect.left - 8
        && r.bottom > baseTop - candidates.at(-1) - 8 && r.top < baseBottom + 8);
    const free = candidates.find(y => baseTop - y > 10 && !obstacles.some(r =>
      r.bottom > baseTop - y - 8 && r.top < baseBottom - y + 8
    ));
    if (free === undefined) {
      show(false);
      return;
    }
    if (lift !== free) {
      lift = free;
      button.style.setProperty('--clear-ui', -lift + 'px');
    }
    show(true);
  }
  function queue() { if (!frame) frame = requestAnimationFrame(place); }

  button.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    try { history.replaceState(history.state, '', '#top'); }
    catch { if (location.hash !== '#top') location.hash = 'top'; }
    document.querySelector('.brand')?.focus({preventScroll:true});
    window.scrollTo({top:0, behavior:motion.matches ? 'instant' : 'smooth'});
  });
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue,{passive:true});
  addEventListener('pageshow',queue);
  addEventListener('animationend',queue);
  footer.addEventListener('transitionend',queue);
  place();
})();

// Easter egg: the title falls into a viewport-docked tray and can be put back.
(() => {
  const title = document.querySelector('.headline-puzzle');
  const trigger = title?.querySelector('.puzzle-trigger');
  const tray = document.querySelector('#puzzle-tray');
  const credits = document.querySelector('.puzzle-credits');
  const creditText = credits?.querySelector('.puzzle-credit-text');
  const announcement = document.querySelector('.puzzle-credit-announcement');
  if (!trigger || !tray || !creditText || !announcement) return;

  const grid = tray.querySelector('.puzzle-pieces');
  const count = tray.querySelector('.puzzle-count');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const points = [...title.querySelectorAll('.title-letter')].map((slot, id, all) => {
    const glyph = slot.textContent;
    const shade = `color-mix(in srgb, var(--title-start), var(--title-end) ${(id / (all.length - 1) * 100).toFixed(1)}%)`;
    slot.style.setProperty('--piece-shade', shade);
    return {id, glyph, slot, shade};
  });
  const byTile = new Map();
  const flights = new Set();
  let placed = new Set();
  let active = false, selected = null, gesture = null, suppress = null, epoch = 0, creditTimer = 0;
  const creditLine = '谢谢你把我拼回来。';

  function clearCredits() {
    clearTimeout(creditTimer);
    credits.hidden = true;
    credits.classList.remove('is-typed');
    title.classList.remove('is-credit-pause','is-credit-rolling');
    creditText.textContent = '';
    announcement.textContent = '';
  }

  function finishPuzzle() {
    const restoreFocus = tray.contains(document.activeElement);
    stop();
    if (restoreFocus) trigger.focus({preventScroll:true});
    const rect = title.getBoundingClientRect();
    if (rect.bottom < 0 || rect.bottom > innerHeight-54) jumpToTitle();
    const turn = epoch;
    const glyphs = Array.from(creditLine);
    let next = 0;
    const typing = () => {
      if (epoch !== turn) return;
      title.classList.remove('is-credit-pause');
      title.classList.add('is-credit-rolling');
      credits.hidden = false;
      if (!motion.matches && next < glyphs.length) {
        creditText.textContent += glyphs[next++];
        creditTimer = setTimeout(typing, next===2 ? 125 : 87);
      } else {
        creditText.textContent = creditLine;
        credits.classList.add('is-typed');
        announcement.textContent = creditLine;
      }
    };
    if (motion.matches) typing();
    else {
      title.classList.add('is-credit-pause');
      creditTimer = setTimeout(typing,360);
    }
  }
  const center = node => {
    const r = node.getBoundingClientRect();
    return {x:r.left+r.width/2, y:r.top+r.height/2};
  };
  const transform = (p, scale = 1, angle = 0) =>
    `translate3d(${p.x}px,${p.y}px,0) translate(-50%,-50%) scale(${scale}) rotate(${angle}deg)`;

  function matchTypography(piece, el) {
    const style=getComputedStyle(piece.slot);
    const size=parseFloat(style.fontSize);
    const width=piece.slot.getBoundingClientRect().width;
    for (const k of ['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing']) el.style[k]=style[k];
    el.style.setProperty('--glyph-w',Math.max(44,width+8)+'px');
    el.style.setProperty('--glyph-h',Math.max(44,size*1.13)+'px');
    return {rx:Math.max(22,width*.54+5),ry:Math.max(22,size*.48)};
  }

  function flyer(piece, p) {
    const el = document.createElement('span');
    el.className = 'puzzle-flight';
    el.setAttribute('aria-hidden','true');
    el.textContent = piece.glyph;
    el.style.setProperty('--piece-shade',piece.shade);
    matchTypography(piece,el);
    el.style.transform = transform(p);
    document.body.append(el);
    flights.add(el);
    return el;
  }
  function removeFlight(el) {
    el?.remove();
    flights.delete(el);
  }
  function glide(el, frames, opts, onEnd) {
    const turn = epoch;
    const done = () => {
      removeFlight(el);
      if (epoch === turn) onEnd?.();
    };
    if (!el || motion.matches || typeof el.animate !== 'function') { done(); return; }
    el.animate(frames,{...opts,fill:'both'}).finished.then(done,done);
  }

  function showSelection(piece) {
    selected = piece;
    title.classList.toggle('has-selection', !!piece);
    for (const item of points) {
      item.tile?.setAttribute('aria-pressed',String(item === piece));
      item.slot.classList.toggle('is-match',!!piece && item.glyph === piece.glyph && !placed.has(item.id));
    }
  }
  function jumpToTitle() {
    title.scrollIntoView({block:'start',behavior:motion.matches ? 'instant' : 'smooth'});
  }
  function stop() {
    epoch++;
    if (frame) cancelAnimationFrame(frame);
    frame=last=remainder=0;
    if (gesture?.piece.tile.hasPointerCapture(gesture.id)) gesture.piece.tile.releasePointerCapture(gesture.id);
    gesture = null;
    suppress = null;
    flights.forEach(removeFlight);
    active = false;
    placed = new Set();
    showSelection(null);
    for (const item of points) item.slot.classList.remove('is-restored','is-match');
    tray.hidden = true;
    title.classList.remove('is-playing');
    document.body.classList.remove('is-title-puzzle');
    trigger.hidden = false;
  }
  let scatterSeed = 1;
  function layoutScatter() {
    if (!active) return;
    const w = grid.clientWidth, h = grid.clientHeight;
    if (w < 1 || h < 1) return;
    let seed = scatterSeed;
    const random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const size = points.length;
    const wide=Math.max(...points.map(p=>p.shape.rx))*2+6;
    const tall=Math.max(...points.map(p=>p.shape.ry))*2+6;
    const cols=Math.max(1,Math.min(size,Math.floor(w/wide)));
    const rows=Math.ceil(size/cols),height=Math.max(h,tall*rows+6);
    grid.style.setProperty('--scatter-height',height+'px');
    const cw=w/cols,rh=height/rows;
    const spots=Array.from({length:cols*rows},(_,i)=>({
      x:(i%cols+.5)*cw+(random()-.5)*Math.min(17,Math.max(0,cw-wide)),
      y:(Math.floor(i/cols)+.5)*rh+(random()-.5)*Math.min(21,Math.max(0,rh-tall))
    }));
    for (let i=spots.length-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [spots[i],spots[j]]=[spots[j],spots[i]];
    }
    [...grid.children].forEach((tile,i) => {
      tile.style.setProperty('--scatter-x', spots[i].x.toFixed(1)+'px');
      tile.style.setProperty('--scatter-y', spots[i].y.toFixed(1)+'px');
      tile.style.setProperty('--scatter-tilt', ((random()-.5)*19).toFixed(1)+'deg');
    });
  }
  // Simulate in viewport coordinates. The document can scroll underneath.
  let frame = 0, last = 0, remainder = 0, quiet = 0;
  const gravity = 1480;
  const limit = (n, lo, hi) => Math.min(Math.max(lo, n), Math.max(lo, hi));
  const bounds = r => {
    const view = visualViewport;
    return {left:0, top:0, right:Math.min(view?.width ?? innerWidth,innerWidth),
      floor:Math.min(r.bottom-3,view?.height ?? innerHeight)};
  };
  function paint(body, r) {
    const {tile} = body.item;
    tile.style.setProperty('--scatter-x', (body.x-r.left).toFixed(2)+'px');
    tile.style.setProperty('--scatter-y', (body.y-r.top).toFixed(2)+'px');
    let sx = 1, sy = 1;
    if (!motion.matches) {
      const stretch = Math.min(.15, Math.abs(body.vy)/6300) * (1-body.impact);
      const squash = body.impact*.32;
      sx += (body.wall ? -squash : squash*.67) - stretch*.5;
      sy += (body.wall ? squash*.67 : -squash) + stretch;
    }
    tile.style.setProperty('--shape-x',sx.toFixed(3));
    tile.style.setProperty('--shape-y',sy.toFixed(3));
    tile.style.setProperty('--scatter-tilt',body.angle.toFixed(2)+'deg');
  }
  function impact(body, speed, wall) {
    if (speed<90) return;
    body.impact = Math.max(body.impact,Math.min(1,speed/620));
    body.wall = wall;
  }
  function collideEdge(b, box) {
    const {rx,ry}=b.item.shape;
    const left=box.left+rx+3,right=box.right-rx-3;
    if (b.x < left || b.x > right) {
      const sign = b.x < left ? 1 : -1;
      b.x = sign === 1 ? left : right;
      if (b.vx*sign < 0) {
        impact(b,Math.abs(b.vx),true);
        b.vx *= -.66;
        b.spin += sign*limit(b.vy*.12,-125,125);
      }
    }
    if (b.y < box.top+ry) {
      b.y = box.top+ry;
      if (b.vy < 0) {
        impact(b,-b.vy,false);
        b.vy *= -.55;
      }
    }
    if (b.y >= box.floor-ry) {
      b.y = box.floor-ry;
      if (b.vy > 0) {
        impact(b,b.vy,false);
        b.vy = b.vy>70 ? -.47*b.vy : 0;
        b.spin += limit(b.vx*.48,-300,300);
        b.vx *= .81;
      }
    }
  }
  function collidePair(a,b) {
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const nx=len>.001 ? dx/len : 1,ny=len>.001 ? dy/len : 0;
    const rx=a.item.shape.rx+b.item.shape.rx,ry=a.item.shape.ry+b.item.shape.ry;
    const distance=1/Math.hypot(nx/rx,ny/ry);
    if (len>=distance) return;
    const push=(distance-len)*.51;
    a.x-=nx*push; a.y-=ny*push;
    b.x+=nx*push; b.y+=ny*push;
    const closing=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if (closing>=0) return;
    const j=-closing*(closing < -85 ? .77 : .5);
    a.vx-=j*nx; a.vy-=j*ny;
    b.vx+=j*nx; b.vy+=j*ny;
    impact(a,-closing,Math.abs(nx)>.7);
    impact(b,-closing,Math.abs(nx)>.7);
    if (closing < -75) { a.spin+=j*.19; b.spin-=j*.19; }
  }
  function run(t) {
    frame=0;
    if (!active || motion.matches) return;
    const rect=grid.getBoundingClientRect(), box=bounds(rect);
    const bodies=points.map(item=>item.body).filter(b=>b &&
      !b.item.tile.classList.contains('is-placed') && gesture?.piece!==b.item);
    if (!bodies.length) { last=0; remainder=0; return; }
    remainder += last ? Math.min(.043,(t-last)/1000) : 1/60;
    last=t;
    const dt=1/120;
    const targets=bodies.some(b=>b.tossed) ? points.map(item=>zone(item)) : [];
    while (remainder>=dt) {
      remainder-=dt;
      for (const b of bodies) {
        b.wait-=dt;
        if (b.wait>0 || b.captured) continue;
        const oldX=b.x,oldY=b.y;
        b.x+=b.vx*dt;
        b.y+=(b.vy+=gravity*dt)*dt;
        b.vx*=.998;
        b.angle+=b.spin*dt;
        b.spin*=b.y>=box.floor-b.item.shape.ry-1 ? .88 : .993;
        b.impact*=.90;
        collideEdge(b,box);
        if (b.tossed) {
          const hit=sweptTarget(b.item,oldX,oldY,b.x,b.y,targets);
          if (hit) {
            b.captured=true;
            returnTile(b.item,flyer(b.item,hit),hit,hit.item);
          }
        }
      }
      const live=bodies.filter(b=>b.wait<=0 && !b.captured);
      for (let pass=0;pass<5;pass++) {
        for (let i=0;i<live.length;i++) for (let j=i+1;j<live.length;j++) {
          collidePair(live[i],live[j]);
        }
        for (const b of live) collideEdge(b,box);
      }
    }
    const still=bodies.every(b=>b.wait<=0 && Math.hypot(b.vx,b.vy)<19 && Math.abs(b.spin)<12 && b.impact<.04);
    quiet=still ? quiet+1 : 0;
    for (const b of bodies) {
      if (b.captured) continue;
      if (still) {
        const a=((b.angle+180)%360+360)%360-180;
        b.angle=a+(limit(a,-33,33)-a)*.23;
      }
      if (quiet>18) {
        b.vx=b.vy=b.spin=b.impact=0;
        // Keep the settled text legible without making every glyph upright.
        const a=((b.angle+180)%360+360)%360-180;
        b.angle=limit(a,-33,33);
      }
      paint(b,rect);
    }
    if (quiet<=18) frame=requestAnimationFrame(run);
    else { last=0; remainder=0; }
  }
  function wake() {
    quiet=0;
    if (!frame && active && !motion.matches) frame=requestAnimationFrame(run);
  }
  function release(piece,p,vx,vy) {
    const r=grid.getBoundingClientRect(), box=bounds(r);
    const b=piece.body;
    if (motion.matches) { layoutScatter(); return; }
    const {rx,ry}=piece.shape;
    Object.assign(b,{x:limit(p.x,rx+3,box.right-rx-3),
      y:limit(p.y,ry,box.floor-ry),
      vx,vy,wait:0,tossed:Math.hypot(vx,vy)>105,impact:0,spin:limit(vx*.28,-610,610)});
    paint(b,r);
    wake();
  }
  function syncArea() {
    if (!active) return;
    for (const item of points) item.shape=matchTypography(item,item.tile);
    grid.style.removeProperty('--scatter-height');
    if (motion.matches) { layoutScatter(); return; }
    const r=grid.getBoundingClientRect(), box=bounds(r);
    for (const item of points) {
      if (!item.body || item.tile.classList.contains('is-placed')) continue;
      collideEdge(item.body,box);
      paint(item.body,r);
    }
    wake();
  }
  addEventListener('resize',syncArea,{passive:true});
  visualViewport?.addEventListener('resize',syncArea,{passive:true});
  motion.addEventListener('change',() => {
    if (!active) return;
    if (motion.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame=last=remainder=0;
      layoutScatter();
    } else {
      for (const item of points) Object.assign(item.body,center(item.tile),{vx:0,vy:0,wait:0,tossed:false,impact:0,spin:0});
      syncArea();
    }
  });

  function begin() {
    if (active) return;
    clearCredits();
    active = true;
    ++epoch;
    const origin = points.map(item => center(item.slot));
    placed.clear();
    byTile.clear();
    grid.replaceChildren();
    const shuffled = [...points];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i],shuffled[j]] = [shuffled[j],shuffled[i]];
    }
    shuffled.forEach(item => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'puzzle-piece';
      tile.textContent = item.glyph;
      tile.dataset.piece = item.id;
      tile.setAttribute('aria-label', `字 ${item.glyph}，第 ${item.id+1} 个字`);
      tile.setAttribute('aria-pressed','false');
      tile.style.setProperty('--piece-shade',item.shade);
      item.tile = tile;
      byTile.set(tile,item);
      grid.append(tile);
      item.shape=matchTypography(item,tile);
    });
    count.textContent = `0 / ${points.length}`;
    tray.hidden = false;
    scatterSeed = (Math.random()*4294967296) >>> 0;
    grid.style.removeProperty('--scatter-height');
    if (motion.matches) layoutScatter();
    title.classList.add('is-playing');
    document.body.classList.add('is-title-puzzle');
    trigger.hidden = true;
    const r=grid.getBoundingClientRect(), box=bounds(r);
    shuffled.forEach((item,index) => {
      const start=motion.matches ? center(item.tile) : origin[item.id];
      const {rx,ry}=item.shape;
      const x=limit(start.x,rx+3,box.right-rx-3);
      const y=limit(start.y,ry,box.floor-ry);
      const dest=rx+(box.right-rx*2)*(index+(.08+Math.random()*.84))/shuffled.length;
      const airtime=Math.max(.30,Math.sqrt(2*Math.max(0,box.floor-ry-y)/gravity));
      item.body={item,x,y,vx:motion.matches ? 0 : (dest-x)/airtime,vy:0,
        wait:motion.matches ? 0 : index*.025,angle:motion.matches ? 0 : (Math.random()-.5)*16,
        spin:motion.matches ? 0 : (Math.random()-.5)*285,
        tossed:false,captured:false,impact:0,wall:false};
      if (!motion.matches) paint(item.body,r);
    });
    wake();
    tray.querySelector('.puzzle-exit').focus({preventScroll:true});
  }

  function zone(item, precise=false) {
    if (placed.has(item.id)) return null;
    const r=item.slot.getBoundingClientRect();
    const x=r.left+r.width/2,y=r.top+r.height/2;
    if (y<0 || y>=innerHeight || x<0 || x>=innerWidth) return null;
    return {item,x,y,rx:Math.max(precise ? 20 : 29,r.width*.65),ry:Math.max(24,r.height*.55)};
  }
  function target(piece,x,y,precise=false) {
    return points.map(item=>item.glyph===piece.glyph ? zone(item,precise) : null)
      .filter(z=>z && Math.abs(x-z.x)<=z.rx && Math.abs(y-z.y)<=z.ry)
      .sort((a,b)=>(x-a.x)**2+(y-a.y)**2-(x-b.x)**2-(y-b.y)**2)[0]?.item;
  }
  function sweptTarget(piece,x0,y0,x1,y1,zones) {
    let best=null;
    for (const z of zones) {
      if (!z || z.item.glyph!==piece.glyph || placed.has(z.item.id)) continue;
      // Project the path onto the centre of the hit ellipse, scaled per axis.
      const dx=(x1-x0)/z.rx,dy=(y1-y0)/z.ry;
      const ox=(x0-z.x)/z.rx,oy=(y0-z.y)/z.ry;
      const t=limit(-(ox*dx+oy*dy)/(dx*dx+dy*dy || 1),0,1);
      const distance=(ox+t*dx)**2+(oy+t*dy)**2;
      if (distance<=1 && (!best || distance<best.distance)) {
        best={item:z.item,x:x0+(x1-x0)*t,y:y0+(y1-y0)*t,distance};
      }
    }
    return best;
  }
  function returnTile(piece, el, from, slot, vx=0, vy=0) {
    piece.tile.classList.remove('is-dragging');
    if (!slot) {
      removeFlight(el);
      release(piece,from,vx,vy);
      return;
    }
    const hadFocus = document.activeElement === piece.tile;
    placed.add(slot.id);
    piece.tile.classList.add('is-placed');
    if (hadFocus) {
      ([...byTile.keys()].find(tile => !tile.classList.contains('is-placed'))
        ?? tray.querySelector('.puzzle-exit')).focus({preventScroll:true});
    }
    showSelection(null);
    const reveal = () => {
      slot.slot.classList.add('is-restored');
      const finished = title.querySelectorAll('.is-restored').length;
      count.textContent = `${finished} / ${points.length}`;
      if (finished === points.length) finishPuzzle();
    };
    if (!el) { reveal(); return; }
    glide(el,[{transform:transform(from)},{transform:transform(center(slot.slot)),opacity:.72}],
      {duration:190,easing:'cubic-bezier(.18,.7,.24,1)'},reveal);
  }

  trigger.addEventListener('click',begin);
  function exitPuzzle() {
    stop();
    jumpToTitle();
    trigger.focus({preventScroll:true});
  }
  tray.querySelector('.puzzle-exit').addEventListener('click',exitPuzzle);
  addEventListener('keydown',event => {
    if (active && event.key==='Escape') { event.preventDefault(); exitPuzzle(); }
  });
  grid.addEventListener('click',event => {
    const tile = event.target.closest('.puzzle-piece');
    const piece = byTile.get(tile);
    if (!active || !piece || suppress === tile || tile.classList.contains('is-placed')) return;
    if (event.detail === 0) {
      const slot = points.find(item => item.glyph === piece.glyph && !placed.has(item.id));
      if (slot) returnTile(piece,null,null,slot);
    } else {
      showSelection(piece === selected ? null : piece);
    }
  });
  title.addEventListener('click',event => {
    if (!active || !selected || event.target === trigger) return;
    const slot = target(selected,event.clientX,event.clientY,true);
    if (!slot) return;
    const start = center(selected.tile);
    returnTile(selected,flyer(selected,start),start,slot);
  });
  grid.addEventListener('pointerdown',event => {
    const tile = event.target.closest('.puzzle-piece');
    const piece = byTile.get(tile);
    if (!active || !piece || gesture || !event.isPrimary || event.button !== 0) return;
    gesture = {id:event.pointerId,piece,x:event.clientX,y:event.clientY,el:null,
      samples:[{x:event.clientX,y:event.clientY,t:event.timeStamp}]};
    tile.setPointerCapture(event.pointerId);
  });
  grid.addEventListener('pointermove',event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const p = {x:event.clientX,y:event.clientY};
    gesture.samples.push({...p,t:event.timeStamp});
    gesture.samples=gesture.samples.filter(s=>event.timeStamp-s.t<=100).slice(-12);
    if (!gesture.el) {
      if (Math.hypot(p.x-gesture.x,p.y-gesture.y) < 5) return;
      gesture.el = flyer(gesture.piece,p);
      gesture.piece.tile.classList.add('is-dragging');
      showSelection(gesture.piece);
    }
    gesture.el.style.transform = transform(p);
  });
  function endGesture(event) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const {piece,el,samples} = gesture;
    gesture = null;
    if (!el) { wake(); return; }
    suppress = piece.tile;
    setTimeout(() => { if (suppress === piece.tile) suppress = null; },0);
    const dropped=event.type==='pointerup';
    const p=dropped ? {x:event.clientX,y:event.clientY} : samples.at(-1);
    const slot=dropped ? target(piece,p.x,p.y) : null;
    const oldest=samples.find(s=>event.timeStamp-s.t<=115);
    let vx=0,vy=0;
    if (dropped && oldest && event.timeStamp-samples.at(-1).t<85) {
      const seconds=Math.max(.019,(event.timeStamp-oldest.t)/1000);
      vx=(p.x-oldest.x)/seconds;
      vy=(p.y-oldest.y)/seconds;
      const cap=Math.min(1,2200/(Math.hypot(vx,vy)||1));
      vx*=cap;
      vy*=cap;
    }
    returnTile(piece,el,p,slot,vx,vy);
    if (!slot) showSelection(null);
  }
  grid.addEventListener('pointerup',endGesture);
  grid.addEventListener('pointercancel',endGesture);
  grid.addEventListener('lostpointercapture',endGesture);
  trigger.hidden = false;
})();
