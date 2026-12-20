import type { Recipe } from './markerEngine';
import type { InkSettings } from './ink';
import { lab, warmth } from './oklab.ts';

export type Lesson = {
  overlap: number; text: string; codes: string[]; strip: string[]; measured?: string;
  /** This pen also covers the entire next zone before the final tint. */
  undercoat?: boolean;
  /** Zone to cover with the base before adding opaque white at the very end. */
  highlight?: number;
};

export const glossyFinish = /messing|metall|keramikk|glass|sølv|krom|gull|porselen/i;

function stroke(finish: string) {
  if (/pels|tøffel/i.test(finish)) return 'Dra korte, spisse strøk i pelsretningen.';
  if (glossyFinish.test(finish))
    return 'Følg buen og hold refleksen skarp.';
  if (/blad/i.test(finish)) return 'Dra fra midtnerven mot bladkanten.';
  if (/tre|lakk|eik|ask|list|bjørk|valnøtt|furu/i.test(finish)) return 'Følg treets lengderetning.';
  if (/skjerm|papir/i.test(finish)) return 'Følg foldene og løft spissen mot lyset.';
  if (/fløyel|pute|bomull|kant|lin|quilt|ull/i.test(finish)) return 'Følg stoffets buer med lette strøk.';
  return 'Start i skyggen og løft spissen mot lyset.';
}

// The base is the actual mesh material. The target is the colour after
// lighting. Complementary alcohol inks cannot lighten each other on paper.
function temperature(r: Recipe, j: number) {
  const { target, pen } = r.steps[j];
  if (!r.baseHex || !target || !pen) return '';
  const inkTemperature = (hex:string) => {
    const c = parseInt(hex.slice(1), 16);
    return warmth(lab(c >> 16, (c >> 8) & 255, c & 255));
  };
  const base = inkTemperature(r.baseHex), lit = warmth(lab(...target)), actual = inkTemperature(pen.hex);
  if (base !== 'Nøytral' && lit === 'Nøytral' && j === r.steps.findIndex(step=>step.pen))
    return ' Lyset demper fargen her. Prøv ' + pen.code + ' på rent papir. Over grunnfargen blir den mørkere.';
  if (base === 'Varm' && lit === 'Kjølig') {
    if (actual !== 'Kjølig') return ' Målet er kjøligere. Prøv ' + pen.code + ' på bart papir og spar litt hvitt i det kalde lyset.';
    return ' Lyset gjør den varme flaten kjølig. Spar lyst papir til ' + pen.code +
      '. Et bredt lag over den varme fargen kan gi gråbrunt.';
  }
  if (base === 'Kjølig' && lit === 'Varm') {
    if (actual !== 'Varm') return ' Målet er varmere. Prøv et tynt lag med ' + pen.code + ' og spar lyst papir rundt gløden.';
    return ' Lyset varmer den kjølige flaten. Bruk ' + pen.code + ' på lyst papir der lyset treffer.';
  }
  return '';
}

export function explain(r: Recipe, j: number, s: InkSettings,
  edge: {width:number; caution:boolean; returnStroke:boolean; glaze?:boolean}, repeat:boolean, undercoat = false): Lesson {
  const {pen, white, layers} = r.steps[j], prev = r.steps[j-1]?.pen;
  if (white) return { overlap:0, codes:[], strip:[],
    text:'La alle lag tørke helt. Sett et lite punkt eller en kort strek med hvit Posca. Du kan også spare hvitt papir her.' };
  if (layers?.length) {
    const codes = layers.map(p => p.code);
    const text = codes.length === 1 ? 'Legg ett jevnt lag med ' + codes[0] + '. ' + stroke(r.finish)
      : codes[0] !== codes[1] ? 'Legg ' + codes[0] + ' på rent papir i dette feltet. La det tørke. Legg ' +
        codes[1] + ' lett over. Test blandingen først, den kan bli mørkere og gråere.'
      : 'Start på rent papir i dette feltet. Legg ' + codes.length + ' lag med ' + codes[0] +
        '. La hvert lag tørke. Slik bygger du skygge med samme tusj.';
    return { overlap:0, codes, text, strip:[] };
  }
  if (!pen && r.name === 'Himmel' && r.material === 'Bakgrunn' && r.steps.length > 1)
    return { overlap:0, codes:[], strip:[], text:'La stjernene stå hvite. Bruk den smale spissen rundt dem før du fyller resten av himmelen.' };
  if (!pen) return { overlap:0, codes:[], strip:[], text: r.steps.length === 1
    ? 'La hele feltet stå hvitt. Her er papiret lyst nok.'
    : 'Spar det markerte høylyset. Legg strøkene rundt det i alle de neste trinnene.' };
  const codes = [pen.code];
  let text = r.material === 'Bakgrunn' ? 'Bruk jevne strøk på begge sider av sprossen.' : stroke(r.finish);
  if (prev && edge.glaze) {
    codes.unshift(prev.code);
    text = (s.wet ? 'Mens laget er fuktig, legg ' : 'La laget tørke. Legg ') + pen.code +
      ' lett over ' + prev.code + ' fra forrige trinn. Løft spissen mot lyset.';
  } else if (prev && edge.width) {
    codes.unshift(prev.code);
    text += s.wet ? ' Møt den fuktige kanten av ' + prev.code + '.' : ' La ' + prev.code + ' tørke før du legger ' + pen.code + '.';
    if (edge.caution) text += ' Stor fargeforskjell. Bruk en smal overlapp og prøv på en papirbit først.';
    else if (edge.returnStroke) {
      codes.push(prev.code);
      text += ' Gå lett tilbake med ' + prev.code + ' kun i skjøten.';
    } else text += edge.width < .5 ? ' La strøkene så vidt overlappe.' : ' La strøkene møtes gradvis.';
    if (repeat) text += ' Forsterk den mørke kjernen med ' + pen.code + '.';
  } else {
    if (prev) text += ' Stopp ved kanten mot ' + prev.code + '.';
    if (repeat) {
      while (codes.length < s.passes) codes.push(pen.code);
      text += ' Bruk opptil ' + s.passes + ' lette lag med ' + pen.code + ' i det mørkeste partiet.';
    } else if (!undercoat) text += ' Legg ett lett lag med ' + pen.code + '.';
  }
  if (undercoat) text += ' Legg ett tynt lag med ' + pen.code + ' i hele feltet, også der skyggen kommer i neste trinn.';
  if (!edge.glaze && !undercoat) text += temperature(r,j);
  const highlight = r.steps.at(-1)?.white && j === r.steps.findIndex(step=>step.pen)
    ? r.steps.length - 1 : undefined;
  if (highlight !== undefined) text += ' Farg også under høylyset hvis du bruker Posca.';
  return { overlap:0, codes, text, strip:[], undercoat, highlight };
}
