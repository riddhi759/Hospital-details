/* ==========================================================================
   CarePulse Medical Center — Public Website Interactivity
   Shared by index.html, doctors.html, and contact.html
   ========================================================================== */

(function () {
  "use strict";

  const Store = window.CarePulseStore;
  const esc = Store.escapeHtml;

  function statusBadgeClass(status) {
    switch (status) {
      case "Available":
        return "cp-badge-success";
      case "In Consultation":
        return "cp-badge-info";
      case "In Surgery":
        return "cp-badge-warning";
      default:
        return "cp-badge-muted";
    }
  }

  function deptIconTone(color) {
    const allowed = ["teal", "navy", "danger", "info", "warning", "success"];
    return allowed.includes(color) ? `cp-icon-${color}` : "cp-icon-teal";
  }

  function doctorImageMarkup(doc, heightClass) {
    if (!doc.image) {
      return `<div class="cp-avatar-fallback" aria-label="${esc(doc.name)}">${esc(doc.initials)}</div>`;
    }
    return `
      <img src="${esc(doc.image)}" alt="${esc(doc.name)} — ${esc(doc.department)}"
           class="${heightClass || ""}"
           loading="lazy"
           onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
      <div class="cp-avatar-fallback" style="display:none;" aria-hidden="true">${esc(doc.initials)}</div>`;
  }

  function populateDeptAndDoctorSelects(deptSelectId, docSelectId, selectedDept, selectedDoctor) {
    const state = Store.getState();
    const deptEl = document.getElementById(deptSelectId);
    const docEl = document.getElementById(docSelectId);
    if (!deptEl || !docEl) return;

    deptEl.innerHTML =
      `<option value="">Select department</option>` +
      state.departments
        .map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`)
        .join("");

    function fillDoctors(filterDept, preferDoc) {
      const list = filterDept
        ? state.doctors.filter((d) => d.department === filterDept)
        : state.doctors;
      const source = list.length ? list : state.doctors;
      docEl.innerHTML =
        `<option value="">Select specialist</option>` +
        source
          .map(
            (d) =>
              `<option value="${esc(d.name)}">${esc(d.name)} — ${esc(d.department)} (${Store.formatCurrency(d.fee)})</option>`
          )
          .join("");
      if (preferDoc && source.some((d) => d.name === preferDoc)) {
        docEl.value = preferDoc;
      }
    }

    if (selectedDept) {
      deptEl.value = selectedDept;
    }
    fillDoctors(deptEl.value, selectedDoctor);

    deptEl.onchange = () => {
      fillDoctors(deptEl.value, "");
    };
  }

  function setDefaultDate(inputId) {
    const el = document.getElementById(inputId);
    if (!el) return;
    const minDate = Store.todayOffset(0);
    el.min = minDate;
    if (!el.value) {
      el.value = Store.todayOffset(1);
    }
  }

  function showBookingConfirmation(appt) {
    const modalEl = document.getElementById("confirmationModal");
    if (!modalEl || !window.bootstrap) {
      Store.showToast(`Appointment ${appt.id} booked with ${appt.doctor}!`, "success");
      return;
    }
    const map = {
      confirmApptId: appt.id,
      confirmPatient: appt.patientName,
      confirmDoctor: appt.doctor,
      confirmDept: appt.department,
      confirmDateTime: `${appt.date} at ${appt.time}`
    };
    Object.entries(map).forEach(([id, val]) => {
      const node = document.getElementById(id);
      if (node) node.textContent = val;
    });
    const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
  }

  function openBookingModal(department, doctor) {
    const modalEl = document.getElementById("bookingModal");
    if (!modalEl || !window.bootstrap) {
      window.location.href = "index.html#book-appointment";
      return;
    }
    populateDeptAndDoctorSelects("modalDepartment", "modalDoctor", department || "", doctor || "");
    setDefaultDate("modalDate");
    const form = document.getElementById("modalBookingForm");
    if (form) form.classList.remove("was-validated");
    window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  function openDoctorProfile(doctorId) {
    const state = Store.getState();
    const doc = state.doctors.find((d) => d.id === doctorId);
    const modalEl = document.getElementById("doctorProfileModal");
    const bodyEl = document.getElementById("profileModalBody");
    if (!doc || !modalEl || !bodyEl || !window.bootstrap) return;

    bodyEl.innerHTML = `
      <div class="row g-4 align-items-start">
        <div class="col-md-5">
          <div class="rounded-4 overflow-hidden border" style="aspect-ratio: 1/1; background:#e6f7f5;">
            ${doctorImageMarkup(doc)}
          </div>
          <div class="mt-3 p-3 rounded-3 bg-light border small">
            <div class="d-flex justify-content-between mb-1">
              <span class="text-muted">Consultation Fee</span>
              <strong class="text-dark tabular-nums">${Store.formatCurrency(doc.fee)}</strong>
            </div>
            <div class="d-flex justify-content-between mb-1">
              <span class="text-muted">Room</span>
              <strong class="text-dark">${esc(doc.room)}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Experience</span>
              <strong class="text-dark tabular-nums">${esc(doc.experience)} years</strong>
            </div>
          </div>
        </div>
        <div class="col-md-7">
          <span class="cp-badge ${statusBadgeClass(doc.status)} mb-2">
            <i class="bi bi-circle-fill" style="font-size:0.45rem;"></i> ${esc(doc.status)}
          </span>
          <h3 class="h4 fw-bold mb-1">${esc(doc.name)}</h3>
          <p class="text-teal fw-semibold mb-2" style="color:var(--cp-teal-dark);">${esc(doc.title)}</p>
          <p class="small text-muted mb-3">
            <i class="bi bi-mortarboard me-1"></i>${esc(doc.education)}
            <span class="mx-2">·</span>
            <i class="bi bi-star-fill text-warning me-1"></i>${esc(doc.rating)} (${esc(doc.reviews)} reviews)
          </p>
          <p class="text-secondary mb-3">${esc(doc.bio)}</p>
          <div class="p-3 rounded-3 mb-4" style="background:var(--cp-sky-soft);">
            <div class="small fw-semibold text-navy mb-1"><i class="bi bi-clock me-1"></i>Clinic Hours</div>
            <div class="small text-secondary">${esc(doc.availability)}</div>
          </div>
          <button type="button" class="btn btn-teal w-100" id="profileBookBtn">
            <i class="bi bi-calendar2-check me-2"></i>Book Appointment with ${esc(doc.name)}
          </button>
        </div>
      </div>`;

    const modal = window.bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();

    const bookBtn = document.getElementById("profileBookBtn");
    if (bookBtn) {
      bookBtn.onclick = () => {
        modal.hide();
        setTimeout(() => openBookingModal(doc.department, doc.name), 220);
      };
    }
  }

  function renderDoctorCard(doc) {
    return `
      <div class="col-md-6 col-xl-3">
        <div class="cp-card cp-card-hover cp-doctor-card h-100 d-flex flex-column">
          <div class="cp-doctor-img-wrap">
            ${doctorImageMarkup(doc)}
            <span class="cp-doctor-status ${statusBadgeClass(doc.status)}">
              ${esc(doc.status)}
            </span>
          </div>
          <div class="p-3 p-xl-4 d-flex flex-column flex-grow-1">
            <div class="small fw-semibold mb-1" style="color:var(--cp-teal-dark);">${esc(doc.department)}</div>
            <h3 class="h6 fw-bold mb-1">${esc(doc.name)}</h3>
            <p class="text-muted small mb-3">${esc(doc.title)}</p>
            <div class="d-flex align-items-center justify-content-between small text-muted mb-3 mt-auto pt-2 border-top">
              <span class="tabular-nums"><i class="bi bi-star-fill text-warning me-1"></i>${esc(doc.rating)} <span class="opacity-75">(${esc(doc.reviews)})</span></span>
              <span class="tabular-nums fw-semibold text-dark">${Store.formatCurrency(doc.fee)}</span>
            </div>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-teal btn-sm flex-grow-1" data-book-dept="${esc(doc.department)}" data-book-doctor="${esc(doc.name)}">
                Book Visit
              </button>
              <button type="button" class="btn btn-outline-navy btn-sm" data-profile-id="${esc(doc.id)}" aria-label="View profile for ${esc(doc.name)}">
                <i class="bi bi-person-vcard"></i>
              </button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function bindCardActions(container) {
    if (!container) return;
    container.querySelectorAll("[data-book-dept]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openBookingModal(btn.dataset.bookDept, btn.dataset.bookDoctor || "");
      });
    });
    container.querySelectorAll("[data-profile-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openDoctorProfile(btn.dataset.profileId);
      });
    });
  }

  function bindBookingForm(formId, prefix, closeModalOnSuccess) {
    const form = document.getElementById(formId);
    if (!form) return;

    populateDeptAndDoctorSelects(`${prefix}Department`, `${prefix}Doctor`);
    setDefaultDate(`${prefix}Date`);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        e.stopPropagation();
        form.classList.add("was-validated");
        return;
      }

      const appt = Store.addAppointment({
        patientName: document.getElementById(`${prefix}PatientName`).value,
        phone: document.getElementById(`${prefix}Phone`).value,
        email: document.getElementById(`${prefix}Email`) ? document.getElementById(`${prefix}Email`).value : "",
        department: document.getElementById(`${prefix}Department`).value,
        doctor: document.getElementById(`${prefix}Doctor`).value,
        date: document.getElementById(`${prefix}Date`).value,
        time: document.getElementById(`${prefix}Time`).value,
        reason: document.getElementById(`${prefix}Reason`).value,
        status: "Pending"
      });

      form.reset();
      form.classList.remove("was-validated");
      populateDeptAndDoctorSelects(`${prefix}Department`, `${prefix}Doctor`);
      setDefaultDate(`${prefix}Date`);

      if (closeModalOnSuccess) {
        const modalEl = document.getElementById("bookingModal");
        if (modalEl && window.bootstrap) {
          window.bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        }
        setTimeout(() => showBookingConfirmation(appt), 220);
      } else {
        showBookingConfirmation(appt);
      }

      updateLiveStats();
    });
  }

  function updateLiveStats() {
    const state = Store.getState();
    const availBeds = state.beds.filter((b) => b.status === "Available").length;
    const availEl = document.getElementById("liveAvailableBeds");
    if (availEl) availEl.textContent = `${availBeds} / ${state.beds.length}`;
    const docEl = document.getElementById("liveDoctorCount");
    if (docEl) docEl.textContent = state.doctors.length;
  }

  function initHomePage() {
    const deptGrid = document.getElementById("homeDepartmentsGrid");
    const docGrid = document.getElementById("homeDoctorsGrid");
    if (!deptGrid && !docGrid) return;

    const state = Store.getState();

    if (deptGrid) {
      function renderDepts(filter) {
        let items = state.departments;
        if (filter === "critical") {
          items = items.filter((d) => ["cardiology", "neurology", "emergency", "oncology"].includes(d.id));
        } else if (filter === "family") {
          items = items.filter((d) => ["pediatrics", "maternity", "orthopedics", "diagnostics"].includes(d.id));
        }
        deptGrid.innerHTML = items
          .map(
            (d) => `
            <div class="col-md-6 col-lg-3">
              <div class="cp-card cp-card-hover cp-dept-card">
                <div class="cp-icon-box ${deptIconTone(d.color)}">
                  <i class="bi ${esc(d.icon)}"></i>
                </div>
                <h3 class="h6 fw-bold mb-2">${esc(d.name)}</h3>
                <p class="text-muted small mb-3 flex-grow-1">${esc(d.summary)}</p>
                <div class="d-flex justify-content-between align-items-center small text-muted pt-2 border-top mb-3">
                  <span><i class="bi bi-geo-alt me-1"></i>${esc(d.floor)}</span>
                  <span class="cp-badge cp-badge-teal">Wait: ${esc(d.wait)}</span>
                </div>
                <button type="button" class="btn btn-outline-navy btn-sm w-100" data-book-dept="${esc(d.name)}" data-book-doctor="${esc(d.head)}">
                  Book Consultation <i class="bi bi-arrow-right ms-1"></i>
                </button>
              </div>
            </div>`
          )
          .join("");
        bindCardActions(deptGrid);
      }

      renderDepts("all");
      document.querySelectorAll("[data-dept-filter]").forEach((chip) => {
        chip.addEventListener("click", () => {
          document.querySelectorAll("[data-dept-filter]").forEach((c) => c.classList.remove("active"));
          chip.classList.add("active");
          renderDepts(chip.dataset.deptFilter);
        });
      });
    }

    if (docGrid) {
      docGrid.innerHTML = state.doctors.slice(0, 4).map(renderDoctorCard).join("");
      bindCardActions(docGrid);
    }

    bindBookingForm("inlineBookingForm", "inline", false);
  }

  function initDoctorsPage() {
    const grid = document.getElementById("doctorsDirectoryGrid");
    if (!grid) return;

    const state = Store.getState();
    const searchEl = document.getElementById("doctorSearchInput");
    const deptEl = document.getElementById("doctorDeptSelect");
    const statusEl = document.getElementById("doctorStatusSelect");
    const sortEl = document.getElementById("doctorSortSelect");
    const countEl = document.getElementById("doctorCountLabel");
    const resetEl = document.getElementById("doctorResetFilters");

    if (deptEl) {
      const depts = [...new Set(state.doctors.map((d) => d.department))];
      deptEl.innerHTML =
        `<option value="">All Departments</option>` +
        depts.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    }

    function applyFilters() {
      const q = (searchEl ? searchEl.value : "").trim().toLowerCase();
      const dept = deptEl ? deptEl.value : "";
      const status = statusEl ? statusEl.value : "";
      const sort = sortEl ? sortEl.value : "rating";

      let list = state.doctors.filter((d) => {
        const matchQ =
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.department.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q);
        const matchDept = !dept || d.department === dept;
        const matchStatus = !status || d.status === status;
        return matchQ && matchDept && matchStatus;
      });

      if (sort === "experience") {
        list.sort((a, b) => b.experience - a.experience);
      } else if (sort === "fee-low") {
        list.sort((a, b) => a.fee - b.fee);
      } else {
        list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      }

      if (countEl) {
        countEl.textContent = `Showing ${list.length} of ${state.doctors.length} specialists`;
      }

      if (!list.length) {
        grid.innerHTML = `
          <div class="col-12">
            <div class="cp-card p-5 text-center">
              <i class="bi bi-search fs-1 text-muted d-block mb-2"></i>
              <h3 class="h5 fw-bold">No matching specialists found</h3>
              <p class="text-muted mb-3">Try clearing your search or selecting a different department.</p>
              <button type="button" class="btn btn-teal btn-sm" id="emptyResetBtn">Reset Filters</button>
            </div>
          </div>`;
        const btn = document.getElementById("emptyResetBtn");
        if (btn) btn.onclick = resetFilters;
        return;
      }

      grid.innerHTML = list.map(renderDoctorCard).join("");
      bindCardActions(grid);
    }

    function resetFilters() {
      if (searchEl) searchEl.value = "";
      if (deptEl) deptEl.value = "";
      if (statusEl) statusEl.value = "";
      if (sortEl) sortEl.value = "rating";
      applyFilters();
    }

    [searchEl, deptEl, statusEl, sortEl].forEach((el) => {
      if (!el) return;
      el.addEventListener(el.tagName === "INPUT" ? "input" : "change", applyFilters);
    });
    if (resetEl) resetEl.addEventListener("click", resetFilters);

    applyFilters();
  }

  function initContactPage() {
    const form = document.getElementById("contactForm");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
          e.stopPropagation();
          form.classList.add("was-validated");
          return;
        }
        const name = document.getElementById("contactName").value.trim();
        form.reset();
        form.classList.remove("was-validated");
        Store.showToast(`Thank you, ${name}. Our care coordinator will reply within 2 hours.`, "success");
      });
    }

    const ambForm = document.getElementById("ambulanceForm");
    if (ambForm) {
      ambForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!ambForm.checkValidity()) {
          e.stopPropagation();
          ambForm.classList.add("was-validated");
          return;
        }
        const ticket = "AMB-" + Math.floor(100 + Math.random() * 899);
        ambForm.reset();
        ambForm.classList.remove("was-validated");
        const modalEl = document.getElementById("ambulanceModal");
        if (modalEl && window.bootstrap) {
          window.bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        }
        Store.showToast(`Emergency dispatch ${ticket} logged! Control room is calling you now.`, "danger");
      });
    }
  }

  function initNewsletter() {
    const form = document.getElementById("newsletterForm");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("newsletterEmail");
      if (!input || !input.checkValidity()) {
        form.classList.add("was-validated");
        return;
      }
      input.value = "";
      form.classList.remove("was-validated");
      Store.showToast("Subscribed to CarePulse health updates & wellness tips.", "success");
    });
  }

  function initGlobalTriggers() {
    const navbar = document.querySelector(".cp-navbar");
    if (navbar) {
      const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 18);
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    document.querySelectorAll("[data-open-booking]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openBookingModal(btn.dataset.dept || "", btn.dataset.doctor || "");
      });
    });

    bindBookingForm("modalBookingForm", "modal", true);
    updateLiveStats();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initGlobalTriggers();
    initHomePage();
    initDoctorsPage();
    initContactPage();
    initNewsletter();
  });
})();
