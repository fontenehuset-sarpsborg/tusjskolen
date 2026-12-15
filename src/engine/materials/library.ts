export const materialLibrary = {
  Tekstil: ['Bomull', 'Lin', 'Fløyel', 'Silke', 'Sateng', 'Ull', 'Strikk', 'Fleece', 'Frotté', 'Filt', 'Quilt', 'Kunstpels', 'Tekstilskjerm'],
  Tre: ['Eik', 'Furu', 'Bjørk', 'Valnøtt', 'Mahogni', 'Malt tre', 'Lakkert tre', 'Slitt tre'],
  Metall: ['Messing', 'Kobber', 'Krom', 'Gull', 'Sølv', 'Bronse', 'Børstet stål'],
  Stein: ['Porselen', 'Keramikk', 'Terrakotta', 'Marmor', 'Betong', 'Naturstein'],
  Gjennomsiktig: ['Klart glass', 'Frostet glass', 'Farget glass', 'Rispapir', 'Pergament'],
  Vegg: ['Matt maling', 'Blank maling', 'Tapet', 'Murstein', 'Puss', 'Panel', 'Kalkmaling'],
  Natur: ['Pels', 'Blader', 'Jord', 'Mose'],
} as const;
export const allMaterials: string[] = Object.values(materialLibrary).flatMap((values) => [...values]);
