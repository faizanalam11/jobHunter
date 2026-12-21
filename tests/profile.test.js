const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = { chrome: null };
const context = { globalThis: root, console };
vm.createContext(context);

[
  "src/shared/defaults.js",
  "src/shared/aliases.js",
  "src/shared/profile.js",
].forEach(function (file) {
  const code = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  vm.runInContext(code, context);
});

const JobHunter = context.globalThis.JobHunter;

function test(name, fn) {
  fn();
  console.log("ok - " + name);
}

test("sorts experience newest first", function () {
  const sorted = JobHunter.sortNewestFirst([
    { company: "Old", startDate: "2020-01" },
    { company: "New", startDate: "2023-04" },
    { company: "Mid", startDate: "2021-06" },
  ]);
  assert.strictEqual(
    sorted
      .map(function (entry) {
        return entry.company;
      })
      .join(","),
    "New,Mid,Old"
  );
});

test("maps role aliases", function () {
  assert.strictEqual(
    JobHunter.matchAlias(["Job title"], JobHunter.EXPERIENCE_ALIASES),
    "role"
  );
  assert.strictEqual(
    JobHunter.matchAlias(["Position"], JobHunter.EXPERIENCE_ALIASES),
    "role"
  );
});

test("maps school aliases", function () {
  assert.strictEqual(
    JobHunter.matchAlias(["University"], JobHunter.EDUCATION_ALIASES),
    "school"
  );
  assert.strictEqual(
    JobHunter.matchAlias(["College"], JobHunter.EDUCATION_ALIASES),
    "school"
  );
});

test("maps description aliases", function () {
  assert.strictEqual(
    JobHunter.matchAlias(["Responsibilities"], JobHunter.EXPERIENCE_ALIASES),
    "description"
  );
  assert.strictEqual(
    JobHunter.matchAlias(["Summary"], JobHunter.EXPERIENCE_ALIASES),
    "description"
  );
});

test("does not treat long questions as profile fields", function () {
  assert.strictEqual(
    JobHunter.matchAlias(
      ["Are you authorized to work in this country?"],
      JobHunter.CONTACT_ALIASES
    ),
    null
  );
  assert.strictEqual(
    JobHunter.matchAlias(
      ["Why are you interested in this role?"],
      JobHunter.EXPERIENCE_ALIASES
    ),
    null
  );
});

test("does not treat company name as applicant name", function () {
  assert.strictEqual(
    JobHunter.matchAlias(["Company name"], JobHunter.EXPERIENCE_ALIASES),
    "company"
  );
  assert.strictEqual(
    JobHunter.matchAlias(["Full name"], JobHunter.CONTACT_ALIASES),
    "name"
  );
});

test("normalizes empty profile and fake sample", function () {
  const empty = JobHunter.normalizeProfile(null);
  assert.strictEqual(empty.email, "");
  assert.strictEqual(empty.experience.length, 0);
  const fake = JobHunter.normalizeProfile(JobHunter.fakeSampleProfile());
  assert.strictEqual(fake.experience[0].company, "Northwind Labs");
  assert.strictEqual(fake.education[0].school, "Example State University");
  assert.ok(!/faizan/i.test(JSON.stringify(fake)));
});

test("builds reusable answer keys", function () {
  assert.strictEqual(JobHunter.answerKey("Notice period", 1), "notice period");
  assert.strictEqual(JobHunter.answerKey("Company", 2), "company#2");
});

console.log("all profile tests passed");
