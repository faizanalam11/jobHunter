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

  JobHunter.fieldLabel = function fieldLabel(el) {
    const bits = [];
    if (el.id && root.document) {
      const forLabel = root.document.querySelector(
        'label[for="' + cssEscape(el.id) + '"]'
      );
      if (forLabel) bits.push(cleanLabel(labelTextWithoutControls(forLabel)));
    }
    const parentLabel = el.closest ? el.closest("label") : null;
    if (parentLabel) bits.push(cleanLabel(labelTextWithoutControls(parentLabel)));
    if (el.getAttribute("aria-label")) bits.push(el.getAttribute("aria-label"));
    if (el.getAttribute("placeholder")) bits.push(el.getAttribute("placeholder"));
    if (el.name) bits.push(el.name);
    if (el.id) bits.push(el.id);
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

  function collectFields(doc) {
    return Array.prototype.slice
      .call(doc.querySelectorAll("input, textarea, select"))
      .filter(JobHunter.isFillableField);
  }

  function setNativeValue(el, value) {
    const tag = el.tagName;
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
      const option = JobHunter.normalizeText(el.value);
      const label = JobHunter.normalizeText(JobHunter.humanLabel(el));
      if (option === wanted || label === wanted) {
        el.checked = true;
      } else {
        return false;
      }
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
    el.classList.add("jobhunter-filled");
    return true;
  }

  function currentValue(el) {
    if (el.type === "checkbox" || el.type === "radio") {
      return el.checked ? el.value || "yes" : "";
    }
    return String(el.value || "").trim();
  }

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
    if (educationKey === "school") {
      return { group: "education", key: "school" };
    }
    if (experienceKey === "company") {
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
      if (key === "company") {
        if (state.experienceStarted) state.experienceIndex += 1;
        state.experienceStarted = true;
      } else if (!state.experienceStarted) {
        state.experienceStarted = true;
      }
      state.mode = "experience";
      return state.experienceIndex;
    }
    if (group === "education") {
      if (key === "school") {
        if (state.educationStarted) state.educationIndex += 1;
        state.educationStarted = true;
      } else if (!state.educationStarted) {
        state.educationStarted = true;
      }
      state.mode = "education";
      return state.educationIndex;
    }
    return 0;
  }

  function shouldAsk(profile, match, index) {
    if (!match.key) return true;
    if (match.group === "experience") {
      return !profile.experience[index];
    }
    if (match.group === "education") {
      return !profile.education[index];
    }
    return true;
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
      } else if (!currentValue(el) && shouldAsk(normalized, match, index)) {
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
