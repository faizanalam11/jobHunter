(function (root) {
  const JobHunter = (root.JobHunter = root.JobHunter || {});

  JobHunter.STORAGE_KEY = "jobHunterProfile";

  JobHunter.emptyExperience = function emptyExperience() {
    return {
      company: "",
      role: "",
      startDate: "",
      endDate: "",
      description: "",
    };
  };

  JobHunter.emptyEducation = function emptyEducation() {
    return {
      school: "",
      degree: "",
      field: "",
      startDate: "",
      endDate: "",
      summary: "",
    };
  };

  JobHunter.emptyProfile = function emptyProfile() {
    return {
      name: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      portfolio: "",
      linkedin: "",
      github: "",
      website: "",
      experience: [],
      education: [],
      answers: {},
    };
  };

  // Clearly fake data for trying the sample form. Not a real person.
  JobHunter.fakeSampleProfile = function fakeSampleProfile() {
    return {
      name: "Alex Example",
      firstName: "Alex",
      lastName: "Example",
      email: "alex.example@example.com",
      phone: "+1 555 0100",
      address: "100 Sample Street",
      city: "Example City",
      state: "EX",
      postalCode: "00000",
      country: "Exampleland",
      portfolio: "https://example.com/alex/portfolio",
      linkedin: "https://www.linkedin.com/in/alex-example",
      github: "https://github.com/alex-example",
      website: "https://example.com/alex",
      experience: [
        {
          company: "Northwind Labs",
          role: "Software Engineer",
          startDate: "2023-04",
          endDate: "",
          description:
            "Built internal tools and maintained the customer dashboard.",
        },
        {
          company: "Contoso Retail",
          role: "Junior Developer",
          startDate: "2021-06",
          endDate: "2023-03",
          description: "Maintained checkout pages and fixed storefront bugs.",
        },
      ],
      education: [
        {
          school: "Example State University",
          degree: "B.S.",
          field: "Computer Science",
          startDate: "2017-08",
          endDate: "2021-05",
          summary: "Coursework in algorithms, databases, and web development.",
        },
        {
          school: "Sample Community College",
          degree: "A.S.",
          field: "Information Technology",
          startDate: "2015-08",
          endDate: "2017-05",
          summary: "Introductory programming and networking courses.",
        },
      ],
      answers: {},
    };
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
