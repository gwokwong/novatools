import { ToolArt } from "./tool-art";

/** Decorative previews illustrate each workflow without presenting fabricated results. */
export function ToolPreview({ toolKey, icon }: { toolKey: string; icon: string }) {
  const imageTool = toolKey === "remove-bg" || toolKey === "compliance";
  const documentTool = ["resume", "policy", "detect", "humanize"].includes(toolKey);

  return (
    <div className="relative mx-auto w-full max-w-72" aria-hidden>
      <svg viewBox="0 0 320 240" fill="none" className="w-full drop-shadow-xl">
        <circle cx="160" cy="119" r="105" fill="white" fillOpacity=".08" />
        <circle cx="160" cy="119" r="82" stroke="white" strokeOpacity=".14" />
        {imageTool && (
          <>
            <g transform="rotate(-9 114 118)">
              <rect x="38" y="44" width="152" height="164" rx="16" fill="#C7D2FE" />
              <path d="M38 83H190M38 123H190M38 163H190M76 44V208M114 44V208M152 44V208" stroke="white" strokeOpacity=".45" strokeWidth="2" />
              <path d="M80 169L104 109L132 141L153 122L184 187H43L65 151Z" fill="#818CF8" />
              <circle cx="79" cy="84" r="15" fill="#FDE68A" />
            </g>
            <g transform="rotate(8 211 132)">
              <rect x="139" y="60" width="133" height="154" rx="15" fill="white" />
              {toolKey === "remove-bg" && <path d="M139 98H272M139 137H272M139 176H272M172 60V214M205 60V214M238 60V214" stroke="#E2E8F0" strokeWidth="2" />}
              <ellipse cx="204" cy="193" rx="35" ry="7" fill="#CBD5E1" fillOpacity=".65" />
              <rect x="181" y="105" width="47" height="82" rx="13" fill="#86EFAC" />
              <rect x="188" y="91" width="33" height="20" rx="5" fill="#14532D" />
              <rect x="189" y="127" width="31" height="35" rx="4" fill="#F0FDF4" />
              <path d="M198 146C197 136 212 134 211 137C213 148 204 154 198 146Z" fill="#22C55E" />
            </g>
          </>
        )}
        {toolKey === "headshot" && (
          <>
            <rect x="61" y="35" width="146" height="174" rx="16" fill="#E9D5FF" transform="rotate(-9 134 122)" />
            <g transform="rotate(7 189 128)">
              <rect x="105" y="43" width="145" height="177" rx="16" fill="#DBEAFE" />
              <path d="M115 216V199C115 165 139 149 177 149C215 149 241 165 241 199V216" fill="#312E81" />
              <path d="M158 150L177 184L196 150" fill="#F8FAFC" />
              <path d="M170 179L177 174L184 179L180 208H174Z" fill="#6366F1" />
              <rect x="165" y="133" width="24" height="25" rx="8" fill="#E0A47F" />
              <ellipse cx="177" cy="112" rx="32" ry="38" fill="#F1BD99" />
              <path d="M145 116C133 71 166 60 189 75C209 73 217 100 208 115L201 96C176 104 170 81 151 104Z" fill="#292524" />
              <path d="M164 115H168M187 115H191" stroke="#292524" strokeWidth="3" strokeLinecap="round" />
              <path d="M169 131Q177 137 185 131" stroke="#9A5B48" strokeWidth="2" strokeLinecap="round" />
            </g>
          </>
        )}
        {documentTool && (
          <>
            <rect x="66" y="35" width="148" height="179" rx="13" fill="#DDD6FE" transform="rotate(-10 140 124)" />
            <g transform="rotate(6 177 120)">
              <rect x="103" y="27" width="139" height="183" rx="13" fill="#FAFAFA" />
              {toolKey === "resume" ? (
                <>
                  <circle cx="130" cy="57" r="13" fill="#C7D2FE" />
                  <path d="M154 52H218M154 63H195" stroke="#4338CA" strokeWidth="5" strokeLinecap="round" />
                </>
              ) : <path d="M123 53H215M123 66H183" stroke="#4338CA" strokeWidth="5" strokeLinecap="round" />}
              {toolKey === "detect" && <path d="M119 102H226M119 138H204" stroke="#FDE68A" strokeWidth="12" />}
              {toolKey === "humanize" && <path d="M119 119H226M119 155H204" stroke="#FBCFE8" strokeWidth="12" />}
              {[88, 102, 116, 138, 152, 166, 187].map((y, i) => <path key={y} d={`M123 ${y}H${i % 3 === 2 ? 193 : 221}`} stroke={y === 88 || y === 138 ? "#64748B" : "#CBD5E1"} strokeWidth="4" strokeLinecap="round" />)}
            </g>
          </>
        )}
        {toolKey === "copy" && (
          <>
            <g transform="rotate(-11 103 125)">
              <rect x="44" y="47" width="124" height="159" rx="14" fill="#FEF3C7" />
              <rect x="55" y="59" width="102" height="87" rx="8" fill="#FBBF24" />
              <circle cx="106" cy="101" r="26" fill="#FFF7ED" />
              <path d="M96 89L122 101L96 114Z" fill="#FB923C" />
              <path d="M60 165H145M60 179H119" stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
            </g>
            <g transform="rotate(8 216 132)">
              <rect x="156" y="64" width="117" height="147" rx="14" fill="#FFF7ED" />
              <circle cx="178" cy="86" r="8" fill="#FDBA74" />
              <path d="M195 85H250M174 110H253M174 124H253M174 138H226" stroke="#FDBA74" strokeWidth="5" strokeLinecap="round" />
              <rect x="172" y="161" width="83" height="29" rx="14" fill="#F97316" />
              <path d="M191 176H236" stroke="white" strokeWidth="4" strokeLinecap="round" />
            </g>
          </>
        )}
        <path d="M52 25L55 34L64 37L55 40L52 49L49 40L40 37L49 34Z" fill="#FEF3C7" />
        <circle cx="270" cy="48" r="5" fill="white" fillOpacity=".7" />
      </svg>
      <ToolArt name={icon} className="absolute -bottom-1 right-1 size-20 drop-shadow-lg transition-transform duration-300 group-hover:-rotate-6" />
    </div>
  );
}
