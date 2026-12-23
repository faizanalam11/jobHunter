const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { JSDOM } = require("jsdom");

function loadForm(html) {
  const dom = new JSDOM(html, {
    url: "https://example.com/apply",
    runScripts: "outside-only",
  });
  const context = dom.getInternalVMContext();
  [
    "src/shared/defaults.js",
    "src/shared/aliases.js",
    "src/shared/profile.js",
    "src/shared/fill.js",
  ].forEach(function (file) {
    const code = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    vm.runInContext(code, context);
  });
  return dom;
}

const html = `<!doctype html><html><body>
  <form>
    <label for="name">Name</label>
    <input id="name" name="_systemfield_name" />
    <label for="email">Email</label>
    <input id="email" name="_systemfield_email" type="email" />
    <label for="linkedin">LinkedIn Profile</label>
    <input id="linkedin" name="linkedin" />
    <div>
      <label for="india">Are you currently based in India?</label>
      <div role="group">
        <button type="button" data-option="yes" aria-pressed="false">Yes</button>
        <button type="button" data-option="no" aria-pressed="false">No</button>
        <input type="checkbox" name="india" style="display:none" />
      </div>
    </div>
    <fieldset>
      <label for="degree-when">When did you complete, or when will you complete, your most recent university degree?</label>
      <div>
        <input type="radio" id="degree-0" name="degree-when" />
        <label for="degree-0">Before October 2024</label>
      </div>
      <div>
        <input type="radio" id="degree-1" name="degree-when" />
        <label for="degree-1">Between October 2024 and today</label>
      </div>
    </fieldset>
    <label for="cgpa">What is your final bachelor CGPA?</label>
    <input id="cgpa" name="cgpa" type="number" />
    <label for="startup">Please provide the role, company name and short description of impact in each startup experience.</label>
    <textarea id="startup" name="startup"></textarea>
    <label for="company">Company</label>
    <input id="company" name="company" />
  </form>
</body></html>`;

const dom = loadForm(html);
const JobHunter = dom.window.JobHunter;
const profile = JobHunter.fakeSampleProfile();
const result = JobHunter.fillPage(dom.window.document, profile);

function value(id) {
  const el = dom.window.document.getElementById(id);
  return el ? el.value : null;
}

assert.strictEqual(value("name"), "Alex Example");
assert.strictEqual(value("email"), "alex.example@example.com");
assert.strictEqual(value("linkedin"), "https://www.linkedin.com/in/alex-example");
assert.strictEqual(value("company"), "Northwind Labs");
assert.strictEqual(
  value("startup"),
  "",
  "a long question that mentions company name should stay empty"
);

const unmatchedLabels = result.unmatched.map(function (item) {
  return item.label;
});
assert.ok(
  unmatchedLabels.indexOf("Are you currently based in India?") !== -1,
  "yes/no question should be asked"
);
assert.ok(
  unmatchedLabels.indexOf(
    "When did you complete, or when will you complete, your most recent university degree?"
  ) !== -1,
  "radio group should be asked as the question"
);
assert.ok(
  unmatchedLabels.indexOf("Before October 2024") === -1,
  "radio option labels should not be asked as separate questions"
);
assert.ok(
  unmatchedLabels.some(function (label) {
    return /company name and short description/i.test(label);
  }),
  "startup experience question should be asked"
);
assert.ok(
  unmatchedLabels.some(function (label) {
    return /CGPA/i.test(label);
  })
);

const answered = JobHunter.applyAnswers(profile, [
  {
    value: "Yes",
    match: { group: "unknown", key: null },
    index: 0,
    extraKey: "are you currently based in india",
  },
  {
    value: "Before October 2024",
    match: { group: "unknown", key: null },
    index: 0,
    extraKey:
      "when did you complete or when will you complete your most recent university degree",
  },
]);

dom.window.document.querySelector("[data-option='yes']").setAttribute(
  "aria-pressed",
  "false"
);
dom.window.document.getElementById("degree-0").checked = false;
const second = JobHunter.fillPage(dom.window.document, answered);
assert.strictEqual(
  dom.window.document.querySelector("[data-option='yes']").getAttribute(
    "aria-pressed"
  ),
  "true"
);
assert.strictEqual(dom.window.document.getElementById("degree-0").checked, true);
assert.ok(
  !second.unmatched.some(function (item) {
    return /based in India/i.test(item.label);
  })
);

console.log("ashby-like tests passed");
