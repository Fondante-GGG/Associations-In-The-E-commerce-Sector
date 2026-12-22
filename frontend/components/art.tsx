import { useId } from "react";
import s from "./art.module.scss";

/** Кочкор мүйүз: мотив шырдака. Им «напечатан» скотч на посылках, обложки и лента подвала. */
const HORNS = "M20 40V22C20 7 5 6 5 16c0 7 9 7 9 1M20 22C20 7 35 6 35 16c0 7-9 7-9 1M12 33h16";

function Horns({ id, color, size = 40 }: { id: string; color: string; size?: number }) {
  return (
    <pattern id={id} width={size * 2} height={size} patternUnits="userSpaceOnUse">
      <g fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="round" transform={`scale(${size / 40})`}>
        <path d={HORNS} />
        <path d={HORNS} transform="translate(80 40) rotate(180)" />
      </g>
    </pattern>
  );
}

export function OrnamentBand({ className = "", color = "#5f86cf", height = 40 }: { className?: string; color?: string; height?: number }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={`block w-full ${className}`} height={height}>
      <defs><Horns id={id} color={color} size={height} /></defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Знак: тундук (верх юрты), который читается и как глобус. Временный, до утверждения логотипа. */
export function Mark({ bg = "#1746a2", fg = "#fff", className = "size-12" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" className={className}>
      <rect width="48" height="48" rx="10" fill={bg} />
      <g stroke={fg} strokeWidth="2.6" strokeLinecap="round">
        <circle cx="24" cy="24" r="15" />
        <path d="M13.6 13.4Q24 21 34.4 13.4M9.2 21.5Q24 28 38.8 21.5M13.6 34.6Q24 27 34.4 34.6" />
        <path d="M13.4 13.6Q21 24 13.4 34.4M34.6 13.6Q27 24 34.6 34.4M24 9V39" />
      </g>
    </svg>
  );
}

const SHADOW = "M0 0L-147-85-300-62-190 28-40 44Z";

/** Две посылки: тень большой рисуется первой, чтобы не ложиться поверх маленькой. */
export function ParcelPair({ x, y, scale = 1, label, shadow = "#0c2d6b" }: { x: number; y: number; scale?: number; label: [string, string]; shadow?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={SHADOW} fill={shadow} opacity=".42" />
      <Parcel x={-168} y={6} scale={0.56} shadow={shadow} />
      <Parcel x={0} y={0} label={label} shadow={null} />
    </g>
  );
}

/** Изометрическая посылка 170×170×170; (x, y) это нижний передний угол. */
export function Parcel({ x, y, scale = 1, label, shadow = "#0c2d6b" }: { x: number; y: number; scale?: number; label?: [string, string]; shadow?: string | null }) {
  const id = useId();
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs><Horns id={id} color="#fff" size={40} /></defs>
      {shadow && <path d={SHADOW} fill={shadow} opacity=".42" />}
      <g transform="matrix(.865 .5 0 1 -147 -255)">
        <path d="M0 0H170V170H0Z" fill="#c98d52" />
        <path d="M0 0H170V7H0Z" fill="#b57a41" />
        <path d="M65 0H105V62l-5-5-5 5-5-5-5 5-5-5-5 5-5-5-5 5Z" fill="#1746a2" />
        <g fill="none" stroke="#8f5c2c" strokeWidth="4" strokeLinejoin="round"><path d="M22 148V122m-7 8 7-8 7 8M48 148V122m-7 8 7-8 7 8M12 155H58" /></g>
      </g>
      <g transform="matrix(.865 -.5 0 1 0 -170)">
        <path d="M0 0H170V170H0Z" fill="#e3b07a" />
        <path d="M0 0H170V7H0Z" fill="#d29b61" />
        <path d="M32 44H140V128H32Z" fill="#fff" />
        {label && (
          <g fill="#12213d" fontWeight="700" fontSize="14">
            <text x="42" y="66">{label[0]}</text>
            <text x="42" y="98">{label[1]}</text>
            <path d="M47 71v12m-4-4 4 4 4-4" fill="none" stroke="#1746a2" strokeWidth="2" />
          </g>
        )}
        <path d="M43 108v13M48 108v13M55 108v13M59 108v13M66 108v13M74 108v13M78 108v13M85 108v13M92 108v13M96 108v13" stroke="#12213d" strokeWidth="2.6" />
        <circle cx="122" cy="113" r="8" fill="#1746a2" />
      </g>
      <g transform="matrix(.865 .5 .865 -.5 -147 -255)">
        <path d="M0 0H170V170H0Z" fill="#f1cb9c" />
        <path d="M65 0H105V170H65Z" fill="#1746a2" />
        <g transform="translate(65 5)"><path d="M0 0H40V160H0Z" fill={`url(#${id})`} /></g>
      </g>
    </g>
  );
}

function Yurt({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-66 40H66L96 52H-40Z" fill="#0c2d6b" opacity=".35" />
      <path d="M-64 0H64V42H-64Z" fill="#fff" />
      <path d="M20 0H64V42H20Z" fill="#dbe4f3" />
      <path d="M-70 2C-62-30-28-52-12-58H12C28-52 62-30 70 2Z" fill="#f3f6fb" />
      <path d="M12-58C28-52 62-30 70 2H28C28-28 18-50 6-58Z" fill="#c5d4ee" />
      <path d="M-13-64H13V-56H-13Z" fill="#c98d52" />
      <path d="M-70 0H70V9H-70Z" fill="#c98d52" />
      <path d="M-15 10H15V42H-15Z" fill="#8f5c2c" /><path d="M0 10V42" stroke="#e3b07a" strokeWidth="2" />
    </g>
  );
}

function Van() {
  return (
    <g className={s.van}>
      <path d="M-44 14H46L58 20H-30Z" fill="#0c2d6b" opacity=".45" />
      <path d="M-44-30H12V10H-44Z" fill="#fff" />
      <path d="M12-20H28L42-4V10H12Z" fill="#e3b07a" />
      <path d="M18-15H26L35-4H18Z" fill="#0c2d6b" />
      <path d="M-44-14H12V-6H-44Z" fill="#1746a2" />
      <g fill="#12213d"><circle cx="-26" cy="11" r="8" /><circle cx="26" cy="11" r="8" /></g>
      <g fill="#dbe4f3"><circle cx="-26" cy="11" r="3" /><circle cx="26" cy="11" r="3" /></g>
    </g>
  );
}

/** Первый экран: горы, дорога и посылка, которая едет из Бишкека. Свет падает справа. */
export function HeroScene({ from, to, className = "" }: { from: string; to: string; className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 760" preserveAspectRatio="xMaxYMax slice" className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#cfdff8" /><stop offset=".75" stopColor="#f3f6fb" /></linearGradient>
      </defs>
      <path d="M0 0H1440V760H0Z" fill={`url(#${id})`} />
      <circle cx="1310" cy="118" r="46" fill="#fff" />
      {/* дальний хребет */}
      <path d="M0 540 110 492 190 512 330 440 430 476 560 392 650 430 790 236 860 300 985 130 1080 262 1165 196 1290 330 1440 232V760H0Z" fill="#b9cdf0" />
      <path d="M985 130 940 220 962 262 900 380 860 300ZM790 236 762 312 782 350 700 480 600 500 650 430ZM1165 196 1140 262 1160 300 1100 400 1080 262ZM560 392 540 440 440 520 430 476Z" fill="#9db7e6" />
      <path d="M985 130 925 213 950 206 965 232 988 204 1012 236 1026 216 1046 214ZM790 236 748 295 772 288 788 312 806 286 826 296 838 282ZM1165 196 1118 233 1142 238 1158 262 1176 236 1200 246 1212 244Z" fill="#fff" />
      {/* средний хребет */}
      <path d="M0 610 140 560 260 592 420 520 560 575 700 470 830 540 960 430 1090 520 1230 410 1440 520V760H0Z" fill="#6f95d8" />
      <path d="M700 470 676 520 696 548 620 620H480L560 575ZM960 430 930 490 952 520 880 610 760 600 830 540ZM1230 410 1196 480 1220 512 1150 600 1040 590 1090 520Z" fill="#5a82cb" />
      {/* холмы */}
      <path d="M0 640C190 588 360 640 560 606S920 552 1130 584 1360 560 1440 566V760H0Z" fill="#2f5fb9" />
      <Yurt x={700} y={572} scale={0.78} />
      <Yurt x={806} y={574} scale={0.52} />
      <path d="M0 690C240 622 420 690 680 652S1120 610 1440 650V760H0Z" fill="#1746a2" />
      {/* дорога */}
      <path d="M-20 722C220 668 420 724 660 688S1100 652 1460 690" fill="none" stroke="#a9c0ea" strokeWidth="26" />
      <path d="M-20 722C220 668 420 724 660 688S1100 652 1460 690" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="22 20" />
      <Van />
      <path d="M760 760C930 700 1200 690 1440 726V760Z" fill="#12388a" />
      <ParcelPair x={1210} y={728} scale={1.2} label={[from, to]} shadow="#0a2352" />
    </svg>
  );
}

const COVERS: Record<string, { bg: string; ink: string }> = {
  law: { bg: "#dbe4f3", ink: "#c5d4ee" },
  education: { bg: "#f1cb9c", ink: "#e8bb84" },
  export: { bg: "#1746a2", ink: "#2657b8" },
  association: { bg: "#0c2d6b", ink: "#173c82" },
  event: { bg: "#6f95d8", ink: "#80a3e0" },
};

/** Обложка-заглушка 16:10, если в админке не загружено фото. */
export function Cover({ kind, className = "" }: { kind: string; className?: string }) {
  const id = useId();
  const { bg, ink } = COVERS[kind] ?? COVERS.association;
  return (
    <svg aria-hidden="true" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className={className}>
      <defs><Horns id={id} color={ink} size={50} /></defs>
      <path d="M0 0H320V200H0Z" fill={bg} /><path d="M0 0H320V200H0Z" fill={`url(#${id})`} />
      {kind === "law" && (
        <g>
          <path d="M104 46 206 34 220 158 118 170Z" fill="#9db7e6" /><path d="M108 32H212V160H108Z" fill="#fff" />
          <path d="M124 54H172M124 72H196M124 86H196M124 100H196M124 114H164" stroke="#9db7e6" strokeWidth="5" />
          <circle cx="190" cy="136" r="19" fill="#1746a2" /><path d="M181 136l7 7 12-13" fill="none" stroke="#fff" strokeWidth="4" />
        </g>
      )}
      {kind === "education" && (
        <g>
          <path d="M70 160H262L276 172H56Z" fill="#c98d52" /><path d="M84 50H236V152H84Z" fill="#12213d" /><path d="M92 58H228V144H92Z" fill="#fff" />
          <path d="M102 68H156V122H102Z" fill="#dbe4f3" /><path d="M116 84c4 6 22 6 26 0l10 8-7 9-4-3v18h-24V98l-4 3-7-9Z" fill="#1746a2" />
          <path d="M168 72H218M168 86H206" stroke="#9db7e6" strokeWidth="6" /><path d="M168 104H214V120H168Z" fill="#1746a2" /><path d="M72 152H248L262 164H58Z" fill="#4a5875" />
        </g>
      )}
      {kind === "export" && (
        <g>
          <path d="M20 128C70 20 230 0 304 78" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="8 8" />
          <circle cx="20" cy="128" r="7" fill="#e3b07a" /><circle cx="304" cy="78" r="7" fill="#e3b07a" />
          <Parcel x={165} y={186} scale={0.42} shadow="#0a2352" />
        </g>
      )}
      {kind === "event" && (
        <g>
          <path d="M64 200V120H256V200Z" fill="#0c2d6b" /><path d="M64 120H256V130H64Z" fill="#c98d52" /><path d="M134 146H186V198H134Z" fill="#1746a2" />
          <path d="M160 116V78" stroke="#12213d" strokeWidth="6" /><path d="M146 38a14 14 0 0 1 28 0v26a14 14 0 0 1-28 0Z" fill="#fff" /><path d="M160 24a14 14 0 0 1 14 14v26a14 14 0 0 1-14 14Z" fill="#dbe4f3" />
          <path d="M138 58v6a22 22 0 0 0 44 0v-6" fill="none" stroke="#12213d" strokeWidth="5" />
        </g>
      )}
      {!["law", "education", "export", "event"].includes(kind) && (
        <g>
          <path d="M0 200 70 120 110 150 176 70 230 134 262 108 320 160V200Z" fill="#2f5fb9" /><path d="M176 70 152 99 166 96 178 110 190 97 203 102Z" fill="#fff" />
          <Yurt x={92} y={150} scale={0.8} />
        </g>
      )}
    </svg>
  );
}
