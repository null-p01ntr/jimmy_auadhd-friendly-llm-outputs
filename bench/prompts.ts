// Benchmark prompts: one per task type the rules block targets.
export const PROMPTS: { id: string; kind: string; text: string }[] = [
  { id: "design-login", kind: "design", text: "Design a small login feature for a Node web app." },
  { id: "design-queue", kind: "design", text: "How should I add a retry queue for failed webhook deliveries?" },
  { id: "debug-null", kind: "debug", text: "My API returns 500 when `tags` is null: `TypeError: Cannot read properties of null (reading 'map')`. What is wrong and how do I fix it?" },
  { id: "debug-cors", kind: "debug", text: "My browser app gets a CORS error calling my Express API on another port. Fix it." },
  { id: "explain-rebase", kind: "explain", text: "What is the difference between git merge and git rebase?" },
  { id: "explain-jwt", kind: "explain", text: "Explain how JWT authentication works." },
  { id: "build-cli", kind: "build", text: "Walk me through building a CLI tool in TypeScript that renames files in bulk." },
  { id: "build-api", kind: "build", text: "Walk me through building a REST API with a Postgres database for a todo app." },
  { id: "choose-db", kind: "decision", text: "Should I use SQLite or Postgres for a small side project?" },
  { id: "choose-deploy", kind: "decision", text: "What are my options for deploying a small Node app cheaply?" },
  { id: "track-envs", kind: "tracking", text: "I have dev, staging and prod environments with different env vars and databases. Help me keep track of what differs." },
  { id: "review-fn", kind: "review", text: "Review this function and suggest improvements:\n\nfunction avg(a){let s=0;for(let i=0;i<a.length;i++){s+=a[i]}return s/a.length}" },
];
