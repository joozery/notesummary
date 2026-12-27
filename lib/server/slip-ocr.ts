import "server-only";
import path from "node:path";
import { tmpdir } from "node:os";
import { createWorker, type Worker } from "tesseract.js";

let workerPromise: Promise<Worker> | undefined;

async function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker("tha+eng", undefined, {
      workerPath: path.join(process.cwd(), "node_modules", "tesseract.js", "src", "worker-script", "node", "index.js"),
      cachePath: path.join(tmpdir(), "moneyflow-tesseract-cache"),
      logger: () => undefined,
      errorHandler: (error) => console.error("Local slip OCR worker failed", error),
    }).catch((error) => {
      workerPromise = undefined;
      throw error;
    });
  }
  return workerPromise;
}

export async function recognizeSlip(image: Buffer) {
  const worker = await getWorker();
  const result = await worker.recognize(image);
  return result.data.text.trim();
}

export async function checkSlipOcrReady() {
  await getWorker();
  return true;
}
