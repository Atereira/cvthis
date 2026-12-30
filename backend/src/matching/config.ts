export const TECH_STACK_LIMITS = { maxSkills: 30, maxSkillLength: 50 };

export const KNOWN_SKILLS = [
  "TypeScript",
  "JavaScript",
  "Node.js",
  "NestJS",
  "Express",
  "React",
  "Next.js",
  "Angular",
  "Vue",
  "MongoDB",
  "PostgreSQL",
  "Python",
  "PHP",
  "Java",
  "C#",
  "AWS",
  "Docker",
  "Kubernetes",
];

export const SKILL_ALIASES: Record<string, string[]> = {
  typescript: ["typescript"],
  javascript: ["javascript", "js", "ecmascript"],
  node: ["node", "node.js", "nodejs"],
  nestjs: ["nestjs", "nest.js"],
  express: ["express", "express.js", "expressjs"],
  react: ["react", "react.js", "reactjs"],
  nextjs: ["next.js", "nextjs"],
  angular: ["angular", "angularjs", "angular.js"],
  vue: ["vue", "vue.js", "vuejs"],
  mongodb: ["mongodb", "mongo"],
  postgresql: ["postgresql", "postgres"],
  aws: ["aws", "amazon web services"],
  kubernetes: ["kubernetes", "k8s"],
  docker: ["docker"],
};
