"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Gift, Sparkles, X } from "lucide-react";

const STORAGE_KEY = "aboudweb_gift_scratch_seen_v1";
const PRIZE_KEY = "aboudweb_gift_scratch_prize_v1";

const prizes = [
  {
    title: "استشارة مجانية",
    description: "جلسة استشارة وتحليل تقني لمشروعك مجاناً.",
    code: "GIFT-CONSULT",
  },
  {
    title: "Hero Section مجاناً",
    description: "تصميم واجهة رئيسية جذابة لمشروعك دون تكلفة.",
    code: "GIFT-HERO",
  },
  {
    title: "خصم 30% على متجر إلكتروني",
    description: "احصل على خصم 30% عند إنشاء متجرك الإلكتروني معنا.",
    code: "GIFT-STORE-30",
  },
  {
    title: "خصم 15%",
    description: "احصل على خصم 15% على خدمة تختارها.",
    code: "GIFT-15",
  },
];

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
    localStorage.setItem(STORAGE_KEY, "1");
  }, []);

  const close = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, "1");
    setVisible(false);
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") return;
      const savedPrize = localStorage.getItem(PRIZE_KEY);
      const roll = Math.random() * 100;
      const weightedPrize = roll < 45 ? 0 : roll < 75 ? 1 : roll < 95 ? 2 : 3;
      const selected = savedPrize === null
        ? weightedPrize
        : Math.max(0, Math.min(prizes.length - 1, Number(savedPrize) || 0));
      localStorage.setItem(PRIZE_KEY, String(selected));
      setPrizeIndex(selected);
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

      const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      gradient.addColorStop(0, "#f7e7b0");
      gradient.addColorStop(0.45, "#c89d43");
      gradient.addColorStop(1, "#8d6727");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.save();
      ctx.globalAlpha = 0.13;
      for (let i = 0; i < 180; i += 1) {
        const x = (i * 73) % Math.max(1, rect.width);
        const y = (i * 47) % Math.max(1, rect.height);
        ctx.fillStyle = i % 2 ? "#fff" : "#4b3514";
        ctx.beginPath();
        ctx.arc(x, y, (i % 3) + 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = "#241b0d";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 19px Arial";
      ctx.fillText("اكشط هنا واكتشف هديتك", rect.width / 2, rect.height / 2 - 5);
      ctx.font = "12px Arial";
      ctx.fillText("SCRATCH TO REVEAL", rect.width / 2, rect.height / 2 + 23);
    };

    setupCanvas();
    const observer = new ResizeObserver(setupCanvas);
    observer.observe(card);
    return () => observer.disconnect();
  }, [visible, revealed]);

  const scratch = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (event.type === "pointerdown") {
      drawingRef.current = true;
      canvas.setPointerCapture(event.pointerId);
    }
    if (!drawingRef.current) return;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 23, 0, Math.PI * 2);
    ctx.fill();

    if (event.type === "pointerup" || event.type === "pointercancel") {
      drawingRef.current = false;
    }

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    let sampled = 0;
    for (let i = 3; i < pixels.length; i += 4 * 8) {
      sampled += 1;
      if (pixels[i] < 30) transparent += 1;
    }
    if (sampled > 0 && transparent / sampled > 0.43) reveal();
  };

  if (!visible) return null;
  const prize = prizes[prizeIndex];

  return (
    <div className="scratch-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="scratch-title">
      <div className="scratch-modal">
        <button className="scratch-close" type="button" onClick={close} aria-label="إغلاق">
          <X size={19} />
        </button>
        <div className="scratch-eyebrow"><Sparkles size={14} /> مفاجأة من ABOUDWEB</div>
        <div className="scratch-gift-icon"><Gift size={27} strokeWidth={1.6} /></div>
        <h2 id="scratch-title">أهلاً بك! عندنا إلك هدية 🎁</h2>
        <p className="scratch-intro">اكشط البطاقة واكتشف الهدية الخاصة فيك.</p>

        <div className={`scratch-card-shell ${revealed ? "is-revealed" : ""}`}>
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
              aria-label="اكشط البطاقة لكشف الهدية"
            />
          )}
        </div>

        <p className="scratch-hint">
          {revealed ? "احتفظ برمز الهدية واذكره عند التواصل معنا." : "استخدم إصبعك أو الماوس للكشط."}
        </p>
        {revealed && (
          <button className="scratch-claim-button" type="button" onClick={close}>
            احتفظت بهديتي
          </button>
        )}
        <span className="scratch-footer">ABOUDWEB · DIGITAL EXPERIENCES</span>
      </div>
    </div>
  );
}
