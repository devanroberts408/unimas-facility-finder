// Sample facility data (no database needed)
// capacity = maximum capacity, occupants = current occupants
// schedule = operating hours (open/close in 24h "HH:MM") and operating days
// Day codes: 0 = Sunday, 1 = Monday ... 6 = Saturday
const facilities = [
  {
    name: "University Library",
    location: "Block A, Central Campus",
    status: "Available",
    capacity: 200,
    occupants: 85,
    schedule: { open: "08:00", close: "22:00", days: [1, 2, 3, 4, 5, 6] }
  },
  {
    name: "Computer Laboratory",
    location: "Faculty of Computer Science, Block C",
    status: "Available",
    capacity: 40,
    occupants: 38,
    schedule: { open: "09:00", close: "17:00", days: [1, 2, 3, 4, 5] }
  },
  {
    name: "Discussion Room",
    location: "Level 2, University Library",
    status: "Available",
    capacity: 12,
    occupants: 4,
    schedule: { open: "08:00", close: "20:00", days: [1, 2, 3, 4, 5, 6] }
  },
  {
    name: "Basketball Court",
    location: "Sports Complex",
    status: "Available",
    capacity: 30,
    occupants: 10,
    schedule: { open: "07:00", close: "19:00", days: [0, 1, 2, 3, 4, 5, 6] }
  }
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ===== Operating schedule calculations (done automatically) =====

// Convert "22:00" to 22*60+0 = 1320 minutes since midnight
function timeToMinutes(time) {
  const parts = time.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// True if the current day and time are inside the facility's schedule.
// Handles overnight schedules (e.g. 20:00 - 02:00): if the closing time is
// earlier than or equal to the opening time, the schedule runs past midnight,
// so a facility is open when the time is after the opening time OR before
// the closing time (on the previous or same operating day).
function isWithinSchedule(facility) {
  const now = new Date();
  const today = now.getDay(); // 0 = Sunday ... 6 = Saturday
  const yesterday = (today + 6) % 7;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const open = timeToMinutes(facility.schedule.open);
  const close = timeToMinutes(facility.schedule.close);
  const runsPastMidnight = close <= open;

  if (!runsPastMidnight) {
    // Normal schedule within a single day
    const isOperatingDay = facility.schedule.days.includes(today);
    const isOperatingHour = nowMinutes >= open && nowMinutes <= close;
    return isOperatingDay && isOperatingHour;
  }

  // Overnight schedule: open late at night, close early the next morning
  // Case 1: today is an operating day and we are past the opening time
  if (
    facility.schedule.days.includes(today) &&
    nowMinutes >= open
  ) {
    return true;
  }
  // Case 2: yesterday was an operating day and we are before the closing time
  if (
    facility.schedule.days.includes(yesterday) &&
    nowMinutes <= close
  ) {
    return true;
  }
  return false;
}

// "08:00" -> "8:00 AM" for display
function formatTime(time) {
  const parts = time.split(":");
  let hours = Number(parts[0]);
  const minutes = parts[1];
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return hours + ":" + minutes + " " + suffix;
}

// [1,2,3] -> "Mon, Tue, Wed"
function formatDays(days) {
  return days
    .slice()
    .sort(function (a, b) { return a - b; })
    .map(function (day) { return DAY_NAMES[day]; })
    .join(", ");
}

// ===== Occupancy calculations (done automatically) =====
function remainingSpaces(facility) {
  return facility.capacity - facility.occupants;
}

function occupancyPercent(facility) {
  return Math.round((facility.occupants / facility.capacity) * 100);
}

// Pick a progress bar colour based on how full the facility is
function occupancyColorClass(facility) {
  const percent = occupancyPercent(facility);
  if (percent >= 100) return "bar-red";
  if (percent >= 80) return "bar-orange";
  return "bar-green";
}

// ===== LocalStorage: remember status changes across page refreshes =====
const STORAGE_KEY = "unimasFacilityStatuses";
const OCCUPANCY_KEY = "unimasFacilityOccupancy";
const SCHEDULE_KEY = "unimasFacilitySchedules";

// Apply any statuses saved in localStorage to our sample data
function loadSavedStatuses() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  const savedStatuses = JSON.parse(saved);
  facilities.forEach(function (facility) {
    if (savedStatuses[facility.name]) {
      facility.status = savedStatuses[facility.name];
    }
  });
}

// Save the current status of every facility to localStorage
function saveStatuses() {
  const savedStatuses = {};
  facilities.forEach(function (facility) {
    savedStatuses[facility.name] = facility.status;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStatuses));
}

// Apply any occupant numbers saved in localStorage to our sample data
function loadSavedOccupancy() {
  const saved = localStorage.getItem(OCCUPANCY_KEY);
  if (!saved) return;

  const savedOccupancy = JSON.parse(saved);
  facilities.forEach(function (facility) {
    if (savedOccupancy[facility.name] !== undefined) {
      // Keep the saved value within valid limits
      const occupants = savedOccupancy[facility.name];
      if (occupants >= 0 && occupants <= facility.capacity) {
        facility.occupants = occupants;
      }
    }
  });
}

// Save the current occupant number of every facility to localStorage
function saveOccupancy() {
  const savedOccupancy = {};
  facilities.forEach(function (facility) {
    savedOccupancy[facility.name] = facility.occupants;
  });
  localStorage.setItem(OCCUPANCY_KEY, JSON.stringify(savedOccupancy));
}

// Apply any schedules saved in localStorage to our sample data
function loadSavedSchedules() {
  const saved = localStorage.getItem(SCHEDULE_KEY);
  if (!saved) return;

  const savedSchedules = JSON.parse(saved);
  facilities.forEach(function (facility) {
    const savedSchedule = savedSchedules[facility.name];
    // Only accept a complete, valid schedule
    if (
      savedSchedule &&
      /^\d{2}:\d{2}$/.test(savedSchedule.open) &&
      /^\d{2}:\d{2}$/.test(savedSchedule.close) &&
      Array.isArray(savedSchedule.days) &&
      savedSchedule.days.length > 0
    ) {
      facility.schedule = savedSchedule;
    }
  });
}

// Save the schedule of every facility to localStorage
function saveSchedules() {
  const savedSchedules = {};
  facilities.forEach(function (facility) {
    savedSchedules[facility.name] = facility.schedule;
  });
  localStorage.setItem(SCHEDULE_KEY, JSON.stringify(savedSchedules));
}

// Map positions for each facility (percentages of the map area).
// Illustrative positions only - not real geographical locations.
const mapPositions = {
  "University Library":  { left: 20, top: 25, icon: "📚", category: "Library" },
  "Computer Laboratory": { left: 70, top: 20, icon: "💻", category: "Lab" },
  "Discussion Room":     { left: 30, top: 70, icon: "💬", category: "Room" },
  "Basketball Court":    { left: 62, top: 60, icon: "🏀", category: "Sports" }
};

// ===== Bookings (stored in localStorage) =====
const BOOKINGS_KEY = "unimasFacilityBookings";
const BOOKING_STATUS = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected"
};

// Load saved bookings or start with an empty list
function loadBookings() {
  const saved = localStorage.getItem(BOOKINGS_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveBookings(bookings) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
}

// ===== Notifications (stored in localStorage) =====
const NOTIFS_KEY = "unimasFacilityNotifications";

// Load saved notifications or start with an empty list
function loadNotifications() {
  const saved = localStorage.getItem(NOTIFS_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveNotifications(notifs) {
  localStorage.setItem(NOTIFS_KEY, JSON.stringify(notifs));
}

// Create a notification. type controls the icon:
// "booking" | "facility" | "alert"
function addNotification(type, title, description) {
  const notifs = loadNotifications();
  notifs.unshift({
    id: "N" + Date.now(),
    type: type,
    title: title,
    description: description,
    time: new Date().toLocaleString(),
    read: false
  });
  saveNotifications(notifs);
  renderNotifications();
}

// ===== Demo data helpers (for presentations) =====

// Original sample values, used by the Reset Demo Data button
const DEMO_FACILITIES = [
  { name: "University Library", status: "Available", occupants: 85 },
  { name: "Computer Laboratory", status: "Available", occupants: 38 },
  { name: "Discussion Room", status: "Available", occupants: 4 },
  { name: "Basketball Court", status: "Available", occupants: 10 }
];

const DEMO_SCHEDULES = {
  "University Library":  { open: "08:00", close: "22:00", days: [1, 2, 3, 4, 5, 6] },
  "Computer Laboratory": { open: "09:00", close: "17:00", days: [1, 2, 3, 4, 5] },
  "Discussion Room":     { open: "08:00", close: "20:00", days: [1, 2, 3, 4, 5, 6] },
  "Basketball Court":    { open: "07:00", close: "19:00", days: [0, 1, 2, 3, 4, 5, 6] }
};

// Create a few sample bookings so the admin list is not empty in a demo
function seedDemoBookings() {
  const bookings = loadBookings();
  if (bookings.length > 0) return; // already has bookings, do not duplicate

  const today = new Date();
  const nextDay = new Date(today);
  nextDay.setDate(today.getDate() + 1);
  const dateStr = nextDay.toISOString().slice(0, 10);

  bookings.push(
    {
      id: "BKDEMO1",
      facility: "Discussion Room",
      date: dateStr,
      start: "10:00",
      end: "12:00",
      name: "Ahmad bin Ali",
      purpose: "Group study session",
      status: BOOKING_STATUS.APPROVED
    },
    {
      id: "BKDEMO2",
      facility: "Computer Laboratory",
      date: dateStr,
      start: "14:00",
      end: "16:00",
      name: "Siti binte Nur",
      purpose: "Programming practical",
      status: BOOKING_STATUS.PENDING
    }
  );
  saveBookings(bookings);
}

// Create a few sample notifications for the first visit
function seedDemoNotifications() {
  const notifs = loadNotifications();
  if (notifs.length > 0) return;

  notifs.push(
    {
      id: "NDEMO1",
      type: "facility",
      title: "Facility Status Updated",
      description: "Computer Laboratory is now Available.",
      time: new Date().toLocaleString(),
      read: false
    },
    {
      id: "NDEMO2",
      type: "booking",
      title: "Booking Approved",
      description:
        "Your booking for Discussion Room (" + new Date().toLocaleDateString() +
        ") has been approved.",
      time: new Date().toLocaleString(),
      read: false
    }
  );
  saveNotifications(notifs);
}

// Restore every piece of demo data to its original state
function resetDemoData() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(OCCUPANCY_KEY);
  localStorage.removeItem(SCHEDULE_KEY);
  localStorage.removeItem(BOOKINGS_KEY);
  localStorage.removeItem(NOTIFS_KEY);

  // Reset the in-memory data too
  facilities.forEach(function (facility) {
    const demo = DEMO_FACILITIES.find(function (d) {
      return d.name === facility.name;
    });
    facility.status = demo.status;
    facility.occupants = demo.occupants;
    facility.schedule = Object.assign({}, DEMO_SCHEDULES[facility.name]);
  });

  // Re-render everything
  showFacilities(searchInput.value);
  renderBookings();
  renderNotifications();

  seedDemoBookings();
  seedDemoNotifications();
  renderBookings();
  renderNotifications();
}

// ===== Get the HTML elements we need =====
const facilityList = document.getElementById("facilityList");
const searchInput = document.getElementById("searchInput");
const noResults = document.getElementById("noResults");
const adminFacility = document.getElementById("adminFacility");
const adminStatus = document.getElementById("adminStatus");
const updateButton = document.getElementById("updateButton");
const adminMessage = document.getElementById("adminMessage");
const statTotal = document.getElementById("statTotal");
const statAvailable = document.getElementById("statAvailable");
const statOccupied = document.getElementById("statOccupied");
const statClosed = document.getElementById("statClosed");
const campusMap = document.getElementById("campusMap");
const mapFacilityList = document.getElementById("mapFacilityList");
const resetMapButton = document.getElementById("resetMapButton");
const occupancyFacility = document.getElementById("occupancyFacility");
const occupancyInput = document.getElementById("occupancyInput");
const occupancyButton = document.getElementById("occupancyButton");
const occupancyMessage = document.getElementById("occupancyMessage");
const scheduleFacility = document.getElementById("scheduleFacility");
const scheduleOpen = document.getElementById("scheduleOpen");
const scheduleClose = document.getElementById("scheduleClose");
const scheduleSave = document.getElementById("scheduleSave");
const scheduleMessage = document.getElementById("scheduleMessage");
const scheduleDayChecks = document.querySelectorAll(".schedule-day-check");
const bookingFacility = document.getElementById("bookingFacility");
const bookingDate = document.getElementById("bookingDate");
const bookingStart = document.getElementById("bookingStart");
const bookingEnd = document.getElementById("bookingEnd");
const bookingName = document.getElementById("bookingName");
const bookingPurpose = document.getElementById("bookingPurpose");
const bookingSubmit = document.getElementById("bookingSubmit");
const bookingMessage = document.getElementById("bookingMessage");
const studentBookingList = document.getElementById("studentBookingList");
const adminBookingList = document.getElementById("adminBookingList");
const notifBell = document.getElementById("notifBell");
const notifBadge = document.getElementById("notifBadge");
const notifPanel = document.getElementById("notifPanel");
const notifList = document.getElementById("notifList");
const notifMarkAll = document.getElementById("notifMarkAll");
const notifClear = document.getElementById("notifClear");
const resetDemoButton = document.getElementById("resetDemoButton");
const analyticsOccupants = document.getElementById("analyticsOccupants");
const analyticsRemaining = document.getElementById("analyticsRemaining");
const analyticsOverall = document.getElementById("analyticsOverall");
const analyticsMost = document.getElementById("analyticsMost");
const mostOccupiedName = document.getElementById("mostOccupiedName");
const leastOccupiedName = document.getElementById("leastOccupiedName");
const percentChart = document.getElementById("percentChart");
const occupantsChart = document.getElementById("occupantsChart");

// ===== Sidebar navigation: show one section at a time =====
const navLinks = document.querySelectorAll(".nav-link");
const sections = document.querySelectorAll(".page-section");

// Show only the section matching the given name (e.g. "dashboard")
function showSection(sectionName) {
  navLinks.forEach(function (other) {
    other.classList.toggle("active", other.dataset.section === sectionName);
  });

  sections.forEach(function (section) {
    if (section.id === "section-" + sectionName) {
      section.classList.remove("hidden");
    } else {
      section.classList.add("hidden");
    }
  });
}

navLinks.forEach(function (link) {
  link.addEventListener("click", function (event) {
    event.preventDefault();
    showSection(link.dataset.section);
  });
});

// Build the schedule display used on cards and map popups
function scheduleHTML(facility) {
  const openNow = isWithinSchedule(facility);
  const badgeClass = openNow ? "schedule-open" : "schedule-closed-now";
  const badgeText = openNow
    ? "Within Operating Hours"
    : "Outside Operating Hours";

  // Mark overnight schedules so students understand the closing time
  const overnightNote =
    timeToMinutes(facility.schedule.close) <=
    timeToMinutes(facility.schedule.open)
      ? " (overnight)"
      : "";

  return `
    <div class="schedule">
      <p class="schedule-line">
        <strong>Hours:</strong> ${formatTime(facility.schedule.open)} -
        ${formatTime(facility.schedule.close)}${overnightNote}
      </p>
      <p class="schedule-line">
        <strong>Days:</strong> ${formatDays(facility.schedule.days)}
      </p>
      <span class="schedule-badge ${badgeClass}">${badgeText}</span>
    </div>
  `;
}

// ===== Turn one facility object into an HTML card =====
function createCard(facility) {
  // e.g. "Available" becomes the class "status-available"
  const statusClass = "status-" + facility.status.toLowerCase();
  const percent = occupancyPercent(facility);

  return `
    <div class="card">
      <h2>${facility.name}</h2>
      <p class="location">${facility.location}</p>
      <span class="status ${statusClass}">${facility.status}</span>

      <div class="occupancy">
        <p class="occupancy-text">
          ${facility.occupants} / ${facility.capacity} occupied
          (${percent}%)
        </p>
        <div class="progress-track">
          <div class="progress-bar ${occupancyColorClass(facility)}"
               style="width: ${percent}%;"></div>
        </div>
        <p class="occupancy-spaces">
          Remaining spaces: ${remainingSpaces(facility)}
        </p>
      </div>

      ${scheduleHTML(facility)}
    </div>
  `;
}

// ===== Update the statistic cards =====
function updateStats() {
  statTotal.textContent = facilities.length;
  statAvailable.textContent = facilities.filter(function (f) {
    return f.status === "Available";
  }).length;
  statOccupied.textContent = facilities.filter(function (f) {
    return f.status === "Occupied";
  }).length;
  statClosed.textContent = facilities.filter(function (f) {
    return f.status === "Closed";
  }).length;

  // Occupancy totals across all facilities
  let totalCapacity = 0;
  let totalOccupants = 0;
  facilities.forEach(function (f) {
    totalCapacity += f.capacity;
    totalOccupants += f.occupants;
  });

  const totalRemaining = totalCapacity - totalOccupants;
  const overallPercent =
    totalCapacity === 0
      ? 0
      : Math.round((totalOccupants / totalCapacity) * 100);

  document.getElementById("statCapacity").textContent = totalCapacity;
  document.getElementById("statOccupants").textContent = totalOccupants;
  document.getElementById("statRemaining").textContent = totalRemaining;
  document.getElementById("statOverall").textContent = overallPercent + "%";

  // Analytics section numbers and charts
  updateAnalytics();
}

// ===== Analytics: summary stats and bar charts =====
function updateAnalytics() {
  let totalCapacity = 0;
  let totalOccupants = 0;

  facilities.forEach(function (f) {
    totalCapacity += f.capacity;
    totalOccupants += f.occupants;
  });

  const totalRemaining = totalCapacity - totalOccupants;
  const overallPercent =
    totalCapacity === 0
      ? 0
      : Math.round((totalOccupants / totalCapacity) * 100);

  analyticsOccupants.textContent = totalOccupants;
  analyticsRemaining.textContent = totalRemaining;
  analyticsOverall.textContent = overallPercent + "%";

  // Find the most and least occupied facilities by occupancy percentage
  let most = facilities[0];
  let least = facilities[0];
  facilities.forEach(function (f) {
    if (occupancyPercent(f) > occupancyPercent(most)) most = f;
    if (occupancyPercent(f) < occupancyPercent(least)) least = f;
  });

  analyticsMost.textContent = most.name;
  mostOccupiedName.textContent = most.name +
    " (" + occupancyPercent(most) + "%)";
  leastOccupiedName.textContent = least.name +
    " (" + occupancyPercent(least) + "%)";

  renderBarChart(percentChart, function (f) {
    return occupancyPercent(f);
  }, function (f) {
    return occupancyPercent(f) + "%";
  });

  renderBarChart(occupantsChart, function (f) {
    return f.occupants;
  }, function (f) {
    return f.occupants + " / " + f.capacity;
  });
}

// Build one horizontal bar chart.
// getValue returns the bar length, getLabel returns the text on the right.
function renderBarChart(chartElement, getValue, getLabel) {
  // The longest value across all facilities sets the bar scale
  let maxValue = 0;
  facilities.forEach(function (f) {
    if (getValue(f) > maxValue) maxValue = getValue(f);
  });

  chartElement.innerHTML = "";

  facilities.forEach(function (f) {
    const width = maxValue === 0 ? 0 : (getValue(f) / maxValue) * 100;

    const row = document.createElement("div");
    row.className = "chart-row";
    row.innerHTML =
      '<span class="chart-name">' + f.name + "</span>" +
      '<div class="chart-track">' +
        '<div class="chart-bar" style="width: ' + width + '%;"></div>' +
      "</div>" +
      '<span class="chart-value">' + getLabel(f) + "</span>";

    chartElement.appendChild(row);
  });
}

// ===== Campus map: draw markers and the side list =====
function renderMap() {
  // Remove old markers, labels and popups, but keep the scenery elements
  campusMap.querySelectorAll(".marker, .marker-label, .map-popup").forEach(function (el) {
    el.remove();
  });
  mapFacilityList.innerHTML = "";

  facilities.forEach(function (facility) {
    const position = mapPositions[facility.name];
    const statusClass = facility.status.toLowerCase();

    // Create the map marker with its category icon inside
    const marker = document.createElement("button");
    marker.className = "marker marker-" + statusClass;
    marker.title = facility.name + " (" + position.category + ")";
    marker.style.left = "calc(" + position.left + "% - 13px)";
    marker.style.top = "calc(" + position.top + "% - 13px)";
    marker.innerHTML = '<span class="marker-icon">' + position.icon + "</span>";

    // Clicking a marker opens its popup
    marker.addEventListener("click", function () {
      showPopup(facility);
    });

    campusMap.appendChild(marker);

    // Building name beside the marker.
    // Markers on the right half get their label on the left side so it
    // doesn't get cut off by the map edge.
    const label = document.createElement("span");
    label.className = "marker-label";
    label.textContent = facility.name;
    if (position.left > 50) {
      label.style.right = "calc(" + (100 - position.left) + "% + 16px)";
      label.style.top = "calc(" + position.top + "% - 10px)";
    } else {
      label.style.left = "calc(" + position.left + "% + 16px)";
      label.style.top = "calc(" + position.top + "% - 10px)";
    }
    campusMap.appendChild(label);

    // Create the side list item
    const listItem = document.createElement("li");
    listItem.innerHTML =
      '<span class="list-dot list-dot-' + statusClass + '"></span>' +
      facility.name + " - " + facility.status;

    // Clicking a list item highlights the marker and opens the popup
    listItem.addEventListener("click", function () {
      highlightMarker(facility.name);
      showPopup(facility);
    });

    mapFacilityList.appendChild(listItem);
  });
}

// Highlight a facility's marker on the map (used by the side list)
function highlightMarker(facilityName) {
  // Remove any existing highlight first
  campusMap.querySelectorAll(".marker").forEach(function (el) {
    el.classList.remove("marker-highlight");
  });

  const marker = campusMap.querySelectorAll(".marker")[
    facilities.findIndex(function (f) { return f.name === facilityName; })
  ];
  if (marker) {
    marker.classList.add("marker-highlight");

    // Remove the highlight automatically after the pulse animation ends
    setTimeout(function () {
      marker.classList.remove("marker-highlight");
    }, 3200);
  }
}

// Show a popup with the facility's details near its marker
function showPopup(facility) {
  // Remove any popup that is already open
  campusMap.querySelectorAll(".map-popup").forEach(function (el) {
    el.remove();
  });

  const position = mapPositions[facility.name];
  const popup = document.createElement("div");
  popup.className = "map-popup";
  popup.innerHTML =
    '<button class="popup-close">X</button>' +
    "<h3>" + facility.name + "</h3>" +
    '<p class="popup-location">' + facility.location + "</p>" +
    '<span class="status status-' + facility.status.toLowerCase() + '">' +
    facility.status + "</span>" +
    '<div class="popup-occupancy">' +
      '<div class="progress-track">' +
        '<div class="progress-bar ' + occupancyColorClass(facility) + '" ' +
             'style="width: ' + occupancyPercent(facility) + '%;"></div>' +
      "</div>" +
      "<p>" + facility.occupants + " / " + facility.capacity + " occupied (" +
        occupancyPercent(facility) + "%)</p>" +
      "<p>Remaining spaces: " + remainingSpaces(facility) + "</p>" +
    "</div>" +
    scheduleHTML(facility);

  // Position the popup near its marker, but always fully inside the map.
  // CSS min()/max() clamp the coordinates against the map edges:
  //  - left: marker + 16px, but never further right than 246px from the
  //    right edge (popup is 230px wide + 16px margin)
  //  - right-half markers open their popup to the LEFT of the marker
  //  - top: marker + 16px, but never lower than 330px from the bottom
  //    edge (the tallest popup, with schedule, is about 320px)
  if (position.left > 55) {
    popup.style.left =
      "max(8px, calc(" + position.left + "% - 246px))";
  } else {
    popup.style.left =
      "min(calc(" + position.left + "% + 16px), calc(100% - 246px))";
  }
  popup.style.top =
    "min(calc(" + position.top + "% + 16px), calc(100% - 330px))";

  // The X button closes the popup
  popup.querySelector(".popup-close").addEventListener("click", function () {
    popup.remove();
  });

  campusMap.appendChild(popup);
}

// ===== Admin panel: update a facility's occupancy =====
occupancyButton.addEventListener("click", function () {
  const selectedName = occupancyFacility.value;
  const occupants = Number(occupancyInput.value);

  const facility = facilities.find(function (item) {
    return item.name === selectedName;
  });

  if (!facility) return;

  // Reject invalid input: negative numbers or over capacity
  if (isNaN(occupants) || occupants < 0) {
    occupancyMessage.textContent =
      "Please enter a number from 0 to " + facility.capacity + ".";
    occupancyMessage.classList.add("error");
    occupancyMessage.classList.remove("hidden");
    return;
  }

  if (occupants > facility.capacity) {
    occupancyMessage.textContent =
      selectedName + " can hold at most " + facility.capacity +
      " people. Please enter a smaller number.";
    occupancyMessage.classList.add("error");
    occupancyMessage.classList.remove("hidden");
    return;
  }

  facility.occupants = occupants;

  // Remember the change so it survives a page refresh
  saveOccupancy();

  // Re-render cards, stats and the campus map
  showFacilities(searchInput.value);

  occupancyMessage.classList.remove("error");
  occupancyMessage.textContent =
    selectedName + " now has " + occupants + " occupants (" +
    occupancyPercent(facility) + "% full).";
  occupancyMessage.classList.remove("hidden");
});

// ===== Admin panel: edit a facility's operating schedule =====
scheduleSave.addEventListener("click", function () {
  const selectedName = scheduleFacility.value;
  const openTime = scheduleOpen.value;
  const closeTime = scheduleClose.value;

  // Collect the checked day checkboxes
  const selectedDays = [];
  scheduleDayChecks.forEach(function (checkbox) {
    if (checkbox.checked) {
      selectedDays.push(Number(checkbox.value));
    }
  });

  const facility = facilities.find(function (item) {
    return item.name === selectedName;
  });

  if (!facility) return;

  // Validate: all fields filled, close time different from open time,
  // at least one day. (Close before open is allowed: overnight schedule.)
  if (!openTime || !closeTime) {
    showScheduleMessage("Please choose both opening and closing times.", true);
    return;
  }

  if (timeToMinutes(closeTime) === timeToMinutes(openTime)) {
    showScheduleMessage(
      "Closing time must be different from the opening time. " +
      "To set an overnight schedule, choose a closing time after midnight " +
      "(e.g. opens 20:00, closes 02:00).",
      true
    );
    return;
  }

  if (selectedDays.length === 0) {
    showScheduleMessage("Please select at least one operating day.", true);
    return;
  }

  facility.schedule = { open: openTime, close: closeTime, days: selectedDays };

  // Remember the change so it survives a page refresh
  saveSchedules();

  // Re-render everything
  showFacilities(searchInput.value);

  showScheduleMessage(
    selectedName + " schedule updated: " +
    formatTime(openTime) + " - " + formatTime(closeTime) +
    " on " + formatDays(selectedDays) + ".",
    false
  );
});

// Show the schedule admin message (red when there's an error)
function showScheduleMessage(text, isError) {
  scheduleMessage.textContent = text;
  scheduleMessage.classList.toggle("error", isError);
  scheduleMessage.classList.remove("hidden");
}

// ===== Booking system =====

// Render the student history list and the admin management list
function renderBookings() {
  const bookings = loadBookings();

  // Student view: full history with status
  studentBookingList.innerHTML = "";
  if (bookings.length === 0) {
    studentBookingList.innerHTML =
      '<li class="booking-item">No bookings yet.</li>';
  }
  bookings.forEach(function (booking) {
    const item = document.createElement("li");
    item.className = "booking-item";
    item.innerHTML =
      '<div class="booking-item-head">' +
        '<span class="booking-item-title">' + booking.facility + "</span>" +
        '<span class="booking-status booking-' +
          booking.status.toLowerCase() + '">' + booking.status + "</span>" +
      "</div>" +
      '<p class="booking-item-details">' + booking.date + " | " +
        booking.start + " - " + booking.end + " | " + booking.name +
      "</p>" +
      '<p class="booking-item-details">Purpose: ' + booking.purpose + "</p>";
    studentBookingList.appendChild(item);
  });

  // Admin view: all requests with approve/reject buttons for pending ones
  adminBookingList.innerHTML = "";
  if (bookings.length === 0) {
    adminBookingList.innerHTML =
      '<li class="booking-item">No booking requests yet.</li>';
  }
  bookings.forEach(function (booking) {
    const item = document.createElement("li");
    item.className = "booking-item";
    item.innerHTML =
      '<div class="booking-item-head">' +
        '<span class="booking-item-title">' + booking.facility + "</span>" +
        '<span class="booking-status booking-' +
          booking.status.toLowerCase() + '">' + booking.status + "</span>" +
      "</div>" +
      '<p class="booking-item-details">ID: ' + booking.id + " | " +
        booking.date + " | " + booking.start + " - " + booking.end +
      "</p>" +
      '<p class="booking-item-details">Student: ' + booking.name +
        " | Purpose: " + booking.purpose + "</p>";

    if (booking.status === BOOKING_STATUS.PENDING) {
      const actions = document.createElement("div");
      actions.className = "booking-actions";

      const approveBtn = document.createElement("button");
      approveBtn.className = "booking-action-btn approve-btn";
      approveBtn.textContent = "Approve";
      approveBtn.addEventListener("click", function () {
        setBookingStatus(booking.id, BOOKING_STATUS.APPROVED);
        addNotification(
          "booking",
          "Booking Approved",
          "Your booking for " + booking.facility + " on " +
          booking.date + " (" + booking.start + " - " + booking.end +
          ") has been approved."
        );
      });

      const rejectBtn = document.createElement("button");
      rejectBtn.className = "booking-action-btn reject-btn";
      rejectBtn.textContent = "Reject";
      rejectBtn.addEventListener("click", function () {
        setBookingStatus(booking.id, BOOKING_STATUS.REJECTED);
        addNotification(
          "booking",
          "Booking Rejected",
          "Your booking for " + booking.facility + " on " +
          booking.date + " (" + booking.start + " - " + booking.end +
          ") has been rejected."
        );
      });

      actions.appendChild(approveBtn);
      actions.appendChild(rejectBtn);
      item.appendChild(actions);
    }

    adminBookingList.appendChild(item);
  });
}

// Approve or reject a booking and refresh both lists immediately
function setBookingStatus(bookingId, newStatus) {
  const bookings = loadBookings();
  const booking = bookings.find(function (b) { return b.id === bookingId; });
  if (!booking) return;
  booking.status = newStatus;
  saveBookings(bookings);
  renderBookings();
}

// Submit a new booking request after validating it
bookingSubmit.addEventListener("click", function () {
  const facilityName = bookingFacility.value;
  const date = bookingDate.value;
  const start = bookingStart.value;
  const end = bookingEnd.value;
  const name = bookingName.value.trim();
  const purpose = bookingPurpose.value.trim();

  const facility = facilities.find(function (f) {
    return f.name === facilityName;
  });

  function fail(message) {
    bookingMessage.textContent = message;
    bookingMessage.classList.add("error");
    bookingMessage.classList.remove("hidden");
  }

  // Basic field checks
  if (!facility) return;
  if (!date || !start || !end || !name || !purpose) {
    fail("Please fill in all fields.");
    return;
  }

  // Rule 5: the selected date must not be in the past
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const chosenDate = new Date(date + "T00:00:00");
  if (chosenDate < today) {
    fail("The selected date is in the past. Please choose today or later.");
    return;
  }

  // Rule 2: end time must be after start time
  if (timeToMinutes(end) <= timeToMinutes(start)) {
    fail("The ending time must be after the starting time.");
    return;
  }

  // Rule 1: booking must be inside the facility's operating schedule.
  // Note: the prototype does not support bookings that cross midnight.
  const open = timeToMinutes(facility.schedule.open);
  const close = timeToMinutes(facility.schedule.close);
  const bookingDay = chosenDate.getDay();
  const runsPastMidnight = close <= open;

  if (!facility.schedule.days.includes(bookingDay)) {
    fail(
      facilityName + " is not open on " +
      DAY_NAMES[bookingDay] + ". Operating days: " +
      formatDays(facility.schedule.days) + "."
    );
    return;
  }
  if (!runsPastMidnight && (timeToMinutes(start) < open || timeToMinutes(end) > close)) {
    fail(
      "Booking must be within operating hours: " +
      formatTime(facility.schedule.open) + " - " +
      formatTime(facility.schedule.close) + "."
    );
    return;
  }
  if (runsPastMidnight) {
    fail(
      facilityName + " has an overnight schedule, which this prototype " +
      "does not support for bookings yet."
    );
    return;
  }

  // Rule 4: closed facilities cannot be booked
  if (facility.status === "Closed") {
    fail(facilityName + " is currently marked Closed and cannot be booked.");
    return;
  }

  // Rule 3: no overlap with an approved booking for the same facility
  const bookings = loadBookings();
  const overlapsApproved = bookings.some(function (b) {
    return (
      b.facility === facilityName &&
      b.status === BOOKING_STATUS.APPROVED &&
      b.date === date &&
      timeToMinutes(start) < timeToMinutes(b.end) &&
      timeToMinutes(b.start) < timeToMinutes(end)
    );
  });
  if (overlapsApproved) {
    fail(
      "This time overlaps an approved booking for " + facilityName +
      ". Please choose a different time."
    );
    return;
  }

  // All checks passed: save the booking with a unique ID
  const booking = {
    id: "BK" + Date.now(),
    facility: facilityName,
    date: date,
    start: start,
    end: end,
    name: name,
    purpose: purpose,
    status: BOOKING_STATUS.PENDING
  };
  bookings.push(booking);
  saveBookings(bookings);
  renderBookings();

  // Clear the form and confirm
  bookingName.value = "";
  bookingPurpose.value = "";
  bookingMessage.classList.remove("error");
  bookingMessage.textContent =
    "Booking submitted! Reference: " + booking.id +
    ". Status: Pending until the administrator reviews it.";
  bookingMessage.classList.remove("hidden");

  // Notify the admin that a new booking request arrived
  addNotification(
    "booking",
    "New Booking Request",
    name + " requested " + facilityName + " on " + date +
    " (" + start + " - " + end + ")."
  );
});

// ===== Notification panel: render, open/close, mark read, clear =====
function renderNotifications() {
  const notifs = loadNotifications();

  // Badge shows the number of unread notifications
  const unread = notifs.filter(function (n) { return !n.read; }).length;
  notifBadge.textContent = unread;
  notifBadge.classList.toggle("hidden", unread === 0);

  // Newest notifications first (they are stored newest-first already)
  notifList.innerHTML = "";
  if (notifs.length === 0) {
    notifList.innerHTML =
      '<li class="notif-empty">No notifications yet.</li>';
    return;
  }

  // Icons per notification type
  const icons = { booking: "📅", facility: "🏢", alert: "⚠️" };

  notifs.forEach(function (n) {
    const item = document.createElement("li");
    item.className = "notif-item " + (n.read ? "read" : "unread");
    item.innerHTML =
      '<span class="notif-item-icon">' + (icons[n.type] || "🔔") + "</span>" +
      "<div>" +
        '<p class="notif-item-title">' + n.title + "</p>" +
        '<p class="notif-item-desc">' + n.description + "</p>" +
        '<p class="notif-item-time">' + n.time + "</p>" +
      "</div>";

    // Clicking a notification marks it as read
    item.addEventListener("click", function () {
      markNotificationRead(n.id);
    });

    notifList.appendChild(item);
  });
}

function markNotificationRead(notifId) {
  const notifs = loadNotifications();
  const notif = notifs.find(function (n) { return n.id === notifId; });
  if (notif) {
    notif.read = true;
    saveNotifications(notifs);
    renderNotifications();
  }
}

// Toggle the panel when the bell is clicked
notifBell.addEventListener("click", function () {
  notifPanel.classList.toggle("hidden");
});

// Mark every notification as read
notifMarkAll.addEventListener("click", function () {
  const notifs = loadNotifications();
  notifs.forEach(function (n) { n.read = true; });
  saveNotifications(notifs);
  renderNotifications();
});

// Clear all notifications
notifClear.addEventListener("click", function () {
  saveNotifications([]);
  renderNotifications();
});

// Reset demo data to the original sample state
resetDemoButton.addEventListener("click", function () {
  resetDemoData();
  scheduleMessage.classList.add("hidden");
  occupancyMessage.classList.add("hidden");
  adminMessage.classList.add("hidden");
});

// ===== Reset Map: close popups and clear highlights =====
resetMapButton.addEventListener("click", function () {
  campusMap.querySelectorAll(".map-popup").forEach(function (el) {
    el.remove();
  });
  campusMap.querySelectorAll(".marker").forEach(function (el) {
    el.classList.remove("marker-highlight");
  });
});

// ===== Show facilities on the page, filtered by the search text =====
function showFacilities(searchText) {
  // Keep only facilities whose name matches the search text
  const filtered = facilities.filter(function (facility) {
    return facility.name.toLowerCase().includes(searchText.toLowerCase());
  });

  // Build the HTML for all matching facilities
  facilityList.innerHTML = filtered.map(createCard).join("");

  // Show a message if nothing matched
  if (filtered.length === 0) {
    noResults.classList.remove("hidden");
  } else {
    noResults.classList.add("hidden");
  }

  // Keep the dashboard statistics in sync
  updateStats();

  // Keep the map markers and side list in sync too
  renderMap();
}

// ===== Search bar: update the list while typing =====
searchInput.addEventListener("input", function () {
  showFacilities(searchInput.value);
});

// ===== Admin panel: update a facility's status =====
updateButton.addEventListener("click", function () {
  const selectedName = adminFacility.value;
  const newStatus = adminStatus.value;

  // Find the facility in our data and change its status
  const facility = facilities.find(function (item) {
    return item.name === selectedName;
  });

  if (facility) {
    const oldStatus = facility.status;
    facility.status = newStatus;

    // Notify about any status change
    if (newStatus !== oldStatus) {
      addNotification(
        newStatus === "Closed" ? "alert" : "facility",
        newStatus === "Closed" ? "Facility Closed" : "Facility Status Updated",
        selectedName + " is now " + newStatus +
        " (was " + oldStatus + ")."
      );
    }

    // Remember the change so it survives a page refresh
    saveStatuses();

    // Re-render the cards so the new status and badge colour show up
    showFacilities(searchInput.value);

    // Confirm the change to the administrator
    adminMessage.textContent = selectedName + " is now " + newStatus + ".";
    adminMessage.classList.remove("hidden");
  }
});

// ===== On page load =====
loadSavedStatuses();
loadSavedOccupancy();
loadSavedSchedules();
seedDemoBookings();
seedDemoNotifications();
showFacilities("");
showSection("dashboard");
renderBookings();
renderNotifications();
