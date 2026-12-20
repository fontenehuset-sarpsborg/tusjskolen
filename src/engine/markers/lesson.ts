import type { Recipe } from './markerEngine';
import type { InkSettings } from './ink';

export type Lesson = {
  overlap: number; text: string; codes: string[]; strip: string[]; measured?: string;
  /** This pen also covers the entire next zone before the final tint. */
  undercoat?: boolean;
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

export function explain(r: Recipe, j: number, s: InkSettings,
  edge: {width:number; caution:boolean; returnStroke:boolean; glaze?:boolean}, repeat:boolean, undercoat = false): Lesson {
  const pen = r.steps[j].pen, prev = r.steps[j-1]?.pen;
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
  return { overlap:0, codes, text, strip:[], undercoat };
}
