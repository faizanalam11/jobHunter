(function (root) {
  const JobHunter = (root.JobHunter = root.JobHunter || {});

  JobHunter.parseYearMonth = function parseYearMonth(value) {
    const text = String(value || "").trim();
    if (!text) return null;
    const iso = text.match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
    if (iso) {
      return {
        year: Number(iso[1]),
        month: iso[2] ? Number(iso[2]) : 1,
      };
    }
    const slash = text.match(/^(\d{1,2})[\/.\-](\d{4})$/);
    if (slash) {
      return { year: Number(slash[2]), month: Number(slash[1]) };
    }
    const months = {
      jan: 1,
      january: 1,
      feb: 2,
      february: 2,
      mar: 3,
      march: 3,
      apr: 4,
      april: 4,
      may: 5,
      jun: 6,
      june: 6,
      jul: 7,
      july: 7,
      aug: 8,
      august: 8,
      sep: 9,
      sept: 9,
      september: 9,
      oct: 10,
      october: 10,
      nov: 11,
      november: 11,
      dec: 12,
      december: 12,
    };
    const named = text.toLowerCase().match(/^([a-z]+)\s+(\d{4})$/);
    if (named && months[named[1]]) {
      return { year: Number(named[2]), month: months[named[1]] };
    }
    const yearOnly = text.match(/^(\d{4})$/);
    if (yearOnly) return { year: Number(yearOnly[1]), month: 1 };
    return null;
  };

  JobHunter.compareStartDateDesc = function compareStartDateDesc(a, b) {
    const da = JobHunter.parseYearMonth(a && a.startDate);
    const db = JobHunter.parseYearMonth(b && b.startDate);
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    if (da.year !== db.year) return db.year - da.year;
    return db.month - da.month;
  };

  JobHunter.sortNewestFirst = function sortNewestFirst(entries) {
    return (entries || []).slice().sort(JobHunter.compareStartDateDesc);
  };

  JobHunter.splitName = function splitName(fullName) {
    const parts = String(fullName || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return { firstName: "", lastName: "" };
    if (parts.length === 1) return { firstName: parts[0], lastName: "" };
    return {
      firstName: parts[0],
      lastName: parts.slice(1).join(" "),
    };
  };

  JobHunter.answerKey = function answerKey(label, occurrence) {
    const base = JobHunter.normalizeText(label) || "untitled field";
    if (!occurrence || occurrence <= 1) return base;
    return base + "#" + occurrence;
  };

  JobHunter.normalizeProfile = function normalizeProfile(raw) {
    const empty = JobHunter.emptyProfile();
    const source = raw && typeof raw === "object" ? raw : {};
    const profile = Object.assign({}, empty, source);
    profile.experience = JobHunter.sortNewestFirst(
      Array.isArray(source.experience) ? source.experience : []
    ).map(function (entry) {
      return Object.assign(JobHunter.emptyExperience(), entry || {});
    });
    profile.education = JobHunter.sortNewestFirst(
      Array.isArray(source.education) ? source.education : []
    ).map(function (entry) {
      return Object.assign(JobHunter.emptyEducation(), entry || {});
    });
    profile.answers =
      source.answers && typeof source.answers === "object" ? source.answers : {};

    if (!profile.firstName || !profile.lastName) {
      const split = JobHunter.splitName(profile.name);
      if (!profile.firstName) profile.firstName = split.firstName;
      if (!profile.lastName) profile.lastName = split.lastName;
    }
    if (!profile.name) {
      profile.name = [profile.firstName, profile.lastName]
        .filter(Boolean)
        .join(" ");
    }
    return profile;
  };

  JobHunter.profileValue = function profileValue(profile, key) {
    const normalized = JobHunter.normalizeProfile(profile);
    if (normalized[key]) return String(normalized[key]);
    if (key === "firstName" || key === "lastName" || key === "name") {
      return String(normalized[key] || "");
    }
    const latestJob = normalized.experience[0];
    if (latestJob) {
      if (key === "company") return latestJob.company || "";
      if (key === "role") return latestJob.role || "";
    }
    return "";
  };

  JobHunter.toDateInputValue = function toDateInputValue(value, inputType) {
    const parsed = JobHunter.parseYearMonth(value);
    if (!parsed) return String(value || "");
    const month = String(parsed.month).padStart(2, "0");
    if (inputType === "date") {
      return parsed.year + "-" + month + "-01";
    }
    if (inputType === "month") {
      return parsed.year + "-" + month;
    }
    return String(value || "");
  };

  JobHunter.loadProfile = function loadProfile() {
    return new Promise(function (resolve) {
      if (!root.chrome || !chrome.storage || !chrome.storage.local) {
        resolve(JobHunter.normalizeProfile(JobHunter.emptyProfile()));
        return;
      }
      chrome.storage.local.get(JobHunter.STORAGE_KEY, function (data) {
        resolve(JobHunter.normalizeProfile(data[JobHunter.STORAGE_KEY]));
      });
    });
  };

  JobHunter.saveProfile = function saveProfile(profile) {
    const normalized = JobHunter.normalizeProfile(profile);
    return new Promise(function (resolve) {
      if (!root.chrome || !chrome.storage || !chrome.storage.local) {
        resolve(normalized);
        return;
      }
      const payload = {};
      payload[JobHunter.STORAGE_KEY] = normalized;
      chrome.storage.local.set(payload, function () {
        resolve(normalized);
      });
    });
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
