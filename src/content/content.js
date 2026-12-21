(function () {
  const JobHunter = globalThis.JobHunter;

  function removePanel() {
    const existing = document.getElementById("jobhunter-panel");
    if (existing) existing.remove();
  }

  function showStatus(message) {
    removePanel();
    const panel = document.createElement("div");
    panel.id = "jobhunter-panel";
    panel.innerHTML =
      "<header><strong>jobHunter</strong><button class='jobhunter-close' type='button' aria-label='Close'>×</button></header>" +
      "<div class='jobhunter-body'><p></p></div>";
    panel.querySelector("p").textContent = message;
    panel.querySelector(".jobhunter-close").addEventListener("click", removePanel);
    document.documentElement.appendChild(panel);
  }

  function showQuestions(unmatched, profile) {
    removePanel();
    if (!unmatched.length) {
      showStatus("Filled every field this profile could match. Review the form, then submit it yourself.");
      return;
    }

    const panel = document.createElement("div");
    panel.id = "jobhunter-panel";
    const fieldsHtml = unmatched
      .map(function (item, i) {
        const safeLabel = escapeHtml(item.label);
        return (
          "<label>" +
          safeLabel +
          "<input data-index='" +
          i +
          "' type='text' /></label>"
        );
      })
      .join("");

    panel.innerHTML =
      "<header><strong>jobHunter</strong><button class='jobhunter-close' type='button' aria-label='Close'>×</button></header>" +
      "<div class='jobhunter-body'>" +
      "<p>These fields are not in your profile yet. Answer once and jobHunter will reuse them next time. The form is never submitted.</p>" +
      fieldsHtml +
      "<div class='jobhunter-actions'>" +
      "<button class='jobhunter-primary' type='button' data-save>Save answers</button>" +
      "<button class='jobhunter-secondary' type='button' data-skip>Skip</button>" +
      "</div></div>";

    panel.querySelector(".jobhunter-close").addEventListener("click", removePanel);
    panel.querySelector("[data-skip]").addEventListener("click", removePanel);
    panel.querySelector("[data-save]").addEventListener("click", function () {
      const answers = [];
      unmatched.forEach(function (item, i) {
        const input = panel.querySelector("input[data-index='" + i + "']");
        const value = input ? input.value.trim() : "";
        if (!value) return;
        answers.push({
          value: value,
          match: item.match,
          index: item.index,
          extraKey: item.extraKey,
        });
        JobHunterFillSafe(item.element, value);
      });
      const next = JobHunter.applyAnswers(profile, answers);
      JobHunter.saveProfile(next).then(function () {
        showStatus("Saved. Those answers will be reused next time. Review the form, then submit it yourself.");
      });
    });
    document.documentElement.appendChild(panel);
  }

  function JobHunterFillSafe(el, value) {
    if (!el) return;
    if (el.tagName === "SELECT") {
      const wanted = JobHunter.normalizeText(value);
      Array.prototype.forEach.call(el.options, function (option) {
        if (
          JobHunter.normalizeText(option.textContent) === wanted ||
          JobHunter.normalizeText(option.value) === wanted
        ) {
          el.value = option.value;
        }
      });
    } else if (el.type === "checkbox") {
      el.checked = /^(yes|true|1|y|on|checked)$/i.test(value);
    } else if (el.type === "radio") {
      const wanted = JobHunter.normalizeText(value);
      if (
        JobHunter.normalizeText(el.value) === wanted ||
        JobHunter.normalizeText(JobHunter.humanLabel(el)) === wanted
      ) {
        el.checked = true;
      }
    } else {
      el.value =
        el.type === "date" || el.type === "month"
          ? JobHunter.toDateInputValue(value, el.type)
          : value;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.classList.add("jobhunter-filled");
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function runFill() {
    return JobHunter.loadProfile().then(function (profile) {
      const result = JobHunter.fillPage(document, profile);
      showQuestions(result.unmatched, result.profile);
      return {
        filled: result.filled.length,
        unmatched: result.unmatched.length,
      };
    });
  }

  chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
    if (!message || message.type !== "JOBHUNTER_FILL") return;
    runFill()
      .then(function (result) {
        sendResponse({ ok: true, result: result });
      })
      .catch(function (error) {
        sendResponse({ ok: false, error: String(error) });
      });
    return true;
  });

  globalThis.JobHunterRunFill = runFill;
})();
