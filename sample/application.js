(function () {
  const JobHunter = globalThis.JobHunter;
  const form = document.getElementById("application-form");
  const statusEl = document.getElementById("submit-status");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    statusEl.textContent =
      "The sample form was submitted. jobHunter should never do this; only you should click Submit.";
  });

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

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fillControl(el, value) {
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

  function showQuestions(unmatched, profile) {
    removePanel();
    if (!unmatched.length) {
      showStatus(
        "Filled every field this profile could match. Review the form, then submit it yourself."
      );
      return;
    }
    const panel = document.createElement("div");
    panel.id = "jobhunter-panel";
    panel.innerHTML =
      "<header><strong>jobHunter</strong><button class='jobhunter-close' type='button' aria-label='Close'>×</button></header>" +
      "<div class='jobhunter-body'><p>These fields are not in your profile yet. Answer once and jobHunter will reuse them next time. The form is never submitted.</p>" +
      unmatched
        .map(function (item, i) {
          return (
            "<label>" +
            escapeHtml(item.label) +
            "<input data-index='" +
            i +
            "' type='text' /></label>"
          );
        })
        .join("") +
      "<div class='jobhunter-actions'><button class='jobhunter-primary' type='button' data-save>Save answers</button><button class='jobhunter-secondary' type='button' data-skip>Skip</button></div></div>";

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
        fillControl(item.element, value);
      });
      JobHunter.saveProfile(JobHunter.applyAnswers(profile, answers)).then(
        function () {
          showStatus(
            "Saved. Those answers will be reused next time. Review the form, then submit it yourself."
          );
        }
      );
    });
    document.documentElement.appendChild(panel);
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

  if (globalThis.chrome && chrome.runtime && chrome.runtime.onMessage) {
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
  }
})();
