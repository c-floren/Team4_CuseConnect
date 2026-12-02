// Submitted advisor interest goes here — a future staff review page could
// read from this the same way staff.js reads cuseconnect_clubs.
const STORAGE_KEY = "cuseconnect_advisor_requests";

const form = document.getElementById("adviseForm");
const submitSuccess = document.getElementById("submitSuccess");

function loadRequests() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(stored)) return stored;
  } catch (err) {
    // ignore and start fresh
  }
  return [];
}

function saveRequests(requests) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitSuccess.hidden = true;

  const name = document.getElementById("adviserName").value.trim();
  const email = document.getElementById("adviserEmail").value.trim();
  const contact = document.getElementById("adviserContact").value.trim();
  const department = document.getElementById("adviserDept").value.trim();
  const clubName = document.getElementById("adviseClubName").value.trim();
  const availability = document.getElementById("adviserAvailability").value.trim();
  const reason = document.getElementById("adviserReason").value.trim();

  if (!name || !email || !contact || !department || !clubName || !availability || !reason) {
    alert("Please fill in all required fields.");
    return;
  }

  if (!email.toLowerCase().endsWith("@syr.edu")) {
    alert("Please use your SYR email address.");
    return;
  }

  const requests = loadRequests();
  requests.push({
    id: "advisor-" + Date.now(),
    name,
    email,
    contact,
    department,
    clubName,
    availability,
    reason,
    status: "pending",
  });

  try {
    saveRequests(requests);
  } catch (err) {
    alert("Couldn't save your submission — please try again.");
    return;
  }

  form.reset();
  submitSuccess.hidden = false;
});
