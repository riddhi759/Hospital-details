/* ==========================================================================
   CarePulse Medical Center — Shared Demo Data & LocalStorage Store
   Syncs appointments, patients, doctors, beds, billing & inventory across pages
   ========================================================================== */

(function (window) {
  "use strict";

  const STORAGE_KEY = "carepulse_hms_v1";

  function todayOffset(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  }

  const DEFAULT_DATA = {
    departments: [
      {
        id: "cardiology",
        name: "Cardiology",
        icon: "bi-heart-pulse-fill",
        color: "danger",
        floor: "Floor 3 · Wing A",
        wait: "15 min",
        head: "Dr. Ananya Sharma",
        beds: 24,
        summary: "Interventional heart care, echocardiography, arrhythmia clinics, and cardiac rehabilitation."
      },
      {
        id: "neurology",
        name: "Neurology",
        icon: "bi-activity",
        color: "info",
        floor: "Floor 4 · Wing B",
        wait: "20 min",
        head: "Dr. Marcus Chen",
        beds: 18,
        summary: "Stroke response unit, epilepsy monitoring, migraine therapies, and neuro-rehabilitation."
      },
      {
        id: "orthopedics",
        name: "Orthopedics",
        icon: "bi-bandaid-fill",
        color: "teal",
        floor: "Floor 2 · Wing A",
        wait: "18 min",
        head: "Dr. David Okafor",
        beds: 22,
        summary: "Joint replacement, sports injury recovery, spine care, and arthroscopic surgery."
      },
      {
        id: "pediatrics",
        name: "Pediatrics",
        icon: "bi-emoji-smile-fill",
        color: "success",
        floor: "Floor 2 · Wing C",
        wait: "12 min",
        head: "Dr. Elena Rodriguez",
        beds: 20,
        summary: "Neonatal care, immunizations, adolescent wellness, and pediatric emergency specialists."
      },
      {
        id: "oncology",
        name: "Oncology",
        icon: "bi-shield-plus",
        color: "navy",
        floor: "Floor 5 · Wing A",
        wait: "25 min",
        head: "Dr. Priya Nair",
        beds: 16,
        summary: "Targeted chemotherapy, precision radiation planning, and multidisciplinary tumor boards."
      },
      {
        id: "emergency",
        name: "Emergency & Trauma",
        icon: "bi-hospital-fill",
        color: "danger",
        floor: "Ground · Gate 1",
        wait: "Immediate",
        head: "Dr. James Whitaker",
        beds: 18,
        summary: "24/7 Level-1 trauma center, rapid ambulance triage, resuscitation, and acute stabilization."
      },
      {
        id: "diagnostics",
        name: "Diagnostics & Lab",
        icon: "bi-lungs-fill",
        color: "info",
        floor: "Floor 1 · Wing B",
        wait: "10 min",
        head: "Dr. Marcus Chen",
        beds: 8,
        summary: "3T MRI, low-dose CT imaging, digital pathology, and same-day automated lab reporting."
      },
      {
        id: "maternity",
        name: "Maternity & OB-GYN",
        icon: "bi-people-fill",
        color: "warning",
        floor: "Floor 3 · Wing C",
        wait: "15 min",
        head: "Dr. Elena Rodriguez",
        beds: 16,
        summary: "Private labor suites, prenatal monitoring, high-risk obstetrics, and postpartum care."
      }
    ],

    doctors: [
      {
        id: "doc-1",
        name: "Dr. Ananya Sharma",
        initials: "AS",
        department: "Cardiology",
        title: "Chief Interventional Cardiologist",
        experience: 16,
        fee: 140,
        rating: 4.9,
        reviews: 318,
        availability: "Mon–Fri · 09:00–16:00",
        status: "Available",
        room: "Suite 304",
        education: "MD, Harvard Medical School",
        image: "assets/images/doctor-cardiology.jpg",
        bio: "Specializes in minimally invasive angioplasty, heart failure management, and preventive cardiology with over 4,000 successful procedures."
      },
      {
        id: "doc-2",
        name: "Dr. Marcus Chen",
        initials: "MC",
        department: "Neurology",
        title: "Senior Neurologist & Stroke Lead",
        experience: 14,
        fee: 155,
        rating: 4.9,
        reviews: 274,
        availability: "Mon–Thu · 10:00–17:00",
        status: "In Consultation",
        room: "Suite 412",
        education: "MD, Johns Hopkins University",
        image: "assets/images/doctor-neurology.jpg",
        bio: "Leads the rapid acute stroke protocol and specializes in movement disorders, epilepsy diagnostics, and neuro-imaging."
      },
      {
        id: "doc-3",
        name: "Dr. Elena Rodriguez",
        initials: "ER",
        department: "Pediatrics",
        title: "Head of Pediatrics & Child Care",
        experience: 12,
        fee: 110,
        rating: 5.0,
        reviews: 412,
        availability: "Tue–Sat · 08:30–15:30",
        status: "Available",
        room: "Suite 218",
        education: "MD, Stanford Medicine",
        image: "assets/images/doctor-pediatrics.jpg",
        bio: "Dedicated to family-centered infant, child, and adolescent care with special focus on asthma, allergies, and developmental health."
      },
      {
        id: "doc-4",
        name: "Dr. David Okafor",
        initials: "DO",
        department: "Orthopedics",
        title: "Orthopedic & Sports Surgeon",
        experience: 15,
        fee: 150,
        rating: 4.8,
        reviews: 249,
        availability: "Mon–Fri · 08:00–14:30",
        status: "In Surgery",
        room: "Suite 205",
        education: "MD, Mayo Clinic Alix",
        image: "assets/images/doctor-orthopedics.jpg",
        bio: "Performs robotic-assisted knee and hip replacements alongside complex ligament reconstruction for athletes and seniors."
      },
      {
        id: "doc-5",
        name: "Dr. Priya Nair",
        initials: "PN",
        department: "Oncology",
        title: "Director of Medical Oncology",
        experience: 18,
        fee: 175,
        rating: 4.9,
        reviews: 196,
        availability: "Mon, Wed, Fri · 09:30–16:30",
        status: "Available",
        room: "Suite 502",
        education: "MD, Columbia University",
        image: "assets/images/doctor-oncology.jpg",
        bio: "Focuses on precision immunotherapy, breast and lung oncology, and compassionate survivorship care coordination."
      },
      {
        id: "doc-6",
        name: "Dr. James Whitaker",
        initials: "JW",
        department: "Emergency & Trauma",
        title: "Emergency Medicine Director",
        experience: 13,
        fee: 130,
        rating: 4.8,
        reviews: 287,
        availability: "24/7 Rotational Shift",
        status: "Available",
        room: "Trauma Bay 1",
        education: "MD, University of Pennsylvania",
        image: "",
        bio: "Directs acute trauma triage, critical resuscitation, and coordinated ambulance stabilization around the clock."
      }
    ],

    patients: [
      {
        id: "CP-10421",
        name: "Aarav Patel",
        age: 54,
        gender: "Male",
        phone: "(555) 234-8910",
        email: "aarav.patel@email.com",
        department: "Cardiology",
        doctor: "Dr. Ananya Sharma",
        room: "ICU-102",
        status: "Critical",
        admitted: todayOffset(-2),
        bloodGroup: "O+"
      },
      {
        id: "CP-10422",
        name: "Sarah Jenkins",
        age: 31,
        gender: "Female",
        phone: "(555) 489-1204",
        email: "sarah.j@email.com",
        department: "Maternity & OB-GYN",
        doctor: "Dr. Elena Rodriguez",
        room: "MAT-301",
        status: "Admitted",
        admitted: todayOffset(-1),
        bloodGroup: "A+"
      },
      {
        id: "CP-10423",
        name: "Michael Brooks",
        age: 46,
        gender: "Male",
        phone: "(555) 602-7731",
        email: "m.brooks@email.com",
        department: "Orthopedics",
        doctor: "Dr. David Okafor",
        room: "GEN-204",
        status: "Admitted",
        admitted: todayOffset(-3),
        bloodGroup: "B+"
      },
      {
        id: "CP-10424",
        name: "Meera Krishnan",
        age: 62,
        gender: "Female",
        phone: "(555) 891-4432",
        email: "meera.k@email.com",
        department: "Oncology",
        doctor: "Dr. Priya Nair",
        room: "OPD",
        status: "Outpatient",
        admitted: todayOffset(0),
        bloodGroup: "AB+"
      },
      {
        id: "CP-10425",
        name: "Liam Gallagher",
        age: 9,
        gender: "Male",
        phone: "(555) 338-9155",
        email: "gallagher.home@email.com",
        department: "Pediatrics",
        doctor: "Dr. Elena Rodriguez",
        room: "OPD",
        status: "Discharged",
        admitted: todayOffset(-6),
        bloodGroup: "O-"
      },
      {
        id: "CP-10426",
        name: "Hannah Kim",
        age: 39,
        gender: "Female",
        phone: "(555) 774-2091",
        email: "hannah.kim@email.com",
        department: "Neurology",
        doctor: "Dr. Marcus Chen",
        room: "ICU-104",
        status: "Admitted",
        admitted: todayOffset(-1),
        bloodGroup: "A-"
      },
      {
        id: "CP-10427",
        name: "Carlos Mendez",
        age: 28,
        gender: "Male",
        phone: "(555) 519-6620",
        email: "c.mendez@email.com",
        department: "Emergency & Trauma",
        doctor: "Dr. James Whitaker",
        room: "EMR-02",
        status: "Admitted",
        admitted: todayOffset(0),
        bloodGroup: "B-"
      },
      {
        id: "CP-10428",
        name: "Grace Holloway",
        age: 67,
        gender: "Female",
        phone: "(555) 901-3348",
        email: "grace.h@email.com",
        department: "Cardiology",
        doctor: "Dr. Ananya Sharma",
        room: "GEN-201",
        status: "Discharged",
        admitted: todayOffset(-5),
        bloodGroup: "O+"
      }
    ],

    appointments: [
      {
        id: "APT-4801",
        patientName: "Aarav Patel",
        phone: "(555) 234-8910",
        email: "aarav.patel@email.com",
        department: "Cardiology",
        doctor: "Dr. Ananya Sharma",
        date: todayOffset(0),
        time: "09:30 AM",
        reason: "Post-angioplasty ECG follow-up",
        status: "Confirmed"
      },
      {
        id: "APT-4802",
        patientName: "Olivia Bennett",
        phone: "(555) 412-5582",
        email: "olivia.b@email.com",
        department: "Pediatrics",
        doctor: "Dr. Elena Rodriguez",
        date: todayOffset(0),
        time: "10:15 AM",
        reason: "Annual pediatric immunization & wellness check",
        status: "Confirmed"
      },
      {
        id: "APT-4803",
        patientName: "Daniel Foster",
        phone: "(555) 698-2130",
        email: "d.foster@email.com",
        department: "Orthopedics",
        doctor: "Dr. David Okafor",
        date: todayOffset(0),
        time: "11:30 AM",
        reason: "Right knee MRI review & rehab plan",
        status: "Pending"
      },
      {
        id: "APT-4804",
        patientName: "Nadia Al-Mansoor",
        phone: "(555) 844-1907",
        email: "nadia.m@email.com",
        department: "Neurology",
        doctor: "Dr. Marcus Chen",
        date: todayOffset(0),
        time: "02:00 PM",
        reason: "Chronic migraine consultation",
        status: "Confirmed"
      },
      {
        id: "APT-4805",
        patientName: "Meera Krishnan",
        phone: "(555) 891-4432",
        email: "meera.k@email.com",
        department: "Oncology",
        doctor: "Dr. Priya Nair",
        date: todayOffset(1),
        time: "10:00 AM",
        reason: "Infusion cycle #4 screening",
        status: "Pending"
      },
      {
        id: "APT-4806",
        patientName: "Ethan Wright",
        phone: "(555) 265-8834",
        email: "ethan.w@email.com",
        department: "Diagnostics & Lab",
        doctor: "Dr. Marcus Chen",
        date: todayOffset(-1),
        time: "08:45 AM",
        reason: "Full-body preventive health panel",
        status: "Completed"
      },
      {
        id: "APT-4807",
        patientName: "Sophia Morales",
        phone: "(555) 732-1198",
        email: "sophia.m@email.com",
        department: "Cardiology",
        doctor: "Dr. Ananya Sharma",
        date: todayOffset(2),
        time: "03:15 PM",
        reason: "Chest tightness & blood pressure evaluation",
        status: "Pending"
      },
      {
        id: "APT-4808",
        patientName: "Robert Vance",
        phone: "(555) 390-4411",
        email: "r.vance@email.com",
        department: "Emergency & Trauma",
        doctor: "Dr. James Whitaker",
        date: todayOffset(-1),
        time: "04:40 PM",
        reason: "Wrist sprain X-ray follow-up",
        status: "Cancelled"
      }
    ],

    beds: [
      { id: "ICU-101", ward: "ICU", status: "Available", patient: "" },
      { id: "ICU-102", ward: "ICU", status: "Occupied", patient: "Aarav Patel" },
      { id: "ICU-103", ward: "ICU", status: "Cleaning", patient: "" },
      { id: "ICU-104", ward: "ICU", status: "Occupied", patient: "Hannah Kim" },
      { id: "ICU-105", ward: "ICU", status: "Available", patient: "" },
      { id: "GEN-201", ward: "General Ward A", status: "Cleaning", patient: "" },
      { id: "GEN-202", ward: "General Ward A", status: "Available", patient: "" },
      { id: "GEN-203", ward: "General Ward A", status: "Occupied", patient: "R. Thompson" },
      { id: "GEN-204", ward: "General Ward A", status: "Occupied", patient: "Michael Brooks" },
      { id: "GEN-205", ward: "General Ward A", status: "Available", patient: "" },
      { id: "GEN-206", ward: "General Ward A", status: "Available", patient: "" },
      { id: "EMR-01", ward: "Emergency Bay", status: "Available", patient: "" },
      { id: "EMR-02", ward: "Emergency Bay", status: "Occupied", patient: "Carlos Mendez" },
      { id: "EMR-03", ward: "Emergency Bay", status: "Available", patient: "" },
      { id: "EMR-04", ward: "Emergency Bay", status: "Occupied", patient: "Triage Hold" },
      { id: "MAT-301", ward: "Maternity Suite", status: "Occupied", patient: "Sarah Jenkins" },
      { id: "MAT-302", ward: "Maternity Suite", status: "Available", patient: "" },
      { id: "MAT-303", ward: "Maternity Suite", status: "Available", patient: "" },
      { id: "MAT-304", ward: "Maternity Suite", status: "Occupied", patient: "Maya Lin" },
      { id: "MAT-305", ward: "Maternity Suite", status: "Cleaning", patient: "" }
    ],

    invoices: [
      {
        id: "INV-9021",
        patient: "Aarav Patel",
        department: "Cardiology",
        date: todayOffset(-1),
        status: "Pending",
        items: [
          { desc: "ICU Monitoring (2 Days)", qty: 2, price: 650 },
          { desc: "Echocardiogram & ECG Panel", qty: 1, price: 320 },
          { desc: "Specialist Consultation", qty: 1, price: 140 }
        ]
      },
      {
        id: "INV-9020",
        patient: "Sarah Jenkins",
        department: "Maternity & OB-GYN",
        date: todayOffset(-1),
        status: "Paid",
        items: [
          { desc: "Private Maternity Suite", qty: 1, price: 480 },
          { desc: "Obstetrics Consultation", qty: 1, price: 120 },
          { desc: "Prenatal Lab Screening", qty: 1, price: 195 }
        ]
      },
      {
        id: "INV-9019",
        patient: "Michael Brooks",
        department: "Orthopedics",
        date: todayOffset(-2),
        status: "Pending",
        items: [
          { desc: "Knee Arthroscopy Procedure", qty: 1, price: 1850 },
          { desc: "Orthopedic Ward Stay", qty: 2, price: 290 },
          { desc: "Physiotherapy Session", qty: 2, price: 85 }
        ]
      },
      {
        id: "INV-9018",
        patient: "Grace Holloway",
        department: "Cardiology",
        date: todayOffset(-4),
        status: "Paid",
        items: [
          { desc: "Cardiac Rehabilitation Eval", qty: 1, price: 210 },
          { desc: "Blood Lipid & Troponin Panel", qty: 1, price: 115 },
          { desc: "Discharge Medication Pack", qty: 1, price: 78 }
        ]
      },
      {
        id: "INV-9017",
        patient: "Meera Krishnan",
        department: "Oncology",
        date: todayOffset(-5),
        status: "Overdue",
        items: [
          { desc: "Targeted Therapy Infusion", qty: 1, price: 940 },
          { desc: "Oncology Lab Workup", qty: 1, price: 245 }
        ]
      },
      {
        id: "INV-9016",
        patient: "Ethan Wright",
        department: "Diagnostics & Lab",
        date: todayOffset(-1),
        status: "Paid",
        items: [
          { desc: "Preventive Health Panel", qty: 1, price: 299 },
          { desc: "Chest Digital X-Ray", qty: 1, price: 90 }
        ]
      }
    ],

    inventory: [
      { id: "MED-01", name: "Amoxicillin 500mg", category: "Antibiotics", stock: 420, capacity: 600, unit: "boxes" },
      { id: "MED-02", name: "Surgical Nitrile Gloves", category: "PPE", stock: 95, capacity: 500, unit: "packs" },
      { id: "MED-03", name: "IV Normal Saline 1000mL", category: "Fluids", stock: 310, capacity: 450, unit: "bags" },
      { id: "MED-04", name: "Insulin Glargine Pens", category: "Endocrine", stock: 42, capacity: 200, unit: "units" },
      { id: "MED-05", name: "Sterile Trauma Dressings", category: "Trauma Care", stock: 240, capacity: 350, unit: "kits" },
      { id: "MED-06", name: "Portable O₂ Cylinders", category: "Respiratory", stock: 14, capacity: 60, unit: "tanks" }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
        return clone(DEFAULT_DATA);
      }
      const parsed = JSON.parse(raw);
      return Object.assign(clone(DEFAULT_DATA), parsed);
    } catch (e) {
      return clone(DEFAULT_DATA);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("LocalStorage unavailable:", e);
    }
  }

  function resetState() {
    const fresh = clone(DEFAULT_DATA);
    saveState(fresh);
    return fresh;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCurrency(amount) {
    return "$" + Number(amount || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function invoiceTotal(inv) {
    return (inv.items || []).reduce((sum, item) => sum + Number(item.qty) * Number(item.price), 0);
  }

  function addAppointment(payload) {
    const state = getState();
    const id = "APT-" + Math.floor(4810 + Math.random() * 5000);
    const appt = {
      id,
      patientName: payload.patientName.trim(),
      phone: payload.phone.trim(),
      email: (payload.email || "").trim(),
      department: payload.department,
      doctor: payload.doctor,
      date: payload.date,
      time: payload.time,
      reason: (payload.reason || "General consultation").trim(),
      status: payload.status || "Pending"
    };
    state.appointments.unshift(appt);
    saveState(state);
    return appt;
  }

  function updateAppointmentStatus(id, status) {
    const state = getState();
    const target = state.appointments.find((a) => a.id === id);
    if (target) {
      target.status = status;
      saveState(state);
    }
    return state;
  }

  function deleteAppointment(id) {
    const state = getState();
    state.appointments = state.appointments.filter((a) => a.id !== id);
    saveState(state);
    return state;
  }

  function addPatient(payload) {
    const state = getState();
    const num = 10430 + state.patients.length + Math.floor(Math.random() * 80);
    const patient = {
      id: "CP-" + num,
      name: payload.name.trim(),
      age: Number(payload.age) || 30,
      gender: payload.gender || "Other",
      phone: payload.phone.trim(),
      email: (payload.email || "").trim(),
      department: payload.department,
      doctor: payload.doctor,
      room: (payload.room || "OPD").trim(),
      status: payload.status || "Admitted",
      admitted: todayOffset(0),
      bloodGroup: payload.bloodGroup || "O+"
    };
    state.patients.unshift(patient);
    saveState(state);
    return patient;
  }

  function updatePatientStatus(id, status) {
    const state = getState();
    const target = state.patients.find((p) => p.id === id);
    if (target) {
      target.status = status;
      saveState(state);
    }
    return state;
  }

  function deletePatient(id) {
    const state = getState();
    state.patients = state.patients.filter((p) => p.id !== id);
    saveState(state);
    return state;
  }

  function cycleDoctorStatus(id) {
    const order = ["Available", "In Consultation", "In Surgery", "Off Duty"];
    const state = getState();
    const doc = state.doctors.find((d) => d.id === id);
    if (doc) {
      const idx = order.indexOf(doc.status);
      doc.status = order[(idx + 1) % order.length];
      saveState(state);
    }
    return state;
  }

  function cycleBedStatus(id) {
    const order = ["Available", "Occupied", "Cleaning"];
    const state = getState();
    const bed = state.beds.find((b) => b.id === id);
    if (bed) {
      const idx = order.indexOf(bed.status);
      bed.status = order[(idx + 1) % order.length];
      bed.patient = bed.status === "Occupied" ? (bed.patient || "Assigned Patient") : "";
      saveState(state);
    }
    return state;
  }

  function addInvoice(payload) {
    const state = getState();
    const inv = {
      id: "INV-" + Math.floor(9030 + Math.random() * 900),
      patient: payload.patient.trim(),
      department: payload.department,
      date: todayOffset(0),
      status: payload.status || "Pending",
      items: [
        {
          desc: payload.description.trim(),
          qty: Number(payload.qty) || 1,
          price: Number(payload.price) || 100
        }
      ]
    };
    state.invoices.unshift(inv);
    saveState(state);
    return inv;
  }

  function toggleInvoiceStatus(id) {
    const state = getState();
    const inv = state.invoices.find((i) => i.id === id);
    if (inv) {
      inv.status = inv.status === "Paid" ? "Pending" : "Paid";
      saveState(state);
    }
    return state;
  }

  function restockInventory(id) {
    const state = getState();
    const item = state.inventory.find((m) => m.id === id);
    if (item) {
      item.stock = item.capacity;
      saveState(state);
    }
    return state;
  }

  function showToast(message, variant) {
    let container = document.querySelector(".cp-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "cp-toast-container toast-container p-2";
      document.body.appendChild(container);
    }
    const bgMap = {
      success: "text-bg-success",
      danger: "text-bg-danger",
      warning: "text-bg-warning",
      info: "text-bg-primary"
    };
    const iconMap = {
      success: "bi-check-circle-fill",
      danger: "bi-exclamation-triangle-fill",
      warning: "bi-exclamation-circle-fill",
      info: "bi-info-circle-fill"
    };
    const tone = bgMap[variant] || "text-bg-dark";
    const icon = iconMap[variant] || "bi-bell-fill";

    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center ${tone} border-0 shadow`;
    toastEl.setAttribute("role", "alert");
    toastEl.setAttribute("aria-live", "assertive");
    toastEl.setAttribute("aria-atomic", "true");
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body d-flex align-items-center gap-2">
          <i class="bi ${icon}"></i>
          <span>${escapeHtml(message)}</span>
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>`;
    container.appendChild(toastEl);

    if (window.bootstrap && window.bootstrap.Toast) {
      const toast = new window.bootstrap.Toast(toastEl, { delay: 3600 });
      toast.show();
      toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
    } else {
      setTimeout(() => toastEl.remove(), 3600);
    }
  }

  window.CarePulseStore = {
    getState,
    saveState,
    resetState,
    escapeHtml,
    formatCurrency,
    invoiceTotal,
    addAppointment,
    updateAppointmentStatus,
    deleteAppointment,
    addPatient,
    updatePatientStatus,
    deletePatient,
    cycleDoctorStatus,
    cycleBedStatus,
    addInvoice,
    toggleInvoiceStatus,
    restockInventory,
    showToast,
    todayOffset
  };
})(window);
