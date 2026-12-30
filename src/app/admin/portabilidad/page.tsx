import { context } from "../common";
import Portability from "./Portability";

export default async function PortabilityPage() {
  await context(true);
  return <Portability />;
}
