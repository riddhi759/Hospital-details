/* ==========================================================================
   CarePulse Medical Center — Hospital Management Dashboard Logic
   Powers dashboard.html with full LocalStorage CRUD & live UI synchronization
   ========================================================================== */

(function () {
  "use strict";

  const Store = window.CarePulseStore;
  const esc = Store.escapeHtml;

  const VIEW_META = {
    overview: ["Hospital Overview", "Real-time snapshot of admissions, appointments, and facility capacity."],
    appointments: ["Appointments", "Review online bookings, confirm visits, and schedule new consultations."],
    patients: ["Patients Directory", "Manage active inpatients, outpatients, admissions, and discharge status."],
    doctors: ["Doctors & Duty Roster", "Track active specialists, consultation fees, and shift availability."],
    beds: ["Wards & Bed Allocation", "Click any bed tile to cycle status between Available, Occupied, and Cleaning."],
    billing: ["Billing & Invoices", "Monitor collected revenue, pending balances, and print itemized invoices."],
    inventory: ["Pharmacy & Inventory", "Track critical medical supplies and restock low-threshold inventory."]
  };

  let activeView = "overview";

  function badgeForStatus(status) {
    const map = {
      Confirmed: "cp-badge-success",
      Completed: "cp-badge-info",
      Pending: "cp-badge-warning",
      Cancelled: "cp-badge-danger",
      Admitted: "cp-badge-info",
      Outpatient: "cp-badge-teal",
      Discharged: "cp-badge-muted",
      Critical: "cp-badge-danger",
      Paid: "cp-badge-success",
      Overdue: "cp-badge-danger",
      Available: "cp-badge-success",
      "In Consultation": "cp-badge-info",
      "In Surgery": "cp-badge-warning",
      "Off Duty": "cp-badge-muted"
    };
    return map[status] || "cp-badge-muted";
  }

  function switchView(viewName) {
    if (!VIEW_META[viewName]) viewName = "overview";
    activeView = viewName;

    document.querySelectorAll(".cp-view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });

    document.querySelectorAll("[data-view-target]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.viewTarget === viewName);
    });

    const titleEl = document.getElementById("dashPageTitle");
    const subEl = document.getElementById("dashPageSubtitle");
    if (titleEl) titleEl.textContent = VIEW_META[viewName][0];
    if (subEl) subEl.textContent = VIEW_META[viewName][1];

    const offcanvasEl = document.getElementById("mobileSidebar");
    if (offcanvasEl && window.bootstrap) {
      const instance = window.bootstrap.Offcanvas.getInstance(offcanvasEl);
      if (instance) instance.hide();
    }

    renderAll();
  }

  function renderVisitsChart() {
    const wrap = document.getElementById("overviewChartWrap");
    if (!wrap) return;

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const opd = [68, 84, 79, 96, 112, 74, 58];
    const admissions = [14, 18, 12, 21, 24, 16, 11];
    const maxY = 120;
    const width = 620;
    const height = 220;
    const padL = 36;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const slotW = plotW / days.length;

    const gridLines = [0, 30, 60, 90, 120]
      .map((val) => {
        const y = padT + plotH - (val / maxY) * plotH;
        return `
          <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="4 4"/>
          <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#64748b" font-size="11">${val}</text>`;
      })
      .join("");

    const bars = days
      .map((day, i) => {
        const cx = padL + slotW * i + slotW / 2;
        const barW = 22;
        const h1 = (opd[i] / maxY) * plotH;
        const h2 = (admissions[i] / maxY) * plotH;
        const y1 = padT + plotH - h1;
        const y2 = padT + plotH - h2;
        return `
          <g>
            <rect x="${cx - barW - 2}" y="${y1}" width="${barW}" height="${h1}" rx="5" fill="#0d9488" opacity="0.9">
              <title>${day} OPD Visits: ${opd[i]}</title>
            </rect>
            <rect x="${cx + 2}" y="${y2}" width="${barW}" height="${h2}" rx="5" fill="#0b2545" opacity="0.9">
              <title>${day} Admissions: ${admissions[i]}</title>
            </rect>
            <text x="${cx}" y="${height - 10}" text-anchor="middle" fill="#64748b" font-size="11" font-weight="500">${day}</text>
          </g>`;
      })
      .join("");

    wrap.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" class="cp-chart-svg" role="img" aria-label="Weekly OPD visits and inpatient admissions chart">
        ${gridLines}
        ${bars}
      </svg>`;
  }

  function renderOverview(state) {
    const today = Store.todayOffset(0);
    const totalPatients = state.patients.length;
    const todayAppts = state.appointments.filter((a) => a.date === today).length;
    const pendingAppts = state.appointments.filter((a) => a.status === "Pending").length;
    const availBeds = state.beds.filter((b) => b.status === "Available").length;
    const occBeds = state.beds.filter((b) => b.status === "Occupied").length;
    const occPct = Math.round((occBeds / Math.max(1, state.beds.length)) * 100);
    const activeDocs = state.doctors.filter((d) => d.status !== "Off Duty").length;
    const paidRevenue = state.invoices
      .filter((i) => i.status === "Paid")
      .reduce((sum, i) => sum + Store.invoiceTotal(i), 0);
    const lowStock = state.inventory.filter((m) => m.stock / m.capacity <= 0.25);

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText("kpiTotalPatients", totalPatients);
    setText("kpiTodayAppts", todayAppts);
    setText("kpiPendingApptsSub", `${pendingAppts} pending approval`);
    setText("kpiAvailableBeds", availBeds);
    setText("kpiBedRateSub", `${occPct}% occupancy (${occBeds}/${state.beds.length})`);
    setText("kpiActiveDoctors", `${activeDocs}/${state.doctors.length}`);
    setText("kpiRevenueValue", Store.formatCurrency(paidRevenue));
    setText("kpiLowStockCount", `${lowStock.length} items`);

    document.querySelectorAll(".js-badge-pending").forEach((el) => {
      el.textContent = pendingAppts;
      el.classList.toggle("d-none", pendingAppts === 0);
    });
    document.querySelectorAll(".js-badge-lowstock").forEach((el) => {
      el.textContent = lowStock.length;
      el.classList.toggle("d-none", lowStock.length === 0);
    });

    // Notifications Dropdown
    const notifList = document.getElementById("notifList");
    const notifDot = document.getElementById("notifDot");
    if (notifList) {
      const items = [];
      state.appointments
        .filter((a) => a.status === "Pending")
        .slice(0, 3)
        .forEach((a) => {
          items.push(`
            <button type="button" class="dropdown-item py-2 border-bottom text-wrap" data-jump-view="appointments">
              <div class="small fw-semibold text-dark"><i class="bi bi-calendar-event text-teal me-1" style="color:var(--cp-teal);"></i>New Booking: ${esc(a.patientName)}</div>
              <div class="text-muted" style="font-size:0.76rem;">${esc(a.department)} · ${esc(a.date)} at ${esc(a.time)}</div>
            </button>`);
        });
      lowStock.slice(0, 2).forEach((m) => {
        items.push(`
          <button type="button" class="dropdown-item py-2 border-bottom text-wrap" data-jump-view="inventory">
            <div class="small fw-semibold text-danger"><i class="bi bi-exclamation-triangle me-1"></i>Low Stock: ${esc(m.name)}</div>
            <div class="text-muted" style="font-size:0.76rem;">${esc(m.stock)} / ${esc(m.capacity)} ${esc(m.unit)} remaining</div>
          </button>`);
      });
      notifList.innerHTML = items.length
        ? items.join("")
        : `<div class="p-3 small text-muted text-center">All caught up! No urgent alerts.</div>`;
      if (notifDot) notifDot.classList.toggle("d-none", items.length === 0);
      notifList.querySelectorAll("[data-jump-view]").forEach((btn) => {
        btn.addEventListener("click", () => switchView(btn.dataset.jumpView));
      });
    }

    // Recent Appointments Table (also respects global search when on overview)
    const recentBody = document.getElementById("overviewRecentAppts");
    if (recentBody) {
      const q = (document.getElementById("dashGlobalSearch")?.value || "").trim().toLowerCase();
      const recentList = q
        ? state.appointments.filter(
            (a) =>
              a.patientName.toLowerCase().includes(q) ||
              a.doctor.toLowerCase().includes(q) ||
              a.department.toLowerCase().includes(q) ||
              a.id.toLowerCase().includes(q)
          )
        : state.appointments;
      recentBody.innerHTML = recentList.length
        ? recentList
            .slice(0, 5)
            .map(
              (a) => `
          <tr>
            <td>
              <div class="fw-semibold text-dark">${esc(a.patientName)}</div>
              <div class="text-muted small">${esc(a.id)}</div>
            </td>
            <td>${esc(a.department)}</td>
            <td>${esc(a.doctor)}</td>
            <td class="tabular-nums small">${esc(a.date)} · ${esc(a.time)}</td>
            <td><span class="cp-badge ${badgeForStatus(a.status)}">${esc(a.status)}</span></td>
          </tr>`
            )
            .join("")
        : `<tr><td colspan="5" class="text-center text-muted py-3">No appointments match "${esc(q)}".</td></tr>`;
    }

    // Ward Occupancy Breakdown
    const wardWrap = document.getElementById("overviewWardWrap");
    if (wardWrap) {
      const wards = [...new Set(state.beds.map((b) => b.ward))];
      wardWrap.innerHTML = wards
        .map((w) => {
          const subset = state.beds.filter((b) => b.ward === w);
          const occ = subset.filter((b) => b.status === "Occupied").length;
          const pct = Math.round((occ / Math.max(1, subset.length)) * 100);
          const barTone = pct >= 75 ? "bg-danger" : pct >= 50 ? "bg-warning" : "bg-success";
          return `
            <div class="mb-3">
              <div class="d-flex justify-content-between small mb-1">
                <span class="fw-semibold text-dark">${esc(w)}</span>
                <span class="text-muted tabular-nums">${occ}/${subset.length} occupied (${pct}%)</span>
              </div>
              <div class="progress" style="height:8px; border-radius:99px;">
                <div class="progress-bar ${barTone}" style="width:${pct}%;"></div>
              </div>
            </div>`;
        })
        .join("");
    }

    // Urgent Alerts Card
    const alertsWrap = document.getElementById("overviewUrgentAlerts");
    if (alertsWrap) {
      const criticalPatients = state.patients.filter((p) => p.status === "Critical");
      const rows = [];
      criticalPatients.forEach((p) => {
        rows.push(`
          <div class="d-flex align-items-start gap-2 p-2 rounded-3 mb-2" style="background:var(--cp-danger-soft);">
            <i class="bi bi-heart-pulse-fill text-danger mt-1"></i>
            <div class="small">
              <div class="fw-semibold text-dark">Critical Patient: ${esc(p.name)}</div>
              <div class="text-muted">${esc(p.room)} · ${esc(p.doctor)}</div>
            </div>
          </div>`);
      });
      lowStock.forEach((m) => {
        rows.push(`
          <div class="d-flex align-items-start gap-2 p-2 rounded-3 mb-2" style="background:var(--cp-warning-soft);">
            <i class="bi bi-capsule text-warning mt-1"></i>
            <div class="small">
              <div class="fw-semibold text-dark">Reorder ${esc(m.name)}</div>
              <div class="text-muted">${esc(m.stock)} ${esc(m.unit)} left (max ${esc(m.capacity)})</div>
            </div>
          </div>`);
      });
      alertsWrap.innerHTML = rows.length
        ? rows.join("")
        : `<div class="small text-muted py-2"><i class="bi bi-check-circle text-success me-1"></i>No critical alerts at this time.</div>`;
    }

    renderVisitsChart();
  }

  function renderAppointments(state) {
    const body = document.getElementById("apptTableBody");
    if (!body) return;
    const q = (document.getElementById("apptSearch")?.value || "").trim().toLowerCase();
    const statusFilter = document.getElementById("apptStatusFilter")?.value || "";

    const list = state.appointments.filter((a) => {
      const matchQ =
        !q ||
        a.patientName.toLowerCase().includes(q) ||
        a.doctor.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q);
      const matchStatus = !statusFilter || a.status === statusFilter;
      return matchQ && matchStatus;
    });

    const countEl = document.getElementById("apptCount");
    if (countEl) countEl.textContent = `${list.length} appointment${list.length === 1 ? "" : "s"}`;

    if (!list.length) {
      body.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">No appointments match the current filter.</td></tr>`;
      return;
    }

    body.innerHTML = list
      .map(
        (a) => `
        <tr>
          <td>
            <div class="fw-semibold text-dark">${esc(a.patientName)}</div>
            <div class="small text-muted">${esc(a.id)} · ${esc(a.phone)}</div>
          </td>
          <td>
            <div class="fw-medium">${esc(a.department)}</div>
            <div class="small text-muted">${esc(a.reason)}</div>
          </td>
          <td>${esc(a.doctor)}</td>
          <td class="tabular-nums small">
            <div>${esc(a.date)}</div>
            <div class="text-muted">${esc(a.time)}</div>
          </td>
          <td><span class="cp-badge ${badgeForStatus(a.status)}">${esc(a.status)}</span></td>
          <td class="text-end">
            <div class="btn-group btn-group-sm" role="group" aria-label="Appointment actions">
              ${a.status !== "Confirmed" ? `<button type="button" class="btn btn-outline-success" title="Confirm" data-appt-status="Confirmed" data-appt-id="${esc(a.id)}"><i class="bi bi-check-lg"></i></button>` : ""}
              ${a.status !== "Completed" ? `<button type="button" class="btn btn-outline-primary" title="Mark Completed" data-appt-status="Completed" data-appt-id="${esc(a.id)}"><i class="bi bi-check2-all"></i></button>` : ""}
              ${a.status !== "Cancelled" ? `<button type="button" class="btn btn-outline-warning" title="Cancel" data-appt-status="Cancelled" data-appt-id="${esc(a.id)}"><i class="bi bi-x-lg"></i></button>` : ""}
              <button type="button" class="btn btn-outline-danger" title="Delete" data-appt-delete="${esc(a.id)}"><i class="bi bi-trash"></i></button>
            </div>
          </td>
        </tr>`
      )
      .join("");

    body.querySelectorAll("[data-appt-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.updateAppointmentStatus(btn.dataset.apptId, btn.dataset.apptStatus);
        Store.showToast(`Appointment ${btn.dataset.apptId} marked ${btn.dataset.apptStatus}.`, "success");
        renderAll();
      });
    });

    body.querySelectorAll("[data-appt-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.deleteAppointment(btn.dataset.apptDelete);
        Store.showToast(`Appointment removed.`, "info");
        renderAll();
      });
    });
  }

  function renderPatients(state) {
    const body = document.getElementById("patientTableBody");
    if (!body) return;
    const q = (document.getElementById("patientSearch")?.value || "").trim().toLowerCase();
    const statusFilter = document.getElementById("patientStatusFilter")?.value || "";

    const list = state.patients.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.doctor.toLowerCase().includes(q);
      const matchStatus = !statusFilter || p.status === statusFilter;
      return matchQ && matchStatus;
    });

    const countEl = document.getElementById("patientCount");
    if (countEl) countEl.textContent = `${list.length} patient${list.length === 1 ? "" : "s"}`;

    if (!list.length) {
      body.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No patients found.</td></tr>`;
      return;
    }

    body.innerHTML = list
      .map(
        (p) => `
        <tr>
          <td class="fw-semibold text-navy tabular-nums">${esc(p.id)}</td>
          <td>
            <div class="fw-semibold text-dark">${esc(p.name)}</div>
            <div class="small text-muted">${esc(p.age)}y · ${esc(p.gender)} · ${esc(p.bloodGroup)}</div>
          </td>
          <td>
            <div>${esc(p.department)}</div>
            <div class="small text-muted">${esc(p.doctor)}</div>
          </td>
          <td class="tabular-nums small">${esc(p.room)}</td>
          <td class="tabular-nums small">${esc(p.admitted)}</td>
          <td><span class="cp-badge ${badgeForStatus(p.status)}">${esc(p.status)}</span></td>
          <td class="text-end">
            <div class="btn-group btn-group-sm">
              <button type="button" class="btn btn-outline-navy" title="View details" data-patient-view="${esc(p.id)}"><i class="bi bi-eye"></i></button>
              <button type="button" class="btn btn-outline-success" title="Discharge" data-patient-status="Discharged" data-patient-id="${esc(p.id)}"><i class="bi bi-box-arrow-right"></i></button>
              <button type="button" class="btn btn-outline-danger" title="Remove" data-patient-delete="${esc(p.id)}"><i class="bi bi-trash"></i></button>
            </div>
          </td>
        </tr>`
      )
      .join("");

    body.querySelectorAll("[data-patient-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = state.patients.find((item) => item.id === btn.dataset.patientView);
        const modalEl = document.getElementById("patientDetailModal");
        const bodyEl = document.getElementById("patientDetailBody");
        if (!p || !modalEl || !bodyEl) return;
        bodyEl.innerHTML = `
          <div class="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
            <div>
              <div class="small text-muted tabular-nums">${esc(p.id)}</div>
              <h5 class="fw-bold mb-0">${esc(p.name)}</h5>
            </div>
            <span class="cp-badge ${badgeForStatus(p.status)}">${esc(p.status)}</span>
          </div>
          <div class="row g-3 small">
            <div class="col-6"><span class="text-muted d-block">Age / Gender</span><strong>${esc(p.age)} / ${esc(p.gender)}</strong></div>
            <div class="col-6"><span class="text-muted d-block">Blood Group</span><strong>${esc(p.bloodGroup)}</strong></div>
            <div class="col-6"><span class="text-muted d-block">Phone</span><strong>${esc(p.phone)}</strong></div>
            <div class="col-6"><span class="text-muted d-block">Email</span><strong>${esc(p.email || "Not provided")}</strong></div>
            <div class="col-6"><span class="text-muted d-block">Department</span><strong>${esc(p.department)}</strong></div>
            <div class="col-6"><span class="text-muted d-block">Attending Doctor</span><strong>${esc(p.doctor)}</strong></div>
            <div class="col-6"><span class="text-muted d-block">Room / Bed</span><strong>${esc(p.room)}</strong></div>
            <div class="col-6"><span class="text-muted d-block">Admission Date</span><strong class="tabular-nums">${esc(p.admitted)}</strong></div>
          </div>`;
        window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
      });
    });

    body.querySelectorAll("[data-patient-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.updatePatientStatus(btn.dataset.patientId, btn.dataset.patientStatus);
        Store.showToast(`Patient ${btn.dataset.patientId} marked ${btn.dataset.patientStatus}.`, "success");
        renderAll();
      });
    });

    body.querySelectorAll("[data-patient-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.deletePatient(btn.dataset.patientDelete);
        Store.showToast(`Patient record deleted.`, "info");
        renderAll();
      });
    });
  }

  function renderDoctors(state) {
    const grid = document.getElementById("dashDoctorsGrid");
    if (!grid) return;
    const deptFilter = document.getElementById("dashDocDeptFilter")?.value || "";
    const list = state.doctors.filter((d) => !deptFilter || d.department === deptFilter);

    grid.innerHTML = list
      .map(
        (d) => `
        <div class="col-md-6 col-xl-4">
          <div class="cp-card p-3 h-100 d-flex flex-column">
            <div class="d-flex align-items-center gap-3 mb-3">
              ${d.image
                ? `<img src="${esc(d.image)}" alt="${esc(d.name)}" class="cp-avatar-sm"
                   onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-flex';">
                   <div class="cp-initials-sm" style="display:none;">${esc(d.initials)}</div>`
                : `<div class="cp-initials-sm">${esc(d.initials)}</div>`}
              <div class="flex-grow-1 min-w-0">
                <h3 class="h6 fw-bold mb-0 text-truncate">${esc(d.name)}</h3>
                <div class="small text-muted text-truncate">${esc(d.department)} · ${esc(d.room)}</div>
              </div>
            </div>
            <p class="small text-secondary mb-3">${esc(d.availability)}</p>
            <div class="d-flex align-items-center justify-content-between mt-auto pt-2 border-top">
              <span class="cp-badge ${badgeForStatus(d.status)}">${esc(d.status)}</span>
              <button type="button" class="btn btn-outline-navy btn-sm" data-cycle-doc="${esc(d.id)}">
                Cycle Status <i class="bi bi-arrow-repeat ms-1"></i>
              </button>
            </div>
          </div>
        </div>`
      )
      .join("");

    grid.querySelectorAll("[data-cycle-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.cycleDoctorStatus(btn.dataset.cycleDoc);
        Store.showToast("Doctor duty status updated.", "info");
        renderAll();
      });
    });
  }

  function renderBeds(state) {
    const container = document.getElementById("bedGridContainer");
    if (!container) return;
    const wardFilter = document.getElementById("bedWardFilter")?.value || "";

    const avail = state.beds.filter((b) => b.status === "Available").length;
    const occ = state.beds.filter((b) => b.status === "Occupied").length;
    const clean = state.beds.filter((b) => b.status === "Cleaning").length;
    const pct = Math.round((occ / Math.max(1, state.beds.length)) * 100);

    const setText = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    setText("bedSummaryAvailable", avail);
    setText("bedSummaryOccupied", occ);
    setText("bedSummaryCleaning", clean);
    setText("bedOccupancyPct", `${pct}%`);
    const bar = document.getElementById("bedOccupancyBar");
    if (bar) bar.style.width = `${pct}%`;

    const beds = state.beds.filter((b) => !wardFilter || b.ward === wardFilter);
    const wards = [...new Set(beds.map((b) => b.ward))];

    container.innerHTML = wards
      .map((ward) => {
        const subset = beds.filter((b) => b.ward === ward);
        const tiles = subset
          .map((b) => {
            const cls = b.status.toLowerCase();
            const icon =
              b.status === "Available"
                ? "bi-check-circle-fill text-success"
                : b.status === "Occupied"
                  ? "bi-person-fill text-danger"
                  : "bi-stars text-warning";
            return `
              <div class="col-6 col-md-4 col-xl-2">
                <button type="button" class="cp-bed-tile ${cls}" data-cycle-bed="${esc(b.id)}">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="cp-bed-code tabular-nums">${esc(b.id)}</span>
                    <i class="bi ${icon}"></i>
                  </div>
                  <div class="small fw-semibold">${esc(b.status)}</div>
                  <div class="text-muted text-truncate" style="font-size:0.74rem;">${esc(b.patient || "Ready")}</div>
                </button>
              </div>`;
          })
          .join("");
        return `
          <div class="mb-4">
            <h3 class="h6 fw-bold mb-3">${esc(ward)} <span class="text-muted fw-normal small">(${subset.length} beds)</span></h3>
            <div class="row g-3">${tiles}</div>
          </div>`;
      })
      .join("");

    container.querySelectorAll("[data-cycle-bed]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.cycleBedStatus(btn.dataset.cycleBed);
        Store.showToast(`Bed ${btn.dataset.cycleBed} status updated.`, "info");
        renderAll();
      });
    });
  }

  function renderBilling(state) {
    const body = document.getElementById("billingTableBody");
    if (!body) return;
    const q = (document.getElementById("billingSearch")?.value || "").trim().toLowerCase();
    const statusFilter = document.getElementById("billingStatusFilter")?.value || "";

    const paidTotal = state.invoices
      .filter((i) => i.status === "Paid")
      .reduce((s, i) => s + Store.invoiceTotal(i), 0);
    const pendingTotal = state.invoices
      .filter((i) => i.status !== "Paid")
      .reduce((s, i) => s + Store.invoiceTotal(i), 0);

    const paidEl = document.getElementById("billingPaidTotal");
    const pendEl = document.getElementById("billingPendingTotal");
    if (paidEl) paidEl.textContent = Store.formatCurrency(paidTotal);
    if (pendEl) pendEl.textContent = Store.formatCurrency(pendingTotal);

    const list = state.invoices.filter((i) => {
      const matchQ =
        !q ||
        i.id.toLowerCase().includes(q) ||
        i.patient.toLowerCase().includes(q) ||
        i.department.toLowerCase().includes(q);
      const matchStatus = !statusFilter || i.status === statusFilter;
      return matchQ && matchStatus;
    });

    body.innerHTML = list
      .map((inv) => {
        const total = Store.invoiceTotal(inv);
        return `
          <tr>
            <td class="fw-semibold text-navy tabular-nums">${esc(inv.id)}</td>
            <td class="fw-medium">${esc(inv.patient)}</td>
            <td>${esc(inv.department)}</td>
            <td class="tabular-nums small">${esc(inv.date)}</td>
            <td class="fw-bold tabular-nums">${Store.formatCurrency(total)}</td>
            <td><span class="cp-badge ${badgeForStatus(inv.status)}">${esc(inv.status)}</span></td>
            <td class="text-end">
              <div class="btn-group btn-group-sm">
                <button type="button" class="btn btn-outline-navy" title="Preview / Print" data-inv-print="${esc(inv.id)}"><i class="bi bi-printer"></i></button>
                <button type="button" class="btn btn-outline-success" title="Toggle Paid" data-inv-toggle="${esc(inv.id)}">
                  <i class="bi ${inv.status === "Paid" ? "bi-arrow-counterclockwise" : "bi-check-lg"}"></i>
                </button>
              </div>
            </td>
          </tr>`;
      })
      .join("");

    body.querySelectorAll("[data-inv-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.toggleInvoiceStatus(btn.dataset.invToggle);
        Store.showToast(`Invoice ${btn.dataset.invToggle} updated.`, "success");
        renderAll();
      });
    });

    body.querySelectorAll("[data-inv-print]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inv = state.invoices.find((i) => i.id === btn.dataset.invPrint);
        const target = document.getElementById("printableInvoice");
        const modalEl = document.getElementById("invoicePrintModal");
        if (!inv || !target || !modalEl) return;
        const total = Store.invoiceTotal(inv);
        target.innerHTML = `
          <div class="d-flex justify-content-between align-items-start mb-4 pb-3 border-bottom">
            <div>
              <h4 class="fw-bold mb-1">CarePulse Medical Center</h4>
              <div class="small text-muted">420 Wellness Boulevard · Care District · (555) 019-2400</div>
            </div>
            <div class="text-end">
              <div class="fw-bold tabular-nums">${esc(inv.id)}</div>
              <div class="small text-muted">Issued: ${esc(inv.date)}</div>
              <span class="cp-badge ${badgeForStatus(inv.status)} mt-1">${esc(inv.status)}</span>
            </div>
          </div>
          <div class="mb-4 small">
            <div class="text-muted">Billed To</div>
            <div class="fw-bold fs-6">${esc(inv.patient)}</div>
            <div class="text-muted">Department: ${esc(inv.department)}</div>
          </div>
          <table class="table table-bordered small mb-3">
            <thead class="table-light">
              <tr><th>Description</th><th class="text-end">Qty</th><th class="text-end">Unit Price</th><th class="text-end">Amount</th></tr>
            </thead>
            <tbody>
              ${inv.items
                .map(
                  (it) => `
                  <tr>
                    <td>${esc(it.desc)}</td>
                    <td class="text-end tabular-nums">${esc(it.qty)}</td>
                    <td class="text-end tabular-nums">${Store.formatCurrency(it.price)}</td>
                    <td class="text-end tabular-nums fw-semibold">${Store.formatCurrency(it.qty * it.price)}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
          <div class="d-flex justify-content-end">
            <div class="text-end">
              <div class="small text-muted">Total Amount Due</div>
              <div class="fs-4 fw-bold text-navy tabular-nums">${Store.formatCurrency(total)}</div>
            </div>
          </div>`;
        window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
      });
    });
  }

  function renderInventory(state) {
    const body = document.getElementById("inventoryTableBody");
    if (!body) return;

    const lowCount = state.inventory.filter((m) => m.stock / m.capacity <= 0.25).length;
    const lowEl = document.getElementById("inventoryLowCount");
    if (lowEl) lowEl.textContent = `${lowCount} item${lowCount === 1 ? "" : "s"} low stock`;

    body.innerHTML = state.inventory
      .map((m) => {
        const pct = Math.round((m.stock / Math.max(1, m.capacity)) * 100);
        const low = pct <= 25;
        const barCls = low ? "bg-danger" : pct <= 55 ? "bg-warning" : "bg-success";
        return `
          <tr>
            <td class="fw-semibold text-navy tabular-nums">${esc(m.id)}</td>
            <td>
              <div class="fw-semibold">${esc(m.name)}</div>
              <div class="small text-muted">${esc(m.category)}</div>
            </td>
            <td style="min-width:190px;">
              <div class="d-flex justify-content-between small mb-1 tabular-nums">
                <span>${esc(m.stock)} / ${esc(m.capacity)} ${esc(m.unit)}</span>
                <span>${pct}%</span>
              </div>
              <div class="progress" style="height:7px;">
                <div class="progress-bar ${barCls}" style="width:${pct}%;"></div>
              </div>
            </td>
            <td>
              <span class="cp-badge ${low ? "cp-badge-danger" : "cp-badge-success"}">${low ? "Low Stock" : "Healthy"}</span>
            </td>
            <td class="text-end">
              <button type="button" class="btn btn-teal btn-sm" data-restock="${esc(m.id)}" ${m.stock >= m.capacity ? "disabled" : ""}>
                <i class="bi bi-box-seam me-1"></i>Restock
              </button>
            </td>
          </tr>`;
      })
      .join("");

    body.querySelectorAll("[data-restock]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.restockInventory(btn.dataset.restock);
        Store.showToast("Inventory item restocked to full capacity.", "success");
        renderAll();
      });
    });
  }

  function renderAll() {
    const state = Store.getState();
    renderOverview(state);
    renderAppointments(state);
    renderPatients(state);
    renderDoctors(state);
    renderBeds(state);
    renderBilling(state);
    renderInventory(state);
  }

  function populateDashboardSelects() {
    const state = Store.getState();
    const deptOptions = state.departments.map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join("");
    const docOptions = state.doctors.map((d) => `<option value="${esc(d.name)}">${esc(d.name)}</option>`).join("");
    const wardOptions = [...new Set(state.beds.map((b) => b.ward))]
      .map((w) => `<option value="${esc(w)}">${esc(w)}</option>`)
      .join("");

    ["daDepartment", "npDepartment", "invDepartment"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = deptOptions;
    });
    ["daDoctor", "npDoctor"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = docOptions;
    });
    const docFilter = document.getElementById("dashDocDeptFilter");
    if (docFilter) docFilter.innerHTML = `<option value="">All Departments</option>` + deptOptions;
    const wardFilter = document.getElementById("bedWardFilter");
    if (wardFilter) wardFilter.innerHTML = `<option value="">All Wards</option>` + wardOptions;

    const daDate = document.getElementById("daDate");
    if (daDate && !daDate.value) daDate.value = Store.todayOffset(0);
  }

  function bindForms() {
    // New Appointment Modal Form
    const apptForm = document.getElementById("dashApptForm");
    if (apptForm) {
      apptForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!apptForm.checkValidity()) {
          apptForm.classList.add("was-validated");
          return;
        }
        Store.addAppointment({
          patientName: document.getElementById("daPatientName").value,
          phone: document.getElementById("daPhone").value,
          department: document.getElementById("daDepartment").value,
          doctor: document.getElementById("daDoctor").value,
          date: document.getElementById("daDate").value,
          time: document.getElementById("daTime").value,
          reason: document.getElementById("daReason").value,
          status: "Confirmed"
        });
        apptForm.reset();
        apptForm.classList.remove("was-validated");
        window.bootstrap.Modal.getOrCreateInstance(document.getElementById("dashApptModal")).hide();
        Store.showToast("New appointment scheduled and confirmed.", "success");
        renderAll();
      });
    }

    // Add Patient Modal Form
    const patientForm = document.getElementById("addPatientForm");
    if (patientForm) {
      patientForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!patientForm.checkValidity()) {
          patientForm.classList.add("was-validated");
          return;
        }
        Store.addPatient({
          name: document.getElementById("npName").value,
          age: document.getElementById("npAge").value,
          gender: document.getElementById("npGender").value,
          bloodGroup: document.getElementById("npBlood").value,
          phone: document.getElementById("npPhone").value,
          email: document.getElementById("npEmail").value,
          department: document.getElementById("npDepartment").value,
          doctor: document.getElementById("npDoctor").value,
          room: document.getElementById("npRoom").value,
          status: document.getElementById("npStatus").value
        });
        patientForm.reset();
        patientForm.classList.remove("was-validated");
        window.bootstrap.Modal.getOrCreateInstance(document.getElementById("addPatientModal")).hide();
        Store.showToast("Patient record added to directory.", "success");
        renderAll();
      });
    }

    // Add Invoice Modal Form
    const invForm = document.getElementById("addInvoiceForm");
    if (invForm) {
      invForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!invForm.checkValidity()) {
          invForm.classList.add("was-validated");
          return;
        }
        Store.addInvoice({
          patient: document.getElementById("invPatient").value,
          department: document.getElementById("invDepartment").value,
          description: document.getElementById("invDesc").value,
          qty: document.getElementById("invQty").value,
          price: document.getElementById("invPrice").value,
          status: document.getElementById("invStatus").value
        });
        invForm.reset();
        invForm.classList.remove("was-validated");
        window.bootstrap.Modal.getOrCreateInstance(document.getElementById("addInvoiceModal")).hide();
        Store.showToast("Invoice created successfully.", "success");
        renderAll();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    populateDashboardSelects();
    bindForms();

    document.querySelectorAll("[data-view-target]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.viewTarget));
    });

    ["apptSearch", "apptStatusFilter", "patientSearch", "patientStatusFilter", "dashDocDeptFilter", "bedWardFilter", "billingSearch", "billingStatusFilter"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(el.tagName === "INPUT" ? "input" : "change", renderAll);
    });

    const globalSearch = document.getElementById("dashGlobalSearch");
    if (globalSearch) {
      globalSearch.addEventListener("input", () => {
        const val = globalSearch.value;
        if (activeView === "patients") {
          const el = document.getElementById("patientSearch");
          if (el) el.value = val;
        } else if (activeView === "billing") {
          const el = document.getElementById("billingSearch");
          if (el) el.value = val;
        } else if (activeView === "appointments") {
          const el = document.getElementById("apptSearch");
          if (el) el.value = val;
        }
        renderAll();
      });
    }

    document.querySelectorAll(".js-reset-demo").forEach((btn) => {
      btn.addEventListener("click", () => {
        Store.resetState();
        populateDashboardSelects();
        renderAll();
        Store.showToast("Demo data restored to defaults.", "info");
      });
    });

    const printBtn = document.getElementById("btnPrintInvoice");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }

    const hashView = (window.location.hash || "").replace("#", "");
    switchView(VIEW_META[hashView] ? hashView : "overview");
  });
})();
