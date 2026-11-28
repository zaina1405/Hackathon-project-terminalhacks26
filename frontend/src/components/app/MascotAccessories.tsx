const INK = "var(--accessory-ink)";

export function FaceAccessory({ id }: { id: string | null }) {
  if (id === "glasses") return (
    <g fill="var(--accessory-highlight)" fillOpacity="0.12" stroke={INK} strokeWidth="4">
      <circle cx="76" cy="82" r="18" /><circle cx="124" cy="82" r="18" />
      <path d="M94 80 q6 -4 12 0" fill="none" />
      <path d="M58 82 Q51 85 48 90" /><path d="M142 82 Q149 85 152 90" />
    </g>
  );
  if (id === "shades") return (
    <g>
      <path d="M52 70 H96 Q96 98 74 98 Q52 98 52 70 Z" fill={INK} />
      <path d="M104 70 H148 Q148 98 126 98 Q104 98 104 70 Z" fill={INK} />
      <path d="M94 72 H106" stroke={INK} strokeWidth="5" />
      <path d="M52 74 L42 79" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M148 74 L158 79" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M60 78 l10 0" stroke="var(--accessory-highlight)" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <path d="M112 78 l10 0" stroke="var(--accessory-highlight)" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </g>
  );
  return null;
}

export function NeckAccessory({ id }: { id: string | null }) {
  if (id === "scarf") return (
    <g>
      <path d="M64 114 Q100 140 136 114 Q144 124 136 134 Q100 160 64 134 Q56 124 64 114 Z" fill="var(--accessory-scarf)" />
      <path d="M118 136 L130 162 Q133 175 121 175 Q109 175 111 162 L106 140 Z" fill="var(--accessory-scarf-shadow)" />
      <path d="M70 124 Q100 146 130 124" stroke="var(--accessory-highlight)" strokeWidth="3" strokeDasharray="6 6" fill="none" opacity="0.5" />
    </g>
  );
  if (id === "bowtie") return (
    <g fill="var(--accessory-bow)">
      <path d="M100 136 L78 124 L78 148 Z" /><path d="M100 136 L122 124 L122 148 Z" /><circle cx="100" cy="136" r="6" fill="var(--accessory-bow-shadow)" />
    </g>
  );
  if (id === "medal") return (
    <g>
      <path d="M72 116 L96 150 M128 116 L104 150" stroke="var(--accessory-ribbon)" strokeWidth="8" strokeLinecap="round" />
      <circle cx="100" cy="160" r="13" fill="var(--accessory-gold)" stroke="var(--accessory-gold-shadow)" strokeWidth="3" />
      <path d="M100 152 l2.6 5.4 5.9 .8 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -.8 Z" fill="var(--accessory-gold-shadow)" />
    </g>
  );
  return null;
}

export function HeadAccessory({ id }: { id: string | null }) {
  switch (id) {
    case "beanie": return (
      <g>
        <path d="M60 32 Q62 -8 100 -8 Q138 -8 140 32 Q100 48 60 32 Z" fill="var(--accessory-knit)" />
        <path d="M58 30 Q100 52 142 30 L142 44 Q100 66 58 44 Z" fill="var(--accessory-knit-shadow)" />
        <path d="M72 36 l-2 10 M86 41 l-1 11 M100 44 l0 11 M114 41 l1 11 M128 36 l2 10"
          stroke="var(--accessory-knit-stitch)" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        <circle cx="100" cy="-14" r="10" fill="var(--accessory-pom)" />
      </g>
    );
    case "headphones": return (
      <g>
        <path d="M40 76 Q40 8 100 8 Q160 8 160 76" fill="none" stroke="var(--accessory-headphones)" strokeWidth="12" strokeLinecap="round" />
        <path d="M40 76 Q40 8 100 8 Q160 8 160 76" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
        <rect x="28" y="62" width="24" height="40" rx="12" fill="var(--accessory-headphones)" />
        <rect x="148" y="62" width="24" height="40" rx="12" fill="var(--accessory-headphones)" />
        <path d="M36 74 l0 16 M156 74 l0 16" stroke="var(--accessory-highlight)" strokeWidth="2.5" opacity="0.35" strokeLinecap="round" />
      </g>
    );
    case "gradcap": return (
      <g>
        <path d="M56 40 Q100 62 144 40 L144 52 Q100 74 56 52 Z" fill={INK} />
        <path d="M100 10 L172 34 L100 58 L28 34 Z" fill="var(--accessory-cap)" />
        <path d="M100 34 L158 40 L158 64" stroke="var(--accessory-gold)" strokeWidth="3" fill="none" />
        <circle cx="158" cy="68" r="5" fill="var(--accessory-gold)" /><circle cx="100" cy="34" r="4" fill="var(--accessory-gold)" />
      </g>
    );
    case "wizard": return (
      <g>
        <ellipse cx="100" cy="38" rx="48" ry="13" fill="var(--accessory-wizard-shadow)" />
        <path d="M62 30 Q86 -6 108 -22 Q116 0 138 30 Q100 44 62 30 Z" fill="var(--accessory-wizard)" />
        <ellipse cx="100" cy="32" rx="48" ry="13" fill="var(--accessory-wizard-brim)" />
        <path d="M98 2 l2 5 5 .5 -4 3.5 1.2 5 -4.2 -2.7 -4.2 2.7 1.2 -5 -4 -3.5 5 -.5 Z" fill="var(--accessory-star)" />
        <circle cx="122" cy="16" r="2.5" fill="var(--accessory-star)" /><circle cx="80" cy="18" r="2" fill="var(--accessory-star)" />
      </g>
    );
    case "crown": return (
      <g>
        <path d="M62 42 L66 8 L84 28 L100 2 L116 28 L134 8 L138 42 Q100 56 62 42 Z" fill="var(--accessory-gold)" stroke="var(--accessory-gold-shadow)" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="100" cy="30" r="5" fill="var(--accessory-ruby)" /><circle cx="80" cy="34" r="3.5" fill="var(--accessory-sapphire)" /><circle cx="120" cy="34" r="3.5" fill="var(--accessory-sapphire)" />
      </g>
    );
    default: return null;
  }
}

