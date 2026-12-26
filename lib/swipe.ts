import { useEffect, useEffectEvent, type RefObject } from "react";

const START = 8;
const COMMIT = 0.18;
const FLICK = 0.45;
const WHEEL_COMMIT = 70;

/**
 * Sideways swipes on an element: a drag that starts off the notes, two fingers anywhere,
 * or a sideways scroll on a trackpad. A drag on the notes themselves still plays them.
 */
export function useSwipe(
  ref: RefObject<HTMLElement | null>,
  /** Called with the distance in widths while moving, positive for the next page. */
  onMove: (by: number) => void,
  /** Called once at the end: 1 for next, -1 for previous, 0 to spring back. */
  onEnd: (step: -1 | 0 | 1) => void,
) {
  const move = useEffectEvent(onMove);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const touches = new Set<number>();
    let drag: { id: number; x: number; y: number; going: boolean; last: number; t: number; speed: number } | null = null;

    const begin = (e: PointerEvent, going: boolean) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, going, last: e.clientX, t: e.timeStamp, speed: 0 }; };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        touches.add(e.pointerId);
        if (touches.size === 2) { begin(e, false); return; }
      }
      if (e.button || drag) return;
      if (!(e.target as Element).closest("button, input")) begin(e, false);
    };
    const track = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.going) {
        if (Math.abs(dx) < START || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
        drag.going = true;
        el.dataset.swiping = "";
      }
      const dt = Math.max(1, e.timeStamp - drag.t);
      drag.speed = drag.speed * 0.4 + ((e.clientX - drag.last) / dt) * 0.6;
      drag.last = e.clientX;
      drag.t = e.timeStamp;
      move(-dx / el.clientWidth);
    };
    const up = (e: PointerEvent) => {
      touches.delete(e.pointerId);
      if (!drag || e.pointerId !== drag.id) return;
      const { going, x, speed } = drag;
      drag = null;
      delete el.dataset.swiping;
      if (!going) return;
      const by = (x - e.clientX) / el.clientWidth;
      const flicked = Math.abs(speed) > FLICK && Math.sign(-speed) === Math.sign(by);
      end(e.type !== "pointercancel" && (Math.abs(by) > COMMIT || flicked) ? (by > 0 ? 1 : -1) : 0);
    };

    // A trackpad keeps sending movement after the fingers lift, so one gesture counts once.
    let travel = 0;
    let spent = false;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      clearTimeout(quiet);
      quiet = setTimeout(() => {
        if (!spent && travel) end(0);
        travel = 0;
        spent = false;
      }, 140);
      if (spent) return;
      travel += e.deltaX;
      if (Math.abs(travel) > WHEEL_COMMIT) {
        spent = true;
        end(travel > 0 ? 1 : -1);
      } else move(travel / el.clientWidth);
    };

    el.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", track);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(quiet);
      el.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
    };
  }, [ref]);
}
