import Proof from "./Proof";
import { loopback } from "@/server/guard";
export default function Wallet({
  order,
  cents,
}: {
  order: string;
  cents: number;
}) {
  const methods = ["Yape", "Plin"].flatMap((name) => {
    const qr =
      name === "Yape" ? process.env.BT_YAPE_QR : process.env.BT_PLIN_QR;
    return qr || loopback() ? [{ name, qr: qr || "" }] : [];
  });
  return methods.length ? (
    <Proof key={order} methods={methods} order={order} cents={cents} />
  ) : null;
}
