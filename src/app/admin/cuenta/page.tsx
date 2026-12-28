import Safety from "../../cuenta/Safety";
import { ShieldCheck } from "lucide-react";
import { Password } from "../../cuenta/password";
export default function Page() {
  return (
    <>
      <h1>Mi cuenta</h1>
      <section className="secure-card">
        <h2>
          <ShieldCheck size={22} /> Seguridad de acceso
        </h2>
        <Password />
      </section>
      <Safety />
    </>
  );
}
