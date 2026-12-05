import {
  siAnsible, siDjango, siDocker, siFigma, siFramer, siGit, siGithubactions, siGo, siGoogleanalytics, siGrafana, siHotjar, siJavascript, siJira, siKubernetes, siLinux, siMaze, siMiro,
  siMongodb, siNextdotjs, siNodedotjs, siNotion, siOpenjdk, siPandas, siPostgresql, siPrometheus, siPython, siPytorch, siReact, siRedis, siSketch, siTableau, siTailwindcss,
  siTensorflow, siTerraform, siTypescript, siWebflow,
} from "simple-icons";
import { cn } from "@/lib/utils";

type SI = { path: string; hex: string };
const MAP: Record<string, SI> = {
  figma: siFigma, sketch: siSketch, framer: siFramer, webflow: siWebflow, miro: siMiro, notion: siNotion, jira: siJira, maze: siMaze, hotjar: siHotjar, "google analytics": siGoogleanalytics,
  react: siReact, "next.js": siNextdotjs, typescript: siTypescript, javascript: siJavascript, "tailwind css": siTailwindcss, "node.js": siNodedotjs, go: siGo, python: siPython,
  django: siDjango, java: siOpenjdk, postgresql: siPostgresql, redis: siRedis, mongodb: siMongodb, docker: siDocker, kubernetes: siKubernetes, terraform: siTerraform,
  ansible: siAnsible, prometheus: siPrometheus, grafana: siGrafana, linux: siLinux, git: siGit, "ci/cd": siGithubactions, pandas: siPandas, pytorch: siPytorch,
  tensorflow: siTensorflow, tableau: siTableau,
};
/** Brands without a mark in the icon set get a lettered tile in their own colour. */
const MONO: Record<string, [string, string]> = {
  photoshop: ["Ps", "#31A8FF"], illustrator: ["Ai", "#FF9A00"], "after effects": ["Ae", "#9999FF"], "adobe xd": ["Xd", "#FF61F6"], excel: ["X", "#217346"],
  "power bi": ["BI", "#F2C811"], "microsoft clarity": ["C", "#0F6CBD"], sql: ["SQL", "#416DFF"],
};

const lum = (hex: string) => {
  const n = parseInt(hex, 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

export function hasToolLogo(name: string) {
  const k = name.trim().toLowerCase();
  return !!(MAP[k] || MONO[k]);
}

/** A tool's brand mark on its own, no frame; 32px by default. */
export function ToolLogo({ name, size = 32, className }: { name: string; size?: number; className?: string }) {
  const k = name.trim().toLowerCase();
  const si = MAP[k];
  const mono = MONO[k];
  if (!si && !mono) return null;
  if (si)
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={cn("shrink-0", lum(si.hex) < 0.12 && "text-foreground", className)} fill={lum(si.hex) < 0.12 ? "currentColor" : `#${si.hex}`}>
        <path d={si.path} />
      </svg>
    );
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-[22%] font-bold text-white", className)}
      style={{ width: size, height: size, background: mono![1], fontSize: size * (mono![0].length > 2 ? 0.3 : 0.4) }}
      aria-hidden="true"
      dir="ltr"
    >
      {mono![0]}
    </span>
  );
}
