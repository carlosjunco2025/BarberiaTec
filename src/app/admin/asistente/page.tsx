import { context } from "../common";
import Assistant from "./Assistant";
import "./assistant.css";
export default async function Page() {
  await context(true);
  return <Assistant />;
}
