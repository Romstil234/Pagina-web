interface QRCodeProps {
  label: string;
  modules?: number;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeMatrix(seedText: string, size: number): boolean[][] {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) | 0;
  }
  const rand = mulberry32(hash);
  const m: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) row.push(rand() > 0.5);
    m.push(row);
  }
  // finder squares (three corners)
  const finder = (rowStart: number, colStart: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const edge = r === 0 || r === 6 || c === 0 || c === 6;
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        m[rowStart + r][colStart + c] = edge || core;
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);
  return m;
}

export default function QRCode({ label, modules = 21 }: QRCodeProps) {
  const matrix = makeMatrix(label, modules);
  const cell = 100 / modules;
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" role="img" aria-label="Código QR">
      <rect width="100" height="100" fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell}
              height={cell}
              fill="#2C241E"
            />
          ) : null
        )
      )}
      <rect x="38" y="38" width="24" height="24" rx="3" fill="#FFFFFF" />
      <text
        x="50"
        y="53"
        textAnchor="middle"
        fontSize="8"
        fontWeight="700"
        fill="#E85D04"
        fontFamily="Outfit, sans-serif"
      >
        ROMSTIL
      </text>
    </svg>
  );
}
