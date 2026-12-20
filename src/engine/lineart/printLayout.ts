import { frame } from './original.ts';

// All coordinates are millimetres. The selected size describes the printed
// drawing itself, not the transparent margins of the exported WebP.
export const papers = {
  A5: { width:148, height:210 },
  A4: { width:210, height:297 },
  A3: { width:297, height:420 },
} as const;
export type Paper = keyof typeof papers;
const widths = [80, 100, 120, 150, 170, 190, 210, 240, 270];

export function printWidths(paper:Paper) {
  return widths.filter(w=>w <= papers[paper].width - 20);
}

export function printLayout(paper:Paper, imageWidth:number) {
  if (!printWidths(paper).includes(imageWidth)) throw new RangeError('Motivet passer ikke på arket.');
  const {width,height} = papers[paper];
  const imageHeight = imageWidth * frame.height / frame.width;
  return { width, height, imageWidth, imageHeight,
    left:(width-imageWidth)/2, top:(height-imageHeight)/2 };
}
