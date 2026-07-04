/**
 * CivicSense — Interactive Prototype Script
 * Orchestrates local state management, simulated NLP AI classifier, 
 * interactive SVG map, volunteer/official dashboards, and floating chat agent.
 */

// ============================================================
// 1. Initial State & Seeded Data
// ============================================================
let currentTheme = localStorage.getItem('civic-theme') || 'light';
let currentRole = 'Citizen'; // 'Citizen', 'Volunteer', 'Admin'
let currentUser = null;
let currentActiveTab = 'report-tab';
let selectedTicketId = null; // Currently selected ticket in Dashboard

// Indian Nagpur Wards Simulation Seed Data
let tickets = [
  {
    id: "CS-104829",
    desc: "Standing water outside gate no. 3 since last night's rain. Two-wheelers keep skidding.",
    loc: "Dharampeth",
    dept: "PWD",
    category: "Drainage & Waterlogging",
    priority: 8,
    status: "Pending",
    sla: "48h",
    timestamp: "6 min ago",
    x: 250,
    y: 180,
    claimedBy: null,
    resNotes: ""
  },
  {
    id: "CS-104830",
    desc: "The entire street of MG Road near the metro station is pitch black since last week because the streetlights are completely off.",
    loc: "MG Road",
    dept: "Electricity Board",
    category: "Streetlight Outage",
    priority: 6,
    status: "Pending",
    sla: "12h",
    timestamp: "1 hour ago",
    x: 450,
    y: 260,
    claimedBy: null,
    resNotes: ""
  },
  {
    id: "CS-104831",
    desc: "A massive pile of wet garbage and household waste is rotting at the corner of Sadar Market. It is attracting stray dogs and flies.",
    loc: "Sadar Market",
    dept: "Sanitation",
    category: "Garbage Dump Blockage",
    priority: 5,
    status: "Claimed",
    sla: "24h",
    timestamp: "3 hours ago",
    x: 550,
    y: 150,
    claimedBy: "volunteer@civicsense.demo",
    resNotes: ""
  },
  {
    id: "CS-104832",
    desc: "A clean water line has burst near the collectorate office in Civil Lines, spraying water high into the air and flooding the road.",
    loc: "Civil Lines Wards",
    dept: "Water Board",
    category: "Broken Water Main",
    priority: 9,
    status: "Resolved",
    sla: "24h",
    timestamp: "5 hours ago",
    x: 350,
    y: 320,
    claimedBy: "volunteer@civicsense.demo",
    resNotes: "Excavated line and patched the structural joint. Water supply restored."
  },
  {
    id: "CS-104833",
    desc: "An open sewer manhole on the main crossroad of Ram Nagar is lying completely exposed. It is highly dangerous for pedestrians in the dark.",
    loc: "Ram Nagar",
    dept: "PWD",
    category: "Sewer & Drainage Hazard",
    priority: 10,
    status: "Pending",
    sla: "48h",
    timestamp: "Yesterday",
    x: 180,
    y: 420,
    claimedBy: null,
    resNotes: ""
  }
];

// Map Ward Boundaries & labels
const wards = [
  { name: "Sadar", x: 550, y: 150, color: "rgba(39, 174, 96, 0.08)" },
  { name: "Dharampeth", x: 250, y: 180, color: "rgba(241, 196, 15, 0.08)" },
  { name: "Civil Lines", x: 350, y: 320, color: "rgba(52, 152, 219, 0.08)" },
  { name: "Ram Nagar", x: 180, y: 420, color: "rgba(155, 89, 182, 0.08)" },
  { name: "Bajaj Nagar", x: 600, y: 380, color: "rgba(230, 126, 34, 0.08)" },
  { name: "Laxmi Nagar", x: 400, y: 480, color: "rgba(26, 188, 156, 0.08)" }
];

// ============================================================
// 2. Sound Synthesis (Web Audio API)
// ============================================================
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  try {
    initAudio();
    if (!audioCtx) return;

    // Resume context if suspended
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'click') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.08);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } 
    else if (type === 'success') {
      // Perfect 5th chord rising chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(783.99, now + 0.08); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.16); // C6
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.4);
    } 
    else if (type === 'process') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(450, now + 0.2);
      gainNode.gain.setValueAtTime(0.05, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } 
    else if (type === 'resolve') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(698.46, now + 0.1); // F5
      osc.frequency.setValueAtTime(880.00, now + 0.2); // A5
      osc.frequency.setValueAtTime(1174.66, now + 0.3); // D6
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  } catch (e) {
    console.warn("Audio Context not supported or allowed yet.", e);
  }
}

// ============================================================
// 3. Simulated NLP AI Engine
// ============================================================
const CLASSIFIERS = {
  pwd: ['pothole', 'road', 'street', 'crater', 'asphalt', 'sidewalk', 'pavement', 'manhole', 'cover', 'barrier', 'bridge'],
  water: ['pipe', 'leak', 'water', 'gushing', 'spill', 'flooded', 'meter', 'hydrant', 'faucet', 'burst', 'drain'],
  sanitation: ['garbage', 'trash', 'waste', 'dump', 'rubbish', 'litter', 'smell', 'odor', 'stink', 'filth', 'compost', 'rotting', 'bin', 'sewage', 'overflow'],
  electricity: ['light', 'lamp', 'bulb', 'electricity', 'wire', 'blackout', 'power', 'dark', 'voltage', 'transformer', 'shock', 'pole']
};

function analyzeTextNLP(text) {
  const words = text.toLowerCase().split(/\W+/);
  let scores = { pwd: 0, water: 0, sanitation: 0, electricity: 0 };
  
  // Calculate raw keyword frequencies
  words.forEach(word => {
    for (const [dept, keywords] of Object.entries(CLASSIFIERS)) {
      if (keywords.includes(word)) {
        scores[dept] += 2;
      }
    }
  });

  // Calculate percentages
  const sum = scores.pwd + scores.water + scores.sanitation + scores.electricity;
  if (sum === 0) {
    // Default weights if no keywords found
    return { pwd: 25, water: 25, sanitation: 25, electricity: 25 };
  }

  return {
    pwd: Math.round((scores.pwd / sum) * 100),
    water: Math.round((scores.water / sum) * 100),
    sanitation: Math.round((scores.sanitation / sum) * 100),
    electricity: Math.round((scores.electricity / sum) * 100)
  };
}

function calculatePriority(text) {
  let score = 3; // Base priority
  const lowerText = text.toLowerCase();

  // Severity indicator checks
  const severeIndicators = ['accident', 'danger', 'injury', 'skid', 'hurt', 'die', 'death', 'hazard', 'emergency', 'severe', 'crash', 'broken bones'];
  const sensitiveUserIndicators = ['kid', 'child', 'elderly', 'school', 'hospital', 'blind', 'disabled', 'wheelchair'];
  const blockIndicators = ['block', 'obstruct', 'traffic', 'jam', 'cannot pass', 'shut', 'close'];
  const arterialIndicators = ['main road', 'highway', 'intersection', 'junction', 'heavy traffic'];

  severeIndicators.forEach(w => { if (lowerText.includes(w)) score += 3; });
  sensitiveUserIndicators.forEach(w => { if (lowerText.includes(w)) score += 2; });
  blockIndicators.forEach(w => { if (lowerText.includes(w)) score += 2; });
  arterialIndicators.forEach(w => { if (lowerText.includes(w)) score += 1; });

  return Math.min(10, score);
}

function getRoutedInfo(deptCode) {
  const mapper = {
    pwd: { dept: "PWD", label: "Public Works Department", sla: "48h" },
    water: { dept: "Water Board", label: "Water & Sewerage Board", sla: "24h" },
    sanitation: { dept: "Sanitation", label: "Sanitation & Waste Management", sla: "24h" },
    electricity: { dept: "Electricity Board", label: "Electricity Supply Dept.", sla: "12h" }
  };
  return mapper[deptCode] || mapper.pwd;
}

function generateAIReasoning(desc, dept, priority) {
  let reasons = [];
  reasons.push(`Classified under ${dept} based on keyword match.`);
  if (priority >= 8) {
    reasons.push("Critical priority assigned due to public hazard/safety markers (accident/injury risk).");
  } else if (priority >= 5) {
    reasons.push("Moderate priority based on public inconvenience or road blockage indicators.");
  } else {
    reasons.push("Low priority — standard maintenance request with no immediate physical threat.");
  }
  
  if (desc.toLowerCase().includes("school") || desc.toLowerCase().includes("hospital")) {
    reasons.push("Vulnerable zone detected (School/Hospital area), elevating SLA urgency.");
  }
  return reasons.join(". ");
}

function generateOfficialEmail(id, deptLabel, category, loc, desc) {
  return `To: Executive Engineer, ${deptLabel}
Subject: URGENT: CivicSense Verified Complaint [ID: ${id}]

Dear Sir/Madam,

This is to notify your department that a civic issue has been reported and AI-verified via CivicSense Platform.

Details:
- Report ID: ${id}
- Ward/Location: ${loc}
- Classification: ${category}
- Issue Details: "${desc}"

Please dispatch a maintenance crew to inspect and resolve this issue. Status updates can be recorded via the CivicSense Portal.

Regards,
CivicSense Automated Dispatcher`;
}

// ============================================================
// 4. Page Routing & View Switcher
// ============================================================
function initNavigation() {
  // Theme Toggle
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      playSound('click');
      currentTheme = currentTheme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', currentTheme);
      localStorage.setItem('civic-theme', currentTheme);
      updateThemeToggleIcon();
    });
  }

  // Set initial theme
  document.documentElement.setAttribute('data-theme', currentTheme);
  updateThemeToggleIcon();

  // CTA clicks on landing page to jump to workspace
  const reportCTAs = [
    document.getElementById('header-cta'),
    document.getElementById('hero-btn-report'),
    document.getElementById('cta-btn-report')
  ];

  const dashCTAs = [
    document.getElementById('hero-btn-dash'),
    document.getElementById('landing-btn-dash-link'),
    document.getElementById('cta-btn-dash-link')
  ];

  reportCTAs.forEach(el => {
    if (el) {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchToWorkspace('report-tab');
      });
    }
  });

  dashCTAs.forEach(el => {
    if (el) {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchToWorkspace('dashboard-tab');
      });
    }
  });

  // Sidebar Menu clicks
  document.querySelectorAll('.ws-menu-item').forEach(item => {
    item.addEventListener('click', () => {
      playSound('click');
      const targetTab = item.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });

  // Logout button click
  const logoutBtn = document.getElementById('role-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      playSound('click');
      currentRole = 'Citizen';
      currentUser = null;
      document.getElementById('ws-role-indicator').textContent = 'Citizen';
      document.getElementById('ws-role-indicator').style.color = '';
      logoutBtn.style.display = 'none';
      
      // Hide dashboard portal, show login
      document.getElementById('dashboard-portal-view').style.display = 'none';
      document.getElementById('dashboard-login-view').style.display = 'flex';
      
      showToast("Logged out of department portal", "info");
      updateQueueList();
    });
  }
}

function updateThemeToggleIcon() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  if (currentTheme === 'dark') {
    btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" fill="currentColor" stroke="currentColor" stroke-width="1"/></svg>`;
  } else {
    btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707.707M12 7a5 5 0 100 10 5 5 0 000-10z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
}

function switchToWorkspace(tabName) {
  playSound('success');
  
  // Update header CTA text
  const headerCta = document.getElementById('header-cta');
  if (headerCta) {
    headerCta.textContent = "Back to Home";
    headerCta.href = "#top";
    headerCta.onclick = (e) => {
      e.preventDefault();
      switchToLanding();
    };
  }

  document.getElementById('landing-view').style.display = 'none';
  document.getElementById('workspace-view').style.display = 'block';
  
  switchTab(tabName);
}

function switchToLanding() {
  playSound('click');
  
  const headerCta = document.getElementById('header-cta');
  if (headerCta) {
    headerCta.textContent = "Report an issue";
    headerCta.href = "#workspace-view";
    headerCta.onclick = null;
  }

  document.getElementById('workspace-view').style.display = 'none';
  document.getElementById('landing-view').style.display = 'block';
  
  // Recount statistics on landing page
  document.getElementById('stat-routed-count').textContent = tickets.length + 1838;
  const resolved = tickets.filter(t => t.status === 'Resolved').length;
  const total = tickets.length;
  const resolvedPct = Math.round(((resolved + 1764) / (total + 1838)) * 100);
  document.getElementById('stat-resolved-pct').textContent = resolvedPct + "%";
}

function switchTab(tabName) {
  currentActiveTab = tabName;
  
  // Update Sidebar Active state
  document.querySelectorAll('.ws-menu-item').forEach(item => {
    if (item.getAttribute('data-tab') === tabName) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Hide all tabs, show target
  document.querySelectorAll('.ws-tab-content').forEach(tab => {
    if (tab.id === tabName) {
      tab.style.display = 'block';
    } else {
      tab.style.display = 'none';
    }
  });

  // Tab specific initializers
  if (tabName === 'map-tab') {
    renderMap();
    renderFeed();
  } else if (tabName === 'dashboard-tab') {
    if (currentUser) {
      updateDashboardData();
    }
  }
}

// ============================================================
// 5. Toast Notifications
// ============================================================
function showToast(message, type = "info") {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  // Trigger animation
  setTimeout(() => {
    toast.classList.add('active');
  }, 10);

  // Remove toast
  setTimeout(() => {
    toast.classList.remove('active');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// ============================================================
// 6. Form Submission & Real-time AI Routing
// ============================================================
let selectedUploadedImage = null;

function initReportForm() {
  const form = document.getElementById('civic-report-form');
  const descTextarea = document.getElementById('report-desc');
  const locInput = document.getElementById('report-loc');
  const uploadBox = document.getElementById('upload-box');
  const uploadPreview = document.getElementById('upload-preview');
  const uploadIconWrapper = document.getElementById('upload-icon-wrapper');
  const detectLocBtn = document.getElementById('btn-detect-loc');

  // Real-time confidence analysis
  if (descTextarea) {
    descTextarea.addEventListener('input', () => {
      const text = descTextarea.value;
      const confidence = analyzeTextNLP(text);
      
      // Update UI Bars
      document.getElementById('fill-pwd').style.width = `${confidence.pwd}%`;
      document.getElementById('pct-pwd').textContent = `${confidence.pwd}%`;

      document.getElementById('fill-water').style.width = `${confidence.water}%`;
      document.getElementById('pct-water').textContent = `${confidence.water}%`;

      document.getElementById('fill-sanitation').style.width = `${confidence.sanitation}%`;
      document.getElementById('pct-sanitation').textContent = `${confidence.sanitation}%`;

      document.getElementById('fill-electricity').style.width = `${confidence.electricity}%`;
      document.getElementById('pct-electricity').textContent = `${confidence.electricity}%`;
    });
  }

  // Template Quick fills
  document.querySelectorAll('.template-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      playSound('click');
      const text = chip.getAttribute('data-text');
      const loc = chip.getAttribute('data-loc');
      
      descTextarea.value = text;
      locInput.value = loc;
      
      // Trigger NLP update
      descTextarea.dispatchEvent(new Event('input'));
    });
  });

  // Simulated GPS Location Detection
  if (detectLocBtn) {
    detectLocBtn.addEventListener('click', () => {
      playSound('process');
      detectLocBtn.textContent = "Locating...";
      detectLocBtn.disabled = true;

      setTimeout(() => {
        // Random Nagpur Ward selection
        const randomWard = wards[Math.floor(Math.random() * wards.length)].name;
        const suffixes = ["Main Rd", "Chowk", "Cross Rd", "Metro Station Lane", "Market complex"];
        const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        
        locInput.value = `${randomWard} ${suffix}`;
        detectLocBtn.textContent = "Locate";
        detectLocBtn.disabled = false;
        
        playSound('success');
        showToast(`Auto-detected GPS: ${randomWard} Ward Coordinates`, "success");
      }, 1200);
    });
  }

  // Simulated Image Selection
  const sampleImages = [
    "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?w=500&auto=format&fit=crop", // Water
    "https://images.unsplash.com/photo-1599740831289-4b9101d4c2b9?w=500&auto=format&fit=crop", // Pothole
    "https://images.unsplash.com/photo-1618477388954-7852f32655ec?w=500&auto=format&fit=crop"  // Garbage
  ];

  if (uploadBox) {
    uploadBox.addEventListener('click', () => {
      playSound('click');
      // Select random issue category image
      const randImg = sampleImages[Math.floor(Math.random() * sampleImages.length)];
      selectedUploadedImage = randImg;

      uploadIconWrapper.style.display = 'none';
      uploadPreview.src = randImg;
      uploadPreview.style.display = 'block';
      showToast("Simulated EXIF privacy strip & uploaded photo", "info");
    });
  }

  // Form submit -> Run AI pipeline
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      playSound('process');

      const desc = descTextarea.value.trim();
      const loc = locInput.value.trim();
      
      if (!desc || !loc) return;

      // Show processing steps panel
      const pipelineBox = document.getElementById('ai-pipeline-box');
      const ticketResult = document.getElementById('ai-ticket-result');
      
      pipelineBox.style.display = 'block';
      ticketResult.style.display = 'none';

      // Reset steps
      document.querySelectorAll('.ai-processing-step').forEach(step => {
        step.className = "ai-processing-step";
      });

      // Step 1: Text extraction
      triggerStep(1, () => {
        // Step 2: Duplicate check
        triggerStep(2, () => {
          // Step 3: Route assignment
          triggerStep(3, () => {
            // Step 4: Priority scoring
            triggerStep(4, () => {
              
              // Run Final calculations
              const confidence = analyzeTextNLP(desc);
              // Pick highest score
              let maxDept = 'pwd';
              let maxVal = -1;
              for (const [dept, val] of Object.entries(confidence)) {
                if (val > maxVal) {
                  maxVal = val;
                  maxDept = dept;
                }
              }

              const routed = getRoutedInfo(maxDept);
              const priority = calculatePriority(desc);
              const id = "CS-" + Math.floor(100000 + Math.random() * 900000);
              
              // Find matching ward for map coords, or pick a random one
              let matchWard = wards.find(w => desc.toLowerCase().includes(w.name.toLowerCase()) || loc.toLowerCase().includes(w.name.toLowerCase()));
              if (!matchWard) matchWard = wards[Math.floor(Math.random() * wards.length)];
              
              // Coords with slight scatter offset so pins don't overlap exactly
              const scatterX = matchWard.x + (Math.random() * 40 - 20);
              const scatterY = matchWard.y + (Math.random() * 40 - 20);

              const category = routed.dept === 'PWD' ? 'Road Maintenance' :
                               routed.dept === 'Water Board' ? 'Water Supply & Plumbing' :
                               routed.dept === 'Sanitation' ? 'Waste & Sanitation' : 'Streetlight Maintenance';

              // Create Ticket
              const newTicket = {
                id: id,
                desc: desc,
                loc: loc,
                dept: routed.dept,
                category: category,
                priority: priority,
                status: "Pending",
                sla: routed.sla,
                timestamp: "Just now",
                x: scatterX,
                y: scatterY,
                claimedBy: null,
                resNotes: ""
              };

              // Insert to beginning of DB
              tickets.unshift(newTicket);

              // Update Result Panel values
              document.getElementById('res-ticket-id').textContent = id;
              document.getElementById('res-ticket-priority').textContent = `Priority ${priority} / 10`;
              document.getElementById('res-routed-dept').textContent = routed.label;
              document.getElementById('res-category').textContent = category;
              document.getElementById('res-sla').textContent = `${routed.sla} SLA Response`;
              document.getElementById('res-reasoning').textContent = generateAIReasoning(desc, routed.label, priority);
              
              const mailBody = generateOfficialEmail(id, routed.label, category, loc, desc);
              document.getElementById('res-mail-body').value = mailBody;

              // Setup copy button
              document.getElementById('btn-copy-mail').onclick = () => {
                playSound('click');
                navigator.clipboard.writeText(mailBody);
                showToast("Copied dispatcher mail to clipboard!", "success");
              };

              // Reveal ticket, play chime
              pipelineBox.style.display = 'none';
              ticketResult.style.display = 'block';
              
              playSound('success');
              showToast("Report submitted successfully!", "success");

              // Clear form
              form.reset();
              uploadIconWrapper.style.display = 'flex';
              uploadPreview.style.display = 'none';
              selectedUploadedImage = null;
            });
          });
        });
      });

    });
  }
}

function triggerStep(stepNum, callback) {
  const stepEl = document.getElementById(`step-${stepNum}`);
  stepEl.classList.add('active');
  playSound('process');

  setTimeout(() => {
    stepEl.classList.remove('active');
    stepEl.classList.add('complete');
    if (callback) callback();
  }, 800);
}

// ============================================================
// 7. Interactive SVG City Map Rendering
// ============================================================
function renderMap() {
  const svg = document.getElementById('city-map-svg');
  if (!svg) return;

  // Clear previous contents
  svg.innerHTML = '';

  // 1. Grid Background
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  const pattern = document.createElementNS("http://www.w3.org/2000/svg", "pattern");
  pattern.setAttribute("id", "grid");
  pattern.setAttribute("width", "40");
  pattern.setAttribute("height", "40");
  pattern.setAttribute("patternUnits", "userSpaceOnUse");
  
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M 40 0 L 0 0 0 40");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "var(--line)");
  path.setAttribute("stroke-width", "0.5");
  path.setAttribute("opacity", "0.3");
  
  pattern.appendChild(path);
  defs.appendChild(pattern);
  svg.appendChild(defs);

  const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  rect.setAttribute("width", "100%");
  rect.setAttribute("height", "100%");
  rect.setAttribute("fill", "url(#grid)");
  svg.appendChild(rect);

  // 2. Render Ward Boundaries (Transparent patches)
  wards.forEach(ward => {
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", ward.x);
    circle.setAttribute("cy", ward.y);
    circle.setAttribute("r", 90);
    circle.setAttribute("fill", ward.color);
    circle.setAttribute("stroke", "var(--line)");
    circle.setAttribute("stroke-width", "1");
    circle.setAttribute("stroke-dasharray", "4,4");
    svg.appendChild(circle);

    const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", ward.x);
    label.setAttribute("y", ward.y - 10);
    label.setAttribute("font-family", "var(--font-mono)");
    label.setAttribute("font-size", "10");
    label.setAttribute("fill", "var(--ink-soft)");
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("letter-spacing", "0.05em");
    label.setAttribute("opacity", "0.7");
    label.textContent = ward.name.toUpperCase();
    svg.appendChild(label);
  });

  // 3. Render Main Grid Roads/Streets
  const streets = [
    { x1: 50, y1: 300, x2: 750, y2: 300, label: "Residency Rd" }, // Central horizontal road
    { x1: 400, y1: 50, x2: 400, y2: 550, label: "W. High Court Rd" } // Central vertical road
  ];

  streets.forEach(street => {
    const roadLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    roadLine.setAttribute("x1", street.x1);
    roadLine.setAttribute("y1", street.y1);
    roadLine.setAttribute("x2", street.x2);
    roadLine.setAttribute("y2", street.y2);
    roadLine.setAttribute("stroke", "var(--line)");
    roadLine.setAttribute("stroke-width", "8");
    roadLine.setAttribute("opacity", "0.4");
    svg.appendChild(roadLine);

    const innerLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    innerLine.setAttribute("x1", street.x1);
    innerLine.setAttribute("y1", street.y1);
    innerLine.setAttribute("x2", street.x2);
    innerLine.setAttribute("y2", street.y2);
    innerLine.setAttribute("stroke", "var(--paper)");
    innerLine.setAttribute("stroke-width", "2");
    innerLine.setAttribute("stroke-dasharray", "6,6");
    svg.appendChild(innerLine);
  });

  // 4. Render active/resolved ticket pins
  tickets.forEach(ticket => {
    const color = ticket.dept === 'PWD' ? 'var(--amber)' :
                  ticket.dept === 'Water Board' ? 'var(--blue)' :
                  ticket.dept === 'Sanitation' ? 'var(--green)' : 'var(--purple)';

    // Group element for pin
    const pinG = document.createElementNS("http://www.w3.org/2000/svg", "g");
    pinG.setAttribute("class", "map-pin-btn");
    pinG.setAttribute("transform", `translate(${ticket.x}, ${ticket.y})`);

    // Pulsing circle ring if Pending/Active
    if (ticket.status !== 'Resolved') {
      const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      ring.setAttribute("r", "14");
      ring.setAttribute("fill", "none");
      ring.setAttribute("stroke", color);
      ring.setAttribute("stroke-width", "2");
      ring.setAttribute("opacity", "0.6");
      
      const animate = document.createElementNS("http://www.w3.org/2000/svg", "animate");
      animate.setAttribute("attributeName", "r");
      animate.setAttribute("values", "6;18");
      animate.setAttribute("dur", "2s");
      animate.setAttribute("repeatCount", "indefinite");
      ring.appendChild(animate);

      const animateOpacity = document.createElementNS("http://www.w3.org/2000/svg", "animate");
      animateOpacity.setAttribute("attributeName", "opacity");
      animateOpacity.setAttribute("values", "1;0");
      animateOpacity.setAttribute("dur", "2s");
      animateOpacity.setAttribute("repeatCount", "indefinite");
      ring.appendChild(animateOpacity);

      pinG.appendChild(ring);
    }

    // Outer Pin Dot
    const pinOuter = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    pinOuter.setAttribute("r", "8");
    pinOuter.setAttribute("fill", ticket.status === 'Resolved' ? 'var(--paper-2)' : color);
    pinOuter.setAttribute("stroke", "var(--ink)");
    pinOuter.setAttribute("stroke-width", "1.5");
    pinG.appendChild(pinOuter);

    // Inner Pin Core (Checkmark if resolved)
    if (ticket.status === 'Resolved') {
      const check = document.createElementNS("http://www.w3.org/2000/svg", "path");
      check.setAttribute("d", "M -3 0 L -1 2 L 3 -2");
      check.setAttribute("fill", "none");
      check.setAttribute("stroke", "var(--green)");
      check.setAttribute("stroke-width", "1.5");
      check.setAttribute("stroke-linecap", "round");
      pinG.appendChild(check);
    } else {
      const pinInner = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      pinInner.setAttribute("r", "3");
      pinInner.setAttribute("fill", "var(--surface)");
      pinG.appendChild(pinInner);
    }

    // Mouse events for map tooltips
    pinG.addEventListener('mouseenter', (e) => {
      showMapTooltip(e, ticket);
    });

    pinG.addEventListener('mouseleave', () => {
      hideMapTooltip();
    });

    pinG.addEventListener('click', () => {
      playSound('click');
      // Highlight in feed
      const card = document.getElementById(`feed-card-${ticket.id}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        card.style.borderColor = 'var(--red)';
        card.style.transform = 'translate(-3px, -3px)';
        card.style.boxShadow = '5px 5px 0 var(--ink)';
        
        setTimeout(() => {
          card.style.borderColor = '';
          card.style.transform = '';
          card.style.boxShadow = '';
        }, 2000);
      }
    });

    svg.appendChild(pinG);
  });
}

function showMapTooltip(e, ticket) {
  const tooltip = document.getElementById('map-tooltip-el');
  if (!tooltip) return;

  document.getElementById('tooltip-title').textContent = ticket.category;
  document.getElementById('tooltip-desc').textContent = ticket.desc.length > 60 ? ticket.desc.substring(0, 57) + "..." : ticket.desc;
  document.getElementById('tooltip-dept').textContent = ticket.dept;
  document.getElementById('tooltip-priority').textContent = `Pri: ${ticket.priority}/10`;

  // Position tooltip above the hover element
  const mapBox = document.getElementById('map-container-box').getBoundingClientRect();
  const posX = ticket.x - 125; // center width
  const posY = ticket.y - 120; // offset height

  tooltip.style.left = `${posX}px`;
  tooltip.style.top = `${posY}px`;
  tooltip.classList.add('active');
}

function hideMapTooltip() {
  const tooltip = document.getElementById('map-tooltip-el');
  if (tooltip) tooltip.classList.remove('active');
}

// ============================================================
// 8. Live Activity Feed Rendering
// ============================================================
let currentFeedFilter = 'all';

function initFeed() {
  document.querySelectorAll('.feed-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      playSound('click');
      
      // Update filters active state
      document.querySelectorAll('.feed-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      currentFeedFilter = btn.getAttribute('data-filter');
      renderFeed();
    });
  });
}

function renderFeed() {
  const feedList = document.getElementById('live-feed-list');
  if (!feedList) return;

  feedList.innerHTML = '';

  const filteredTickets = tickets.filter(t => {
    if (currentFeedFilter === 'all') return true;
    return t.dept === currentFeedFilter;
  });

  // Update active count
  const pendingCount = filteredTickets.filter(t => t.status !== 'Resolved').length;
  document.getElementById('feed-count-badge').textContent = `${pendingCount} active`;

  if (filteredTickets.length === 0) {
    feedList.innerHTML = `<div style="text-align:center; color:var(--ink-soft); padding: 40px 10px; font-size:13px;">No reports in this category yet.</div>`;
    return;
  }

  filteredTickets.forEach(ticket => {
    const card = document.createElement('div');
    card.className = "feed-card";
    card.id = `feed-card-${ticket.id}`;
    
    const badgeClass = ticket.status === 'Resolved' ? 'badge-pending' : 
                      ticket.priority >= 8 ? 'badge-priority' : 'badge-amber';
    const statusText = ticket.status === 'Resolved' ? 'Resolved ✓' : 
                       ticket.status === 'Claimed' ? 'Claimed' : 'Awaiting review';

    card.innerHTML = `
      <div class="feed-card-header">
        <span class="feed-card-title">${ticket.category}</span>
        <span class="badge ${badgeClass}">${statusText} (Pri: ${ticket.priority})</span>
      </div>
      <p class="feed-card-body">${ticket.desc}</p>
      <div class="feed-card-footer">
        <span>📍 ${ticket.loc}</span>
        <span>⏱️ ${ticket.timestamp}</span>
      </div>
    `;

    card.addEventListener('click', () => {
      playSound('click');
      // Pan to map coordinate
      const circleHighlight = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circleHighlight.setAttribute("cx", ticket.x);
      circleHighlight.setAttribute("cy", ticket.y);
      circleHighlight.setAttribute("r", "3");
      circleHighlight.setAttribute("fill", "none");
      circleHighlight.setAttribute("stroke", "var(--red)");
      circleHighlight.setAttribute("stroke-width", "3");
      
      const anim = document.createElementNS("http://www.w3.org/2000/svg", "animate");
      anim.setAttribute("attributeName", "r");
      anim.setAttribute("values", "3;40");
      anim.setAttribute("dur", "1s");
      anim.setAttribute("repeatCount", "1");
      circleHighlight.appendChild(anim);

      const mapSvg = document.getElementById('city-map-svg');
      mapSvg.appendChild(circleHighlight);

      setTimeout(() => {
        circleHighlight.remove();
      }, 1000);
    });

    feedList.appendChild(card);
  });
}

// ============================================================
// 9. Volunteer & Official Control Dashboard
// ============================================================
let currentQueueFilter = 'all';

function initDashboard() {
  const loginForm = document.getElementById('dashboard-login-form');
  const autofillVolBtn = document.getElementById('btn-autofill-volunteer');
  const autofillAdmBtn = document.getElementById('btn-autofill-admin');

  // Autofill helpers
  if (autofillVolBtn) {
    autofillVolBtn.addEventListener('click', () => {
      playSound('click');
      document.getElementById('login-email').value = "volunteer@civicsense.demo";
      document.getElementById('login-pass').value = "demo123";
    });
  }

  if (autofillAdmBtn) {
    autofillAdmBtn.addEventListener('click', () => {
      playSound('click');
      document.getElementById('login-email').value = "admin@civicsense.demo";
      document.getElementById('login-pass').value = "admin123";
    });
  }

  // Handle Sign In
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      playSound('process');

      const email = document.getElementById('login-email').value.trim();
      const pass = document.getElementById('login-pass').value.trim();

      if (email === 'volunteer@civicsense.demo' && pass === 'demo123') {
        currentRole = 'Volunteer';
        currentUser = email;
        loginSuccess();
      } else if (email === 'admin@civicsense.demo' && pass === 'admin123') {
        currentRole = 'Admin';
        currentUser = email;
        loginSuccess();
      } else {
        showToast("Invalid credentials. Try using autofill buttons.", "warn");
      }
    });
  }

  // Claim queue filter buttons
  document.querySelectorAll('[data-queue-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      playSound('click');
      document.querySelectorAll('[data-queue-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentQueueFilter = btn.getAttribute('data-queue-filter');
      updateQueueList();
    });
  });

  // Action Buttons
  const claimBtn = document.getElementById('btn-action-claim');
  const resolveBtn = document.getElementById('btn-action-resolve');

  if (claimBtn) {
    claimBtn.addEventListener('click', () => {
      if (!selectedTicketId) return;
      playSound('success');

      const ticket = tickets.find(t => t.id === selectedTicketId);
      if (ticket) {
        ticket.status = 'Claimed';
        ticket.claimedBy = currentUser;
        
        showToast(`Ticket ${selectedTicketId} assigned to you`, "success");
        updateDashboardData();
      }
    });
  }

  if (resolveBtn) {
    resolveBtn.addEventListener('click', () => {
      if (!selectedTicketId) return;
      playSound('resolve');

      const notes = document.getElementById('detail-res-notes').value.trim();
      const ticket = tickets.find(t => t.id === selectedTicketId);
      
      if (ticket) {
        ticket.status = 'Resolved';
        ticket.resNotes = notes || "Resolved by community dispatcher.";
        
        showToast(`Ticket ${selectedTicketId} resolved successfully!`, "success");
        document.getElementById('detail-res-notes').value = ''; // Reset notes field
        
        updateDashboardData();
      }
    });
  }
}

function loginSuccess() {
  playSound('success');
  
  document.getElementById('ws-role-indicator').textContent = currentRole;
  document.getElementById('ws-role-indicator').style.color = 'var(--green)';
  document.getElementById('role-logout-btn').style.display = 'block';

  // Swap Views
  document.getElementById('dashboard-login-view').style.display = 'none';
  document.getElementById('dashboard-portal-view').style.display = 'block';

  // Customize headers
  if (currentRole === 'Volunteer') {
    document.getElementById('portal-title').textContent = "Volunteer Field Console";
    document.getElementById('portal-subtitle').textContent = "Signed in as: volunteer@civicsense.demo · Ward 4 Nagpur";
  } else {
    document.getElementById('portal-title').textContent = "Official Ward Command";
    document.getElementById('portal-subtitle').textContent = "Signed in as: Administrator (Civil Commissioner Office)";
  }

  updateDashboardData();
  showToast(`Welcome back, ${currentRole}!`, "success");
}

function updateDashboardData() {
  // Update stats counters
  const total = tickets.length;
  const claimed = tickets.filter(t => t.status === 'Claimed').length;
  const resolved = tickets.filter(t => t.status === 'Resolved').length;

  document.getElementById('metric-total-routed').textContent = total + 1842;
  document.getElementById('metric-claimed').textContent = claimed;
  document.getElementById('metric-resolved').textContent = resolved + 1764;

  updateQueueList();
  renderDashboardChart();
}

function updateQueueList() {
  const queueList = document.getElementById('queue-list');
  if (!queueList) return;

  queueList.innerHTML = '';

  const filteredQueue = tickets.filter(t => {
    if (currentQueueFilter === 'all') return true;
    if (currentQueueFilter === 'unclaimed') return t.status === 'Pending';
    if (currentQueueFilter === 'myclaims') return t.claimedBy === currentUser;
    return true;
  });

  if (filteredQueue.length === 0) {
    queueList.innerHTML = `<div style="text-align:center; color:var(--ink-soft); padding: 40px 10px; font-size:13px;">No tickets found in this queue.</div>`;
    // If current selected ticket is not in queue, reset action panel
    if (!filteredQueue.some(t => t.id === selectedTicketId)) {
      resetActionPanel();
    }
    return;
  }

  filteredQueue.forEach(ticket => {
    const row = document.createElement('div');
    row.className = `feed-card ${selectedTicketId === ticket.id ? 'active' : ''}`;
    if (selectedTicketId === ticket.id) {
      row.style.background = 'var(--paper-2)';
      row.style.borderColor = 'var(--ink)';
    }

    const claimLabel = ticket.status === 'Resolved' ? 'Resolved ✓' :
                       ticket.status === 'Claimed' ? 'Claimed' : 'Unassigned';
    const badgeClass = ticket.status === 'Resolved' ? 'badge-pending' :
                      ticket.priority >= 8 ? 'badge-priority' : 'badge-amber';

    row.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 4px;">
        <span style="font-family:var(--font-mono); font-weight:bold; font-size: 13px;">${ticket.id}</span>
        <span class="badge ${badgeClass}">${claimLabel}</span>
      </div>
      <p style="font-size:12.5px; margin: 4px 0; color:var(--ink-soft); text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">${ticket.desc}</p>
      <div style="display:flex; justify-content:space-between; font-size: 10px; font-family:var(--font-mono); color:var(--ink-soft);">
        <span>📍 ${ticket.loc}</span>
        <span>Severity: ${ticket.priority}/10</span>
      </div>
    `;

    row.addEventListener('click', () => {
      playSound('click');
      selectedTicketId = ticket.id;
      updateQueueList(); // refresh active class
      showTicketActions(ticket);
    });

    queueList.appendChild(row);
  });

  // If a ticket is selected, refresh its action panel views
  if (selectedTicketId) {
    const actTicket = tickets.find(t => t.id === selectedTicketId);
    if (actTicket) showTicketActions(actTicket);
  }
}

function showTicketActions(ticket) {
  document.getElementById('queue-empty-state').style.display = 'none';
  
  const actionPanel = document.getElementById('queue-action-state');
  actionPanel.style.display = 'block';

  document.getElementById('detail-ticket-id').textContent = ticket.id;
  document.getElementById('detail-ticket-badge').textContent = `Priority ${ticket.priority}/10`;
  
  const badgeClass = ticket.priority >= 8 ? 'badge badge-priority' : 'badge badge-amber';
  document.getElementById('detail-ticket-badge').className = badgeClass;

  document.getElementById('detail-desc').textContent = ticket.desc;
  document.getElementById('detail-loc').textContent = ticket.loc;
  document.getElementById('detail-dept').textContent = ticket.dept;
  
  // Status tag
  const statusEl = document.getElementById('detail-status');
  statusEl.textContent = ticket.status;
  statusEl.className = ticket.status === 'Resolved' ? 'badge badge-pending' :
                        ticket.status === 'Claimed' ? 'badge badge-amber' : 'badge badge-priority';

  document.getElementById('detail-claimed-by').textContent = ticket.claimedBy || "Unassigned";

  // Action states
  const claimBtn = document.getElementById('btn-action-claim');
  const resBox = document.getElementById('resolution-notes-box');

  if (ticket.status === 'Resolved') {
    claimBtn.style.display = 'none';
    resBox.style.display = 'none';
    
    // Append resolution notes read-only view
    let noteEl = document.getElementById('read-only-notes-view');
    if (!noteEl) {
      noteEl = document.createElement('div');
      noteEl.id = 'read-only-notes-view';
      noteEl.style.marginTop = '14px';
      noteEl.style.borderTop = '1.5px dashed var(--line)';
      noteEl.style.paddingTop = '12px';
      actionPanel.appendChild(noteEl);
    }
    noteEl.innerHTML = `<span class="form-label" style="font-size:10px;">Resolution notes</span><p style="font-size:13px; color:var(--green); font-style:italic;">"${ticket.resNotes}"</p>`;
  } else {
    // Remove read-only view if exists
    const noteEl = document.getElementById('read-only-notes-view');
    if (noteEl) noteEl.remove();

    if (ticket.status === 'Claimed') {
      claimBtn.style.display = 'none';
      resBox.style.display = 'flex';
    } else {
      // Pending
      claimBtn.style.display = 'block';
      resBox.style.display = 'none';
    }
  }
}

function resetActionPanel() {
  selectedTicketId = null;
  document.getElementById('queue-empty-state').style.display = 'block';
  document.getElementById('queue-action-state').style.display = 'none';
  const noteEl = document.getElementById('read-only-notes-view');
  if (noteEl) noteEl.remove();
}

function renderDashboardChart() {
  const svg = document.getElementById('department-bar-chart');
  if (!svg) return;

  svg.innerHTML = '';

  // Count reports by department
  const depts = ["PWD", "Water Board", "Sanitation", "Electricity Board"];
  const counts = depts.map(d => tickets.filter(t => t.dept === d).length);
  const maxVal = Math.max(...counts, 1);

  const colors = ["var(--amber)", "var(--blue)", "var(--green)", "var(--purple)"];

  // Draw bars
  const width = 640;
  const height = 150;
  const paddingLeft = 110;
  const barHeight = 24;
  const gap = 12;

  depts.forEach((dept, idx) => {
    const count = counts[idx];
    const percentage = count / maxVal;
    const barWidth = Math.max(10, percentage * (width - paddingLeft - 60));
    const yPos = idx * (barHeight + gap) + 16;

    // Label
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", "10");
    text.setAttribute("y", yPos + 16);
    text.setAttribute("font-family", "var(--font-mono)");
    text.setAttribute("font-size", "11");
    text.setAttribute("font-weight", "600");
    text.setAttribute("fill", "var(--ink)");
    text.textContent = dept;
    svg.appendChild(text);

    // Bar Background Track
    const bgBar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bgBar.setAttribute("x", paddingLeft);
    bgBar.setAttribute("y", yPos);
    bgBar.setAttribute("width", width - paddingLeft - 40);
    bgBar.setAttribute("height", barHeight);
    bgBar.setAttribute("fill", "var(--paper)");
    bgBar.setAttribute("rx", "3");
    svg.appendChild(bgBar);

    // Dynamic Bar Fill
    const fillBar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    fillBar.setAttribute("x", paddingLeft);
    fillBar.setAttribute("y", yPos);
    fillBar.setAttribute("width", "0");
    fillBar.setAttribute("height", barHeight);
    fillBar.setAttribute("fill", colors[idx]);
    fillBar.setAttribute("rx", "3");
    
    // Animate Bar Width
    const anim = document.createElementNS("http://www.w3.org/2000/svg", "animate");
    anim.setAttribute("attributeName", "width");
    anim.setAttribute("from", "0");
    anim.setAttribute("to", barWidth);
    anim.setAttribute("dur", "0.6s");
    anim.setAttribute("fill", "freeze");
    fillBar.appendChild(anim);

    svg.appendChild(fillBar);

    // Value Text
    const valText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    valText.setAttribute("x", paddingLeft + barWidth + 10);
    valText.setAttribute("y", yPos + 16);
    valText.setAttribute("font-family", "var(--font-mono)");
    valText.setAttribute("font-size", "11");
    valText.setAttribute("font-weight", "bold");
    valText.setAttribute("fill", "var(--ink)");
    valText.textContent = `${count} issues`;
    
    // Delayed reveal of value text
    valText.setAttribute("opacity", "0");
    const animText = document.createElementNS("http://www.w3.org/2000/svg", "animate");
    animText.setAttribute("attributeName", "opacity");
    animText.setAttribute("from", "0");
    animText.setAttribute("to", "1");
    animText.setAttribute("begin", "0.4s");
    animText.setAttribute("dur", "0.2s");
    animText.setAttribute("fill", "freeze");
    valText.appendChild(animText);

    svg.appendChild(valText);
  });
}

// ============================================================
// 10. Floating AI Assistant Chat Bot
// ============================================================
let chatAgentActive = false;
let currentChatContext = null; // Stored parsed data for report confirmation

function initChatAgent() {
  const widget = document.getElementById('ai-assistant-widget');
  const toggleBtn = document.getElementById('ai-assistant-toggle-btn');
  const closeBtn = document.getElementById('ai-chat-close-btn');
  const chatWindow = document.getElementById('ai-chat-window');
  const sendBtn = document.getElementById('ai-chat-send-btn');
  const inputEl = document.getElementById('ai-chat-input-el');

  if (toggleBtn && chatWindow) {
    toggleBtn.addEventListener('click', () => {
      playSound('click');
      chatAgentActive = !chatAgentActive;
      if (chatAgentActive) {
        chatWindow.classList.add('active');
        // Preload welcome message if empty
        const container = document.getElementById('ai-chat-messages-container');
        if (container.children.length === 0) {
          sendBotMessage("Hi! I am the CivicSense AI assistant. Tell me about any civic issue you've spotted (e.g. 'Pothole on Sadar Main Rd') and I can route it instantly.");
        }
        setTimeout(() => inputEl.focus(), 150);
      } else {
        chatWindow.classList.remove('active');
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      playSound('click');
      chatAgentActive = false;
      chatWindow.classList.remove('active');
    });
  }

  // Handle Send triggers
  if (sendBtn && inputEl) {
    const handleSend = () => {
      const text = inputEl.value.trim();
      if (!text) return;
      
      playSound('click');
      sendUserMessage(text);
      inputEl.value = '';
      
      // Process chatbot reply
      processBotReply(text);
    };

    sendBtn.addEventListener('click', handleSend);
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSend();
    });
  }
}

function sendUserMessage(text) {
  const container = document.getElementById('ai-chat-messages-container');
  if (!container) return;

  const msg = document.createElement('div');
  msg.className = "chat-msg chat-msg-user";
  msg.textContent = text;
  container.appendChild(msg);
  
  // scroll bottom
  container.scrollTop = container.scrollHeight;
}

function sendBotMessage(text, actions = null) {
  const container = document.getElementById('ai-chat-messages-container');
  if (!container) return;

  // Add typing indicator first
  const typing = document.createElement('div');
  typing.className = "chat-msg chat-msg-bot typing-dots-wrapper";
  typing.innerHTML = `<div class="typing-dots"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>`;
  container.appendChild(typing);
  container.scrollTop = container.scrollHeight;

  playSound('process');

  setTimeout(() => {
    typing.remove();

    const msg = document.createElement('div');
    msg.className = "chat-msg chat-msg-bot";
    msg.innerHTML = `<div>${text}</div>`;

    if (actions) {
      const btnRow = document.createElement('div');
      btnRow.style.marginTop = '10px';
      btnRow.style.display = 'flex';
      btnRow.style.gap = '8px';

      actions.forEach(act => {
        const btn = document.createElement('button');
        btn.className = "btn btn-outline";
        btn.style.padding = '6px 10px';
        btn.style.fontSize = '12px';
        btn.style.background = 'var(--surface)';
        btn.textContent = act.label;
        btn.onclick = (e) => {
          e.stopPropagation();
          playSound('click');
          act.action();
        };
        btnRow.appendChild(btn);
      });
      msg.appendChild(btnRow);
    }

    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
    playSound('success');
  }, 1000);
}

function processBotReply(text) {
  const query = text.toLowerCase();

  // If in confirmation state
  if (currentChatContext) {
    if (query === 'yes' || query.includes('sure') || query.includes('ok') || query.includes('report')) {
      // Execute Report creation
      const ctx = currentChatContext;
      const routed = getRoutedInfo(ctx.deptCode);
      const id = "CS-" + Math.floor(100000 + Math.random() * 900000);
      
      const newTicket = {
        id: id,
        desc: ctx.desc,
        loc: ctx.loc,
        dept: routed.dept,
        category: ctx.category,
        priority: ctx.priority,
        status: "Pending",
        sla: routed.sla,
        timestamp: "Just now",
        x: ctx.x,
        y: ctx.y,
        claimedBy: null,
        resNotes: ""
      };

      tickets.unshift(newTicket);
      
      // Update displays if active
      if (currentActiveTab === 'map-tab') {
        renderMap();
        renderFeed();
      }
      
      currentChatContext = null;
      sendBotMessage(`Perfect! The report has been officially logged with ID: **${id}**. It is routed to ${routed.label} with a Priority Score of ${ctx.priority}/10. You can view it on the Live Map.`);
      showToast(`Report ${id} logged via AI Assistant`, "success");
      return;
    } else {
      currentChatContext = null;
      sendBotMessage("Understood, I have cancelled this draft report. What else can I assist you with?");
      return;
    }
  }

  // General Intent extraction
  const confidence = analyzeTextNLP(text);
  
  // Pick highest department score
  let maxDept = 'pwd';
  let maxVal = -1;
  for (const [dept, val] of Object.entries(confidence)) {
    if (val > maxVal) {
      maxVal = val;
      maxDept = dept;
    }
  }

  // Check if they are trying to report an issue
  if (maxVal > 0 && query.length > 10) {
    // Attempt to extract ward name
    let detectedWard = wards.find(w => query.includes(w.name.toLowerCase()));
    const loc = detectedWard ? detectedWard.name : "Unspecified Ward";

    const routed = getRoutedInfo(maxDept);
    const priority = calculatePriority(text);

    let matchWard = detectedWard || wards[Math.floor(Math.random() * wards.length)];
    const scatterX = matchWard.x + (Math.random() * 40 - 20);
    const scatterY = matchWard.y + (Math.random() * 40 - 20);

    const category = routed.dept === 'PWD' ? 'Road Maintenance' :
                     routed.dept === 'Water Board' ? 'Water Supply & Plumbing' :
                     routed.dept === 'Sanitation' ? 'Waste & Sanitation' : 'Streetlight Maintenance';

    // Store context for confirmation
    currentChatContext = {
      desc: text,
      loc: loc,
      deptCode: maxDept,
      category: category,
      priority: priority,
      x: scatterX,
      y: scatterY
    };

    sendBotMessage(`I've analyzed your description:
- **Category**: ${category}
- **Routed Dept**: ${routed.label}
- **Priority Rating**: ${priority}/10
- **Location**: ${loc}

Would you like to file this official report?`, [
      { label: "Yes, File Report", action: () => { sendUserMessage("Yes, File Report"); processBotReply("yes"); } },
      { label: "Cancel Draft", action: () => { sendUserMessage("Cancel Draft"); processBotReply("cancel"); } }
    ]);
  } else {
    // Generic Q&A replies
    if (query.includes('how') && query.includes('work')) {
      sendBotMessage("CivicSense allows you to report infrastructure issues. Our AI parses descriptions to assign routing and safety scoring, then forwards it straight to Nagpur departments (like PWD). Volunteers/officials can then claim and close tickets.");
    } else if (query.includes('contact') || query.includes('official') || query.includes('phone')) {
      sendBotMessage("You don't need phone numbers! Submit the issue here, and the platform automatically handles official dispatches and emails for you.");
    } else if (query.includes('clear') || query.includes('reset')) {
      const container = document.getElementById('ai-chat-messages-container');
      container.innerHTML = '';
      sendBotMessage("Conversation logs cleared. How can I help you?");
    } else {
      sendBotMessage("I am here to record your civic complaints. Simply type what is broken (e.g. 'sewer leak in Sadar') and I will help you log it!");
    }
  }
}

// ============================================================
// 11. Initializer Bindings
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  initReportForm();
  initFeed();
  initDashboard();
  initChatAgent();
});
