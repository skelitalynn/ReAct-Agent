import readline from "node:readline";
import { createAgent } from "./agent";
import { ReActStep } from "./spoonos";

const readInteractiveInput = async (): Promise<string> => {
  const lines: string[] = [];
  console.log("Paste Solidity contract code. End with a single line containing END.");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  return new Promise((resolve) => {
    rl.on("line", (line) => {
      if (line.trim() === "END") {
        rl.close();
        return;
      }

      lines.push(line);
    });

    rl.on("close", () => {
      resolve(lines.join("\n"));
    });
  });
};

const readPipedInput = async (): Promise<string> => {
  return new Promise((resolve, reject) => {
    let buffer = "";
    process.stdin.setEncoding("utf8");

    process.stdin.on("data", (chunk) => {
      buffer += chunk;
    });

    process.stdin.on("end", () => {
      resolve(buffer);
    });

    process.stdin.on("error", (error) => {
      reject(error);
    });
  });
};

const readContractInput = async (): Promise<string> => {
  if (process.stdin.isTTY) {
    return readInteractiveInput();
  }

  return readPipedInput();
};

const printStep = (step: ReActStep): void => {
  console.log(`[${step.type}]`);
  console.log(step.message);
  console.log("");
};

const main = async (): Promise<void> => {
  const input = await readContractInput();

  if (!input.trim()) {
    console.log("No input provided.");
    return;
  }

  const agent = createAgent();
  const result = await agent.run(input);

  result.steps.forEach((step) => {
    printStep(step);
  });
};

main().catch((error) => {
  console.error("Unexpected error:", error);
  process.exitCode = 1;
});
