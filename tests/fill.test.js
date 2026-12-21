const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const { JSDOM } = require("jsdom");

const html = fs.readFileSync(
  path.join(__dirname, "..", "sample", "application.html"),
  "utf8"
);
const dom = new JSDOM(html, {
  url: "https://example.com/sample",
  runScripts: "outside-only",
});
const { window } = dom;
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

const JobHunter = window.JobHunter;
const profile = JobHunter.fakeSampleProfile();
const result = JobHunter.fillPage(window.document, profile);

function value(name) {
  const el = window.document.querySelector("[name='" + name + "']");
  return el ? el.value : null;
}

assert.strictEqual(value("full_name"), "Alex Example");
assert.strictEqual(value("email"), "alex.example@example.com");
assert.strictEqual(value("mobile"), "+1 555 0100");
assert.strictEqual(value("job_company_1"), "Northwind Labs");
assert.strictEqual(value("job_title_1"), "Software Engineer");
assert.strictEqual(value("job_company_2"), "Contoso Retail");
assert.strictEqual(value("job_position_2"), "Junior Developer");
assert.strictEqual(value("school_1"), "Example State University");
assert.strictEqual(value("school_2"), "Sample Community College");
assert.strictEqual(value("work_authorization"), "");
assert.strictEqual(value("notice_period"), "");
assert.strictEqual(value("interest"), "");
assert.ok(result.unmatched.length >= 3);

const unmatchedLabels = result.unmatched.map(function (item) {
  return item.label;
});
assert.ok(
  unmatchedLabels.some(function (label) {
    return /authorized to work/i.test(label);
  })
);
assert.ok(
  unmatchedLabels.some(function (label) {
    return /interested in this role/i.test(label);
  })
);

const answered = JobHunter.applyAnswers(profile, [
  {
    value: "Yes",
    match: { group: "unknown", key: null },
    index: 0,
    extraKey: "are you authorized to work in this country",
  },
]);
window.document.querySelector("[name='full_name']").value = "";
window.document.querySelector("[name='work_authorization']").value = "";
const second = JobHunter.fillPage(window.document, answered);
assert.strictEqual(value("work_authorization"), "Yes");
assert.ok(
  !second.unmatched.some(function (item) {
    return /authorized to work/i.test(item.label);
  })
);

const blankDescription = JobHunter.fakeSampleProfile();
blankDescription.experience[0].description = "";
window.document.querySelector("[name='job_duties_1']").value = "";
const blankResult = JobHunter.fillPage(window.document, blankDescription);
assert.strictEqual(value("job_duties_1"), "");
assert.ok(
  blankResult.unmatched.some(function (item) {
    return (
      item.match.group === "experience" &&
      item.match.key === "description" &&
      item.index === 0
    );
  }),
  "blank description on an existing job should be asked"
);

window.document.querySelector("[name='job_duties_1']").value =
  "Already typed by the user";
const kept = JobHunter.fillPage(window.document, blankDescription);
assert.strictEqual(value("job_duties_1"), "Already typed by the user");
assert.ok(
  !kept.unmatched.some(function (item) {
    return item.element && item.element.name === "job_duties_1";
  }),
  "already-filled form fields should be left alone"
);

const form = window.document.getElementById("application-form");
let submitted = false;
form.addEventListener("submit", function () {
  submitted = true;
});
assert.strictEqual(submitted, false);

console.log("filled", result.filled.length, "unmatched", result.unmatched.length);
console.log("all fill tests passed");
