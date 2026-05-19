import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function getBasePath() {
  const repoName = process.env.GITHUB_REPOSITORY?.split("/").pop();
  if (process.env.GITHUB_ACTIONS === "true" && repoName) {
    return `/${repoName}/`;
  }

  return "/";
}

export default defineConfig({
  base: getBasePath(),
  plugins: [react()],
});
