"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Gift, Info, X, Copy, Check, RotateCcw, MessageCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";

const STORAGE_KEY = "aboudweb_gift_scratch_state_v3";
const DAY_MS = 24 * 60 * 60 * 1000;
const BRAND = "ABOUDWEB";

type Point = { x: number; y: number };
type SavedGift = {
  prizeIndex: number;
  createdAt: number;
  paths: Point[][];
  revealed: boolean;
};

const prizes = [
  { title: "استشارة مجانية", description: "جلسة استشارة وتحليل تقني لمشروعك مجاناً.", code: "GIFT-CONSULT", chance: "45%" },
  { title: "Hero Section مجاناً", description: "تصميم واجهة رئيسية جذابة لمشروعك دون تكلفة.", code: "GIFT-HERO", chance: "30%" },
  { title: "خصم 30% على متجر إلكتروني", description: "احصل على خصم 30% عند إنشاء متجرك الإلكتروني معنا.", code: "GIFT-STORE-30", chance: "20%" },
  { title: "خصم 15%", description: "احصل على خصم 15% على إحدى خدماتنا.", code: "GIFT-15", chance: "5%" },
];

function choosePrize() {
  const roll = Math.random() * 100;
  return roll < 45 ? 0 : roll < 75 ? 1 : roll < 95 ? 2 : 3;
}

function readGift(): SavedGift | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacyTime = Number(localStorage.getItem("aboudweb_gift_scratch_seen_at_v2") || 0);
      const legacyPrize = Number(localStorage.getItem("aboudweb_gift_scratch_prize_v2"));
      if (legacyTime && Date.now() - legacyTime < DAY_MS && Number.isInteger(legacyPrize) && legacyPrize >= 0 && legacyPrize < prizes.length) {
        const migrated: SavedGift = { prizeIndex: legacyPrize, createdAt: legacyTime, paths: [], revealed: false };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
      return null;
    }
    const value = JSON.parse(raw) as SavedGift;
    if (!Number.isFinite(value.createdAt) || Date.now() - value.createdAt >= DAY_MS) return null;
    if (!Number.isInteger(value.prizeIndex) || value.prizeIndex < 0 || value.prizeIndex >= prizes.length) return null;
    return {
      prizeIndex: value.prizeIndex,
      createdAt: value.createdAt,
      paths: Array.isArray(value.paths) ? value.paths : [],
      revealed: Boolean(value.revealed),
    };
  } catch {
    return null;
  }
}

function createGift(): SavedGift {
  return { prizeIndex: choosePrize(), createdAt: Date.now(), paths: [], revealed: false };
}

export function FirstVisitScratchCard() {
  const { contactInfo } = useApp();
  const scratchRef = useRef<HTMLCanvasElement>(null);
  const particleRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const giftRef = useRef<SavedGift | null>(null);
  const drawingRef = useRef(false);
  const currentPathRef = useRef<Point[]>([]);
  const lastParticleAt = useRef(0);
  const particlesRef = useRef<Array<{ x: number; y: number; vx: number; vy: number; life: number; size: number }>>([]);
  const [visible, setVisible] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [prizeIndex, setPrizeIndex] = useState(0);
  const [giftCreatedAt, setGiftCreatedAt] = useState(0);
  const [copied, setCopied] = useState(false);

  const persist = useCallback((next: SavedGift) => {
    giftRef.current = next;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* Storage may be unavailable. */ }
  }, []);

  const reveal = useCallback(() => {
    const current = giftRef.current;
    if (!current || current.revealed) return;
    const next = { ...current, revealed: true };
    persist(next);
    setRevealed(true);
  }, [persist]);

  const openCard = useCallback(() => {
    let current = readGift();
    if (!current) {
      current = createGift();
      persist(current);
    }
    giftRef.current = current;
    setGiftCreatedAt(current.createdAt);
    setPrizeIndex(current.prizeIndex);
    setRevealed(current.revealed);
    setFlipped(false);
    setVisible(true);
  }, [persist]);

  const closeCard = useCallback(() => {
    setVisible(false);
    setFlipped(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      let current = readGift();
      if (!current) {
        current = createGift();
        persist(current);
      }
      giftRef.current = current;
      setGiftCreatedAt(current.createdAt);
      setPrizeIndex(current.prizeIndex);
      setRevealed(current.revealed);
      setVisible(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [persist]);

  useEffect(() => {
    if (!giftCreatedAt) return;
    const remaining = Math.max(0, giftCreatedAt + DAY_MS - Date.now());
    const timer = window.setTimeout(() => {
      const next = createGift();
      persist(next);
      setGiftCreatedAt(next.createdAt);
      setPrizeIndex(next.prizeIndex);
      setRevealed(false);
      setFlipped(false);
      setVisible(true);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [giftCreatedAt, persist]);

  useEffect(() => {
    if (!visible || revealed) return;
    const canvas = scratchRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;

    const drawMask = () => {
      const rect = card.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#090a0c";
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.save();
      ctx.globalAlpha = .12;
      ctx.translate(rect.width / 2, rect.height / 2);
      ctx.rotate(-Math.PI / 7);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "700 17px Arial, sans-serif";
      ctx.fillStyle = "#d5d8dc";
      for (let y = -rect.height; y < rect.height * 2; y += 48) {
        for (let x = -rect.width; x < rect.width * 2; x += 155) {
          ctx.fillText(BRAND, x, y);
        }
      }
      ctx.restore();

      const sheen = ctx.createLinearGradient(0, 0, rect.width, rect.height);
      sheen.addColorStop(0, "rgba(255,255,255,.10)");
      sheen.addColorStop(.45, "rgba(255,255,255,0)");
      sheen.addColorStop(1, "rgba(255,255,255,.07)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f4f4f5";
      ctx.font = "800 25px Arial, sans-serif";
      ctx.fillText("GIFT CARD", rect.width / 2, rect.height / 2 - 7);
      ctx.fillStyle = "rgba(255,255,255,.62)";
      ctx.font = "500 10px Arial, sans-serif";
      ctx.fillText("SCRATCH TO REVEAL", rect.width / 2, rect.height / 2 + 23);

      ctx.globalCompositeOperation = "destination-out";
      const paths = [...(giftRef.current?.paths || [])];
      if (currentPathRef.current.length) paths.push(currentPathRef.current);
      for (const path of paths) {
        if (!path.length) continue;
        ctx.beginPath();
        path.forEach((point, index) => {
          const x = point.x * rect.width;
          const y = point.y * rect.height;
          if (index === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        if (path.length === 1) {
          const p = path[0];
          ctx.arc(p.x * rect.width, p.y * rect.height, 22, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.lineWidth = 44;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = "source-over";
    };

    drawMask();
    const observer = new ResizeObserver(drawMask);
    observer.observe(card);
    return () => observer.disconnect();
  }, [visible, revealed]);

  useEffect(() => {
    if (!visible || revealed) return;
    const canvas = particleRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = card.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(card);
    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      particlesRef.current = particlesRef.current.filter(p => p.life > 0);
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += .045;
        p.vx *= .985;
        p.life -= 1;
        ctx.globalAlpha = Math.max(0, p.life / 26);
        ctx.fillStyle = "#d9dce1";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      ctx.clearRect(0, 0, width, height);
    };
  }, [visible, revealed]);

  const addDust = (x: number, y: number) => {
    const now = performance.now();
    if (now - lastParticleAt.current < 38) return;
    lastParticleAt.current = now;
    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 2.2;
      particlesRef.current.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - .6,
        life: 15 + Math.random() * 14, size: .7 + Math.random() * 1.8,
      });
    }
  };

  const scratch = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = scratchRef.current;
    const ctx = canvas?.getContext("2d");
    const card = cardRef.current;
    if (!canvas || !ctx || !card || revealed || flipped) return;

    if (event.type === "pointerdown") {
      drawingRef.current = true;
      currentPathRef.current = [];
      canvas.setPointerCapture(event.pointerId);
    }
    if (!drawingRef.current) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    const point = { x, y };
    currentPathRef.current.push(point);
    const px = x * rect.width;
    const py = y * rect.height;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(px, py, 23, 0, Math.PI * 2);
    ctx.fill();
    if (currentPathRef.current.length > 1) {
      const previous = currentPathRef.current[currentPathRef.current.length - 2];
      ctx.beginPath();
      ctx.moveTo(previous.x * rect.width, previous.y * rect.height);
      ctx.lineTo(px, py);
      ctx.lineWidth = 46;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    addDust(px, py);

    if (event.type === "pointerup" || event.type === "pointercancel") {
      drawingRef.current = false;
      const current = giftRef.current;
      if (current) persist({ ...current, paths: [...current.paths, [...currentPathRef.current]] });
      currentPathRef.current = [];
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let clear = 0;
      let total = 0;
      const step = 4 * 24;
      for (let i = 3; i < image.length; i += step) {
        total++;
        if (image[i] < 32) clear++;
      }
      if (total && clear / total >= .5) reveal();
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(prizes[prizeIndex].code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const prize = prizes[prizeIndex];
  const cleanWhatsapp = (contactInfo.whatsapp_number || "0951708141").replace(/[^0-9]/g, "").replace(/^0/, "963");
  const whatsappText = encodeURIComponent(
    `مرحباً ABOUDWEB، ربحت هدية: ${prize.title}
${prize.description}
كود الهدية: ${prize.code}
أرغب باستخدام هديتي، يرجى إرشادي للخطوة التالية.`
  );
  const whatsappUrl = `https://wa.me/${cleanWhatsapp}?text=${whatsappText}`;

  return (
    <>
      {!visible && (
        <button className="scratch-gift-launcher" type="button" onClick={openCard} aria-label="افتح بطاقة هديتك">
          <Gift size={21} />
        </button>
      )}
      {visible && (
        <div className="scratch-stage" dir="rtl">
          <button className="scratch-stage-close" type="button" onClick={closeCard} aria-label="إغلاق"><X size={21} /></button>
          <div className="scratch-perspective">
            <div className={`scratch-flipper ${flipped ? "is-flipped" : ""}`}>
              <section className="scratch-face scratch-face-front" aria-label="بطاقة الهدية">
                <div className="scratch-card-brand">{BRAND}<span> • EXCLUSIVE GIFT</span></div>
                <button className="scratch-info" type="button" onClick={() => setFlipped(true)} aria-label="معلومات عن الهدية"><Info size={17} /></button>
                <div className="scratch-reward">
                  <span className="scratch-eyebrow">هدية خاصة من {BRAND}</span>
                  <strong>{prize.title}</strong>
                  <p>{prize.description}</p>
                  {revealed && (
                    <>
                      <div className="scratch-code-row" dir="ltr">
                        <code>{prize.code}</code>
                        <button type="button" onClick={copyCode} aria-label="نسخ كود الهدية">{copied ? <Check size={16} /> : <Copy size={16} />}</button>
                      </div>
                      <a className="scratch-whatsapp-cta" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                        <MessageCircle size={16} />
                        <span>تواصل عبر واتساب لاستلام هديتي</span>
                      </a>
                    </>
                  )}
                </div>
                <div ref={cardRef} className={`scratch-surface ${revealed ? "is-dissolving" : ""}`}>
                  <canvas
                    ref={scratchRef}
                    className="scratch-mask"
                    onPointerDown={scratch}
                    onPointerMove={scratch}
                    onPointerUp={scratch}
                    onPointerCancel={scratch}
                    aria-label="اكشط الطبقة السوداء لاكتشاف الهدية"
                  />
                  <canvas ref={particleRef} className="scratch-particles" aria-hidden="true" />
                </div>
                <div className="scratch-card-bottom"><span>ONE GIFT. ONE DAY.</span><span>{revealed ? (copied ? "COPIED" : "YOUR REWARD") : "SCRATCH TO REVEAL"}</span></div>
                {revealed && <div className="scratch-revealed-mark">تم الكشف عن هديتك</div>}
              </section>

              <section className="scratch-face scratch-face-back" aria-label="تعليمات البطاقة">
                <div className="scratch-back-top"><span>{BRAND}</span><span>GIFT DETAILS</span></div>
                <h3>طريقة استخدام الهدية</h3>
                <p className="scratch-back-copy">اكشط البطاقة لتظهر جائزتك، ثم اضغط زر واتساب. ستُفتح محادثة معنا برسالة جاهزة تحتوي على اسم الجائزة وكودها. أرسل الرسالة لنبدأ بتفعيل هديتك.</p>
                <div className="scratch-prize-list">
                  <span className="scratch-list-title">الهدايا المتاحة ونسب الفوز</span>
                  {prizes.map((item) => (
                    <p className="scratch-prize-line" key={item.code}>
                      <span>{item.title}</span><small>{item.chance}</small>
                    </p>
                  ))}
                </div>
                <p className="scratch-back-note">كل زائر يحصل على هدية واحدة، وتتجدد فرصته بعد 24 ساعة.</p>
                <button className="scratch-back-button" type="button" onClick={() => setFlipped(false)}><RotateCcw size={15} /> العودة للبطاقة</button>
                <div className="scratch-card-bottom"><span>ABOUDWEB</span><span>EST. WITH IDEAS</span></div>
              </section>
            </div>
          </div>
          <p className="scratch-stage-hint">{flipped ? "تفاصيل الهدية وطريقة استخدامها" : revealed ? "احتفظ برمز الهدية واستخدمه عند التواصل معنا" : "اكشط الطبقة السوداء بإصبعك أو بالماوس واكتشف جائزتك"}</p>
        </div>
      )}
    </>
  );
}
