import { describe, expect, it } from "vitest";
import { formatSiteStorage, SITE_STORAGE_LIMIT, SITE_STORAGE_WARNING, siteStorageLevel } from "../src/lib/site-storage";
import { publicationEventLabel } from "../src/server/publication-events";

describe("infraestructura de publicación", () => {
  it("clasifica el uso según los límites reales del editor", () => {
    expect(siteStorageLevel(SITE_STORAGE_WARNING - 1)).toBe("normal");
    expect(siteStorageLevel(SITE_STORAGE_WARNING)).toBe("near");
    expect(siteStorageLevel(SITE_STORAGE_LIMIT)).toBe("limit");
    expect(formatSiteStorage(1048576)).toBe("1.00 MiB");
  });

  it("muestra actividad registrada con etiquetas comprensibles", () => {
    expect(publicationEventLabel("site.publication.ok · revisión 3")).toBe("Publicación completada · revisión 3");
    expect(publicationEventLabel("site.publication.conflict")).toBe("Publicación detenida por conflicto");
    expect(publicationEventLabel("site.publication.failed")).toBe("Publicación fallida");
    expect(publicationEventLabel("site.publication.paused · revisión 4")).toBe("Publicación en mantenimiento · revisión 4");
    expect(publicationEventLabel("site.publication.resumed")).toBe("Publicación reactivada");
  });
});
