import { createAgent } from "./agent.js";
import type { ReActStep } from "./spoonos.js";

const getElement = <T extends HTMLElement>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  return element;
};

const input = getElement<HTMLTextAreaElement>("#contractInput");
const analyzeButton = getElement<HTMLButtonElement>("#analyzeBtn");
const status = getElement<HTMLDivElement>("#status");
const stepsContainer = getElement<HTMLDivElement>("#steps");
const summary = getElement<HTMLDivElement>("#summary");

const setStatus = (message: string, tone: "idle" | "busy" | "error" | "done") => {
  status.textContent = message;
  status.dataset.tone = tone;
};

const clearResults = () => {
  stepsContainer.innerHTML = "";
  summary.textContent = "";
};

const renderSummary = (steps: ReActStep[]) => {
  const finalStep = steps.find((step) => step.type === "Final");
  summary.textContent = finalStep ? finalStep.message : "";
};

const renderSteps = (steps: ReActStep[]) => {
  stepsContainer.innerHTML = "";

  steps.forEach((step, index) => {
    const card = document.createElement("article");
    card.className = "step";
    card.dataset.step = step.type.toLowerCase();
    card.style.animationDelay = `${index * 0.08}s`;

    const title = document.createElement("div");
    title.className = "step__title";
    title.textContent = step.type;

    const message = document.createElement("pre");
    message.className = "step__message";
    message.textContent = step.message;

    card.append(title, message);
    stepsContainer.appendChild(card);
  });
};

const runAnalysis = async () => {
  const source = input.value.trim();

  if (!source) {
    setStatus("Paste Solidity code before running analysis.", "error");
    clearResults();
    return;
  }

  analyzeButton.disabled = true;
  setStatus("Running ReAct analysis...", "busy");
  clearResults();

  try {
    const agent = createAgent();
    const result = await agent.run(source);
    renderSteps(result.steps);
    renderSummary(result.steps);
    setStatus("Analysis complete.", "done");
  } catch (error) {
    console.error(error);
    setStatus("Analysis failed. Check the console for details.", "error");
  } finally {
    analyzeButton.disabled = false;
  }
};

analyzeButton.addEventListener("click", () => {
  void runAnalysis();
});

input.addEventListener("input", () => {
  if (status.dataset.tone === "error") {
    setStatus("Ready to analyze.", "idle");
  }
});

setStatus("Ready to analyze.", "idle");
summary.textContent = "Run the agent to see conclusions and fix suggestions.";
