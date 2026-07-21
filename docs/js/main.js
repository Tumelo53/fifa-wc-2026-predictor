/* Foster-Melliar redesign — shared behaviour (no dependencies) */
(function () {
  "use strict";

  /* Mobile navigation */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* Reveal-on-scroll */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* Course catalogue filtering (courses.html) */
  var chipBar = document.querySelector("[data-filter-chips]");
  var search = document.querySelector("[data-filter-search]");
  var cards = document.querySelectorAll("[data-course]");
  var empty = document.querySelector("[data-filter-empty]");

  function applyFilters() {
    var activeChip = chipBar ? chipBar.querySelector(".chip.is-active") : null;
    var category = activeChip ? activeChip.getAttribute("data-category") : "all";
    var term = search ? search.value.trim().toLowerCase() : "";
    var visible = 0;

    cards.forEach(function (card) {
      var matchesCategory =
        category === "all" || card.getAttribute("data-category") === category;
      var matchesTerm =
        !term || card.textContent.toLowerCase().indexOf(term) !== -1;
      var show = matchesCategory && matchesTerm;
      card.style.display = show ? "" : "none";
      if (show) visible++;
    });

    if (empty) empty.style.display = visible === 0 ? "block" : "none";
  }

  if (chipBar) {
    chipBar.addEventListener("click", function (e) {
      var chip = e.target.closest(".chip");
      if (!chip) return;
      chipBar.querySelectorAll(".chip").forEach(function (c) {
        c.classList.remove("is-active");
        c.setAttribute("aria-pressed", "false");
      });
      chip.classList.add("is-active");
      chip.setAttribute("aria-pressed", "true");
      applyFilters();
    });
  }

  if (search) search.addEventListener("input", applyFilters);

  /* Deep-link filters, e.g. courses.html#microsoft */
  if (chipBar && location.hash) {
    var target = chipBar.querySelector(
      '.chip[data-category="' + location.hash.slice(1) + '"]'
    );
    if (target) {
      chipBar.querySelectorAll(".chip").forEach(function (c) {
        c.classList.remove("is-active");
      });
      target.classList.add("is-active");
      applyFilters();
    }
  }

  /* Contact form — static-host friendly. Swap the action for Formspree /
     your own endpoint when deploying; falls back to a mailto: draft. */
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var subject = "Enquiry: " + (data.get("topic") || "General");
      var body =
        "Name: " + data.get("name") + "\n" +
        "Email: " + data.get("email") + "\n" +
        "Phone: " + (data.get("phone") || "-") + "\n" +
        "Topic: " + (data.get("topic") || "-") + "\n\n" +
        data.get("message");
      var success = document.querySelector("[data-form-success]");
      if (success) success.style.display = "block";
      window.location.href =
        "mailto:info@fostermelliar.co.za?subject=" +
        encodeURIComponent(subject) +
        "&body=" +
        encodeURIComponent(body);
    });
  }

  /* Footer year */
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
