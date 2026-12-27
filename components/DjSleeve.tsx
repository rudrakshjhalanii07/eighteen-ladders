"use client";

import { useEffect, useRef } from "react";
import { sleeve } from "@/lib/dj-art";

/** The cover of a record. Without a record it is an empty slot. */
export default function DjSleeve({ id }: { id?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    c.clearRect(0, 0, el.width, el.height);
    c.imageSmoothingQuality = "high";
    if (id) c.drawImage(sleeve(id), 0, 0, el.width, el.height);
  }, [id]);
  return <span className="sleeve" aria-hidden="true"><canvas ref={canvas} width={144} height={144} /></span>;
}
