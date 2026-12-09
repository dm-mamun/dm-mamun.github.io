// ===== 1. Site settings =====
// Contact form: create a free access key at https://web3forms.com (it emails messages to you) and paste it here.
// Leave empty to fall back to opening the visitor's mail app.
export const config = {
  formKey: "3db6d54d-6ea3-4199-bc6e-dfb11328c33b",
  // Cloudinary cloud name (Cloudinary dashboard -> top left). Used to optimise images on the fly.
  cloudName: "ah3gyeeq"
};
export const ready = true;

// ===== 2. Default content (taken from your CV). Used only if content/*.json cannot be loaded. =====
export const defaults = {
  profile: {
    name: "Md. Mamun Ahmed",
    title: "Electrical & Electronic Engineer · Robotics & Embedded Systems",
    bio: "EEE graduate from Green University of Bangladesh (CGPA 3.61/4.00) building robots, embedded systems and brain-computer interfaces. Developer & Trainer at Robodemy, former President of Green Robotics Society, and founding member of the university's Mars Rover team.",
    email: "Ask.mamunahmed@gmail.com",
    location: "Sylhet, Bangladesh",
    github: "",
    linkedin: ""
  },
  skills: [
    { group: "Programming", items: "Embedded C, Python, PLC Programming" },
    { group: "Hardware", items: "PCB Design, PCB Fabrication, Robotics, IoT, FPGA/VLSI" },
    { group: "Software & Tools", items: "Proteus, Altium Designer, EasyEDA, MATLAB, DopSoft, WPLSoft" },
    { group: "Other", items: "Digital Marketing, SEO, Project Management" }
  ],
  projects: [
    { title: "Deep Learning Based BCI for Wheelchair Control", date: "2025 – Present", desc: "Undergraduate thesis. A 5-direction brain-computer interface using an Emotiv Insight headset and ESP32 prototype. CNN-LSTM model reaches 92.6% EEG classification accuracy." },
    { title: "Project Lotus – Mars Rover", date: "2024 – Present", desc: "Semi-autonomous rover with a 6-DOF robotic arm. Built the core electrical modules and custom PCBs, and led project management." },
    { title: "High-Speed Line Follower Robot", date: "2023 – Present", desc: "Custom chassis, self-designed PCB, 8-channel IR array on Arduino Nano, plus a GUI for real-time tuning. Top rankings in national competitions." }
  ],
  experience: [
    { role: "Developer & Trainer", org: "Robodemy, Dhaka", date: "Oct 2026 – Present", desc: "Embedded firmware, IoT integration and PCB design; hands-on robotics and electronics training." },
    { role: "Robotics & Embedded System Intern", org: "Robodemy, Dhaka", date: "Jul 2026 – Sep 2026", desc: "VTOL, smart door lock, attendance counter and healthcare device projects." },
    { role: "Industrial Trainee", org: "Brac Institute of Skills Development", date: "Feb 2026 – May 2026", desc: "PLC programming, HMI development, installation and commissioning." },
    { role: "Founding Member & Management Lead", org: "Green University Mars Rover Team", date: "Jun 2024 – May 2026", desc: "Co-founded the team, secured funding, designed electrical architecture." },
    { role: "SEO Specialist", org: "Wizard Media Pro", date: "Feb 2022 – Nov 2024", desc: "SEO strategy, site audits and keyword research for agency clients." }
  ],
  achievements: [
    { text: "Global Finalist, Anatolian Rover Challenge 2025 (Ankara, Turkey)", date: "May 2025" },
    { text: "Alumni Associate, GUBMRT: 6th worldwide and Champion in Asia at ARC 2026", date: "Aug 2026" },
    { text: "Competed in 12+ national robotics competitions with top-tier results", date: "2024 – Present" },
    { text: "President, Green Robotics Society", date: "Mar 2025 – May 2026" },
    { text: "Workshop Instructor: PCB Design, Line Following Robot, Basic Electronics & Robotics", date: "2025 – 2026" }
  ]
};
