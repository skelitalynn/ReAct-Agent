export class ReActAgent {
    constructor(options) {
        this.options = options;
    }
    async run(input) {
        const steps = [];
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
