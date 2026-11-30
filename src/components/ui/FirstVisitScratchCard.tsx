"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Gift, X } from "lucide-react";

const STORAGE_KEY = "aboudweb_gift_scratch_seen_at_v2";
const PRIZE_KEY = "aboudweb_gift_scratch_prize_v2";
const REPEAT_AFTER_MS = 24 * 60 * 60 * 1000;

const prizes = [
  { title: "استشارة مجانية", description: "جلسة استشارة وتحليل تقني لمشروعك مجاناً.", code: "GIFT-CONSULT" },
  { title: "Hero Section مجاناً", description: "تصميم واجهة رئيسية جذابة لمشروعك دون تكلفة.", code: "GIFT-HERO" },
  { title: "خصم 30% على متجر إلكتروني", description: "احصل على خصم 30% عند إنشاء متجرك الإلكتروني معنا.", code: "GIFT-STORE-30" },
  { title: "خصم 15%", description: "احصل على خصم 15% على خدمة تختارها.", code: "GIFT-15" },
];

function choosePrize() {
  const roll = Math.random() * 100;
  return roll < 45 ? 0 : roll < 75 ? 1 : roll < 95 ? 2 : 3;
}

export function FirstVisitScratchCard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const drawingRef = useRef(false);
  const revealedRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  }, []);

  const close = useCallback(() => setVisible(false), []);

  const openCard = useCallback(() => {
    try {
      const savedPrize = localStorage.getItem(PRIZE_KEY);
      const selected = savedPrize === null
        ? choosePrize()
        : Math.max(0, Math.min(prizes.length - 1, Number(savedPrize) || 0));
      localStorage.setItem(PRIZE_KEY, String(selected));
      setPrizeIndex(selected);
      setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  useEffect(() => {
    try {
      const lastSeenAt = Number(localStorage.getItem(STORAGE_KEY) || 0);
      if (lastSeenAt && Date.now() - lastSeenAt < REPEAT_AFTER_MS) return;
      const selected = choosePrize();
      localStorage.setItem(PRIZE_KEY, String(selected));
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
      setPrizeIndex(selected);
      setRevealed(false);
      revealedRef.current = false;
      setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  useEffect(() => {
    if (!visible || revealed) return;
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;

    const setupCanvas = () => {
      const rect = card.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const metal = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      metal.addColorStop(0, "#f8fafc");
      metal.addColorStop(.14, "#9ca3af");
      metal.addColorStop(.28, "#f1f5f9");
      metal.addColorStop(.48, "#737b86");
      metal.addColorStop(.66, "#e5e7eb");
      metal.addColorStop(.82, "#8b929c");
      metal.addColorStop(1, "#f8fafc");
      ctx.fillStyle = metal;
      ctx.fillRect(0, 0, rect.width, rect.height);

      const shine = ctx.createLinearGradient(0, 0, rect.width, 0);
      shine.addColorStop(0, "rgba(255,255,255,.05)");
      shine.addColorStop(.5, "rgba(255,255,255,.65)");
      shine.addColorStop(1, "rgba(20,25,32,.12)");
      ctx.fillStyle = shine;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.save();
      ctx.globalAlpha = .18;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      for (let i = -rect.height; i < rect.width + rect.height; i += 22) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - rect.height, rect.height);
        ctx.stroke();
      }
      ctx.restore();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#20252b";
      ctx.font = "700 24px Arial";
      ctx.fillText("اكشط واكتشف هديتك", rect.width / 2, rect.height / 2 - 12);
      ctx.fillStyle = "#424a54";
      ctx.font = "600 12px Arial";
      ctx.fillText("SCRATCH TO REVEAL", rect.width / 2, rect.height / 2 + 22);
    };

    setupCanvas();
    const observer = new ResizeObserver(setupCanvas);
    observer.observe(card);
    return () => observer.disconnect();
  }, [visible, revealed]);

  const scratch = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || revealedRef.current) return;

    if (event.type === "pointerdown") {
      drawingRef.current = true;
      canvas.setPointerCapture(event.pointerId);
    }
    if (!drawingRef.current) return;

    const rect = canvas.getBoundingClientRect();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(event.clientX - rect.left, event.clientY - rect.top, 34, 0, Math.PI * 2);
    ctx.fill();

    if (event.type === "pointerup" || event.type === "pointercancel") drawingRef.current = false;

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    let sampled = 0;
    for (let i = 3; i < pixels.length; i += 32) {
      sampled += 1;
      if (pixels[i] < 30) transparent += 1;
    }
    if (sampled && transparent / sampled > .43) reveal();
  };

  const prize = prizes[prizeIndex];

  return (
    <>
      {!visible && (
        <button className="scratch-gift-launcher" type="button" onClick={openCard} aria-label="افتح بطاقة هديتك">
          <Gift size={22} />
          <span className="scratch-gift-launcher-dot" />
        </button>
      )}
      {visible && (
        <div className="scratch-float" role="dialog" aria-modal="false" aria-label="بطاقة هدية ABOUDWEB">
          <section className="scratch-card">
            <button className="scratch-close" type="button" onClick={close} aria-label="إغلاق بطاقة الهدية">
              <X size={20} />
            </button>
            <div className="scratch-brand"><Gift size={18} /> ABOUDWEB GIFT</div>
            <h2>هدية صغيرة إلك</h2>
            <p className="scratch-subtitle">اكشط البطاقة واكتشف شو ربحت</p>

            <div ref={cardRef} className={`scratch-card-shell ${revealed ? "is-revealed" : ""}`}>
              <div className="scratch-prize">
                <span className="scratch-prize-label">هديتك من ABOUDWEB</span>
                <strong>{prize.title}</strong>
                <span>{prize.description}</span>
                {revealed && <small>رمز الهدية: {prize.code}</small>}
              </div>
              {!revealed && (
                <canvas
                  ref={canvasRef}
                  className="scratch-canvas"
                  onPointerDown={scratch}
                  onPointerMove={scratch}
                  onPointerUp={scratch}
                  onPointerCancel={scratch}
                  aria-label="اسحب بإصبعك أو الماوس لمسح الطبقة المعدنية وكشف الجائزة"
                />
              )}
            </div>

            <p className="scratch-hint">
              {revealed ? "احتفظ برمز الهدية واذكره عند التواصل معنا." : "اسحب بإصبعك أو الماوس على الطبقة المعدنية لكشف جائزتك"}
            </p>
            {revealed && <button className="scratch-claim-button" type="button" onClick={close}>احتفظت بهديتي</button>}
            <span className="scratch-footer">A LITTLE GIFT. A BIG IDEA.</span>
          </section>
        </div>
      )}
    </>
  );
}
