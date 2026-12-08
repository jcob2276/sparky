import { captureTools } from "./capture.ts";
import { financeTools } from "./finance.ts";
import { healthTools } from "./health.ts";
import { lifeTools } from "./life.ts";
import { loggingTools } from "./logging.ts";
import { nutritionTools } from "./nutrition.ts";

export const sparkyTools = [
  ...healthTools,
  ...nutritionTools,
  ...lifeTools,
  ...financeTools,
  ...captureTools,
  ...loggingTools,
];
