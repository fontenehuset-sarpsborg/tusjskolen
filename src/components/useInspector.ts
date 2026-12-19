import { useLayoutEffect, useRef, type Dispatch, type SetStateAction } from 'react';

type Position = {x:number; y:number};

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
    const observer = new ResizeObserver(() => {
      const r = element.getBoundingClientRect();
      const dx = Math.max(-r.left, Math.min(0, innerWidth - r.right));
      const dy = Math.max(-r.top, Math.min(0, innerHeight - r.bottom));
      if (Math.abs(dx) + Math.abs(dy) > 0.01)
        setPosition(p => ({x:p.x+dx,y:p.y+dy}));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [open,setPosition]);
  return panel;
}
