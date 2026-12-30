# Costos y límites de referencia

Consulta de documentación oficial durante esta revisión. Los planes pueden cambiar. No se activó facturación ni se contrataron servicios.

## Límites publicados

- [Netlify](https://www.netlify.com/pricing/) ofrece un plan Free con 300 créditos mensuales. [La documentación](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/) indica 15 créditos por despliegue de producción, 20 por GB de transferencia web, 2 por 10 000 solicitudes y 10 por GB-hora de funciones. La cuenta puede tener condiciones de plan diferentes.
- [Netlify admite Next.js](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) mediante su adaptador. El agotamiento de créditos Free pausa los proyectos hasta el siguiente ciclo, según su [documentación de facturación](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/).
- [Neon Free](https://neon.com/docs/introduction/plans) publica 1 GB de PostgreSQL, 100 CU-horas y 5 GB de transferencia mensual por proyecto. El almacenamiento de objetos tiene 5 GB por proyecto según su [documentación](https://neon.com/docs/storage/overview). La transferencia pública se comparte entre servicios del proyecto.
- [Cloudinary](https://cloudinary.com/pricing) ofrece un plan gratuito con créditos compartidos entre almacenamiento, transformaciones y transferencia. Su [documentación de créditos](https://cloudinary.com/documentation/billing_and_plans) explica el cómputo. Es una alternativa a evaluar, sin integración habilitada en Trimly.
- PostgreSQL guarda las imágenes por defecto. El adaptador S3 opcional permite almacenar nuevas imágenes de diseño externamente. Su uso real y los límites de la cuenta todavía requieren validación. Las fotos privadas permanecen en PostgreSQL.

## Estimación ilustrativa

Supuestos por barbería y mes

- 300 visitas, 12 solicitudes por visita y 1 MB transferido por visita.
- 3 solicitudes dinámicas por visita, cada una con 1 GB durante 0,25 segundos.
- 30 imágenes de 200 KB, aproximadamente 6 MB de imágenes por barbería.
- Un despliegue de producción al mes para toda la aplicación.

| Barberías | Visitas | Transferencia web | Imágenes | Créditos Netlify estimados |
| ---: | ---: | ---: | ---: | ---: |
| 5 | 1 500 | 1,5 GB | 30 MB | 51,7 |
| 20 | 6 000 | 6 GB | 120 MB | 161,9 |
| 50 | 15 000 | 15 GB | 300 MB | 382,3 |
| 100 | 30 000 | 30 GB | 600 MB | 749,5 |

La fórmula suma 15 créditos por despliegue y 7,345 por barbería. Es una aproximación con unidades decimales. No incluye tráfico adicional, consultas periódicas, operaciones administrativas, transferencias de base de datos ni diferencias de caché. Las páginas de portada visibles consultan su revisión cada 60 segundos.

Con estos supuestos, 50 y 100 barberías superarían los 300 créditos de Netlify. Incluso para cinco se requieren mediciones reales de funciones y base de datos antes de prometer capacidad. La estimación no confirma la disponibilidad de ninguna cuenta ni un costo futuro en soles.
