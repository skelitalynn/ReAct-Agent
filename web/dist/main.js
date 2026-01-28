import { createAgent } from "./agent.js";
const getElement = (selector) => {
    const element = document.querySelector(selector);
    if (!element) {
        throw new Error(`Missing element: ${selector}`);
    }
    return element;
};
const input = getElement("#contractInput");
const analyzeButton = getElement("#analyzeBtn");
const status = getElement("#status");
const stepsContainer = getElement("#steps");
const summary = getElement("#summary");
const setStatus = (message, tone) => {
    status.textContent = message;
    status.dataset.tone = tone;
};
const clearResults = () => {
    stepsContainer.innerHTML = "";
    summary.textContent = "";
};
const renderSummary = (steps) => {
    const finalStep = steps.find((step) => step.type === "Final");
    summary.textContent = finalStep ? finalStep.message : "";
};
const renderSteps = (steps) => {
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
    }
    catch (error) {
        console.error(error);
        setStatus("Analysis failed. Check the console for details.", "error");
    }
    finally {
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
