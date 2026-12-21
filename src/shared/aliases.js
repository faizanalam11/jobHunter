(function (root) {
  const JobHunter = (root.JobHunter = root.JobHunter || {});

  JobHunter.normalizeText = function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[_./\\-]+/g, " ")
      .replace(/[^a-z0-9+# ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  };

  JobHunter.CONTACT_FIELDS = {
    firstName: ["first name", "firstname", "given name", "forename"],
    lastName: ["last name", "lastname", "surname", "family name"],
    name: [
      "name",
      "full name",
      "fullname",
      "your name",
      "applicant name",
      "candidate name",
      "legal name",
    ],
    email: ["email", "e mail", "email address", "e mail address", "mail"],
    phone: [
      "phone",
      "phone number",
      "telephone",
      "telephone number",
      "mobile",
      "mobile number",
      "cell",
      "cell phone",
      "contact number",
    ],
    address: [
      "address",
      "street",
      "street address",
      "address line 1",
      "address1",
      "mailing address",
    ],
    city: ["city", "town"],
    state: ["state", "province", "region", "state province"],
    postalCode: [
      "zip",
      "zip code",
      "zipcode",
      "postal",
      "postal code",
      "postcode",
      "pin",
      "pincode",
      "pin code",
    ],
    country: ["country", "nation"],
  };

  JobHunter.LINK_FIELDS = {
    portfolio: [
      "portfolio",
      "portfolio url",
      "portfolio link",
      "portfolio website",
    ],
    linkedin: [
      "linkedin",
      "linkedin url",
      "linkedin profile",
      "linkedin link",
      "linked in",
    ],
    github: ["github", "github url", "github profile", "github link"],
    website: [
      "website",
      "personal website",
      "personal site",
      "homepage",
      "home page",
      "web site",
      "url",
      "site",
    ],
  };

  JobHunter.EXPERIENCE_FIELDS = {
    company: [
      "company",
      "company name",
      "employer",
      "employer name",
      "organization",
      "organisation",
      "workplace",
    ],
    role: [
      "role",
      "position",
      "title",
      "job title",
      "job role",
      "position title",
      "job position",
    ],
    startDate: [
      "start date",
      "startdate",
      "from",
      "from date",
      "started",
      "start",
      "date started",
      "employment start",
    ],
    endDate: [
      "end date",
      "enddate",
      "to",
      "to date",
      "ended",
      "end",
      "until",
      "date ended",
      "employment end",
    ],
    description: [
      "description",
      "summary",
      "responsibilities",
      "responsibility",
      "duties",
      "job description",
      "role description",
      "work summary",
    ],
  };

  JobHunter.EDUCATION_FIELDS = {
    school: [
      "school",
      "school name",
      "university",
      "college",
      "institution",
      "university name",
      "college name",
    ],
    degree: ["degree", "qualification", "diploma", "degree type"],
    field: [
      "field",
      "field of study",
      "major",
      "concentration",
      "discipline",
      "subject",
      "study field",
    ],
    startDate: [
      "start date",
      "startdate",
      "from",
      "from date",
      "started",
      "start",
      "date started",
    ],
    endDate: [
      "end date",
      "enddate",
      "to",
      "to date",
      "ended",
      "end",
      "until",
      "graduation date",
      "graduated",
      "date ended",
    ],
    summary: [
      "summary",
      "description",
      "education summary",
      "notes",
      "details",
      "responsibilities",
    ],
  };

  JobHunter.EXPERIENCE_SECTION = [
    "experience",
    "work experience",
    "employment",
    "employment history",
    "work history",
    "job history",
    "professional experience",
    "career",
  ];

  JobHunter.EDUCATION_SECTION = [
    "education",
    "academic",
    "academics",
    "schooling",
    "qualifications",
    "education history",
  ];

  function aliasEntries(map) {
    const entries = [];
    Object.keys(map).forEach(function (key) {
      map[key].forEach(function (alias) {
        entries.push({ key: key, alias: JobHunter.normalizeText(alias) });
      });
    });
    entries.sort(function (a, b) {
      return b.alias.length - a.alias.length;
    });
    return entries;
  }

  JobHunter.CONTACT_ALIASES = aliasEntries(JobHunter.CONTACT_FIELDS);
  JobHunter.LINK_ALIASES = aliasEntries(JobHunter.LINK_FIELDS);
  JobHunter.EXPERIENCE_ALIASES = aliasEntries(JobHunter.EXPERIENCE_FIELDS);
  JobHunter.EDUCATION_ALIASES = aliasEntries(JobHunter.EDUCATION_FIELDS);

  const EXACT_ONLY = {
    to: true,
    from: true,
    start: true,
    end: true,
    name: true,
    role: true,
    title: true,
    field: true,
    url: true,
    site: true,
    mail: true,
    pin: true,
    cell: true,
    city: true,
    country: true,
    state: true,
  };

  function wordCount(text) {
    return text ? text.split(" ").length : 0;
  }

  function hasWholeAlias(signal, alias) {
    return (
      signal === alias ||
      signal.startsWith(alias + " ") ||
      signal.endsWith(" " + alias) ||
      signal.indexOf(" " + alias + " ") !== -1
    );
  }

  JobHunter.matchAlias = function matchAlias(signals, aliasList) {
    const normalized = (signals || [])
      .map(JobHunter.normalizeText)
      .filter(Boolean);

    for (let i = 0; i < aliasList.length; i += 1) {
      const alias = aliasList[i].alias;
      for (let j = 0; j < normalized.length; j += 1) {
        if (normalized[j] === alias) return aliasList[i].key;
      }
    }

    for (let i = 0; i < aliasList.length; i += 1) {
      const alias = aliasList[i].alias;
      if (EXACT_ONLY[alias]) continue;
      for (let j = 0; j < normalized.length; j += 1) {
        const signal = normalized[j];
        if (wordCount(signal) > 5 && wordCount(alias) < 2) continue;
        if (hasWholeAlias(signal, alias)) return aliasList[i].key;
      }
    }
    return null;
  };

  JobHunter.sectionKind = function sectionKind(text) {
    const value = JobHunter.normalizeText(text);
    if (!value) return null;
    for (let i = 0; i < JobHunter.EDUCATION_SECTION.length; i += 1) {
      if (value.indexOf(JobHunter.EDUCATION_SECTION[i]) !== -1) {
        return "education";
      }
    }
    for (let i = 0; i < JobHunter.EXPERIENCE_SECTION.length; i += 1) {
      if (value.indexOf(JobHunter.EXPERIENCE_SECTION[i]) !== -1) {
        return "experience";
      }
    }
    return null;
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
