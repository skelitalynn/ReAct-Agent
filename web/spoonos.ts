export type Tool<Input, Output> = {
  name: string;
  description: string;
  run: (input: Input) => Promise<Output>;
};

export type ReActStep = {
  type: "Reason" | "Action" | "Observation" | "Final";
  message: string;
};

export type ReActDecision = {
  shouldUseTool: boolean;
  reason: string;
};

export type ReActAgentOptions<Input, Output> = {
  name: string;
  tool: Tool<Input, Output>;
  decide: (input: Input) => ReActDecision;
  formatObservation: (output: Output) => string;
  formatFinal: (input: Input, output: Output | null) => string;
};

export type ReActRunResult<Output> = {
  steps: ReActStep[];
  output: Output | null;
};

export class ReActAgent<Input, Output> {
  private options: ReActAgentOptions<Input, Output>;

  constructor(options: ReActAgentOptions<Input, Output>) {
    this.options = options;
  }

  async run(input: Input): Promise<ReActRunResult<Output>> {
    const steps: ReActStep[] = [];
    const decision = this.options.decide(input);

    steps.push({
      type: "Reason",
      message: decision.reason,
    });

    if (!decision.shouldUseTool) {
      steps.push({
        type: "Final",
        message: this.options.formatFinal(input, null),
      });

      return { steps, output: null };
    }

    steps.push({
      type: "Action",
      message: `Call tool: ${this.options.tool.name}`,
    });

    const output = await this.options.tool.run(input);

    steps.push({
      type: "Observation",
      message: this.options.formatObservation(output),
    });

    steps.push({
      type: "Final",
      message: this.options.formatFinal(input, output),
    });

    return { steps, output };
  }
}
