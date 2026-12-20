import { useLayoutEffect, useState, type RefObject } from 'react';
import { ArrowUp, Sun } from 'lucide-react';

type Props = {
  sidebar:RefObject<HTMLElement|null>;
  showLook:()=>void;
  showDice:()=>void;
};

// A jump to the lights used to leave the dice above the visible area.
// Watch the actual button so manual scrolling and rotation work too.
export function PanelJump({sidebar,showLook,showDice}:Props) {
  const [back,setBack]=useState(false);
  useLayoutEffect(()=>{
    const root=sidebar.current;
    const target=root?.querySelector('.diceRow .fullButton');
    if(!root || !target)return;
    // On small phones the list temporarily hides the entire panel.
    // A hidden and a scrolled-out button both have zero intersection.
    const update=()=>{
      const box=target.getBoundingClientRect();
      if (box.height) setBack(box.top + box.height*.05 < root.getBoundingClientRect().top);
    };
    const observer=new ResizeObserver(update);
    observer.observe(root);
    observer.observe(target);
    root.addEventListener('scroll',update,{passive:true});
    return ()=>{
      root.removeEventListener('scroll',update);
      observer.disconnect();
    };
  },[sidebar]);

  return <button className={back?'lookJump backToDice':'lookJump'} onClick={back?showDice:showLook}>
    {back?<><ArrowUp size={15} aria-hidden="true"/>Til terning</>:<><Sun size={15} aria-hidden="true"/>Stil og lys</>}
  </button>;
}
