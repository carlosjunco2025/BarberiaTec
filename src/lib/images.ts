const unsplash = (id: string, width = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const publicImages = {
  hero: [
    unsplash("photo-1503951914875-452162b0f3f1", 2000),
    unsplash("photo-1621605815971-fbc98d665033", 2000),
    unsplash("photo-1599351431202-1e0f0137899a", 2000),
  ],
  categories: {
    cortes: unsplash("photo-1621605815971-fbc98d665033", 900),
    barba: unsplash("photo-1503951914875-452162b0f3f1", 900),
    combos: unsplash("photo-1599351431202-1e0f0137899a", 900),
    peinados: unsplash("photo-1622286342621-4bd786c2447c", 900),
    color: unsplash("photo-1593702295094-aea639a3c005", 900),
    ninos: unsplash("photo-1517832606299-7ae9b720a186", 900),
  },
  services: [
    unsplash("photo-1621605815971-fbc98d665033", 900),
    unsplash("photo-1503951914875-452162b0f3f1", 900),
    unsplash("photo-1599351431202-1e0f0137899a", 900),
    unsplash("photo-1622286342621-4bd786c2447c", 900),
  ],
  barbers: [
    unsplash("photo-1507003211169-0a1dd7228f2d", 900),
    unsplash("photo-1500648767791-00dcc994a43e", 900),
    unsplash("photo-1506794778202-cad84cf45f1d", 900),
    unsplash("photo-1519085360753-af0119f7cbe7", 900),
  ],
  products: [
    unsplash("photo-1597854710119-c5a5a6e9990c", 900),
    unsplash("photo-1608571423902-eed4a5ad8108", 900),
    unsplash("photo-1621607512214-68297480165e", 900),
  ],
  gallery: [
    unsplash("photo-1621605815971-fbc98d665033", 900),
    unsplash("photo-1503951914875-452162b0f3f1", 900),
    unsplash("photo-1599351431202-1e0f0137899a", 900),
    unsplash("photo-1622286342621-4bd786c2447c", 900),
    unsplash("photo-1593702295094-aea639a3c005", 900),
    unsplash("photo-1517832606299-7ae9b720a186", 900),
  ],
};
