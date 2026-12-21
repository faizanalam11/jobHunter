(function () {
  const JobHunter = globalThis.JobHunter;
  const form = document.getElementById("profile-form");
  const statusEl = document.getElementById("status");
  const experienceList = document.getElementById("experience-list");
  const educationList = document.getElementById("education-list");
  const answersList = document.getElementById("answers-list");

  let profile = JobHunter.emptyProfile();

  function setStatus(message) {
    statusEl.textContent = message || "";
  }

  function fieldValue(name) {
    const input = form.elements.namedItem(name);
    return input ? String(input.value || "").trim() : "";
  }

  function setField(name, value) {
    const input = form.elements.namedItem(name);
    if (input) input.value = value || "";
  }

  function experienceCard(entry, index) {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.kind = "experience";
    card.innerHTML =
      "<div class='card-head'><strong>Job " +
      (index + 1) +
      "</strong><button type='button' class='danger' data-remove>Remove</button></div>" +
      "<label>Company <input data-field='company' /></label>" +
      "<label>Role / position / title <input data-field='role' /></label>" +
      "<div class='row'><label>Start date <input data-field='startDate' placeholder='YYYY-MM' /></label>" +
      "<label>End date <input data-field='endDate' placeholder='YYYY-MM or blank' /></label></div>" +
      "<label>Description / summary <textarea data-field='description'></textarea></label>";
    card.querySelector("[data-field='company']").value = entry.company || "";
    card.querySelector("[data-field='role']").value = entry.role || "";
    card.querySelector("[data-field='startDate']").value = entry.startDate || "";
    card.querySelector("[data-field='endDate']").value = entry.endDate || "";
    card.querySelector("[data-field='description']").value = entry.description || "";
    card.querySelector("[data-remove]").addEventListener("click", function () {
      card.remove();
      renumber(experienceList, "Job");
    });
    return card;
  }

  function educationCard(entry, index) {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.kind = "education";
    card.innerHTML =
      "<div class='card-head'><strong>School " +
      (index + 1) +
      "</strong><button type='button' class='danger' data-remove>Remove</button></div>" +
      "<label>School / university / college <input data-field='school' /></label>" +
      "<label>Degree <input data-field='degree' /></label>" +
      "<label>Field <input data-field='field' /></label>" +
      "<div class='row'><label>Start date <input data-field='startDate' placeholder='YYYY-MM' /></label>" +
      "<label>End date <input data-field='endDate' placeholder='YYYY-MM or blank' /></label></div>" +
      "<label>Summary <textarea data-field='summary'></textarea></label>";
    card.querySelector("[data-field='school']").value = entry.school || "";
    card.querySelector("[data-field='degree']").value = entry.degree || "";
    card.querySelector("[data-field='field']").value = entry.field || "";
    card.querySelector("[data-field='startDate']").value = entry.startDate || "";
    card.querySelector("[data-field='endDate']").value = entry.endDate || "";
    card.querySelector("[data-field='summary']").value = entry.summary || "";
    card.querySelector("[data-remove]").addEventListener("click", function () {
      card.remove();
      renumber(educationList, "School");
    });
    return card;
  }

  function renumber(list, noun) {
    Array.prototype.forEach.call(list.children, function (card, index) {
      const title = card.querySelector("strong");
      if (title) title.textContent = noun + " " + (index + 1);
    });
  }

  function readCards(list, emptyFactory) {
    return Array.prototype.map.call(list.children, function (card) {
      const entry = emptyFactory();
      Array.prototype.forEach.call(card.querySelectorAll("[data-field]"), function (input) {
        entry[input.getAttribute("data-field")] = String(input.value || "").trim();
      });
      return entry;
    });
  }

  function renderAnswers(answers) {
    answersList.innerHTML = "";
    const keys = Object.keys(answers || {});
    if (!keys.length) {
      answersList.innerHTML = "<p class='muted'>No saved answers yet.</p>";
      return;
    }
    keys.sort().forEach(function (key) {
      const row = document.createElement("div");
      row.className = "answer-row";
      row.innerHTML =
        "<label>" +
        escapeHtml(key) +
        "<input data-answer-key='' /></label>" +
        "<button type='button' class='danger' data-remove-answer>Remove</button>";
      const input = row.querySelector("input");
      input.setAttribute("data-answer-key", key);
      input.value = answers[key] || "";
      row.querySelector("[data-remove-answer]").addEventListener("click", function () {
        row.remove();
      });
      answersList.appendChild(row);
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderProfile(next) {
    profile = JobHunter.normalizeProfile(next);
    [
      "name",
      "firstName",
      "lastName",
      "email",
      "phone",
      "address",
      "city",
      "state",
      "postalCode",
      "country",
      "portfolio",
      "linkedin",
      "github",
      "website",
    ].forEach(function (key) {
      setField(key, profile[key]);
    });
    experienceList.innerHTML = "";
    profile.experience.forEach(function (entry, index) {
      experienceList.appendChild(experienceCard(entry, index));
    });
    educationList.innerHTML = "";
    profile.education.forEach(function (entry, index) {
      educationList.appendChild(educationCard(entry, index));
    });
    renderAnswers(profile.answers);
  }

  function collectProfile() {
    const next = JobHunter.emptyProfile();
    [
      "name",
      "firstName",
      "lastName",
      "email",
      "phone",
      "address",
      "city",
      "state",
      "postalCode",
      "country",
      "portfolio",
      "linkedin",
      "github",
      "website",
    ].forEach(function (key) {
      next[key] = fieldValue(key);
    });
    next.experience = readCards(experienceList, JobHunter.emptyExperience);
    next.education = readCards(educationList, JobHunter.emptyEducation);
    next.answers = {};
    Array.prototype.forEach.call(
      answersList.querySelectorAll("[data-answer-key]"),
      function (input) {
        const key = input.getAttribute("data-answer-key");
        const value = String(input.value || "").trim();
        if (key && value) next.answers[key] = value;
      }
    );
    return JobHunter.normalizeProfile(next);
  }

  function isSampleUrl(url) {
    return Boolean(url && url.indexOf(chrome.runtime.getURL("sample/application.html")) === 0);
  }

  async function activeTab() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0];
  }

  document.getElementById("add-experience").addEventListener("click", function () {
    experienceList.appendChild(
      experienceCard(JobHunter.emptyExperience(), experienceList.children.length)
    );
  });

  document.getElementById("add-education").addEventListener("click", function () {
    educationList.appendChild(
      educationCard(JobHunter.emptyEducation(), educationList.children.length)
    );
  });

  document.getElementById("load-sample").addEventListener("click", function () {
    renderProfile(JobHunter.fakeSampleProfile());
    setStatus("Loaded a fake sample profile. Click Save profile to keep it.");
  });

  document.getElementById("clear-profile").addEventListener("click", function () {
    renderProfile(JobHunter.emptyProfile());
    setStatus("Cleared the form. Click Save profile to store the empty profile.");
  });

  document.getElementById("open-sample").addEventListener("click", function () {
    chrome.tabs.create({ url: chrome.runtime.getURL("sample/application.html") });
  });

  document.getElementById("fill-page").addEventListener("click", async function () {
    const tab = await activeTab();
    if (!tab || !tab.id) {
      setStatus("No active tab to fill.");
      return;
    }
    if (isSampleUrl(tab.url)) {
      chrome.runtime.sendMessage({ type: "JOBHUNTER_FILL" }, function (response) {
        if (chrome.runtime.lastError || !response || !response.ok) {
          setStatus("Open the sample form tab, then click Fill this page.");
          return;
        }
        setStatus(
          "Filled " +
            response.result.filled +
            " fields. Answer any remaining questions on the page."
        );
      });
      return;
    }
    chrome.tabs.sendMessage(tab.id, { type: "JOBHUNTER_FILL" }, function (response) {
      if (chrome.runtime.lastError || !response || !response.ok) {
        setStatus("This page cannot be filled. Try a regular http(s) application form.");
        return;
      }
      setStatus(
        "Filled " +
          response.result.filled +
          " fields. Answer any remaining questions on the page."
      );
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const next = collectProfile();
    JobHunter.saveProfile(next).then(function (saved) {
      renderProfile(saved);
      setStatus("Profile saved in this browser.");
    });
  });

  JobHunter.loadProfile().then(renderProfile);
})();
