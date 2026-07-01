/* Jonathan Tolentino, P.A. — site interactions & WebGL scenes (liquid-glass edition) */
(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Mobile nav toggle ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.classList.toggle("active", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.classList.remove("active");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
      );
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    }
  }

  /* ---------- Animated stat counters ---------- */
  var counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    var counterIO = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var target = parseFloat(el.getAttribute("data-count"));
          var suffix = el.getAttribute("data-suffix") || "";
          var duration = 1400;
          var start = null;
          function step(ts) {
            if (!start) start = ts;
            var progress = Math.min((ts - start) / duration, 1);
            var eased = 1 - Math.pow(1 - progress, 3);
            var value = target * eased;
            el.textContent = (target % 1 === 0 ? Math.round(value) : value.toFixed(1)) + suffix;
            if (progress < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
          counterIO.unobserve(el);
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach(function (el) { counterIO.observe(el); });
  }

  /* ---------- 3D tilt cards, lerp-smoothed (no keyframes, no instant snap) ---------- */
  var isTouch = window.matchMedia("(hover: none)").matches;
  var tiltState = [];
  document.querySelectorAll(".tilt-card").forEach(function (card) {
    var inner = card.querySelector(".tilt-card-inner");
    if (!inner) return;
    var state = { inner: inner, tx: 0, ty: 0, cx: 0, cy: 0 };
    tiltState.push(state);
    if (!isTouch) {
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        state.tx = (e.clientX - rect.left) / rect.width - 0.5;
        state.ty = (e.clientY - rect.top) / rect.height - 0.5;
      });
      card.addEventListener("mouseleave", function () {
        state.tx = 0;
        state.ty = 0;
      });
    }
  });
  if (tiltState.length && !prefersReducedMotion) {
    (function tiltLoop() {
      tiltState.forEach(function (s) {
        s.cx += (s.tx - s.cx) * 0.12;
        s.cy += (s.ty - s.cy) * 0.12;
        s.inner.style.transform =
          "rotateX(" + (s.cy * -10).toFixed(2) + "deg) rotateY(" + (s.cx * 12).toFixed(2) + "deg)";
      });
      requestAnimationFrame(tiltLoop);
    })();
  }

  /* ---------- FAQ accordions: close siblings ---------- */
  document.querySelectorAll(".faq-item").forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      var group = item.closest(".faq-list");
      if (!group) return;
      group.querySelectorAll(".faq-item").forEach(function (other) {
        if (other !== item) other.removeAttribute("open");
      });
    });
  });

  /* ---------- Scroll cue: JS-driven pulse (replaces CSS @keyframes) ---------- */
  var scrollCue = document.querySelector(".scroll-cue .line");
  if (scrollCue && !prefersReducedMotion) {
    (function pulse(ts) {
      var t = (ts || 0) / 1000;
      var s = (Math.sin(t * 1.6) + 1) / 2;
      scrollCue.style.transform = "scaleY(" + (0.35 + s * 0.65).toFixed(3) + ")";
      scrollCue.style.opacity = (0.5 + s * 0.5).toFixed(2);
      requestAnimationFrame(pulse);
    })();
    window.addEventListener("scroll", function () {
      var cue = document.querySelector(".scroll-cue");
      if (cue) cue.style.opacity = window.scrollY > 80 ? "0" : "1";
    });
  }

  /* =====================================================================
     WebGL scenes — real recognizable glass forms per practice area,
     driven by scroll position in real time (not just autoplay).
     ===================================================================== */
  function scrollProgress(container) {
    var rect = container.getBoundingClientRect();
    var vh = window.innerHeight;
    var raw = 1 - (rect.top + rect.height / 2) / (vh + rect.height);
    return Math.max(-1, Math.min(1, raw * 2));
  }

  function glassMaterial(color, opts) {
    opts = opts || {};
    return new THREE.MeshPhysicalMaterial(Object.assign({
      color: color,
      metalness: 0.08,
      roughness: 0.12,
      transmission: 0.55,
      thickness: 1.1,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      ior: 1.45,
      reflectivity: 0.6,
      transparent: true,
      opacity: 0.96,
    }, opts));
  }

  function metalMaterial(color, opts) {
    opts = opts || {};
    return new THREE.MeshPhysicalMaterial(Object.assign({
      color: color,
      metalness: 0.65,
      roughness: 0.3,
      clearcoat: 0.4,
    }, opts));
  }

  function addLights(scene) {
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    var copper = new THREE.PointLight(0xe2a06a, 2.4, 22);
    copper.position.set(4, 3, 5);
    scene.add(copper);
    var blue = new THREE.PointLight(0x8fb8c4, 1.8, 22);
    blue.position.set(-5, -2, 4);
    scene.add(blue);
    var rim = new THREE.DirectionalLight(0xffffff, 0.8);
    rim.position.set(-3, 5, -4);
    scene.add(rim);
  }

  /* ---- model builders: each returns a THREE.Group ---- */
  function makeGlassBlob() {
    var group = new THREE.Group();
    var geo = new THREE.IcosahedronGeometry(2.1, 4);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var n = Math.sin(x * 1.6) * Math.cos(y * 1.4) * Math.sin(z * 1.2);
      var len = Math.sqrt(x * x + y * y + z * z) || 1;
      var scale = 1 + n * 0.14;
      pos.setXYZ(i, (x / len) * len * scale, (y / len) * len * scale, (z / len) * len * scale);
    }
    geo.computeVertexNormals();
    var mesh = new THREE.Mesh(geo, glassMaterial(0xe2c9a6, { transmission: 0.65, roughness: 0.08 }));
    group.add(mesh);
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), metalMaterial(0xc97f45, { roughness: 0.35 }));
    group.add(core);
    return group;
  }

  function makePiggyBank() {
    var group = new THREE.Group();
    var mat = glassMaterial(0xe8c4b0, { transmission: 0.6, roughness: 0.1 });
    var body = new THREE.Mesh(new THREE.SphereGeometry(1.3, 48, 32), mat);
    body.scale.set(1.15, 0.92, 1);
    group.add(body);

    var snout = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 24), mat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 1.28);
    group.add(snout);

    var nostrilMat = metalMaterial(0x2a2320, { roughness: 0.6, metalness: 0.2 });
    [-0.16, 0.16].forEach(function (nx) {
      var nostril = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), nostrilMat);
      nostril.position.set(nx, -0.05, 1.42);
      group.add(nostril);
    });

    [-0.75, 0.75].forEach(function (ex) {
      var ear = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.5, 4), mat);
      ear.position.set(ex, 1.05, 0.55);
      ear.rotation.z = ex > 0 ? -0.35 : 0.35;
      ear.rotation.y = Math.PI / 4;
      group.add(ear);
    });

    var legMat = metalMaterial(0xc97f45, { roughness: 0.4 });
    [[-0.75, -0.85], [0.75, -0.85], [-0.75, 0.85], [0.75, 0.85]].forEach(function (p) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), legMat);
      leg.position.set(p[0], -1.15, p[1]);
      group.add(leg);
    });

    var slot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.14), metalMaterial(0xe2a06a, { roughness: 0.2, metalness: 0.8 }));
    slot.position.set(0, 1.28, 0);
    group.add(slot);

    var tail = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), legMat);
    tail.position.set(0, 0.5, -1.32);
    tail.rotation.y = Math.PI / 3;
    group.add(tail);

    group.scale.setScalar(1.05);
    return group;
  }

  function makeCar() {
    var group = new THREE.Group();
    var bodyMat = metalMaterial(0x1c1d1f, { roughness: 0.28, metalness: 0.55, clearcoat: 0.8 });
    var chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.15), bodyMat);
    chassis.position.y = -0.15;
    group.add(chassis);

    var cabinMat = glassMaterial(0x9fd0dc, { transmission: 0.7, roughness: 0.06, opacity: 0.9 });
    var cabin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.0), cabinMat);
    cabin.position.set(-0.1, 0.4, 0);
    group.add(cabin);

    var wheelMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.85, metalness: 0.1 });
    var hubMat = metalMaterial(0xe2a06a, { roughness: 0.3 });
    [[-0.9, -0.6], [0.9, -0.6], [-0.9, 0.6], [0.9, 0.6]].forEach(function (p) {
      var wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 24), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(p[0], -0.45, p[1]);
      group.add(wheel);
      var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 16), hubMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(p[0], -0.45, p[1]);
      group.add(hub);
    });

    var lightMat = new THREE.MeshStandardMaterial({ color: 0xffe9c7, emissive: 0xe2a06a, emissiveIntensity: 1.4, roughness: 0.3 });
    [-0.5, 0.5].forEach(function (lz) {
      var headlight = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), lightMat);
      headlight.position.set(1.32, -0.1, lz);
      group.add(headlight);
    });

    /* tasteful abstract impact shards — suggests collision without graphic imagery */
    var shardMat = glassMaterial(0x8fb8c4, { transmission: 0.75, roughness: 0.05, opacity: 0.75 });
    var shards = new THREE.Group();
    for (var i = 0; i < 7; i++) {
      var shard = new THREE.Mesh(new THREE.TetrahedronGeometry(0.14 + Math.random() * 0.12), shardMat);
      var angle = (i / 7) * Math.PI * 2;
      var radius = 1.9 + Math.random() * 0.6;
      shard.position.set(Math.cos(angle) * radius, Math.sin(angle * 1.3) * 0.7, Math.sin(angle) * radius * 0.5);
      shard.userData.spin = 0.4 + Math.random() * 0.6;
      shards.add(shard);
    }
    group.add(shards);
    group.userData.shards = shards;

    group.scale.setScalar(1.15);
    return group;
  }

  function makeHouse() {
    var group = new THREE.Group();
    var wallMat = glassMaterial(0xe8ddc9, { transmission: 0.5, roughness: 0.15 });
    var base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 1.6), wallMat);
    group.add(base);

    var roofMat = metalMaterial(0xc97f45, { roughness: 0.35 });
    var roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.0, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.05;
    group.add(roof);

    var doorMat = metalMaterial(0x2a2320, { roughness: 0.5, metalness: 0.3 });
    var door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.06), doorMat);
    door.position.set(0, -0.55, 0.83);
    group.add(door);

    var winMat = new THREE.MeshStandardMaterial({ color: 0xffe9c7, emissive: 0xe2a06a, emissiveIntensity: 0.9, roughness: 0.2 });
    [-0.55, 0.55].forEach(function (wx) {
      var win = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.05), winMat);
      win.position.set(wx, 0.1, 0.83);
      group.add(win);
    });

    var chimney = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.55, 0.25), metalMaterial(0x8a4d2c, { roughness: 0.6 }));
    chimney.position.set(0.55, 1.35, -0.2);
    group.add(chimney);

    group.scale.setScalar(1.3);
    return group;
  }

  var SCENE_BUILDERS = {
    glass: makeGlassBlob,
    piggybank: makePiggyBank,
    car: makeCar,
    house: makeHouse,
  };

  function buildScene(container, opts) {
    if (!container || typeof THREE === "undefined") return;
    if (prefersReducedMotion) return;

    var settings = Object.assign({ type: "glass", cameraZ: 8.5, offsetX: 2.1 }, opts);
    var builder = SCENE_BUILDERS[settings.type] || makeGlassBlob;

    var width = container.clientWidth;
    var height = container.clientHeight;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.z = settings.cameraZ;

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    addLights(scene);

    var model = builder();
    model.position.x = settings.offsetX;
    scene.add(model);

    /* faint drifting dust motes for depth, subtler than a full particle mesh network */
    var dustCount = 60;
    var dustPos = new Float32Array(dustCount * 3);
    for (var i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 14 + settings.offsetX;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xe2c9a6, size: 0.028, transparent: true, opacity: 0.5 }));
    scene.add(dust);

    var mouseX = 0, mouseY = 0, curMouseX = 0, curMouseY = 0;
    window.addEventListener("mousemove", function (e) {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = (e.clientY / window.innerHeight) * 2 - 1;
    });

    var clock = new THREE.Clock();
    var frameId;
    function animate() {
      frameId = requestAnimationFrame(animate);
      var t = clock.getElapsedTime();
      var progress = scrollProgress(container);

      curMouseX += (mouseX - curMouseX) * 0.04;
      curMouseY += (mouseY - curMouseY) * 0.04;

      model.rotation.y = t * 0.22 + progress * 1.1 + curMouseX * 0.4;
      model.rotation.x = Math.sin(t * 0.15) * 0.08 + progress * 0.35 + curMouseY * 0.2;
      model.position.y = Math.sin(t * 0.4) * 0.15 - progress * 0.4;

      if (model.userData.shards) {
        model.userData.shards.children.forEach(function (shard, idx) {
          shard.rotation.x += 0.006 * shard.userData.spin;
          shard.rotation.y += 0.008 * shard.userData.spin;
          shard.position.y += Math.sin(t * 0.6 + idx) * 0.0015;
        });
      }

      dust.rotation.y = t * 0.02;

      renderer.render(scene, camera);
    }
    animate();

    function handleResize() {
      var w = container.clientWidth;
      var h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener("resize", handleResize);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
      } else {
        animate();
      }
    });
  }

  document.querySelectorAll(".hero-canvas, .page-hero-canvas").forEach(function (canvas) {
    var type = canvas.getAttribute("data-scene") || "glass";
    var isHero = canvas.classList.contains("hero-canvas");
    buildScene(canvas, {
      type: type,
      cameraZ: isHero ? 8.5 : 7.6,
      offsetX: isHero ? 2.2 : 3.0,
    });
  });
})();
