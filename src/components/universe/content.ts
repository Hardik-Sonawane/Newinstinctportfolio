/** Real portfolio content for the universe stops. Shared by the 3D scene
 * (labels + anchored panels) and nothing else: no cards, no page sections. */

export const PODS: { title: string; tag: string; bullets: string[]; stack: string[]; github?: string; live?: string }[] = [
  {
    title: "Plant Disease Detection",
    tag: "AI-Powered Agricultural Intelligence",
    bullets: [
      "CNN model detects 15+ plant leaf diseases from leaf images",
      "Preprocessing and augmentation (rotation, flip, zoom) to cut overfitting",
      "Flask web deployment",
      "Evaluated with confusion matrix and F1-score",
    ],
    stack: ["Python", "TensorFlow", "CNN", "OpenCV", "Flask", "NumPy"],
    github: "https://github.com/Hardik-Sonawane/plant-final",
  },
  {
    title: "Recruit AI",
    tag: "AI ATS Resume Optimizer",
    bullets: [
      "Real-time resume matching score against job descriptions",
      "NLP keyword extraction with BERT, TF-IDF and cosine similarity",
      "Automated PDF parsing (PyPDF2) and auto-generated optimized resumes",
      "Docker and AWS cloud deployment",
    ],
    stack: ["React", "Django", "NLP (spaCy)", "BERT", "MySQL", "AWS"],
  },
  {
    title: "Gesture Connect",
    tag: "Vision-Based Gesture Interaction",
    bullets: [
      "Real-time sign language and hand gesture recognition for deaf and mute users",
      "MediaPipe tracks 21 hand keypoints per hand",
      "Touchless interface control, AR/VR ready",
      "Low-latency gesture mapping",
    ],
    stack: ["Python", "MediaPipe", "OpenCV", "Hand Landmark Detection"],
  },
  {
    title: "AI Drone Swarm Response",
    tag: "Autonomous Disaster Management",
    bullets: [
      "Swarm intelligence coordination over ROS2 and MAVLink",
      "Real-time YOLOv8 human detection for search and rescue",
      "Dynamic A* rescue paths with a fault-tolerant mesh network",
      "No single point of failure",
    ],
    stack: ["YOLOv8", "ROS2", "MAVLink", "Gazebo", "A*", "React"],
    github: "https://github.com/wakharedevashree/disasterProject",
    live: "https://disasterproject-2-vf49.onrender.com",
  },
  {
    title: "Nath Clinic Platform",
    tag: "Healthcare Web Application",
    bullets: [
      "Full-stack app built for Nath Dental Care",
      "Secure patient authentication",
      "Real-time online appointment booking",
      "Responsive service catalog with dynamic data management",
    ],
    stack: ["Next.js", "React", "Tailwind CSS", "Node.js", "Vercel"],
    github: "https://github.com/Hardik-Sonawane/nath_clinic_front",
    live: "https://nathclinicfront.vercel.app/",
  },
  {
    title: "Siddhi Collection Store",
    tag: "MERN E-Commerce Platform (Group Project)",
    bullets: [
      "Full-stack e-commerce store for a retail clothing business",
      "Secure JWT authentication, cart and orders",
      "Custom admin dashboard for live inventory and orders",
      "Cloudinary media and MongoDB Atlas backend",
    ],
    stack: ["React", "Node.js", "Express", "MongoDB", "Tailwind"],
    github: "https://github.com/Tushar-Shinde-1/Cloth_Store_Siddhi-Collection_Project",
    live: "https://siddhis-admin.vercel.app/",
  },
];
export const MILESTONES = [
  {
    when: "2021 – 2022",
    title: "Higher Secondary (HSC)",
    place: "Maharashtra State Board · Science Stream",
    note: "The base layer: physics, chemistry, maths and computer science.",
    tags: ["Physics", "Chemistry", "Mathematics", "Computer Science"],
  },
  {
    when: "Aug 2023 – May 2027",
    title: "B.Tech, Computer Engineering",
    place: "Sanjivani College of Engineering · Data Science",
    note: "Currently studying. The track that turned curiosity into AI/ML.",
    tags: ["AI/ML", "Data Science", "Computer Vision", "Full Stack"],
  },
  {
    when: "First year",
    title: "3 complete AI/ML systems",
    place: "Built within the first year of college",
    note: "Plant disease detection, gesture interaction and more, shipped end to end.",
    tags: ["CNN", "MediaPipe", "Flask"],
  },
  {
    when: "Jan 2025 – Present",
    title: "AI/ML Project Developer",
    place: "Technical Contributor · College Projects / Freelance · Pune, MH",
    note: "Real-time projects, client builds and team products, still active.",
    tags: ["Computer Vision", "Full Stack", "Freelance"],
  },
  {
    when: "Feb 2026 – Jun 2026",
    title: "Data Analyst Intern",
    place: "AI Genius LLP",
    note: "Cleaned and explored e-commerce data, built dashboards and reports with sales and customer insights.",
    tags: ["Python", "SQL", "Excel", "Power BI"],
  },
  {
    when: "Jun 2026 – Aug 2026",
    title: "Data Science Intern",
    place: "Celebal Technologies",
    note: "Built and tuned machine learning models, handled preprocessing, and improved accuracy with proper metrics.",
    tags: ["Machine Learning", "Preprocessing", "Model tuning"],
  },
  {
    when: "Ongoing",
    title: "Hackathons and events",
    place: "8+ hackathons · 12+ events attended",
    note: "Active hackathon participant and project competitor.",
    tags: ["Hackathons", "Team builds", "Problem solving"],
  },
];
export const ITEMS = [
  { group: "Certification", title: "Data Science Certification (300 Hours)", by: "Sanjivani College of Engineering", tag: "300 hrs" },
  { group: "Certification", title: "E-Business", by: "NPTEL (recognized certification)", tag: "NPTEL" },
  { group: "Certification", title: "Agentic AI Engineering Masterclass 2026", by: "Udemy", tag: "2026" },
  { group: "Certification", title: "Generative AI for Engineers", by: "CodeSignal", tag: "GenAI" },
  { group: "Achievement", title: "Published research paper", by: "IoT-Enabled Smart Humidity and Temperature Monitoring System (MAT Journal)", tag: "Paper" },
  { group: "Achievement", title: "Copyright", by: "ML-Based Patient Appointment No-Show Prediction System", tag: "Copyright" },
  { group: "Achievement", title: "Copyright", by: "FSM-Based Chatbot with State Management", tag: "Copyright" },
];
export const LANGS = ["English · Professional", "Marathi · Native", "Hindi · Native"];

export const SKILLS = [
  "Python",
  "SQL",
  "C++",
  "JavaScript",
  "TensorFlow",
  "OpenCV",
  "MediaPipe",
  "YOLOv8",
  "Generative AI",
  "RAG",
  "AI Agents",
  "Power BI",
];
