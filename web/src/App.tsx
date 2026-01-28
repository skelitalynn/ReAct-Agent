import { useMemo, useState } from "react";
import { createAgent } from "./agent";
import type { ReActStep } from "./spoonos";

const SAMPLE_PLACEHOLDER = `function withdraw() public {
    require(balance[msg.sender] > 0);
    (bool sent,) = msg.sender.call{value: balance[msg.sender]}("");
    require(sent);
    balance[msg.sender] = 0;
}`;

type StatusTone = "idle" | "busy" | "error" | "done";

type StatusState = {
  message: string;
  tone: StatusTone;
};

const initialStatus: StatusState = {
  message: "Ready.",
  tone: "idle",
};

const App = () => {
  const [source, setSource] = useState("");
  const [steps, setSteps] = useState<ReActStep[]>([]);
  const [status, setStatus] = useState<StatusState>(initialStatus);
  const [isRunning, setIsRunning] = useState(false);

  const summary = useMemo(() => {
    const finalStep = steps.find((step) => step.type === "Final");
    return finalStep?.message ?? "Run the analysis to see the conclusion.";
  }, [steps]);

  const updateStatus = (message: string, tone: StatusTone) => {
    setStatus({ message, tone });
  };

  const handleAnalyze = async () => {
    if (!source.trim()) {
      updateStatus("Paste Solidity source code first.", "error");
      setSteps([]);
      return;
    }

    setIsRunning(true);
    updateStatus("Running ReAct analysis...", "busy");
    setSteps([]);

    try {
      const agent = createAgent();
      const result = await agent.run(source);
      setSteps(result.steps);
      updateStatus("Analysis complete.", "done");
    } catch (error) {
      console.error(error);
      updateStatus("Analysis failed. Check the console for details.", "error");
    } finally {
      setIsRunning(false);
    }
  };

  const handleInputChange = (value: string) => {
    setSource(value);
    if (status.tone === "error") {
      updateStatus("Ready.", "idle");
    }
  };

  return (
    <div className="page">
      <header className="hero">
        <div className="hero__intro">
          <p className="eyebrow">SpoonOS ReAct Agent</p>
          <h1>Solidity Contract Safety Review</h1>
          <p className="subtitle">
            Rule-based detection for common risks. The ReAct agent reasons,
            calls analyze_contract, and delivers a focused summary.
          </p>
          <div className="hero__meta">
            <div className="meta__item">
              <span className="meta__label">Workflow</span>
              <span className="meta__value">
                {"Reason \u2192 Action \u2192 Observation \u2192 Final"}
              </span>
            </div>
            <div className="meta__item">
              <span className="meta__label">Scope</span>
              <span className="meta__value">
                Reentrancy, external call order, low-level calls
              </span>
            </div>
          </div>
        </div>
        <div className="hero__card">
          <div className="card__title">Capabilities</div>
          <ul className="icon-list">
            <li className="icon-list__item">
              <span className="icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M4 6h8M4 12h6M4 18h4" />
                  <circle cx="16.5" cy="16.5" r="3.5" />
                  <path d="M19.5 19.5L22 22" />
                </svg>
              </span>
              <span>Rule-based scan for common risks</span>
            </li>
            <li className="icon-list__item">
              <span className="icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M6 6h12M8 8l4 9 4-9" />
                  <circle cx="6" cy="6" r="2" />
                  <circle cx="18" cy="6" r="2" />
                  <circle cx="12" cy="18" r="2" />
                </svg>
              </span>
              <span>{"Reason \u2192 Action \u2192 Observation"}</span>
            </li>
            <li className="icon-list__item">
              <span className="icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M8 7L4 12l4 5M16 7l4 5-4 5M11 6l2 12" />
                </svg>
              </span>
              <span>React + TypeScript interface</span>
            </li>
          </ul>
        </div>
      </header>

      <section className="panels">
        <section className="panel">
          <div className="panel__header">
            <h2>Contract Input</h2>
            <p className="panel__hint">
              Paste Solidity source code. The agent only checks the risks listed
              in the README.
            </p>
          </div>
          <label className="sr-only" htmlFor="contractInput">
            Solidity contract source
          </label>
          <textarea
            id="contractInput"
            spellCheck={false}
            placeholder={SAMPLE_PLACEHOLDER}
            value={source}
            onChange={(event) => handleInputChange(event.target.value)}
          />
          <div className="panel__actions">
            <button type="button" onClick={handleAnalyze} disabled={isRunning}>
              {isRunning ? "Analyzing..." : "Run Analysis"}
            </button>
            <div className="status" data-tone={status.tone}>
              {status.message}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel__header">
            <h2>Agent Output</h2>
            <p className="panel__hint">
              Review the reasoning, tool call, observations, and final summary.
            </p>
          </div>
          <div className="summary">{summary}</div>
          <div className="steps">
            {steps.map((step, index) => (
              <article
                key={`${step.type}-${index}`}
                className={`step step--${step.type.toLowerCase()}`}
                style={{ animationDelay: `${index * 0.06}s` }}
              >
                <div className="step__title">{step.type}</div>
                <pre className="step__message">{step.message}</pre>
              </article>
            ))}
          </div>
        </section>
      </section>

      <section className="flow">
        <h2>Agent Flow</h2>
        <div className="flow__track">
          <div className="flow__step">Reason</div>
          <div className="flow__step">Action</div>
          <div className="flow__step">Observation</div>
          <div className="flow__step">Final</div>
        </div>
      </section>
    </div>
  );
};

export default App;
