// File: js/core/api.js
// Loads built-in Metro Cebu jobs and merges shared jobs from CloudJobs / localStorage

(() => {
  const DEFAULT_JOBS = [
    {
      id: "job-101",
      title: "Part-Time Barista (Class-Friendly Shifts)",
      company: "Lahug Brew & Co.",
      locationName: "Cebu IT Park, Lahug",
      lat: 10.3308,
      lng: 123.9063,
      verified: true,
      salaryMin: 85,
      salaryMax: 110,
      minAge: 18,
      setup: "onsite",
      type: "part-time",
      studentFriendly: true,
      description: "Flexible morning or evening shifts around college class schedules near Cebu IT Park.",
      requirements: ["At least 18 years old", "Willing to work part-time shifts", "Friendly customer service"],
      perks: ["Free shift drink", "Flexible school hours", "Tip share"],
      postedAt: "2026-12-01"
    },
    {
      id: "job-102",
      title: "Junior Web & UI Support Intern (OJT)",
      company: "Cebu Digital Works",
      locationName: "Cebu Business Park (Ayala)",
      lat: 10.3181,
      lng: 123.9056,
      verified: true,
      salaryMin: 350,
      salaryMax: 500,
      minAge: 18,
      setup: "hybrid",
      type: "part-time",
      studentFriendly: true,
      description: "Assist front-end developers with HTML, CSS, JavaScript UI components, and QA testing.",
      requirements: ["BSIT / Computer Science or related student", "Basic HTML, CSS, and JS knowledge", "Detail-oriented"],
      perks: ["OJT allowance", "Hybrid schedule", "Mentorship"],
      postedAt: "2026-12-02"
    },
    {
      id: "job-103",
      title: "Service Crew — Evening & Weekend",
      company: "Mactan Bites Hub",
      locationName: "Mactan Newtown, Lapu-Lapu",
      lat: 10.3089,
      lng: 124.0016,
      verified: true,
      salaryMin: 80,
      salaryMax: 105,
      minAge: 18,
      setup: "onsite",
      type: "part-time",
      studentFriendly: true,
      description: "Great for students in Lapu-Lapu looking for after-class or weekend shifts.",
      requirements: ["18+ years old", "Can work evenings or weekends", "Team player"],
      perks: ["Meal subsidy", "Near public transpo", "Weekly pay"],
      postedAt: "2026-12-02"
    },
    {
      id: "job-104",
      title: "Data Entry & Inventory Assistant",
      company: "Mandaue Supply Group",
      locationName: "Mandaue City Centro",
      lat: 10.3333,
      lng: 123.9333,
      verified: true,
      salaryMin: 450,
      salaryMax: 600,
      minAge: 18,
      setup: "onsite",
      type: "full-time",
      studentFriendly: true,
      description: "Encode daily inventory logs, coordinate deliveries, and maintain digital records.",
      requirements: ["Basic spreadsheet / computer skills", "Accurate typing", "Reliable attendance"],
      perks: ["Gov't benefits", "Overtime pay", "Air-conditioned office"],
      postedAt: "2026-12-03"
    },
    {
      id: "job-105",
      title: "Remote Social Media & Canva Assistant",
      company: "Visayas Creative Studio",
      locationName: "MEPZ 1, Lapu-Lapu",
      lat: 10.3236,
      lng: 123.9794,
      verified: true,
      salaryMin: 100,
      salaryMax: 150,
      minAge: 17,
      setup: "remote",
      type: "part-time",
      studentFriendly: true,
      description: "Create promotional graphics, schedule posts, and organize client folders remotely.",
      requirements: ["Familiar with Canva or basic design tools", "Stable internet connection", "Self-motivated"],
      perks: ["100% remote", "Flexible hours", "Portfolio building"],
      postedAt: "2026-12-04"
    }
  ];

  function getLocalCustomJobs() {
    if (window.SavedStorage && typeof SavedStorage.loadCustomJobs === "function") {
      return SavedStorage.loadCustomJobs();
    }
    try {
      const list = JSON.parse(localStorage.getItem("jobfinder_custom_jobs") || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function mergeAll(customJobs) {
    const map = new Map();
    [...(Array.isArray(customJobs) ? customJobs : []), ...DEFAULT_JOBS].forEach((job) => {
      if (job && job.id !== undefined && job.id !== null) {
        map.set(String(job.id), job);
      }
    });
    return Array.from(map.values());
  }

  async function fetchJobs() {
    const customJobs =
      window.CloudJobs && typeof CloudJobs.fetchAll === "function"
        ? await CloudJobs.fetchAll()
        : getLocalCustomJobs();
    return mergeAll(customJobs);
  }

  function getJobsSync() {
    return mergeAll(getLocalCustomJobs());
  }

  const apiObj = {
    getJobs: fetchJobs,
    getAllJobs: fetchJobs,
    fetchJobs,
    getJobsSync,
    DEFAULT_JOBS
  };

  window.JobAPI = apiObj;
  window.API = apiObj;
  window.JobsAPI = apiObj;
})();
