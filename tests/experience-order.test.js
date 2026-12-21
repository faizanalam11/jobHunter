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

function jobBlock(n) {
  return (
    "<h3>Work Experience " +
    n +
    "</h3>" +
    "<label>Job Title <input id='title-" +
    n +
    "' /></label>" +
    "<label>Company <input id='company-" +
    n +
    "' /></label>" +
    "<label>Location <input id='location-" +
    n +
    "' /></label>" +
    "<label>I currently work here <input id='current-" +
    n +
    "' type='checkbox' /></label>" +
    "<label>From <input id='from-" +
    n +
    "' /></label>" +
    "<label>To <input id='to-" +
    n +
    "' /></label>" +
    "<label>Role Description <textarea id='description-" +
    n +
    "'></textarea></label>"
  );
}

const html =
  "<!doctype html><html><body><h2>Work Experience</h2>" +
  jobBlock(1) +
  jobBlock(2) +
  "</body></html>";

const dom = loadForm(html);
const JobHunter = dom.window.JobHunter;
const profile = JobHunter.fakeSampleProfile();
profile.experience[0].description = "Built the first sample service.";
profile.experience[1].description = "";

const result = JobHunter.fillPage(dom.window.document, profile);

function value(id) {
  return dom.window.document.getElementById(id).value;
}

assert.strictEqual(value("title-1"), "Software Engineer");
assert.strictEqual(value("company-1"), "Northwind Labs");
assert.strictEqual(value("description-1"), "Built the first sample service.");
assert.strictEqual(value("title-2"), "Junior Developer");
assert.strictEqual(value("company-2"), "Contoso Retail");
assert.strictEqual(value("description-2"), "");

assert.ok(
  result.unmatched.some(function (item) {
    return (
      item.match.group === "experience" &&
      item.match.key === "description" &&
      item.index === 1
    );
  }),
  "blank role description on the second job should be asked"
);
assert.ok(
  !result.unmatched.some(function (item) {
    return item.element && item.element.id === "description-1";
  }),
  "filled role description should not be asked"
);

console.log("experience order tests passed");
