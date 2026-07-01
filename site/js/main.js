/* Jonathan Tolentino, P.A. — site interactions & WebGL hero */
(function () {
  "use strict";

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

  /* ---------- 3D tilt cards ---------- */
  var tiltCards = document.querySelectorAll(".tilt-card");
  var isTouch = window.matchMedia("(hover: none)").matches;
  if (!isTouch) {
    tiltCards.forEach(function (card) {
      var inner = card.querySelector(".tilt-card-inner");
      if (!inner) return;
      card.addEventListener("mousemove", function (e) {
        var rect = card.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width - 0.5;
        var y = (e.clientY - rect.top) / rect.height - 0.5;
        inner.style.transform =
          "rotateX(" + (y * -10).toFixed(2) + "deg) rotateY(" + (x * 12).toFixed(2) + "deg) translateZ(0)";
      });
      card.addEventListener("mouseleave", function () {
        inner.style.transform = "rotateX(0deg) rotateY(0deg)";
      });
    });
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

  /* ---------- Reduced motion check ---------- */
  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- WebGL scene (shared builder) ---------- */
  function buildScene(container, opts) {
    if (!container || typeof THREE === "undefined") return;
    if (prefersReducedMotion) return;

    var settings = Object.assign(
      { particleCount: 260, spread: 14, gold: 0xd4a437, goldLight: 0xe8c467, navy: 0x24344a, interactive: true, cameraZ: 9 },
      opts
    );

    var width = container.clientWidth;
    var height = container.clientHeight;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.z = settings.cameraZ;

    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    /* Particle field */
    var count = settings.particleCount;
    var positions = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * settings.spread * 1.6;
      positions[i * 3 + 1] = (Math.random() - 0.5) * settings.spread;
      positions[i * 3 + 2] = (Math.random() - 0.5) * settings.spread;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    var mat = new THREE.PointsMaterial({
      color: settings.goldLight,
      size: 0.055,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    var points = new THREE.Points(geo, mat);
    scene.add(points);

    /* Connecting line network (built once, static geometry) */
    var linePositions = [];
    var maxDist = settings.spread * 0.22;
    for (var a = 0; a < count; a += 1) {
      for (var b = a + 1; b < count; b += 1) {
        var dx = positions[a * 3] - positions[b * 3];
        var dy = positions[a * 3 + 1] - positions[b * 3 + 1];
        var dz = positions[a * 3 + 2] - positions[b * 3 + 2];
        var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < maxDist && linePositions.length < 6000) {
          linePositions.push(
            positions[a * 3], positions[a * 3 + 1], positions[a * 3 + 2],
            positions[b * 3], positions[b * 3 + 1], positions[b * 3 + 2]
          );
        }
      }
    }
    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(linePositions), 3));
    var lineMat = new THREE.LineBasicMaterial({ color: settings.navy, transparent: true, opacity: 0.35 });
    var lines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(lines);

    /* Central wireframe icosahedron — the "balance" motif */
    var icoGeo = new THREE.IcosahedronGeometry(settings.icoSize || 2.4, 1);
    var icoMat = new THREE.MeshBasicMaterial({ color: settings.gold, wireframe: true, transparent: true, opacity: 0.5 });
    var ico = new THREE.Mesh(icoGeo, icoMat);
    ico.position.set(settings.icoX || 0, 0, -1);
    scene.add(ico);

    var innerGeo = new THREE.IcosahedronGeometry((settings.icoSize || 2.4) * 0.62, 0);
    var innerMat = new THREE.MeshBasicMaterial({ color: settings.goldLight, wireframe: true, transparent: true, opacity: 0.3 });
    var inner = new THREE.Mesh(innerGeo, innerMat);
    inner.position.copy(ico.position);
    scene.add(inner);

    var mouseX = 0, mouseY = 0, targetRotX = 0, targetRotY = 0;
    if (settings.interactive) {
      window.addEventListener("mousemove", function (e) {
        mouseX = (e.clientX / window.innerWidth) * 2 - 1;
        mouseY = (e.clientY / window.innerHeight) * 2 - 1;
      });
    }

    var clock = new THREE.Clock();
    var frameId;
    function animate() {
      frameId = requestAnimationFrame(animate);
      var t = clock.getElapsedTime();

      points.rotation.y = t * 0.03;
      lines.rotation.y = t * 0.03;

      targetRotX += (mouseY * 0.4 - targetRotX) * 0.03;
      targetRotY += (mouseX * 0.5 - targetRotY) * 0.03;

      ico.rotation.x = t * 0.15 + targetRotX;
      ico.rotation.y = t * 0.2 + targetRotY;
      inner.rotation.x = -t * 0.12 - targetRotX;
      inner.rotation.y = -t * 0.18 - targetRotY;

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

  var heroCanvas = document.querySelector(".hero-canvas");
  if (heroCanvas) {
    buildScene(heroCanvas, { particleCount: 260, spread: 16, cameraZ: 9, icoSize: 2.6, icoX: 2.4 });
  }
  var pageHeroCanvas = document.querySelector(".page-hero-canvas");
  if (pageHeroCanvas) {
    buildScene(pageHeroCanvas, { particleCount: 140, spread: 12, cameraZ: 8, icoSize: 2.1, icoX: 3.2 });
  }
})();
