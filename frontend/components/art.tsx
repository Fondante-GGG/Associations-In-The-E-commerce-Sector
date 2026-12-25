import Image from "next/image";
import { useId } from "react";
import s from "./art.module.scss";

/** Официальный логотип ассоциации (печать). */
export const Logo = ({ className = "size-16", sizes = "64px", priority }: { className?: string; sizes?: string; priority?: boolean }) => (
  <Image src="/logo.png" alt="" width={512} height={512} sizes={sizes} preload={priority} className={`shrink-0 ${className}`} />
);

/** Полосы ободка печати: золото, красный, золото. */
export const SealBand = ({ className = "" }: { className?: string }) => (
  <div aria-hidden="true" className={`h-5 border-y-[5px] border-gold bg-red ${className}`} />
);

const RAYS = Array.from({ length: 40 }, (_, i) => {
  const a = (i * Math.PI) / 20, w = 0.045, r = [2.02, 1.68, 1.88, 1.58][i % 4];
  const at = (k: number, t: number) => `${(k * Math.cos(t)).toFixed(3)} ${(k * Math.sin(t)).toFixed(3)}`;
  return `M${at(1.04, a - w)}L${at(r, a)}L${at(1.04, a + w)}Z`;
}).join("");

/** Солнце с глобусом; r это радиус диска. */
export const Sun = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r})`}>
    <path d={RAYS} fill="#ffc72c" />
    <circle r="1" fill="#ffc72c" />
    <g fill="none" stroke="#e8112d" strokeWidth=".07">
      <circle r=".66" />
      <path d="M0-.66V.66M-.27-.6Q-.62 0-.27.6M.27-.6Q.62 0 .27.6M-.55-.32Q0-.2.55-.32M-.66 0Q0 .1.66 0M-.55.34Q0 .56.55.34" />
    </g>
  </g>
);

const NODES = [[90, 652], [250, 600], [400, 634], [540, 556], [690, 592], [840, 520], [980, 548], [1110, 470], [1230, 494], [1338, 418]];
const LINKS = "M90 652 180 690 400 634 470 672 690 592 770 640 980 548 1060 606 1230 494 1300 560 1338 418M250 600 330 540 540 556 840 520 1110 470";
const DOTS = [[180, 690], [470, 672], [770, 640], [1060, 606], [1300, 560], [330, 540]];

/** Пейзаж из логотипа в координатах 1440×760: горы, озеро, солнце и линия роста. */
export function Landscape({ animate = false }: { animate?: boolean }) {
  return (
    <>
      <Sun x={1120} y={226} r={72} />
      <path d="M0 520 120 455 250 490 400 405 520 455 700 385 860 440 1010 335 1120 390 1240 300 1340 360 1440 325 1520 360V760H0Z" fill="#317b8f" />
      <path d="M1240 300 1205 326 1222 326 1238 342 1254 322 1275 321ZM700 385 672 396 690 398 702 412 718 398 732 396Z" fill="#dcebf0" />
      <path d="M0 600 160 520 300 565 470 440 590 510 720 455 800 500 980 330 1130 450 1230 400 1330 340 1440 400 1520 380V760H0Z" fill="#114d5d" />
      <path d="M980 330 930 377 952 372 972 398 992 370 1012 384 1035 374ZM470 440 430 469 448 466 464 484 482 464 500 472 515 466ZM1330 340 1290 364 1308 364 1324 382 1344 362 1360 372 1375 365Z" fill="#fff" />
      <path d="M0 706C260 690 480 696 720 706S1200 716 1520 700V760H0Z" fill="#1f8fc0" />
      <path d="M60 728q90-12 180 0t180 0M560 736q90-12 180 0t180 0M1060 730q80-12 160 0t160 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      <path d={LINKS} fill="none" stroke="#fff" strokeWidth="2.5" opacity=".45" />
      <g fill="#c9dde3">{DOTS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="6.5" />)}</g>
      <path d={`M${NODES.join("L")}`} pathLength={1} className={animate ? s.route : undefined} fill="none" stroke="#ffc72c" strokeWidth="7" strokeLinejoin="round" />
      {NODES.slice(0, -1).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="11" fill="#fff" /><circle cx={x} cy={y} r="4.5" fill="#114d5d" /></g>)}
      <g className={animate ? s.goal : undefined}><circle cx="1338" cy="418" r="19" fill="#fff" /><circle cx="1338" cy="418" r="8.5" fill="#e8112d" /></g>
    </>
  );
}

export function HeroScene({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 760" preserveAspectRatio="xMaxYMax slice" className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stopColor="#136c96" /><stop offset=".66" stopColor="#1f8fc0" /></linearGradient></defs>
      <path d="M0 0H1440V760H0Z" fill={`url(#${id})`} />
      <Landscape animate />
    </svg>
  );
}

/** Печать крупным планом, без надписей: украшает шапки внутренних страниц. */
export function SealScene({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="-500 -500 1000 1000" className={className}>
      <defs><clipPath id={id}><circle r="352" /></clipPath></defs>
      <circle r="500" fill="#ffc72c" /><circle r="473" fill="#e8112d" /><circle r="400" fill="#ffc72c" /><circle r="360" fill="#fff" />
      <g clipPath={`url(#${id})`}>
        <path d="M-360-360H360V360H-360Z" fill="#1f8fc0" />
        <g transform="translate(-1120 -470)"><Landscape /></g>
      </g>
    </svg>
  );
}

const SHADOW = "M0 0L-147-85-300-62-190 28-40 44Z";

/** Изометрическая посылка 170×170×170; (x, y) это нижний передний угол. */
export function Parcel({ x, y, scale = 1, label, shadow = "#114d5d" }: { x: number; y: number; scale?: number; label?: [string, string]; shadow?: string | null }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {shadow && <path d={SHADOW} fill={shadow} opacity=".42" />}
      <g transform="matrix(.865 .5 0 1 -147 -255)">
        <path d="M0 0H170V170H0Z" fill="#c98d52" />
        <path d="M0 0H170V7H0Z" fill="#b57a41" />
        <path d="M65 0H105V62l-5-5-5 5-5-5-5 5-5-5-5 5-5-5-5 5Z" fill="#e8112d" />
        <g fill="none" stroke="#8f5c2c" strokeWidth="4" strokeLinejoin="round"><path d="M22 148V122m-7 8 7-8 7 8M48 148V122m-7 8 7-8 7 8M12 155H58" /></g>
      </g>
      <g transform="matrix(.865 -.5 0 1 0 -170)">
        <path d="M0 0H170V170H0Z" fill="#e3b07a" />
        <path d="M0 0H170V7H0Z" fill="#d29b61" />
        <path d="M32 44H140V128H32Z" fill="#fff" />
        {label && (
          <g fill="#0e2e38" fontWeight="700" fontSize="14">
            <text x="42" y="66">{label[0]}</text>
            <text x="42" y="98">{label[1]}</text>
            <path d="M47 71v12m-4-4 4 4 4-4" fill="none" stroke="#e8112d" strokeWidth="2" />
          </g>
        )}
        <path d="M43 108v13M48 108v13M55 108v13M59 108v13M66 108v13M74 108v13M78 108v13M85 108v13M92 108v13M96 108v13" stroke="#0e2e38" strokeWidth="2.6" />
        <circle cx="122" cy="113" r="8" fill="#e8112d" />
      </g>
      <g transform="matrix(.865 .5 .865 -.5 -147 -255)">
        <path d="M0 0H170V170H0Z" fill="#f1cb9c" />
        <path d="M65 0H105V170H65Z" fill="#e8112d" />
      </g>
    </g>
  );
}

const COVERS: Record<string, { bg: string; ink: string }> = {
  law: { bg: "#d5e9f1", ink: "#b9d8e5" },
  education: { bg: "#ffc72c", ink: "#eab00f" },
  export: { bg: "#136c96", ink: "#3288b1" },
  event: { bg: "#e8112d", ink: "#f4596b" },
};

/** Обложка-заглушка 16:10, если в админке не загружено фото. */
export function Cover({ kind, className = "" }: { kind: string; className?: string }) {
  const c = COVERS[kind];
  if (!c) return (
    <svg aria-hidden="true" viewBox="850 80 590 369" preserveAspectRatio="xMidYMid slice" className={className}><path d="M850 0H1440V760H850Z" fill="#1f8fc0" /><Landscape /></svg>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className={className}>
      <path d="M0 0H320V200H0Z" fill={c.bg} />
      <g stroke={c.ink} fill={c.ink} strokeWidth="1.6"><path d="M-10 60 48 22 96 66 30 118ZM96 66 150 12 226 26 290-6M30 118 12 176 84 214M226 26 292 70 330 44M292 70 276 134 330 160M276 134 236 210" fill="none" />{[[48, 22], [96, 66], [30, 118], [150, 12], [226, 26], [292, 70], [276, 134], [12, 176]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" />)}</g>
      {kind === "law" && (
        <g>
          <path d="M104 46 206 34 220 158 118 170Z" fill="#8fbccd" /><path d="M108 32H212V160H108Z" fill="#fff" />
          <path d="M124 54H172M124 72H196M124 86H196M124 100H196M124 114H164" stroke="#8fbccd" strokeWidth="5" />
          <circle cx="190" cy="136" r="19" fill="#e8112d" /><path d="M181 136l7 7 12-13" fill="none" stroke="#fff" strokeWidth="4" />
        </g>
      )}
      {kind === "education" && (
        <g>
          <path d="M70 160H262L276 172H56Z" fill="#c98d52" /><path d="M84 50H236V152H84Z" fill="#0e2e38" /><path d="M92 58H228V144H92Z" fill="#fff" />
          <path d="M102 68H156V122H102Z" fill="#d5e9f1" /><path d="M116 84c4 6 22 6 26 0l10 8-7 9-4-3v18h-24V98l-4 3-7-9Z" fill="#e8112d" />
          <path d="M168 72H218M168 86H206" stroke="#8fbccd" strokeWidth="6" /><path d="M168 104H214V120H168Z" fill="#e8112d" /><path d="M72 152H248L262 164H58Z" fill="#317b8f" />
        </g>
      )}
      {kind === "export" && (
        <g>
          <path d="M20 128C70 20 230 0 304 78" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="8 8" />
          <circle cx="20" cy="128" r="7" fill="#ffc72c" /><circle cx="304" cy="78" r="7" fill="#ffc72c" />
          <Parcel x={165} y={186} scale={0.42} shadow="#0b3642" />
        </g>
      )}
      {kind === "event" && (
        <g>
          <path d="M64 200V120H256V200Z" fill="#114d5d" /><path d="M64 120H256V130H64Z" fill="#ffc72c" /><path d="M134 146H186V198H134Z" fill="#ffc72c" />
          <path d="M160 116V78" stroke="#0e2e38" strokeWidth="6" /><path d="M146 38a14 14 0 0 1 28 0v26a14 14 0 0 1-28 0Z" fill="#fff" /><path d="M160 24a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14Z" fill="#d5e9f1" />
          <path d="M138 58v6a22 22 0 0 0 44 0v-6" fill="none" stroke="#0e2e38" strokeWidth="5" />
        </g>
      )}
    </svg>
  );
}
