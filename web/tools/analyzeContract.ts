import { Tool } from "../spoonos.js";

export type AnalyzeFindingId =
  | "reentrancy"
  | "external_call_before_state_update"
  | "unsafe_low_level_call";

export type AnalyzeFinding = {
  id: AnalyzeFindingId;
  title: string;
  description: string;
  recommendation: string;
};

export type AnalyzeResult = {
  findings: AnalyzeFinding[];
};

const LOW_LEVEL_CALL_PATTERN = /\.(call|delegatecall|callcode)\s*(\{|\()/i;
const EXTERNAL_CALL_PATTERN =
  /\.(call|delegatecall|callcode)\s*(\{|\()/i;
const SEND_PATTERN = /\.send\s*\(/i;
const TRANSFER_PATTERN = /\.transfer\s*\(/i;

const BALANCE_ASSIGNMENT_PATTERN = /balance[s]?\s*(\[[^\]]+\])?\s*=/i;

const isAssignmentLine = (line: string): boolean => {
  const trimmed = line.trim();
  if (!trimmed) {
    return false;
  }

  if (trimmed.startsWith("//")) {
    return false;
  }

  if (trimmed.startsWith("/*")) {
    return false;
  }

  if (!trimmed.includes("=")) {
    return false;
  }

  if (
    trimmed.includes("==") ||
    trimmed.includes("!=") ||
    trimmed.includes(">=") ||
    trimmed.includes("<=") ||
    trimmed.includes("=>")
  ) {
    return false;
  }

  return true;
};

const detectFindings = (source: string): AnalyzeFinding[] => {
  const lines = source.split(/\r?\n/);
  const externalCallLineIndexes: number[] = [];
  const lowLevelCallLineIndexes: number[] = [];
  const assignmentLineIndexes: number[] = [];

  lines.forEach((line, index) => {
    if (EXTERNAL_CALL_PATTERN.test(line) || SEND_PATTERN.test(line) || TRANSFER_PATTERN.test(line)) {
      externalCallLineIndexes.push(index);
    }

    if (LOW_LEVEL_CALL_PATTERN.test(line)) {
      lowLevelCallLineIndexes.push(index);
    }

    if (isAssignmentLine(line)) {
      assignmentLineIndexes.push(index);
    }
  });

  const findings: AnalyzeFinding[] = [];

  const externalCallBeforeStateUpdate = externalCallLineIndexes.some((callIndex) =>
    assignmentLineIndexes.some((assignmentIndex) => assignmentIndex > callIndex)
  );

  if (externalCallBeforeStateUpdate) {
    findings.push({
      id: "external_call_before_state_update",
      title: "External call before state update",
      description:
        "An external call appears before a later assignment. This ordering can be unsafe.",
      recommendation: "Move state updates before external calls where possible.",
    });
  }

  const hasBalanceUpdateAfterCall = externalCallLineIndexes.some((callIndex) =>
    assignmentLineIndexes.some(
      (assignmentIndex) =>
        assignmentIndex > callIndex &&
        BALANCE_ASSIGNMENT_PATTERN.test(lines[assignmentIndex])
    )
  );

  const callMentionsSender = externalCallLineIndexes.some((callIndex) =>
    /msg\.sender/i.test(lines[callIndex])
  );

  if (externalCallBeforeStateUpdate && (hasBalanceUpdateAfterCall || callMentionsSender)) {
    findings.push({
      id: "reentrancy",
      title: "Possible reentrancy risk",
      description:
        "An external call occurs before a relevant state update, which can enable re-entry.",
      recommendation:
        "Apply checks-effects-interactions and update state before external calls.",
    });
  }

  if (lowLevelCallLineIndexes.length > 0) {
    findings.push({
      id: "unsafe_low_level_call",
      title: "Unsafe low-level call usage",
      description:
        "Low-level call patterns were detected. These calls are flexible but easy to misuse.",
      recommendation:
        "Prefer safer call patterns and validate return values and access controls.",
    });
  }

  return findings;
};

export const analyzeContractTool: Tool<string, AnalyzeResult> = {
  name: "analyze_contract",
  description: "Rule-based scan for common Solidity security risks.",
  async run(source: string): Promise<AnalyzeResult> {
    return {
      findings: detectFindings(source),
    };
  },
};
