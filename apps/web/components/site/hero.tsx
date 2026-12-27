import { ArrowRight, CirclePlay, MousePointerClick, Terminal } from "lucide-react";
import "./family.css";
import "./landing.css";
import "./playground.css";

type SwitchPreview = { enabled: boolean; onToggle: () => void };

function ComponentArt({ enabled, onToggle }: SwitchPreview) {
  return (
    <button
      type="button"
      className="family-art play-art"
      aria-label="웹과 모바일 스위치 함께 전환"
      aria-pressed={enabled}
      onClick={onToggle}
    >
      <svg
        viewBox="0 0 700 530"
        aria-hidden="true"
        fill="none"
        stroke="#14192c"
        strokeWidth="2.6"
        strokeLinejoin="round"
      >
        <defs>
          <pattern
            id="hatch"
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(32)"
          >
            <rect width="4" height="4" fill="#c8d6ff" stroke="none" />
            <path d="M0 0v4" strokeWidth="1.6" />
          </pattern>
          <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r=".9" fill="#3354aa" stroke="none" />
          </pattern>
          <g id="toggle">
            <rect width="92" height="47" rx="23.5" fill={enabled ? "#3056f5" : "#cbd4e9"} />
            <circle cx={enabled ? 68 : 24} cy="23.5" r="17" fill="white" />
          </g>
          <g id="chart">
            <rect width="230" height="105" rx="10" fill="#eaf0ff" />
            <path
              d="M0 80 43 51 80 66 131 23 166 45 230 11v84q0 10-10 10H10Q0 105 0 95Z"
              fill="#769cff"
            />
            <path
              d="M0 88 45 69 84 86 143 48 180 62 230 37v58q0 10-10 10H10Q0 105 0 95Z"
              fill="#3056f5"
            />
            <circle cx="143" cy="48" r="7" fill="white" />
          </g>
        </defs>
        <path
          d="m53 265 364-118 234 94q40 16-1 35L262 461q-28 13-54 0L37 379q-26-13 2-27l74-35"
          stroke="#345cff"
          strokeDasharray="5 7"
          className="route"
        />
        <path
          fill="url(#dots)"
          stroke="none"
          d="m59 381 436-124 93 44-427 132zm277 94 208-65 108 43-191 65z"
        />
        <g transform="translate(98 144) skewY(-16)">
          <rect x="-12" y="-8" width="420" height="269" rx="16" fill="url(#hatch)" />
          <rect width="420" height="269" rx="16" fill="white" />
          <path d="M0 40h420M101 40v229" />
          <circle cx="19" cy="20" r="4" fill="#345cff" />
          <circle cx="35" cy="20" r="4" />
          <circle cx="51" cy="20" r="4" />
          <rect x="117" y="13" width="193" height="14" rx="7" fill="#e8eeff" strokeWidth="1.7" />
          <rect x="15" y="66" width="69" height="24" rx="6" fill="#3056f5" />
          <path d="M22 109h55m-55 18h38m-38 18h49" strokeLinecap="round" strokeWidth="6" />
          <use href="#chart" x="130" y="70" />
          <path d="M133 211h83m-83 17h57" strokeLinecap="round" strokeWidth="7" />
          <use href="#toggle" x="268" y="196" />
        </g>
        <g transform="translate(432 177) skewY(14)">
          <rect x="11" y="-8" width="166" height="271" rx="25" fill="url(#hatch)" />
          <rect width="166" height="271" rx="25" fill="white" />
          <rect x="9" y="9" width="148" height="253" rx="18" />
          <rect x="62" y="17" width="42" height="7" rx="4" fill="#14192c" />
          <path d="M26 52h65M66 250h34" strokeWidth="6" strokeLinecap="round" />
          <use href="#chart" transform="translate(23 72) scale(.52 .7)" />
          <path d="M26 176h68m-68 12h40" strokeWidth="5" strokeLinecap="round" />
          <use href="#toggle" transform="translate(68 199) scale(.8)" />
        </g>
        <g transform="translate(121 56) skewY(14)">
          <rect x="9" y="-8" width="92" height="67" rx="10" fill="url(#hatch)" />
          <rect width="92" height="67" rx="10" fill="#345cff" />
          <path
            d="m29 22-13 12 13 11m34-23 13 12-13 11M52 16 40 51"
            stroke="white"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
        <g className="pointer" transform="translate(385 279) rotate(-12)">
          <path d="M0 0 52 37 31 39l13 25-13 6-13-27L4 58Z" fill="white" strokeWidth="3.5" />
        </g>
        <path
          d="m55 190 4 12 11 4-11 4-4 12-4-12-11-4 11-4zm534-111 5 15 13 4-13 4-5 15-5-15-13-4 13-4z"
          fill="#345cff"
          stroke="none"
        />
      </svg>
      <span className="art-hint" aria-hidden>
        <MousePointerClick />
        스위치 함께 전환
      </span>
    </button>
  );
}

export function Hero(props: SwitchPreview) {
  return (
    <section className="family-hero">
      <div className="family-copy">
        <a href="https://unikit.ll3.kr/" className="family-source site-mono">
          <Terminal size={18} aria-hidden />
          UniKit <span>React · React Native</span>
        </a>
        <h1>
          웹과 모바일에<em>같은 컴포넌트.</em>
        </h1>
        <p>버튼부터 입력창까지 같은 속성과 테마를 쓰고, 각 플랫폼에 맞게 렌더링해요.</p>
        <div className="family-actions">
          <a href="/components">
            컴포넌트 보기 <ArrowRight size={18} aria-hidden />
          </a>
          <a href="#preview">
            <CirclePlay size={18} aria-hidden />
            라이브 데모
          </a>
        </div>
      </div>
      <ComponentArt {...props} />
    </section>
  );
}
