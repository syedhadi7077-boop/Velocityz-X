/* =================================================================
   VELOCITY X — MAIN SCRIPT
   Sections: Loader / Smooth Scroll / Nav / Hero 3D / Scroll Reveals /
             Magnetic Buttons / Counters / Graph / Gallery / Forms
   ================================================================= */

document.getElementById('year').textContent = new Date().getFullYear();

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------
   1. LOADER
   ----------------------------------------------------------------- */
(function loader(){
  const loaderEl = document.getElementById('loader');
  const fill = document.getElementById('loaderFill');
  const pct = document.getElementById('loaderPct');
  let progress = 0;

  const tick = setInterval(() => {
    progress += Math.random() * 18;
    if (progress >= 100) {
      progress = 100;
      clearInterval(tick);
      fill.style.width = '100%';
      pct.textContent = '100';
      setTimeout(finish, 320);
    } else {
      fill.style.width = progress + '%';
      pct.textContent = String(Math.floor(progress)).padStart(2, '0');
    }
  }, 140);

  function finish(){
    loaderEl.classList.add('hidden');
    document.body.style.overflow = '';
    playIntro();
    setTimeout(() => { loaderEl.style.display = 'none'; }, 850);
  }

  document.body.style.overflow = 'hidden';
})();

/* -----------------------------------------------------------------
   2. SMOOTH SCROLL (Lenis) + ScrollTrigger sync
   ----------------------------------------------------------------- */
let lenis;
if (!prefersReducedMotion && window.Lenis) {
  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// In-page anchor links respect Lenis smooth scroll
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    closeMobileNav();
    if (lenis) lenis.scrollTo(target, { offset: -70 });
    else target.scrollIntoView({ behavior: 'smooth' });
  });
});

/* -----------------------------------------------------------------
   3. NAVIGATION — scroll state, active link, mobile toggle
   ----------------------------------------------------------------- */
const navEl = document.getElementById('siteNav');
const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
const navIndicator = document.getElementById('navIndicator');
const navToggle = document.getElementById('navToggle');
const navMobile = document.getElementById('navMobile');

function updateNavIndicator(link){
  if (!link || window.innerWidth <= 840) return;
  const rect = link.getBoundingClientRect();
  const parentRect = link.parentElement.getBoundingClientRect();
  navIndicator.style.left = (rect.left - parentRect.left) + 'px';
  navIndicator.style.width = rect.width + 'px';
}

window.addEventListener('scroll', () => {
  navEl.classList.toggle('scrolled', window.scrollY > 40);
}, { passive: true });

function closeMobileNav(){
  navMobile.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

navToggle.addEventListener('click', () => {
  const isOpen = navMobile.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(isOpen));
  document.body.style.overflow = isOpen ? 'hidden' : '';
});

const sections = ['home','models','performance','technology','gallery','about','contact']
  .map(id => document.getElementById(id)).filter(Boolean);

sections.forEach(sec => {
  ScrollTrigger.create({
    trigger: sec,
    start: 'top 40%',
    end: 'bottom 40%',
    onEnter: () => setActive(sec.id),
    onEnterBack: () => setActive(sec.id),
  });
});

function setActive(id){
  navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + id));
  const activeTop = document.querySelector('.nav-links .nav-link.active');
  updateNavIndicator(activeTop);
}
window.addEventListener('resize', () => {
  const activeTop = document.querySelector('.nav-links .nav-link.active');
  updateNavIndicator(activeTop);
});

/* -----------------------------------------------------------------
   4. HERO — Three.js procedural wireframe supercar
   ----------------------------------------------------------------- */
let heroScene = { mouseX: 0, mouseY: 0 };

function initHero(){
  const canvas = document.getElementById('heroCanvas');
  if (!canvas || !window.THREE) return;

  const heroSection = document.querySelector('.hero');
  let width = heroSection.clientWidth;
  let height = heroSection.clientHeight;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050505, 0.035);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(0, 1.7, 8.5);
  camera.lookAt(0, 0.3, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.setClearColor(0x000000, 0);

  /* ---- Lighting: luxury 3-point + rim ---- */
  const key = new THREE.SpotLight(0xffffff, 45, 30, Math.PI / 6, 0.4, 1.4);
  key.position.set(6, 8, 6);
  scene.add(key);

  const rim = new THREE.PointLight(0xD90429, 22, 20, 2);
  rim.position.set(-5, 2, -4);
  scene.add(rim);

  const fill = new THREE.PointLight(0x8899ff, 6, 15, 2);
  fill.position.set(-4, 3, 5);
  scene.add(fill);

  const ambient = new THREE.AmbientLight(0x222233, 1.1);
  scene.add(ambient);

  /* ---- Ground reflection plane ---- */
  const groundGeo = new THREE.PlaneGeometry(60, 60);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x050505, metalness: 0.9, roughness: 0.25, transparent: true, opacity: 0.6
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.92;
  scene.add(ground);

  const gridHelper = new THREE.GridHelper(60, 60, 0x330a12, 0x111111);
  gridHelper.position.y = -0.91;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.35;
  scene.add(gridHelper);

  /* ---- Procedural low-poly supercar group ---- */
  const carGroup = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0d0d0f, metalness: 0.85, roughness: 0.22, envMapIntensity: 1
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xD90429, transparent: true, opacity: 0.65 });
  const silverEdgeMat = new THREE.LineBasicMaterial({ color: 0xB8BCC4, transparent: true, opacity: 0.35 });

  function addWireBody(geo, mat, x, y, z){
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    carGroup.add(mesh);
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(geo), mat === bodyMat ? silverEdgeMat : edgeMat);
    wire.position.copy(mesh.position);
    carGroup.add(wire);
    return mesh;
  }

  // Lower chassis wedge
  const chassisGeo = new THREE.BoxGeometry(4.6, 0.5, 2.0);
  addWireBody(chassisGeo, bodyMat, 0, -0.35, 0);

  // Cabin wedge (tapered via scale)
  const cabinGeo = new THREE.BoxGeometry(2.0, 0.55, 1.6);
  const cabinMesh = addWireBody(cabinGeo, bodyMat, -0.1, 0.15, 0);
  cabinMesh.rotation.z = -0.03;

  // Nose wedge
  const noseGeo = new THREE.CylinderGeometry(0.05, 0.5, 1.7, 4, 1);
  const noseMesh = addWireBody(noseGeo, bodyMat, 2.55, -0.28, 0);
  noseMesh.rotation.z = Math.PI / 2;
  noseMesh.rotation.y = Math.PI / 4;
  noseMesh.scale.set(1, 1, 0.72);

  // Tail wedge
  const tailGeo = new THREE.CylinderGeometry(0.06, 0.42, 1.3, 4, 1);
  const tailMesh = addWireBody(tailGeo, bodyMat, -2.35, -0.24, 0);
  tailMesh.rotation.z = -Math.PI / 2;
  tailMesh.rotation.y = Math.PI / 4;
  tailMesh.scale.set(1, 1, 0.68);

  // Rear wing
  const wingGeo = new THREE.BoxGeometry(1.5, 0.05, 0.55);
  addWireBody(wingGeo, bodyMat, -2.55, 0.42, 0);
  const strutGeoL = new THREE.BoxGeometry(0.06, 0.32, 0.06);
  addWireBody(strutGeoL, bodyMat, -2.55, 0.2, 0.4);
  addWireBody(strutGeoL, bodyMat, -2.55, 0.2, -0.4);

  // Wheels (glowing rims)
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x050505, metalness: 0.5, roughness: 0.6 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xD90429, metalness: 0.3, roughness: 0.4, emissive: 0xD90429, emissiveIntensity: 0.25 });
  const wheelPositions = [
    [1.55, -0.75, 1.05], [1.55, -0.75, -1.05],
    [-1.55, -0.75, 1.05], [-1.55, -0.75, -1.05]
  ];
  wheelPositions.forEach(([x,y,z]) => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(x,y,z);
    wheel.rotation.x = Math.PI / 2;
    carGroup.add(wheel);
    const rimGeo = new THREE.TorusGeometry(0.3, 0.035, 8, 12);
    const rim2 = new THREE.Mesh(rimGeo, rimMat);
    rim2.position.set(x, y, z + (z > 0 ? 0.18 : -0.18));
    rim2.rotation.y = Math.PI / 2;
    carGroup.add(rim2);
  });

  // Headlights — emissive strips
  const headlightGeo = new THREE.BoxGeometry(0.08, 0.08, 0.35);
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.2 });
  [0.62, -0.62].forEach(z => {
    const hl = new THREE.Mesh(headlightGeo, headlightMat);
    hl.position.set(3.35, -0.15, z);
    carGroup.add(hl);
    const glow = new THREE.PointLight(0xffffff, 3.5, 4, 2);
    glow.position.copy(hl.position);
    carGroup.add(glow);
  });

  // Taillights — crimson
  const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xD90429, emissive: 0xD90429, emissiveIntensity: 2.4 });
  [0.55, -0.55].forEach(z => {
    const tl = new THREE.Mesh(headlightGeo, tailLightMat);
    tl.position.set(-2.95, -0.1, z);
    carGroup.add(tl);
  });

  carGroup.position.y = 0.05;
  scene.add(carGroup);

  /* ---- Floating ambient particles ---- */
  const particleCount = 220;
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++){
    positions[i*3]     = (Math.random() - 0.5) * 24;
    positions[i*3 + 1] = Math.random() * 8 - 1;
    positions[i*3 + 2] = (Math.random() - 0.5) * 20;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xD90429, size: 0.028, transparent: true, opacity: 0.55, sizeAttenuation: true
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  /* ---- Interaction: mouse parallax on camera ---- */
  window.addEventListener('pointermove', (e) => {
    heroScene.mouseX = (e.clientX / window.innerWidth) - 0.5;
    heroScene.mouseY = (e.clientY / window.innerHeight) - 0.5;
  }, { passive: true });

  /* ---- Resize ---- */
  window.addEventListener('resize', () => {
    width = heroSection.clientWidth;
    height = heroSection.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });

  /* ---- Render loop ---- */
  const clock = new THREE.Clock();
  let heroVisible = true;
  const heroObserver = new IntersectionObserver((entries) => {
    heroVisible = entries[0].isIntersecting;
  });
  heroObserver.observe(heroSection);

  function animate(){
    requestAnimationFrame(animate);
    if (!heroVisible) return;
    const t = clock.getElapsedTime();

    carGroup.rotation.y = Math.sin(t * 0.15) * 0.12 + heroScene.mouseX * 0.35;
    carGroup.position.y = 0.05 + Math.sin(t * 0.6) * 0.035;

    camera.position.x += (heroScene.mouseX * 1.4 - (camera.position.x)) * 0.04;
    camera.position.y += (1.7 - heroScene.mouseY * 0.7 - camera.position.y) * 0.04;
    camera.lookAt(0, 0.25, 0);

    particles.rotation.y = t * 0.015;

    renderer.render(scene, camera);
  }
  animate();
}

if (window.THREE) initHero();

/* -----------------------------------------------------------------
   5. INTRO TIMELINE (after loader completes)
   ----------------------------------------------------------------- */
function playIntro(){
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });

  tl.to('.hero-title .reveal-mask > span', {
      y: 0, duration: 1.1, stagger: 0.12,
    }, 0.1)
    .to('.hero-hud', { opacity: 1, duration: 0.8 }, 0.5)
    .to('.hero-tagline .reveal-line > span, .eyebrow.reveal-line > span', { y: 0, duration: 0.8 }, 0.6)
    .to('.hero-desc.reveal-fade, .hero-actions.reveal-fade', { opacity: 1, y: 0, duration: 0.9, stagger: 0.12 }, 0.75);
}

// Set initial states for hero reveal elements
gsap.set('.hero-title .reveal-mask > span', { y: '110%' });
gsap.set('.hero-tagline .reveal-line > span, .eyebrow.reveal-line > span', { y: '120%' });
gsap.set('.hero-desc.reveal-fade, .hero-actions.reveal-fade', { opacity: 0, y: 24 });

/* -----------------------------------------------------------------
   6. SCROLL-TRIGGERED SECTION REVEALS
   ----------------------------------------------------------------- */
gsap.utils.toArray('.section-head').forEach(el => {
  gsap.from(el.children, {
    scrollTrigger: { trigger: el, start: 'top 80%' },
    y: 34, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out'
  });
});

gsap.utils.toArray('.model-card').forEach((card, i) => {
  gsap.from(card, {
    scrollTrigger: { trigger: card, start: 'top 85%' },
    y: 60, opacity: 0, duration: 0.9, delay: i * 0.08, ease: 'power3.out'
  });
});

gsap.utils.toArray('.tech-card.reveal-up').forEach((card, i) => {
  gsap.from(card, {
    scrollTrigger: { trigger: card, start: 'top 88%' },
    y: 40, opacity: 0, duration: 0.8, delay: (i % 3) * 0.1, ease: 'power3.out'
  });
});

gsap.utils.toArray('.masonry-item').forEach((item, i) => {
  gsap.from(item, {
    scrollTrigger: { trigger: item, start: 'top 90%' },
    scale: 0.85, opacity: 0, duration: 0.7, delay: (i % 4) * 0.06, ease: 'power3.out'
  });
});

gsap.from('.about-copy > *', {
  scrollTrigger: { trigger: '.about-copy', start: 'top 80%' },
  y: 30, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out'
});

gsap.utils.toArray('.timeline-item').forEach((item, i) => {
  gsap.from(item, {
    scrollTrigger: { trigger: item, start: 'top 88%' },
    x: 24, opacity: 0, duration: 0.7, delay: i * 0.06, ease: 'power3.out'
  });
});

gsap.from('.contact-left > *', {
  scrollTrigger: { trigger: '.contact-left', start: 'top 80%' },
  y: 26, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out'
});
gsap.from('.contact-form > *', {
  scrollTrigger: { trigger: '.contact-form', start: 'top 80%' },
  y: 26, opacity: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out'
});

/* -----------------------------------------------------------------
   7. MAGNETIC BUTTONS
   ----------------------------------------------------------------- */
document.querySelectorAll('.magnetic').forEach(btn => {
  let bound = btn.getBoundingClientRect();
  btn.addEventListener('mouseenter', () => bound = btn.getBoundingClientRect());
  btn.addEventListener('mousemove', (e) => {
    const relX = e.clientX - bound.left - bound.width / 2;
    const relY = e.clientY - bound.top - bound.height / 2;
    gsap.to(btn, { x: relX * 0.28, y: relY * 0.45, duration: 0.4, ease: 'power2.out' });
  });
  btn.addEventListener('mouseleave', () => {
    gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
  });
});

/* -----------------------------------------------------------------
   8. MODEL CARD TILT
   ----------------------------------------------------------------- */
document.querySelectorAll('[data-tilt]').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(card, { rotateY: px * 6, rotateX: -py * 6, duration: 0.5, ease: 'power2.out', transformPerspective: 900 });
  });
  card.addEventListener('mouseleave', () => {
    gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.6, ease: 'power3.out' });
  });
});

/* -----------------------------------------------------------------
   9. PERFORMANCE COUNTERS + BARS + GRAPH DRAW
   ----------------------------------------------------------------- */
ScrollTrigger.create({
  trigger: '.perf-grid',
  start: 'top 75%',
  once: true,
  onEnter: () => {
    document.querySelectorAll('.perf-num').forEach(el => {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimal || '0', 10);
      const suffix = el.dataset.suffix || '';
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target, duration: 2, ease: 'power2.out',
        onUpdate: () => {
          el.textContent = (decimals ? obj.val.toFixed(decimals) : Math.floor(obj.val).toLocaleString()) + suffix;
        }
      });
    });
    document.querySelectorAll('.perf-bar span').forEach(el => {
      el.style.width = el.dataset.fill + '%';
    });
  }
});

ScrollTrigger.create({
  trigger: '.perf-graph-wrap',
  start: 'top 80%',
  once: true,
  onEnter: () => {
    ['torqueLine', 'hpLine'].forEach((id, i) => {
      const path = document.getElementById(id);
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      gsap.to(path.style, { strokeDashoffset: 0, duration: 1.8, delay: i * 0.15, ease: 'power2.inOut' });
    });
  }
});

/* -----------------------------------------------------------------
   10. GALLERY LIGHTBOX
   ----------------------------------------------------------------- */
const lightbox = document.getElementById('lightbox');
const lightboxCanvas = document.getElementById('lightboxCanvas');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');

document.querySelectorAll('.masonry-item').forEach(item => {
  item.addEventListener('click', () => {
    const styleVars = getComputedStyle(item);
    lightboxCanvas.style.background = `linear-gradient(150deg, ${styleVars.getPropertyValue('--h1')}, ${styleVars.getPropertyValue('--h2')} 55%, ${styleVars.getPropertyValue('--h3')} 130%)`;
    lightboxCaption.textContent = item.dataset.caption;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  });
});

function closeLightbox(){
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

/* -----------------------------------------------------------------
   11. FORMS (front-end only — no backend wired up)
   ----------------------------------------------------------------- */
const contactForm = document.getElementById('contactForm');
contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const submitBtn = contactForm.querySelector('.form-submit');
  const submitText = document.getElementById('submitText');
  submitBtn.classList.add('sent');
  submitText.textContent = 'Enquiry Sent';
  setTimeout(() => {
    submitBtn.classList.remove('sent');
    submitText.textContent = 'Send Enquiry';
    contactForm.reset();
  }, 2600);
});

const newsletterForm = document.getElementById('newsletterForm');
newsletterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = newsletterForm.querySelector('button');
  const icon = btn.querySelector('i');
  icon.className = 'fa-solid fa-check';
  setTimeout(() => {
    icon.className = 'fa-solid fa-arrow-right';
    newsletterForm.reset();
  }, 2200);
});

/* -----------------------------------------------------------------
   12. HERO HUD — animated coordinates (cosmetic telemetry detail)
   ----------------------------------------------------------------- */
(function hudTicker(){
  const lat = document.getElementById('hudLat');
  const lng = document.getElementById('hudLng');
  if (!lat || !lng) return;
  let base = { lat: 25.276, lng: 55.296 };
  setInterval(() => {
    base.lat += (Math.random() - 0.5) * 0.0006;
    base.lng += (Math.random() - 0.5) * 0.0006;
    lat.textContent = base.lat.toFixed(3) + '° N';
    lng.textContent = base.lng.toFixed(3) + '° E';
  }, 1800);
})();
