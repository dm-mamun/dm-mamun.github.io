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
  "profile": {
    "name": "Md. Mamun Ahmed",
    "title": "Embedded Systems & Robotics Engineer",
    "bio": "EEE graduate and embedded systems developer working on firmware, PCB design, IoT, UAV systems (ArduPilot) and PLC-based industrial automation. Senior Developer & Trainer at Robodemy and co-founder of Green University's first Mars Rover team (Global Finalist, Anatolian Rover Challenge 2025).",
    "about": "I'm an Electrical & Electronic Engineering graduate from Green University of Bangladesh (CGPA 3.61/4.00) who likes building hardware that actually leaves the bench: robots, rovers, drones and assistive devices.\n\nToday I'm a **Senior Developer & Trainer at Robodemy**, where I develop and debug embedded systems (firmware, IoT integration and PCB design) for industry-oriented projects and run hands-on training on robotics, microcontrollers and electronics. I lead **Project Odommo**, an open-source ArduPilot VTOL drone built with the HorizonX team.\n\n## Highlights\n- Co-founded the **Green University Mars Rover Team**; our rover Project Lotus reached the **Global Finals of the Anatolian Rover Challenge 2025** in Ankara, and as Alumni Associate I helped the team place **6th worldwide and Champion in Asia at ARC 2026**.\n- Undergraduate thesis: a **deep-learning brain-computer interface** (CNN-LSTM, 92.6% accuracy) that drives a wheelchair prototype in 5 directions, now being extended into a journal paper.\n- Industrial training in **PLC programming, HMI development and commissioning** at BRAC Institute of Skills Development; NSDA **PLC Level 4** certified.\n- Former **President of Green Robotics Society**; mentored 12+ teams to rankings in national robotics competitions.\n\n## Interests\nRobotics, autonomous systems, embedded systems, FPGA and industrial automation.",
    "photo": "https://res.cloudinary.com/ah3gyeeq/image/upload/v1796841722/udwvquxpevhaq9w6mlxi.jpg",
    "email": "Ask.mamunahmed@gmail.com",
    "phone": "+880 1580-429635",
    "availability": "Open to opportunities",
    "now": "Leading Project Odommo (ArduPilot VTOL) at Robodemy and extending my BCI thesis into a journal paper.",
    "location": "Sylhet, Bangladesh",
    "address": "",
    "cv": "Mamun_Ahmed_CV.pdf",
    "github": "https://github.com/dm-mamun",
    "linkedin": "https://www.linkedin.com/in/dmpromamun/",
    "facebook": "https://www.facebook.com/dmpromamun",
    "instagram": "https://www.instagram.com/mamun_ig/",
    "youtube": "",
    "x": "https://x.com/Mamun___Ahmed"
  },
  "skills": [
    {
      "group": "Programming",
      "items": "C/C++, Embedded C, Python, PLC / Ladder Logic"
    },
    {
      "group": "Embedded & Hardware",
      "items": "ESP32, Arduino, Firmware Debugging, PCB Design & Fabrication, Sensor Interfacing (IMU, IR arrays), Motor Control, IoT"
    },
    {
      "group": "Communication",
      "items": "UART, I2C, SPI, Wi-Fi / BLE, MAVLink, Long-range Telemetry"
    },
    {
      "group": "Robotics & UAV",
      "items": "ArduPilot, Mission Planner, VTOL, PID Tuning, Robotic Arms"
    },
    {
      "group": "Industrial Automation",
      "items": "PLC Programming, HMI Development, DOPSoft, WPLSoft, Installation & Commissioning, Electrical Testing Instruments"
    },
    {
      "group": "AI & Signal Processing",
      "items": "EEG / BCI, CNN-LSTM, Deep Learning, Signal Classification"
    },
    {
      "group": "Software & Tools",
      "items": "Altium Designer, EasyEDA, Proteus, Tinkercad, MATLAB, Git / GitHub"
    },
    {
      "group": "Professional",
      "items": "Technical Training, Team Leadership, Mentoring, Technical Documentation, Project Management, SEO"
    }
  ],
  "experience": [
    {
      "role": "Senior Developer & Trainer",
      "org": "Robodemy, Mohammadpur, Dhaka",
      "date": "Oct 2026 – Present",
      "desc": "Promoted from internship. Develop and debug embedded systems (firmware, IoT integration, PCB design) for industry-oriented projects, and run hands-on training and workshops on robotics, microcontrollers, electronics and embedded systems."
    },
    {
      "role": "Robotics & Embedded Systems Intern",
      "org": "Robodemy, Dhaka",
      "date": "Jul 2026 – Sep 2026",
      "desc": "Worked on a VTOL, smart door lock, attendance counter and healthcare devices across firmware, IoT integration, PCB design and debugging; assisted robotics training sessions."
    },
    {
      "role": "Industrial Trainee",
      "org": "BRAC Institute of Skills Development",
      "date": "Feb 2026 – May 2026",
      "desc": "PLC programming, HMI development and interfacing, installation and commissioning of electrical circuits and automation instruments; precision measurement and reading technical drawings."
    },
    {
      "role": "Founding Member & Management Lead",
      "org": "Green University Mars Rover Team",
      "date": "Jun 2024 – May 2026",
      "desc": "Co-founded the university's first Mars Rover team; designed core electrical modules, secured university funding and managed schedules, budget, documentation and sponsorship."
    },
    {
      "role": "President",
      "org": "Green Robotics Society, Green University of Bangladesh",
      "date": "Mar 2025 – May 2026",
      "desc": "Led the society, organised workshops and competitions, and mentored student robotics teams."
    },
    {
      "role": "SEO Specialist",
      "org": "Wizard Media Pro",
      "date": "Feb 2022 – Nov 2024",
      "desc": "Managed SEO strategy for agency clients; site audits, keyword research, on-page and off-page campaigns."
    }
  ],
  "achievements": [
    {
      "category": "competitions",
      "text": "6th worldwide & Champion in Asia, Anatolian Rover Challenge 2026",
      "org": "Green University Mars Rover Team (GUBMRT), as Alumni Associate",
      "date": "Aug 2026",
      "metric": "6th",
      "metricLabel": "World rank, ARC 2026 (Champion in Asia)"
    },
    {
      "category": "competitions",
      "text": "Global Finalist, Anatolian Rover Challenge 2025",
      "org": "Ankara, Turkey",
      "date": "May 2025"
    },
    {
      "category": "competitions",
      "text": "Competed in 15+ national robotics competitions with consistent top-tier placements",
      "date": "2024 – 2026",
      "metric": "15+",
      "metricLabel": "National competitions"
    },
    {
      "category": "leadership",
      "text": "Co-founder & Management Lead",
      "org": "Green University Mars Rover Team (GUBMRT)",
      "date": "Jun 2024 – May 2026",
      "detail": "Co-founded the university's first Mars Rover team; designed core electrical modules, secured university funding and managed schedules, budget, documentation and sponsorship."
    },
    {
      "category": "leadership",
      "text": "President",
      "org": "Green Robotics Society, Green University of Bangladesh",
      "date": "Mar 2025 – May 2026",
      "detail": "Led the society, organised workshops and competitions, and mentored student robotics teams."
    },
    {
      "category": "teaching",
      "text": "Mentored 12+ teams to rankings in national robotics competitions",
      "date": "2025 – Present",
      "metric": "12+",
      "metricLabel": "Teams mentored"
    },
    {
      "category": "teaching",
      "text": "Workshop Instructor: 4 hands-on workshops",
      "date": "Sep 2025 – Apr 2026",
      "points": [
        "Basic Electronics & Robotics",
        "Obstacle Avoiding Robot",
        "Line Following Robot",
        "PCB Design (EasyEDA) & Fabrication"
      ],
      "metric": "4",
      "metricLabel": "Workshops taught"
    },
    {
      "category": "cocurricular",
      "text": "Participant, UNESCO CogLabs Workshop",
      "org": "Dhaka"
    },
    {
      "category": "cocurricular",
      "text": "Participant in 10+ technical workshops",
      "date": "2022 – 2026",
      "points": [
        "Line follower",
        "Drones",
        "IoT"
      ]
    },
    {
      "category": "volunteering",
      "text": "Youth Member",
      "org": "Bangladesh Red Crescent Society, Sylhet Unit",
      "date": "May 2021 – Present"
    },
    {
      "category": "volunteering",
      "text": "Departmental Head, Health & Services",
      "org": "Bangladesh Red Crescent Society, Osmaninagar Sub Unit",
      "date": "Jul 2021 – Jun 2022"
    }
  ],
  "projects": [
    {
      "title": "Project Odommo – VTOL Drone",
      "date": "Jul 2026 – Present",
      "desc": "Open-source ArduPilot VTOL drone built with the HorizonX team at Robodemy: SpeedyBee F405 electronics, SIYI long-range telemetry and an ESP-based MAVLink bridge."
    },
    {
      "title": "Project Lotus – Semi-Autonomous Mars Rover",
      "date": "Jun 2024 – May 2026",
      "desc": "Semi-autonomous rover with a 6-DOF robotic arm, built from scratch by Green University's first Mars Rover team. Global Finalist, Anatolian Rover Challenge 2025."
    },
    {
      "title": "Deep Learning Based BCI for Assistive Wheelchair Control",
      "date": "Jan 2025 – Jan 2026",
      "desc": "Undergraduate thesis: a 5-direction brain-computer interface using an Emotiv Insight headset and an ESP32 prototype. A CNN-LSTM model classifies EEG at 92.6% accuracy."
    },
    {
      "title": "High-Speed Line Follower Robot",
      "date": "Feb 2023 – Mar 2026",
      "desc": "Custom chassis, self-designed PCB and 8-channel IR sensor array on an Arduino Nano, with a GUI and on-board display for real-time PID tuning. Top placements in national competitions."
    }
  ]
};
