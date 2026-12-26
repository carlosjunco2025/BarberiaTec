import { Secret, TOTP } from "otpauth";
import { createInterface } from "node:readline/promises";
if (!process.stdout.isTTY || !process.stdin.isTTY)
  throw Error("Utiliza una terminal privada e interactiva.");
const secret = new Secret({ size: 20 });
console.log(
  "Añade BarberiaTec en tu autenticador mediante una clave de configuración. No compartas esta pantalla.\n" +
    secret.base32,
);
const input = createInterface({ input: process.stdin, output: process.stdout });
try {
  const code = await input.question("Código de seis cifras del autenticador: ");
  if (
    new TOTP({ secret }).validate({ token: code.trim(), window: 1 }) === null
  ) {
    console.error("Código incorrecto. No configures esta clave.");
    process.exitCode = 1;
  } else
    console.log(
      "Verificado. Guarda la clave anterior como CENTRAL_TOTP_SECRET en el gestor de secretos. No se ha cambiado la configuración.",
    );
} finally {
  input.close();
}
