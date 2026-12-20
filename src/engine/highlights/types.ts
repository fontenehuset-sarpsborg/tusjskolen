export type Point = {x:number; y:number};
/** All dimensions in unzoomed capture pixels, except length on a 170 mm sheet. */
export type HighlightStroke = {
  id:number;
  path:Point[];
  mm:number;
  width:number;
  opacity:number;
};
