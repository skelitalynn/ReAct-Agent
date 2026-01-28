import { ReActAgent } from "./spoonos.js";
import { analyzeContractTool, AnalyzeResult } from "./tools/analyzeContract.js";

const SOLIDITY_HINT_PATTERN =
  /pragma\s+solidity|\bcontract\b|\binterface\b|\blibrary\b|\bfunction\s+\w+\s*\(/i;

const looksLikeSolidity = (input: string): boolean =>
  SOLIDITY_HINT_PATTERN.test(input);

const formatObservation = (result: AnalyzeResult): string => {
  if (result.findings.length === 0) {
    return "No common issues detected by the rule-based scan.";
  }

  return result.findings
    .map(
      (finding) =>
        `- ${finding.title}: ${finding.description} Recommendation: ${finding.recommendation}`
    )
    .join("\n");
};

const formatFinal = (result: AnalyzeResult | null): string => {
  if (!result) {
    return "Input does not look like Solidity source. Provide contract code for analysis.";
  }

  if (result.findings.length === 0) {
    return (
      "No common issues detected. This is a rule-based scan and not a full audit."
    );
  }

  const recommendations = Array.from(
    new Set(result.findings.map((finding) => finding.recommendation))
  );

  return [
    `Conclusion: ${result.findings.length} potential issue(s) detected.`,
    "Fix suggestions:",
    ...recommendations.map((recommendation) => `- ${recommendation}`),
  ].join("\n");
};

export const createAgent = (): ReActAgent<string, AnalyzeResult> => {
  return new ReActAgent({
    name: "SoliditySecurityReActAgent",
    tool: analyzeContractTool,
    decide: (input: string) => {
      if (!looksLikeSolidity(input)) {
        return {
          shouldUseTool: false,
          reason:
            "Input does not resemble Solidity source. The agent will skip the tool call.",
        };
      }

      return {
        shouldUseTool: true,
        reason:
          "Detected Solidity keywords in the input. Proceeding with the analyze_contract tool.",
      };
    },
    formatObservation,
    formatFinal: (_input, result) => formatFinal(result),
  });
};
