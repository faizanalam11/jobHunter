(function (root) {
  const JobHunter = (root.JobHunter = root.JobHunter || {});

  const SKIP_TYPES = {
    hidden: true,
    submit: true,
    button: true,
    reset: true,
    image: true,
    file: true,
    password: true,
  };

  JobHunter.isFillableField = function isFillableField(el) {
    if (!el || el.disabled || el.readOnly) return false;
    const tag = el.tagName;
    if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") return false;
    if (tag === "INPUT" && SKIP_TYPES[String(el.type || "").toLowerCase()]) {
      return false;
    }
    if (el.closest && el.closest("#jobhunter-panel")) return false;
    const style = root.getComputedStyle ? root.getComputedStyle(el) : null;
    if (style && (style.display === "none" || style.visibility === "hidden")) {
      return false;
    }
    return true;
  };

  function isOptionLabel(label) {
    if (!label) return false;
    const forId = label.getAttribute("for");
    if (forId && root.document) {
      const target = root.document.getElementById(forId);
      if (
        target &&
        (target.type === "radio" || target.type === "checkbox")
      ) {
        return true;
      }
    }
    return Boolean(
      label.querySelector &&
        label.querySelector("input[type='radio'], input[type='checkbox']")
    );
  }

  JobHunter.isYesNoGroup = function isYesNoGroup(el) {
    if (!el || !el.querySelectorAll) return false;
    if (el.closest && el.closest("#jobhunter-panel")) return false;
    const nested = el.querySelector(
      "input:not([type='checkbox']):not([type='hidden']), textarea, select"
    );
    if (nested) return false;
    const buttons = Array.prototype.filter.call(
      el.querySelectorAll("button"),
      function (btn) {
        return !btn.disabled && String(btn.type || "button") !== "submit";
      }
    );
    if (buttons.length < 2 || buttons.length > 4) return false;
    const keys = buttons.map(function (btn) {
      return JobHunter.normalizeText(
        btn.getAttribute("data-option") || btn.textContent
      );
    });
    return keys.indexOf("yes") !== -1 && keys.indexOf("no") !== -1;
  };

  function groupQuestionLabel(el) {
    if (!el || !el.closest) return "";
    const type = String(el.type || "").toLowerCase();
    const grouped = type === "radio" || JobHunter.isYesNoGroup(el);
    if (!grouped) return "";

    const hosts = [];
    const fieldset = el.closest("fieldset");
    if (fieldset) hosts.push(fieldset);
    const group = el.closest("[role='radiogroup'], [role='group']");
    if (group) hosts.push(group);
    const parent = JobHunter.isYesNoGroup(el) ? el.parentElement : null;
    if (parent && parent !== root.document.body) hosts.push(parent);
    if (
      !fieldset &&
      el.parentElement &&
      el.parentElement.parentElement &&
      el.parentElement.parentElement !== root.document.body
    ) {
      hosts.push(el.parentElement.parentElement);
    }

    for (let i = 0; i < hosts.length; i += 1) {
      const host = hosts[i];
      if (!host || !host.querySelector) continue;
      const legend = host.querySelector(":scope > legend");
      if (legend) {
        const legendText = cleanLabel(legend.textContent);
        if (legendText) return legendText;
      }
      const labels = host.querySelectorAll(":scope > label");
      for (let j = 0; j < labels.length; j += 1) {
        if (isOptionLabel(labels[j])) continue;
        const text = cleanLabel(labelTextWithoutControls(labels[j]));
        if (text) return text;
      }
    }
    return "";
  }

  JobHunter.optionLabel = function optionLabel(el) {
    if (!el) return "";
    if (el.id && root.document) {
      const forLabel = root.document.querySelector(
        'label[for="' + cssEscape(el.id) + '"]'
      );
      if (forLabel) return cleanLabel(labelTextWithoutControls(forLabel));
    }
    const parentLabel = el.closest ? el.closest("label") : null;
    if (parentLabel) return cleanLabel(labelTextWithoutControls(parentLabel));
    if (el.getAttribute && el.getAttribute("aria-label")) {
      return el.getAttribute("aria-label");
    }
    return String(el.value || "");
  };

  JobHunter.fieldLabel = function fieldLabel(el) {
    const bits = [];
    const grouped = groupQuestionLabel(el);
    if (grouped) bits.push(grouped);
    if (el.id && root.document) {
      const forLabel = root.document.querySelector(
        'label[for="' + cssEscape(el.id) + '"]'
      );
      if (forLabel && !isOptionLabel(forLabel)) {
        bits.push(cleanLabel(labelTextWithoutControls(forLabel)));
      }
    }
    const parentLabel = el.closest ? el.closest("label") : null;
    if (parentLabel && !isOptionLabel(parentLabel)) {
      bits.push(cleanLabel(labelTextWithoutControls(parentLabel)));
    }
    if (el.getAttribute("aria-label")) bits.push(el.getAttribute("aria-label"));
    if (el.getAttribute("placeholder")) bits.push(el.getAttribute("placeholder"));
    if (el.name) bits.push(el.name);
    if (el.id) bits.push(el.id);
    if (!grouped && el.type === "radio") {
      const option = JobHunter.optionLabel(el);
      if (option) bits.push(option);
    }
    return bits.filter(Boolean);
  };

  JobHunter.humanLabel = function humanLabel(el) {
    const signals = JobHunter.fieldLabel(el);
    return signals[0] || el.name || el.id || "Untitled field";
  };

  function cleanLabel(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .replace(/\*+/g, "")
      .trim();
  }

  function labelTextWithoutControls(label) {
    const clone = label.cloneNode(true);
    Array.prototype.forEach.call(
      clone.querySelectorAll("input, textarea, select, button"),
      function (node) {
        node.remove();
      }
    );
    return clone.textContent;
  }

  function cssEscape(value) {
    if (root.CSS && CSS.escape) return CSS.escape(value);
    return String(value).replace(/"/g, '\\"');
  }

  function sectionText(el) {
    const fieldset = el.closest ? el.closest("fieldset") : null;
    if (fieldset) {
      const legend = fieldset.querySelector("legend");
      if (legend) return legend.textContent;
    }
    const section = el.closest
      ? el.closest("section, article, [data-section], .jobhunter-group")
      : null;
    if (section) {
      const heading = section.querySelector("h1, h2, h3, h4, legend");
      if (heading) return heading.textContent;
      if (section.getAttribute("data-section")) {
        return section.getAttribute("data-section");
      }
    }
    return "";
  }

  function radioGroup(el) {
    if (!el || el.type !== "radio" || !el.name || !root.document) return [el];
    const form = el.form || root.document;
    return Array.prototype.slice
      .call(form.querySelectorAll('input[type="radio"]'))
      .filter(function (radio) {
        return radio.name === el.name && JobHunter.isFillableField(radio);
      });
  }

  function collectYesNoGroups(doc) {
    const groups = [];
    Array.prototype.forEach.call(doc.querySelectorAll("button"), function (btn) {
      const host = btn.closest("[role='group']") || btn.parentElement;
      if (
        host &&
        JobHunter.isYesNoGroup(host) &&
        groups.indexOf(host) === -1
      ) {
        groups.push(host);
      }
    });
    return groups;
  }

  function documentOrder(a, b) {
    if (a === b) return 0;
    const pos = a.compareDocumentPosition(b);
    if (pos & 4) return -1;
    if (pos & 2) return 1;
    return 0;
  }

  function collectFields(doc) {
    const seenRadio = {};
    const fields = [];
    Array.prototype.forEach.call(
      doc.querySelectorAll("input, textarea, select"),
      function (el) {
        if (!JobHunter.isFillableField(el)) return;
        if (el.type === "radio" && el.name) {
          if (seenRadio[el.name]) return;
          seenRadio[el.name] = true;
        }
        fields.push(el);
      }
    );
    collectYesNoGroups(doc).forEach(function (group) {
      fields.push(group);
    });
    fields.sort(documentOrder);
    return fields;
  }

  function markFilled(el) {
    if (el && el.classList) el.classList.add("jobhunter-filled");
  }

  function setNativeValue(el, value) {
    const tag = el.tagName;
    if (JobHunter.isYesNoGroup(el)) {
      const wanted = JobHunter.normalizeText(value);
      const yes = /^(yes|true|1|y)$/.test(wanted);
      const no = /^(no|false|0|n)$/.test(wanted);
      if (!yes && !no) return false;
      let clicked = false;
      Array.prototype.forEach.call(el.querySelectorAll("button"), function (btn) {
        const key = JobHunter.normalizeText(
          btn.getAttribute("data-option") || btn.textContent
        );
        const selected = (yes && key === "yes") || (no && key === "no");
        btn.setAttribute("aria-pressed", selected ? "true" : "false");
        if (selected) {
          btn.click();
          clicked = true;
        }
      });
      const box = el.querySelector("input[type='checkbox']");
      if (box) {
        box.checked = yes;
        box.dispatchEvent(new Event("input", { bubbles: true }));
        box.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (clicked) markFilled(el);
      return clicked;
    }
    if (tag === "SELECT") {
      const wanted = JobHunter.normalizeText(value);
      let matched = false;
      Array.prototype.forEach.call(el.options, function (option) {
        const optionText = JobHunter.normalizeText(option.textContent);
        const optionValue = JobHunter.normalizeText(option.value);
        if (!matched && (optionText === wanted || optionValue === wanted)) {
          el.value = option.value;
          matched = true;
        }
      });
      if (!matched) return false;
    } else if (el.type === "checkbox") {
      const yes = /^(yes|true|1|y|on|checked)$/i.test(String(value).trim());
      el.checked = yes;
    } else if (el.type === "radio") {
      const wanted = JobHunter.normalizeText(value);
      let matched = false;
      radioGroup(el).forEach(function (radio) {
        const option = JobHunter.normalizeText(radio.value);
        const label = JobHunter.normalizeText(JobHunter.optionLabel(radio));
        const valueMatches = option && option !== "on" && option === wanted;
        if (!matched && (valueMatches || label === wanted)) {
          radio.checked = true;
          radio.dispatchEvent(new Event("input", { bubbles: true }));
          radio.dispatchEvent(new Event("change", { bubbles: true }));
          markFilled(radio);
          matched = true;
        }
      });
      return matched;
    } else {
      const next =
        el.type === "date" || el.type === "month"
          ? JobHunter.toDateInputValue(value, el.type)
          : String(value);
      const proto =
        tag === "TEXTAREA"
          ? root.HTMLTextAreaElement && HTMLTextAreaElement.prototype
          : root.HTMLInputElement && HTMLInputElement.prototype;
      const descriptor = proto && Object.getOwnPropertyDescriptor(proto, "value");
      if (descriptor && descriptor.set) descriptor.set.call(el, next);
      else el.value = next;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    markFilled(el);
    return true;
  }

  function currentValue(el) {
    if (JobHunter.isYesNoGroup(el)) {
      const pressed = el.querySelector("button[aria-pressed='true']");
      if (pressed) {
        return String(
          pressed.getAttribute("data-option") || pressed.textContent || ""
        ).trim();
      }
      const box = el.querySelector("input[type='checkbox']");
      if (box && box.checked) return "yes";
      return "";
    }
    if (el.type === "radio") {
      const selected = radioGroup(el).filter(function (radio) {
        return radio.checked;
      })[0];
      if (!selected) return "";
      return JobHunter.optionLabel(selected) || selected.value || "yes";
    }
    if (el.type === "checkbox") {
      return el.checked ? el.value || "yes" : "";
    }
    return String(el.value || "").trim();
  }

  JobHunter.writeField = setNativeValue;
  JobHunter.readField = currentValue;

  function classify(el, state) {
    const signals = JobHunter.fieldLabel(el);
    const section = JobHunter.sectionKind(sectionText(el));
    const experienceKey = JobHunter.matchAlias(
      signals,
      JobHunter.EXPERIENCE_ALIASES
    );
    const educationKey = JobHunter.matchAlias(
      signals,
      JobHunter.EDUCATION_ALIASES
    );
    const contactKey = JobHunter.matchAlias(signals, JobHunter.CONTACT_ALIASES);
    const linkKey = JobHunter.matchAlias(signals, JobHunter.LINK_ALIASES);

    if (section === "education" && educationKey) {
      return { group: "education", key: educationKey };
    }
    if (section === "experience" && experienceKey) {
      return { group: "experience", key: experienceKey };
    }
    const primary = JobHunter.normalizeText(signals[0] || "");
    const shortPrimary = Boolean(primary) && primary.split(" ").length <= 5;
    if (educationKey === "school" && shortPrimary) {
      return { group: "education", key: "school" };
    }
    if (experienceKey === "company" && shortPrimary) {
      return { group: "experience", key: "company" };
    }
    if (state.mode === "education" && educationKey && !contactKey && !linkKey) {
      return { group: "education", key: educationKey };
    }
    if (state.mode === "experience" && experienceKey && !contactKey && !linkKey) {
      return { group: "experience", key: experienceKey };
    }
    if (contactKey) return { group: "contact", key: contactKey };
    if (linkKey) return { group: "link", key: linkKey };
    if (educationKey && state.mode === "education") {
      return { group: "education", key: educationKey };
    }
    if (experienceKey === "role" && state.mode !== "education") {
      const label = JobHunter.normalizeText(signals[0] || "");
      if (label.split(" ").length <= 4) {
        return { group: "experience", key: "role" };
      }
    }
    if (state.mode === "experience" && experienceKey) {
      return { group: "experience", key: experienceKey };
    }
    return { group: "unknown", key: null };
  }

  function nextIndex(state, group, key) {
    if (group === "experience") {
      if (state.experienceSeen[key]) {
        state.experienceIndex += 1;
        state.experienceSeen = {};
      }
      state.experienceSeen[key] = true;
      state.experienceStarted = true;
      state.mode = "experience";
      return state.experienceIndex;
    }
    if (group === "education") {
      if (state.educationSeen[key]) {
        state.educationIndex += 1;
        state.educationSeen = {};
      }
      state.educationSeen[key] = true;
      state.educationStarted = true;
      state.mode = "education";
      return state.educationIndex;
    }
    return 0;
  }

  function valueForMatch(profile, match, index) {
    if (match.group === "contact" || match.group === "link") {
      return JobHunter.profileValue(profile, match.key);
    }
    if (match.group === "experience") {
      if (match.key === "role" && index === 0 && !profile.experience.length) {
        return JobHunter.profileValue(profile, "role");
      }
      const entry = profile.experience[index];
      return entry ? String(entry[match.key] || "") : "";
    }
    if (match.group === "education") {
      const entry = profile.education[index];
      if (!entry) return "";
      if (match.key === "summary") return String(entry.summary || "");
      return String(entry[match.key] || "");
    }
    return "";
  }

  function saveValueForMatch(profile, match, index, value) {
    if (match.group === "contact" || match.group === "link") {
      profile[match.key] = value;
      return;
    }
    if (match.group === "experience") {
      while (profile.experience.length <= index) {
        profile.experience.push(JobHunter.emptyExperience());
      }
      profile.experience[index][match.key] = value;
      return;
    }
    if (match.group === "education") {
      while (profile.education.length <= index) {
        profile.education.push(JobHunter.emptyEducation());
      }
      const key = match.key === "description" ? "summary" : match.key;
      profile.education[index][key] = value;
    }
  }

  JobHunter.scanForm = function scanForm(doc, profile) {
    const normalized = JobHunter.normalizeProfile(profile);
    const fields = collectFields(doc);
    const state = {
      mode: "contact",
      experienceIndex: 0,
      educationIndex: 0,
      experienceStarted: false,
      educationStarted: false,
      experienceSeen: {},
      educationSeen: {},
    };
    const occurrences = {};
    const filled = [];
    const unmatched = [];

    fields.forEach(function (el) {
      const match = classify(el, state);
      const index =
        match.group === "experience" || match.group === "education"
          ? nextIndex(state, match.group, match.key)
          : 0;
      const label = JobHunter.humanLabel(el);
      const occurrenceName = JobHunter.normalizeText(label) || "untitled field";
      occurrences[occurrenceName] = (occurrences[occurrenceName] || 0) + 1;
      const occurrence = occurrences[occurrenceName];
      const extraKey = JobHunter.answerKey(label, occurrence);

      let value = "";
      if (match.key) value = valueForMatch(normalized, match, index);
      if (!value && normalized.answers[extraKey]) {
        value = String(normalized.answers[extraKey]);
      }
      if (!value && occurrence === 1 && normalized.answers[occurrenceName]) {
        value = String(normalized.answers[occurrenceName]);
      }

      const item = {
        element: el,
        label: label,
        match: match,
        index: index,
        extraKey: extraKey,
        occurrence: occurrence,
      };

      if (value) {
        const wrote = setNativeValue(el, value);
        if (wrote) filled.push(item);
        else unmatched.push(item);
      } else if (!currentValue(el)) {
        unmatched.push(item);
      }
    });

    return { filled: filled, unmatched: unmatched, profile: normalized };
  };

  JobHunter.applyAnswers = function applyAnswers(profile, answers) {
    const next = JobHunter.normalizeProfile(profile);
    (answers || []).forEach(function (answer) {
      const value = String(answer.value || "").trim();
      if (!value) return;
      if (answer.match && answer.match.key) {
        saveValueForMatch(next, answer.match, answer.index || 0, value);
      }
      next.answers[answer.extraKey] = value;
    });
    return JobHunter.normalizeProfile(next);
  };

  JobHunter.fillPage = function fillPage(doc, profile) {
    return JobHunter.scanForm(doc, profile);
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
