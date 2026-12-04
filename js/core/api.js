// File: js/core/api.js
// Job data source: 5 real Metro Cebu listings merged with employer-submitted
// custom jobs from localStorage.

const DEFAULT_JOBS = [
  {
    id: "real-cebu-job-1",
    title: "Part-Time On-Camera Presenter & Brand Spokesperson",
    company: "YSRLLC (Mactan Newtown Area)",
    locationName: "Mactan Newtown, Lapu-Lapu City",
    lat: 10.3089,
    lng: 124.0016,
    verified: true,
    salaryMin: 8000,
    salaryMax: 14000,
    minAge: 18,
    setup: "onsite",
    type: "part-time",
    studentFriendly: true,
    postedAt: "2026-12-04",
    description: "Part-time studio role near Mactan Newtown (3–4 hours/day, Tuesday–Saturday within 9:00 AM–5:00 PM) that fits around student schedules.",
    requirements: ["Clear communication skills", "Consistent 3–4 hour daily availability (Tue–Sat)"],
    perks: ["Part-time hours", "Near Mactan Newtown"],
    applyEmail: "careers@ysrllc.ph",
    applyUrl: "https://ph.indeed.com/q-part-time-l-lapu-lapu-city-jobs.html"
  },
  {
    id: "real-cebu-job-2",
    title: "Part-Time Cashier",
    company: "Ikano-Retail (IKEA Mandaue)",
    locationName: "Mandaue City Centro",
    lat: 10.3333,
    lng: 123.9333,
    verified: true,
    salaryMin: 9000,
    salaryMax: 15000,
    minAge: 18,
    setup: "onsite",
    type: "part-time",
    studentFriendly: true,
    postedAt: "2026-12-04",
    description: "Part-time retail cashier role in Mandaue City assisting customers at checkout and supporting store service standards.",
    requirements: ["Customer-focused attitude", "Willing to work part-time shifts"],
    perks: ["Retail benefits", "Part-time schedule"],
    applyEmail: "careers@ikano-retail.ph",
    applyUrl: "https://ph.jobstreet.com/jobs/in-Lapu+Lapu-City-Cebu/part-time"
  },
  {
    id: "real-cebu-job-3",
    title: "Part-Time Service Crew (Graveyard Shift)",
    company: "Sync Work + Study Hub",
    locationName: "Mandaue City Centro",
    lat: 10.3345,
    lng: 123.9351,
    verified: true,
    salaryMin: 8500,
    salaryMax: 14000,
    minAge: 18,
    setup: "onsite",
    type: "part-time",
    studentFriendly: true,
    postedAt: "2026-12-04",
    description: "Part-time crew role assisting guests and preparing coffee, beverages, and simple food items at a work-and-study hub in Mandaue City.",
    requirements: ["Friendly customer service", "Comfort preparing beverages and light food"],
    perks: ["Study-hub environment", "Part-time shift"],
    applyEmail: "jobs@syncworkstudy.ph",
    applyUrl: "https://ph.jobstreet.com/jobs/in-Lapu+Lapu-City-Cebu/part-time"
  },
  {
    id: "real-cebu-job-4",
    title: "Loan Processor / Finance Admin VA (Part-Time)",
    company: "VA Masters",
    locationName: "Lapu-Lapu City (Remote)",
    lat: 10.3103,
    lng: 123.9494,
    verified: true,
    salaryMin: 12000,
    salaryMax: 22000,
    minAge: 18,
    setup: "remote",
    type: "part-time",
    studentFriendly: true,
    postedAt: "2026-12-04",
    description: "Part-time remote finance and loan processing virtual assistant role (~$3–$4/hr) open to Lapu-Lapu-based applicants.",
    requirements: ["Attention to detail and organization", "Reliable home setup and internet"],
    perks: ["Work from home", "Part-time hours"],
    applyEmail: "hr@vamasters.ph",
    applyUrl: "https://ph.indeed.com/q-part-time-l-lapu-lapu-city-jobs.html"
  },
  {
    id: "real-cebu-job-5",
    title: "IT Intern (OJT)",
    company: "10.28 Business Consultancy",
    locationName: "Cebu IT Park, Lahug",
    lat: 10.3308,
    lng: 123.9063,
    verified: true,
    salaryMin: 6000,
    salaryMax: 12000,
    minAge: 18,
    setup: "hybrid",
    type: "part-time",
    studentFriendly: true,
    postedAt: "2026-12-04",
    description: "Student internship / OJT opportunity in Cebu City supporting system analysis, configuration, deployment, and business operations.",
    requirements: ["Enrolled student or OJT applicant", "Basic IT and problem-solving skills"],
    perks: ["Internship experience", "Hybrid flexibility"],
    applyEmail: "interns@1028consultancy.ph",
    applyUrl: "https://ph.jobstreet.com/part-time-internship-jobs/in-Lapu+Lapu-City-Cebu"
  }
];

const JobAPI = {
  /**
   * Return all jobs: 5 real Metro Cebu listings merged with unique custom jobs
   * posted through the employer portal.
   * @returns {Object[]} array of job objects
   */
  fetchJobs() {
    const defaultIds = new Set(DEFAULT_JOBS.map((j) => String(j.id)));
    const custom = ((window.SavedStorage && SavedStorage.loadCustomJobs()) || []).filter(
      (j) => !defaultIds.has(String(j.id))
    );
    return [...DEFAULT_JOBS, ...custom];
  },

  /** Find a single job by id, or null. */
  findById(id) {
    return this.fetchJobs().find((j) => String(j.id) === String(id)) || null;
  }
};

// Expose globally.
window.JobAPI = JobAPI;
