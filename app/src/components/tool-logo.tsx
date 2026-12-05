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

/** A small brand mark for a known tool, or nothing. */
export function ToolLogo({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const k = name.trim().toLowerCase();
  const si = MAP[k];
  const mono = MONO[k];
  if (!si && !mono) return null;
  const box = cn("inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-white dark:bg-[#f4f5f8]", className);
  if (si)
    return (
      <span className={box} style={{ width: size + 6, height: size + 6 }} aria-hidden="true">
        <svg viewBox="0 0 24 24" width={size - 4} height={size - 4} fill={lum(si.hex) < 0.12 ? "#111" : `#${si.hex}`}>
          <path d={si.path} />
        </svg>
      </span>
    );
  return (
    <span className={cn(box, "border-transparent font-bold text-white")} style={{ width: size + 6, height: size + 6, background: mono![1], fontSize: mono![0].length > 2 ? 7.5 : 9.5 }} aria-hidden="true" dir="ltr">
      {mono![0]}
    </span>
  );
}
