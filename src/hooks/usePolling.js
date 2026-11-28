import { useEffect } from 'react';
export function usePolling(callback,delay=9000){
 useEffect(()=>{
  callback();
  const timer=setInterval(callback,delay);
  const onFocus=()=>callback();
  window.addEventListener('focus',onFocus);
  return()=>{clearInterval(timer);window.removeEventListener('focus',onFocus)};
 },[callback,delay]);
}
