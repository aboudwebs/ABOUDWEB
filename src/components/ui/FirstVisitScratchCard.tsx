"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Gift, Info, RotateCcw, X } from "lucide-react";

const STORAGE_KEY = "aboudweb_gift_scratch_seen_at_v2";
const PRIZE_KEY = "aboudweb_gift_scratch_prize_v2";
const REPEAT_AFTER_MS = 24 * 60 * 60 * 1000;

const prizes = [
  {
    title: "استشارة مجانية",
    description: "جلسة استشارة وتحليل تقني لمشروعك مجاناً.",
    code: "GIFT-CONSULT",
    chance: "45%",
  },
  {
    title: "Hero Section مجاناً",
    description: "تصميم واجهة رئيسية جذابة لمشروعك دون تكلفة.",
    code: "GIFT-HERO",
    chance: "30%",
  },
  {
    title: "خصم 30% على متجر إلكتروني",
    description: "احصل على خصم 30% عند إنشاء متجرك الإلكتروني معنا.",
    code: "GIFT-STORE-30",
    chance: "20%",
  },
  {
    title: "خصم 15%",
    description: "احصل على خصم 15% على خدمة تختارها.",
    code: "GIFT-15",
    chance: "5%",
  },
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
  const [showBack, setShowBack] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);

  const reveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  }, []);

  const close = useCallback(() => {
    setVisible(false);
  }, []);

  const openCard = useCallback(() => {
    try {
      const savedPrize = localStorage.getItem(PRIZE_KEY);
      const selected = savedPrize === null
        ? choosePrize()
        : Math.max(0, Math.min(prizes.length - 1, Number(savedPrize) || 0));
      localStorage.setItem(PRIZE_KEY, String(selected));
      setPrizeIndex(selected);
      setRevealed(false);
      revealedRef.current = false;
      setShowBack(false);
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

      const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      gradient.addColorStop(0, "#303030");
      gradient.addColorStop(0.5, "#171717");
      gradient.addColorStop(1, "#080808");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 42 - 30, 0);
        ctx.lineTo(i * 42 + 80, rect.height);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 18px Arial";
      ctx.fillText("اكشط واكتشف هديتك", rect.width / 2, rect.height / 2 - 7);
      ctx.fillStyle = "#b3b3b3";
      ctx.font = "12px Arial";
      ctx.fillText("SCRATCH TO REVEAL", rect.width / 2, rect.height / 2 + 20);
    };

    setupCanvas();
    const observer = new ResizeObserver(setupCanvas);
    observer.observe(card);
    return () => observer.disconnect();
  }, [visible, revealed]);

  const scratch = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || revealedRef.current || showBack) return;

    if (event.type === "pointerdown") {
      drawingRef.current = true;
      canvas.setPointerCapture(event.pointerId);
    }
    if (!drawingRef.current) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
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

  const prize = prizes[prizeIndex];

  return (
    <>
      {!visible && (
        <button className="scratch-gift-launcher" type="button" onClick={openCard} aria-label="افتح بطاقة هديتك">
          <Gift size={21} />
          <span className="scratch-gift-launcher-dot" />
        </button>
      )}
      {visible && <div className="scratch-float" role="dialog" aria-modal="false" aria-label="بطاقة هدية ABOUDWEB">
      <div className={`scratch-card-scene ${showBack ? "show-back" : ""}`}>
        <div className="scratch-card-3d">
          <section className="scratch-face scratch-front">
            <button className="scratch-info" type="button" onClick={() => setShowBack(true)} aria-label="عرض تفاصيل الجوائز">
              <Info size={17} />
            </button>
            <button className="scratch-close" type="button" onClick={close} aria-label="إغلاق بطاقة الهدية">
              <X size={17} />
            </button>
            <div className="scratch-brand"><Gift size={16} /> ABOUDWEB GIFT</div>
            <h2>هدية صغيرة إلك</h2>
            <p className="scratch-subtitle">اكشط البطاقة واكتشف شو ربحت</p>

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
                  aria-label="اسحب بإصبعك أو الماوس لمسح طبقة البطاقة وكشف الجائزة"
                />
              )}
            </div>

            <p className="scratch-hint">
              {revealed ? "احتفظ برمز الهدية واذكره عند التواصل معنا." : "اسحب على البطاقة لمسح الطبقة وكشف جائزتك"}
            </p>
            {revealed && <button className="scratch-claim-button" type="button" onClick={close}>احتفظت بهديتي</button>}
            <span className="scratch-footer">A LITTLE GIFT. A BIG IDEA.</span>
          </section>

          <section className="scratch-face scratch-back">
            <button className="scratch-back-button" type="button" onClick={() => setShowBack(false)} aria-label="العودة للبطاقة">
              <RotateCcw size={16} /> رجوع
            </button>
            <div className="scratch-brand"><Gift size={16} /> ABOUDWEB GIFT</div>
            <h2>الهدايا المتاحة</h2>
            <p className="scratch-subtitle">كل بطاقة تحمل فرصة لربح واحدة من هذه الهدايا</p>
            <div className="scratch-prize-list">
              {prizes.map((item) => (
                <div className="scratch-prize-row" key={item.code}>
                  <span>{item.title}</span>
                  <small>{item.chance}</small>
                </div>
              ))}
            </div>
            <p className="scratch-back-note">اكشط وجه البطاقة لتعرف الهدية التي حصلت عليها.</p>
            <span className="scratch-footer">A LITTLE GIFT. A BIG IDEA.</span>
          </section>
        </div>
      </div>
    </div>}
    </>
  );
}
