(() => {
  "use strict";

  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });
    mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    }));
  }

  const subjectContent = {
    Physics: {
      title: "Physics formula library",
      description: "Browse chapter-organised formulas, symbols, units and revision notes.",
      equations: ["v = u + at", "F = ma", "P = W / t"]
    },
    Chemistry: {
      title: "Chemistry formula library",
      description: "Revise important physical chemistry relationships and key chapter references.",
      equations: ["PV = nRT", "pH = −log[H⁺]", "ΔG = ΔH − TΔS"]
    },
    Mathematics: {
      title: "Mathematics formula library",
      description: "Keep algebra, calculus, coordinate geometry and trigonometry identities organised.",
      equations: ["(a + b)²", "d/dx (xⁿ)", "sin²θ + cos²θ = 1"]
    }
  };

  const formulaDetail = document.getElementById("formulaDetail");
  document.querySelectorAll(".subject-tile").forEach(tile => {
    tile.addEventListener("click", () => {
      const subject = tile.dataset.subject;
      const content = subjectContent[subject];
      if (!content || !formulaDetail) return;
      document.querySelectorAll(".subject-tile").forEach(item => item.classList.toggle("active", item === tile));
      formulaDetail.innerHTML = `
        <div><span class="detail-label">SUBJECT PREVIEW</span><h3>${content.title}</h3><p>${content.description}</p></div>
        <div class="formula-equations">${content.equations.map(item => `<span>${item}</span>`).join("")}</div>
      `;
    });
  });

  const finderForm = document.getElementById("finderForm");
  if (finderForm) {
    finderForm.addEventListener("submit", event => {
      event.preventDefault();
      const subject = document.getElementById("finderSubject").value;
      const type = document.getElementById("finderType").value;
      const feedback = document.getElementById("finderFeedback");
      feedback.textContent = `Selected: ${subject} · ${type}. The searchable question bank will be enabled after backend integration.`;
    });
  }

  const modal = document.getElementById("infoModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalDescription = document.getElementById("modalDescription");
  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  };
  const descriptions = {
    "Full-length mock": "A complete JEE Main Paper 1 simulation covering Physics, Chemistry and Mathematics. The final test duration, question distribution and marking scheme will be configured against the applicable official examination bulletin.",
    "4-chapter combination": "Select four completed chapters and practise a mixed set of questions. The connected test engine will provide chapter-level performance after submission.",
    "Half-syllabus mock": "Choose the first-half or second-half syllabus, or a configured half-syllabus set, to check broader preparation before a full mock.",
    "Chapter-wise mock": "Choose one chapter and practise questions by difficulty. Review accuracy, time spent and solutions after submitting the test."
  };
  document.querySelectorAll(".test-action").forEach(button => {
    button.addEventListener("click", () => {
      const test = button.dataset.test;
      if (!modal || !descriptions[test]) return;
      modalTitle.textContent = test;
      modalDescription.textContent = descriptions[test];
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.getElementById("modalDone").focus();
    });
  });
  document.getElementById("modalClose")?.addEventListener("click", closeModal);
  document.getElementById("modalDone")?.addEventListener("click", closeModal);
  modal?.addEventListener("click", event => { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const sections = [...document.querySelectorAll("main section[id]")];
  const navLinks = [...document.querySelectorAll(".nav-link")];
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`));
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    sections.forEach(section => observer.observe(section));
  }
})();