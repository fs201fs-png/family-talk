/* 가족톡 이모티콘 팩 — 8종 (직접 그린 SVG) */
(function () {
  const FONT = "'Noto Sans CJK KR','Apple SD Gothic Neo',sans-serif";

  function wrap(id, label, art) {
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">` +
      art +
      `<text x="60" y="116" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="800"` +
      ` fill="#3C1E1E" stroke="#FFFFFF" stroke-width="3.6" paint-order="stroke" stroke-linejoin="round">${label}</text>` +
      `</svg>`;
  }

  const STICKERS = [
    {
      id: 'hi_bear',
      label: '곰 · 안녕!',
      svg: wrap('hi_bear', '안녕!', `
        <ellipse cx="60" cy="100" rx="30" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <circle cx="32" cy="32" r="11" fill="#BE8F62"/><circle cx="88" cy="32" r="11" fill="#BE8F62"/>
        <circle cx="32" cy="32" r="5.5" fill="#EBCBA8"/><circle cx="88" cy="32" r="5.5" fill="#EBCBA8"/>
        <circle cx="60" cy="54" r="31" fill="#CE9F70"/>
        <ellipse cx="60" cy="65" rx="15.5" ry="11.5" fill="#F6E4CD"/>
        <ellipse cx="60" cy="59" rx="4.6" ry="3.2" fill="#6B4630"/>
        <path d="M60 62.5v4.5M60 67c-3 0-5.2-1.6-6.2-3.2M60 67c3 0 5.2-1.6 6.2-3.2"
              stroke="#6B4630" stroke-width="1.9" fill="none" stroke-linecap="round"/>
        <circle cx="47" cy="48" r="3" fill="#4A2E22"/><circle cx="73" cy="48" r="3" fill="#4A2E22"/>
        <circle cx="40" cy="61" r="4.6" fill="#F3A9A2" opacity=".65"/>
        <circle cx="80" cy="61" r="4.6" fill="#F3A9A2" opacity=".65"/>
        <path d="M86 72c7 0 13-4 16-10" stroke="#CE9F70" stroke-width="9" stroke-linecap="round"/>
        <circle cx="104" cy="61" r="6.5" fill="#CE9F70"/>
        <path d="M16 40c-2 4-2 7 0 10M12 46h8" stroke="#FEE500" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="22" cy="60" r="2.6" fill="#FEE500"/>
      `)
    },
    {
      id: 'thanks_rabbit',
      label: '토끼 · 고마워!',
      svg: wrap('thanks_rabbit', '고마워!', `
        <ellipse cx="60" cy="100" rx="28" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <ellipse cx="48" cy="20" rx="7" ry="17" fill="#F4F1EA"/><ellipse cx="48" cy="21" rx="3.4" ry="11" fill="#F7BFC4"/>
        <ellipse cx="72" cy="20" rx="7" ry="17" fill="#F4F1EA"/><ellipse cx="72" cy="21" rx="3.4" ry="11" fill="#F7BFC4"/>
        <ellipse cx="60" cy="52" rx="27" ry="25" fill="#F4F1EA"/>
        <circle cx="49" cy="50" r="2.9" fill="#4A2E22"/><circle cx="71" cy="50" r="2.9" fill="#4A2E22"/>
        <path d="M56 57c1.6 1.6 6.4 1.6 8 0" stroke="#4A2E22" stroke-width="1.9" fill="none" stroke-linecap="round"/>
        <circle cx="41" cy="59" r="4.2" fill="#F7BFC4" opacity=".8"/><circle cx="79" cy="59" r="4.2" fill="#F7BFC4" opacity=".8"/>
        <path d="M46 76c0 8 6 14 14 15 8-1 14-7 14-15-5 2-9 3-14 3s-9-1-14-3Z" fill="#F7BFC4"/>
        <path d="M60 88c-4.4-3-7.4-5.4-7.4-8.2 0-2.4 2-4.2 4.2-4.2 1.3 0 2.5.6 3.2 1.6.7-1 1.9-1.6 3.2-1.6 2.3 0 4.2 1.8 4.2 4.2 0 2.8-3 5.2-7.4 8.2Z" fill="#F26D7D"/>
        <path d="M36 74c-5 0-9 3-10 8" stroke="#F4F1EA" stroke-width="8" stroke-linecap="round"/>
        <path d="M84 74c5 0 9 3 10 8" stroke="#F4F1EA" stroke-width="8" stroke-linecap="round"/>
        <path d="M98 34l1.8 4.2 4.2 1.8-4.2 1.8L98 46l-1.8-4.2L92 40l4.2-1.8L98 34Z" fill="#FFD84D"/>
        <path d="M20 30l1.4 3.2 3.2 1.4-3.2 1.4L20 39.2l-1.4-3.2L15.4 34.6l3.2-1.4L20 30Z" fill="#FFE98A"/>
      `)
    },
    {
      id: 'love_cat',
      label: '고양이 · 사랑해',
      svg: wrap('love_cat', '사랑해', `
        <ellipse cx="60" cy="100" rx="28" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <path d="M34 40 30 16l22 12M86 40l4-24L68 28" fill="#F6C08E" stroke="#F6C08E" stroke-width="4" stroke-linejoin="round"/>
        <path d="M38 34l-2-12 12 6.5M82 34l2-12-12 6.5" fill="#F8A9A2"/>
        <ellipse cx="60" cy="55" rx="29" ry="26" fill="#F6C08E"/>
        <path d="M44 50c2-2.4 5-2.4 7 0M69 50c2-2.4 5-2.4 7 0" stroke="#4A2E22" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path d="M57 61c1.6 1.5 4.4 1.5 6 0" stroke="#4A2E22" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <path d="M60 56v3" stroke="#C97A56" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M36 56h-9M36 62l-9 3M84 56h9M84 62l9 3" stroke="#C97A56" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M60 92c-6-4-10-7.4-10-11.3 0-3.3 2.7-5.8 5.8-5.8 1.8 0 3.4.9 4.2 2.2.9-1.3 2.5-2.2 4.2-2.2 3.2 0 5.8 2.5 5.8 5.8C70 84.6 66 88 60 92Z" fill="#F26D7D"/>
        <path d="M88 78c6-1 10-5 12-11" stroke="#F6C08E" stroke-width="8" stroke-linecap="round"/>
        <path d="M32 78c-6-1-10-5-12-11" stroke="#F6C08E" stroke-width="8" stroke-linecap="round"/>
        <path d="M22 26c-2.4-1.6-4-2.9-4-4.5 0-1.3 1.1-2.3 2.3-2.3.7 0 1.3.3 1.7.8.4-.5 1-.8 1.7-.8 1.2 0 2.3 1 2.3 2.3 0 1.6-1.6 2.9-4 4.5Z" fill="#F26D7D"/>
        <path d="M100 20c-2-1.3-3.3-2.4-3.3-3.7 0-1.1.9-1.9 1.9-1.9.6 0 1.1.2 1.4.7.3-.5.8-.7 1.4-.7 1 0 1.9.8 1.9 1.9 0 1.3-1.3 2.4-3.3 3.7Z" fill="#F7BFC4"/>
      `)
    },
    {
      id: 'night_chick',
      label: '병아리 · 잘자~',
      svg: wrap('night_chick', '잘자~', `
        <ellipse cx="60" cy="100" rx="27" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <path d="M78 26a20 20 0 1 0 14 32 24 24 0 0 1-14-32Z" fill="#FFDE6B"/>
        <path d="M28 40l2 4.6 4.6 2-4.6 2-2 4.6-2-4.6-4.6-2 4.6-2 2-4.6Z" fill="#FFF3B0"/>
        <ellipse cx="58" cy="62" rx="27" ry="25" fill="#FFD84D"/>
        <path d="M34 58c8-9 18-13 27-12 5 .6 9 3 12 7" stroke="#FFE98A" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>
        <path d="M44 58c2.6 2.4 5.4 2.4 8 0M64 58c2.6 2.4 5.4 2.4 8 0" stroke="#4A2E22" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M62 67c-3 2.4-7 2.4-10 0" stroke="#E8873A" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        <path d="M56 66l4 4 4-4" fill="#F2A03D"/>
        <circle cx="41" cy="68" r="4.2" fill="#F5A08E" opacity=".65"/><circle cx="75" cy="68" r="4.2" fill="#F5A08E" opacity=".65"/>
        <path d="M48 88c-3 4-8 5-11 4M68 88c3 4 8 5 11 4" stroke="#F2A03D" stroke-width="3" fill="none" stroke-linecap="round"/>
        <text x="92" y="42" font-family="${FONT}" font-size="13" font-weight="800" fill="#5C6BC0">Z</text>
        <text x="100" y="30" font-family="${FONT}" font-size="10" font-weight="800" fill="#7986CB">z</text>
      `)
    },
    {
      id: 'good_puppy',
      label: '강아지 · 좋아!',
      svg: wrap('good_puppy', '좋아!', `
        <ellipse cx="60" cy="100" rx="28" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <ellipse cx="34" cy="48" rx="10" ry="17" fill="#B98B5E" transform="rotate(-16 34 48)"/>
        <ellipse cx="86" cy="48" rx="10" ry="17" fill="#B98B5E" transform="rotate(16 86 48)"/>
        <ellipse cx="60" cy="54" rx="28" ry="26" fill="#E4C29A"/>
        <path d="M32 46c6-10 16-15 28-15s22 5 28 15c-9-5-18-7-28-7s-19 2-28 7Z" fill="#C69A6C"/>
        <ellipse cx="60" cy="66" rx="14" ry="11" fill="#F8EAD8"/>
        <ellipse cx="60" cy="61" rx="5" ry="3.6" fill="#4A2E22"/>
        <path d="M60 65v4M60 69c-3 0-5-1.4-6-3M60 69c3 0 5-1.4 6-3" stroke="#4A2E22" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <circle cx="47" cy="48" r="3" fill="#4A2E22"/><circle cx="73" cy="48" r="3" fill="#4A2E22"/>
        <circle cx="40" cy="58" r="4" fill="#F2A6A0" opacity=".55"/><circle cx="80" cy="58" r="4" fill="#F2A6A0" opacity=".55"/>
        <path d="M88 78c9-2 14-8 15-16" stroke="#E4C29A" stroke-width="9" stroke-linecap="round"/>
        <circle cx="104" cy="58" r="7" fill="#E4C29A"/>
        <path d="M26 74c-6 2-10 7-11 13" stroke="#E4C29A" stroke-width="9" stroke-linecap="round"/>
        <path d="M16 36l1.6 3.8 3.8 1.6-3.8 1.6L16 46.8l-1.6-3.8-3.8-1.6 3.8-1.6L16 36Z" fill="#FFD84D"/>
        <path d="M100 30l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4 1.4-3.2Z" fill="#FFF0A6"/>
      `)
    },
    {
      id: 'hungry_panda',
      label: '판다 · 배고파',
      svg: wrap('hungry_panda', '배고파', `
        <ellipse cx="60" cy="100" rx="28" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <circle cx="34" cy="30" r="9" fill="#3A3A3A"/><circle cx="86" cy="30" r="9" fill="#3A3A3A"/>
        <ellipse cx="60" cy="52" rx="28" ry="26" fill="#F7F7F4"/>
        <ellipse cx="46" cy="50" rx="7" ry="8" fill="#3A3A3A" transform="rotate(-18 46 50)"/>
        <ellipse cx="74" cy="50" rx="7" ry="8" fill="#3A3A3A" transform="rotate(18 74 50)"/>
        <circle cx="47" cy="49" r="2.6" fill="#fff"/><circle cx="73" cy="49" r="2.6" fill="#fff"/>
        <path d="M56 61c1.5 1.4 6.5 1.4 8 0" stroke="#3A3A3A" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <path d="M60 58v3" stroke="#3A3A3A" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M36 74c0 9 10 16 24 16s24-7 24-16H36Z" fill="#BCD3E6"/>
        <path d="M38 76h44" stroke="#9FBCD4" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="60" cy="82" rx="12" ry="5" fill="#F3F7FA"/>
        <path d="M52 80c3-3 13-3 16 0" stroke="#E9C07A" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M44 92c-4 2-7 1-9-1M76 92c4 2 7 1 9-1" stroke="#3A3A3A" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <path d="M96 34c4 3 6 8 5 13" stroke="#FEE500" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-dasharray="2 5"/>
      `)
    },
    {
      id: 'laugh_fox',
      label: '여우 · ㅋㅋㅋ',
      svg: wrap('laugh_fox', 'ㅋㅋㅋ', `
        <ellipse cx="60" cy="100" rx="28" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <path d="M30 42 24 14l24 12M90 42l6-28-24 12" fill="#F09A55" stroke="#F09A55" stroke-width="4" stroke-linejoin="round"/>
        <path d="M33 36l-4-14 11 6M87 36l4-14-11 6" fill="#3C2A20"/>
        <path d="M60 26c18 0 31 13 31 28 0 16-14 27-31 27S29 70 29 54c0-15 13-28 31-28Z" fill="#F09A55"/>
        <path d="M60 50c9 0 17 5 17 13 0 9-8 15-17 15s-17-6-17-15c0-8 8-13 17-13Z" fill="#FFF6EC"/>
        <path d="M45 50c2-3 6-3 8 0M67 50c2-3 6-3 8 0" stroke="#4A2E22" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <path d="M52 66c2.4 5 5.4 7.6 8 7.6s5.6-2.6 8-7.6" fill="#E8626B"/>
        <path d="M55 67c1.4 2.6 3 4 5 4s3.6-1.4 5-4" fill="#F58A93"/>
        <ellipse cx="60" cy="63" rx="4" ry="3" fill="#4A2E22"/>
        <path d="M24 58c-4-1-6-4-6-8M96 58c4-1 6-4 6-8" stroke="#F09A55" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M16 26l2 4.6 4.6 2-4.6 2-2 4.6-2-4.6-4.6-2 4.6-2 2-4.6Z" fill="#FFDE6B"/>
        <path d="M104 22c-2.4-1.6-4-2.9-4-4.5 0-1.3 1.1-2.3 2.3-2.3.7 0 1.3.3 1.7.8.4-.5 1-.8 1.7-.8 1.2 0 2.3 1 2.3 2.3 0 1.6-1.6 2.9-4 4.5Z" fill="#F7BFC4"/>
      `)
    },
    {
      id: 'party_bear',
      label: '곰 · 축하해!',
      svg: wrap('party_bear', '축하해!', `
        <ellipse cx="60" cy="100" rx="29" ry="4.5" fill="#2E4A63" opacity=".12"/>
        <circle cx="34" cy="40" r="10" fill="#BE8F62"/><circle cx="86" cy="40" r="10" fill="#BE8F62"/>
        <circle cx="34" cy="40" r="5" fill="#EBCBA8"/><circle cx="86" cy="40" r="5" fill="#EBCBA8"/>
        <circle cx="60" cy="58" r="29" fill="#CE9F70"/>
        <path d="M40 34 60 8l20 26c-6-3-13-5-20-5s-14 2-20 5Z" fill="#7BB6E8"/>
        <path d="M40 34 60 8l4 5-16 22c-2-1-4-1-8-1Z" fill="#5EA5DC"/>
        <circle cx="60" cy="9" r="5" fill="#FFD84D"/>
        <ellipse cx="60" cy="68" rx="14" ry="10.5" fill="#F6E4CD"/>
        <ellipse cx="60" cy="63" rx="4.4" ry="3" fill="#6B4630"/>
        <path d="M60 66v4M60 70c-3 0-5-1.4-6-3M60 70c3 0 5-1.4 6-3" stroke="#6B4630" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <path d="M45 55c2.4-2.6 5.6-2.6 8 0M67 55c2.4-2.6 5.6-2.6 8 0" stroke="#4A2E22" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <circle cx="39" cy="65" r="4.4" fill="#F3A9A2" opacity=".6"/><circle cx="81" cy="65" r="4.4" fill="#F3A9A2" opacity=".6"/>
        <path d="M34 82c-7 1-12 5-14 11M86 82c7 1 12 5 14 11" stroke="#CE9F70" stroke-width="8" stroke-linecap="round"/>
        <circle cx="18" cy="40" r="3.4" fill="#F26D7D"/><circle cx="28" cy="18" r="2.6" fill="#FFD84D"/>
        <circle cx="98" cy="26" r="3" fill="#7BB6E8"/><circle cx="104" cy="48" r="2.4" fill="#F26D7D"/>
        <path d="M14 62l2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#FFE98A"/>
      `)
    }
  ];

  const MAP = {};
  STICKERS.forEach(function (s) { MAP[s.id] = s; });

  window.STICKERS = STICKERS;
  window.getSticker = function (id) { return MAP[id] || null; };
})();
