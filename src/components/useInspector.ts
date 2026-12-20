import { useLayoutEffect, useRef, type Dispatch, type SetStateAction } from 'react';

type Position = {x:number; y:number};

// offsetLeft/Top describe the fixed panel's CSS anchor before translation.
// Clamp the latest offset, even if rotation has already queued a reset.
export function panelBounds(element: HTMLElement) {
  const minX = -element.offsetLeft, minY = -element.offsetTop;
  const maxX = minX + innerWidth - element.offsetWidth;
  const maxY = minY + innerHeight - element.offsetHeight;
  return (p: Position) => {
    const x = Math.max(minX, Math.min(p.x, maxX));
    const y = Math.max(minY, Math.min(p.y, maxY));
    return x === p.x && y === p.y ? p : { x, y };
  };
}

export function useInspector(open:boolean, setPosition:Dispatch<SetStateAction<Position>>) {
  const panel = useRef<HTMLDivElement>(null);
  const returnTo=useRef<HTMLElement|null>(null);
  useLayoutEffect(() => {
    const element = panel.current;
    if (!open || !element) {
      if (document.activeElement===document.body && returnTo.current?.isConnected)
        returnTo.current.focus({preventScroll:true});
      returnTo.current=null;
      return;
    }
    if (document.activeElement instanceof HTMLElement && !element.contains(document.activeElement))
      returnTo.current=document.activeElement;
    element.focus({preventScroll:true});
    // Changing tabs or wrapping a long Blender name can resize the window after a drag.
    const observer = new ResizeObserver(() => setPosition(panelBounds(element)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [open,setPosition]);
  return panel;
}
