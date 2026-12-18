export const CATEGORIES = [
  "Software Engineering",
  "Data & Analytics",
  "Design",
  "Product Management",
  "Marketing",
  "Sales",
  "Customer Support",
  "Finance & Accounting",
  "Human Resources",
  "Operations & Admin",
  "Healthcare",
  "Skilled Trades"
];

export const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Temporary", "Freelance"];

export const BOARDS = [
  { id: "remotive", name: "Remotive", url: "https://remotive.com/api/remote-jobs?limit=100" },
  { id: "weworkremotely", name: "We Work Remotely", url: "https://weworkremotely.com/remote-jobs.rss" },
  { id: "jobicy", name: "Jobicy", url: "https://jobicy.com/api/v2/remote-jobs?count=50" },
  { id: "himalayas", name: "Himalayas", url: "https://himalayas.app/jobs/api?limit=100" },
  { id: "remoteok", name: "Remote OK", url: "https://remoteok.com/api" },
  { id: "workingnomads", name: "Working Nomads", url: "https://www.workingnomads.com/api/exposed_jobs/" },
  { id: "arbeitnow", name: "Arbeitnow", url: "https://www.arbeitnow.com/api/job-board-api" }
];

export const COMPANY_SOURCE = { id: "company", name: "Company post" };

export const SOURCE_NAMES = Object.fromEntries([
  ...BOARDS.map((board) => [board.id, board.name]),
  [COMPANY_SOURCE.id, COMPANY_SOURCE.name]
]);
